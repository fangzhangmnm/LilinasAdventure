// The interpreter. Pure: no DOM, no Blockly, no clock — the host calls tick() 30 times a second.
// Scripts are looked up block by block while they run, so editing a script changes what is already running.
// Rules (as in Scratch unless noted): every loop goes round once per tick; the flag and clicks restart a script,
// a key press does not restart one that is still running; the flag does not reset positions.
// created 2026-12-25 by Claude Code
import {
  type Bounds, type CostumeMask, type Pose, type RotationStyle, STAGE_H, STAGE_W,
  bounds, fence, hit, overlaps, touchesEdge, wrapDirection,
} from "./geometry.ts";
import type { BlockState, SpriteState, Variable } from "./project.ts";

export const TICKS_PER_SECOND = 30;
/** A held key starts its scripts again after this many ticks, like a keyboard repeating. */
const KEY_REPEAT_DELAY = 12;
export const MIN_SIZE = 5;
export const MAX_SIZE = 1000;

export type Value = number | string | boolean;

/** Fixed words in menus. Everything else in a menu is an id. */
export const MENU = { edge: "_edge_", mouse: "_mouse_", random: "_random_", any: "any" } as const;

interface Node {
  type: string;
  fields: Record<string, unknown>;
  inputs: Record<string, string>;
  next: string | null;
}
export interface Program { nodes: Map<string, Node>; tops: string[] }

/** Blockly's nested tree -> a map by block id. A real block in a socket hides the shadow behind it. */
export function flatten(blocks: BlockState[]): Program {
  const nodes = new Map<string, Node>();
  let made = 0;
  const add = (b: BlockState): string => {
    let first = "";
    let prev: Node | null = null;
    for (let cur: BlockState | undefined = b; cur; cur = cur.next?.block ?? cur.next?.shadow) {
      const id = cur.id ?? `?${made++}`;
      const node: Node = { type: cur.type, fields: cur.fields ?? {}, inputs: {}, next: null };
      nodes.set(id, node);
      if (prev) prev.next = id; else first = id;
      prev = node;
      for (const [name, c] of Object.entries(cur.inputs ?? {})) {
        const child = c.block ?? c.shadow;
        if (child) node.inputs[name] = add(child);
      }
    }
    return first;
  };
  return { nodes, tops: blocks.map(add) };
}

export function toNumber(v: Value): number {
  if (typeof v === "number") return Number.isNaN(v) ? 0 : v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = Number(v.trim() === "" ? 0 : v);
  return Number.isNaN(n) ? 0 : n;
}
export function toBool(v: Value): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0 && !Number.isNaN(v);
  return v !== "" && v !== "0" && v.toLowerCase() !== "false";
}
/** For bubbles and variable readouts: long fractions are cut for display only. */
export function show(v: Value): string {
  if (typeof v !== "number") return String(v);
  return Number.isInteger(v) || !Number.isFinite(v) ? String(v) : String(Number(v.toFixed(2)));
}
function compare(a: Value, b: Value): number {
  const blank = (v: Value) => typeof v === "string" && v.trim() === "";
  const na = Number(a), nb = Number(b);
  if (blank(a) || blank(b) || Number.isNaN(na) || Number.isNaN(nb)) {
    const sa = String(a).toLowerCase(), sb = String(b).toLowerCase();
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }
  return na === nb ? 0 : na - nb;
}

export interface VmSprite extends Pose {
  id: string;
  costumeIds: string[];
  costumeId: string;
  visible: boolean;
  bubble: string | null;
}

interface Thread {
  sprite: VmSprite;
  topId: string;
  program: () => Program | undefined;
  /** Started from the palette: not tied to a script on the workspace. */
  loose: boolean;
  run: Generator<void, void, void>;
  dead: boolean;
}

type Script = Generator<void, void, void>;

export class Vm {
  readonly sprites: VmSprite[];
  readonly variables = new Map<string, Variable>();
  readonly mouse = { x: 0, y: 0, down: false };
  private readonly programs = new Map<string, Program>();
  private readonly held = new Map<string, number>();
  private threads: Thread[] = [];
  private readonly masks: ReadonlyMap<string, CostumeMask>;
  private readonly random: () => number;

  constructor(sprites: SpriteState[], variables: Variable[], masks: ReadonlyMap<string, CostumeMask>, random: () => number = Math.random) {
    this.masks = masks;
    this.random = random;
    this.sprites = sprites.map((s) => ({
      id: s.id, costumeIds: s.costumeIds, costumeId: s.costumeId, x: s.x, y: s.y, direction: s.direction,
      size: s.size, rotationStyle: s.rotationStyle, visible: s.visible, bubble: null,
    }));
    for (const s of sprites) this.setScripts(s.id, s.scripts.blocks);
    for (const v of variables) this.variables.set(v.id, { ...v });
  }

  // ---- from the editor -------------------------------------------------------------------------------

  setScripts(spriteId: string, blocks: BlockState[]): void { this.programs.set(spriteId, flatten(blocks)); }

  sprite(id: string): VmSprite {
    const s = this.sprites.find((q) => q.id === id);
    if (!s) throw new Error(`no sprite ${id}`);
    return s;
  }
  mask(s: VmSprite): CostumeMask {
    const m = this.masks.get(s.costumeId);
    if (!m) throw new Error(`no costume ${s.costumeId}`);
    return m;
  }
  boundsOf(s: VmSprite): Bounds { return bounds(s, this.mask(s)); }

  /** Topmost visible sprite with an opaque pixel here. Later sprites are drawn on top. */
  spriteAt(x: number, y: number): VmSprite | null {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i]!;
      if (s.visible && hit(s, this.mask(s), x, y)) return s;
    }
    return null;
  }
  /** Not a place (0 / 0 and the like): stay. */
  place(s: VmSprite, x: number, y: number): void { if (!Number.isNaN(x) && !Number.isNaN(y)) Object.assign(s, fence(s, this.mask(s), x, y)); }
  private face(s: VmSprite, direction: number): void { if (Number.isFinite(direction)) s.direction = wrapDirection(direction); }

  // ---- starting and stopping -------------------------------------------------------------------------

  get running(): boolean { return this.threads.length > 0; }
  runningTops(spriteId: string): Set<string> {
    return new Set(this.threads.filter((t) => t.sprite.id === spriteId && !t.loose).map((t) => t.topId));
  }

  greenFlag(): void {
    this.stopAll();
    this.startHats("event_flag", () => true, true);
  }
  stopAll(): void {
    for (const t of this.threads) t.dead = true;
    this.threads = [];
    for (const s of this.sprites) s.bubble = null;
  }
  keyDown(key: string): void {
    if (this.held.has(key)) return;
    this.held.set(key, 0);
    this.fireKey(key);
  }
  keyUp(key: string): void { this.held.delete(key); }
  releaseKeys(): void { this.held.clear(); }
  clickSprite(id: string): void { this.startHats("event_click", (s) => s.id === id, true); }

  /** Tapping a stack in the editor: start it, or stop it if it is running. */
  toggleStack(spriteId: string, topId: string): void {
    const old = this.threads.filter((t) => t.sprite.id === spriteId && !t.loose && t.topId === topId);
    if (old.length) { for (const t of old) t.dead = true; this.threads = this.threads.filter((t) => !t.dead); return; }
    this.start(this.sprite(spriteId), topId, () => this.programs.get(spriteId), false);
  }
  /** Tapping a block in the palette: run that one block. */
  runLoose(spriteId: string, block: BlockState): void {
    const program = flatten([block]);
    this.start(this.sprite(spriteId), program.tops[0]!, () => program, true);
  }
  /** What a reporter block says right now. */
  report(spriteId: string, block: BlockState): Value {
    const program = flatten([block]);
    return this.value(this.sprite(spriteId), program, program.tops[0]!);
  }

  private fireKey(key: string): void {
    this.startHats("event_key", (_s, n) => n.fields.KEY === key || n.fields.KEY === MENU.any, false);
  }
  private startHats(type: string, match: (s: VmSprite, n: Node) => boolean, restart: boolean): void {
    for (const s of this.sprites) {
      const program = this.programs.get(s.id);
      if (!program) continue;
      for (const top of program.tops) {
        const n = program.nodes.get(top);
        if (!n || n.type !== type || !match(s, n)) continue;
        const old = this.threads.find((t) => t.sprite === s && t.topId === top && !t.loose);
        if (old && !restart) continue;
        if (old) { old.dead = true; this.threads = this.threads.filter((t) => t !== old); }
        this.start(s, top, () => this.programs.get(s.id), false);
      }
    }
  }
  private start(sprite: VmSprite, topId: string, program: () => Program | undefined, loose: boolean): void {
    const t: Thread = { sprite, topId, program, loose, run: undefined as unknown as Script, dead: false };
    t.run = this.stack(t, topId);
    this.threads.push(t);
  }

  /** One thirtieth of a second. Returns whether any script ran; a short one starts and ends within a single tick. */
  tick(): boolean {
    for (const [key, ticks] of this.held) {
      this.held.set(key, ticks + 1);
      if (ticks + 1 > KEY_REPEAT_DELAY) this.fireKey(key);
    }
    const ran = this.threads.length > 0;
    for (const t of [...this.threads]) {
      if (t.dead) continue;
      if (t.run.next().done) t.dead = true;
    }
    this.threads = this.threads.filter((t) => !t.dead);
    return ran;
  }

  // ---- statements ------------------------------------------------------------------------------------

  private *stack(t: Thread, first: string): Script {
    let id: string | null = first;
    while (id !== null && !t.dead) {
      const n: Node | undefined = t.program()?.nodes.get(id);
      if (!n) return; // the block was taken away while running
      yield* this.statement(t, id, n);
      id = t.program()?.nodes.get(id)?.next ?? null;
    }
  }
  /** The blocks inside a C-shaped block, looked up fresh every time round. */
  private *inside(t: Thread, id: string, name: string): Script {
    const first = t.program()?.nodes.get(id)?.inputs[name];
    if (first) yield* this.stack(t, first);
  }
  private *pause(seconds: number): Script {
    for (let i = Math.max(1, Math.round(seconds * TICKS_PER_SECOND)); i > 0; i--) yield;
  }

  private *statement(t: Thread, id: string, n: Node): Script {
    const s = t.sprite;
    const val = (name: string): Value => this.input(t, id, name);
    const number = (name: string): number => toNumber(val(name));
    const still = (): boolean => !t.dead && (t.program()?.nodes.has(id) ?? false);
    const move = (x: number, y: number): void => this.place(s, x, y);

    switch (n.type) {
      case "event_flag": case "event_key": case "event_click": return;

      case "motion_move": {
        const d = number("STEPS"), a = ((90 - s.direction) * Math.PI) / 180;
        return move(s.x + d * Math.cos(a), s.y + d * Math.sin(a));
      }
      case "motion_turnright": return this.face(s, s.direction + number("DEGREES"));
      case "motion_turnleft": return this.face(s, s.direction - number("DEGREES"));
      case "motion_point": return this.face(s, number("DIRECTION"));
      case "motion_pointtowards": {
        const p = this.target(s, n.fields.TARGET);
        if (p && (p.x !== s.x || p.y !== s.y)) s.direction = wrapDirection(90 - (Math.atan2(p.y - s.y, p.x - s.x) * 180) / Math.PI);
        return;
      }
      case "motion_goto": return move(number("X"), number("Y"));
      case "motion_gototarget": { const p = this.target(s, n.fields.TARGET); if (p) move(p.x, p.y); return; }
      case "motion_glide": {
        const steps = Math.max(1, Math.round(number("SECS") * TICKS_PER_SECOND));
        const x0 = s.x, y0 = s.y, x1 = number("X"), y1 = number("Y");
        for (let i = 1; i <= steps; i++) { yield; move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps); }
        return;
      }
      case "motion_changex": return move(s.x + number("DX"), s.y);
      case "motion_setx": return move(number("X"), s.y);
      case "motion_changey": return move(s.x, s.y + number("DY"));
      case "motion_sety": return move(s.x, number("Y"));
      case "motion_bounce": return this.bounce(s);
      case "motion_rotationstyle": s.rotationStyle = n.fields.STYLE as RotationStyle; return;

      case "looks_say": { const v = val("TEXT"); s.bubble = v === "" ? null : show(v); return; }
      case "looks_sayfor": {
        const v = val("TEXT"), secs = number("SECS");
        const mine = v === "" ? null : show(v);
        s.bubble = mine;
        yield* this.pause(secs);
        if (s.bubble === mine) s.bubble = null;
        return;
      }
      case "looks_costume": if (this.masks.has(String(n.fields.COSTUME))) s.costumeId = String(n.fields.COSTUME); return;
      case "looks_nextcostume": s.costumeId = s.costumeIds[(s.costumeIds.indexOf(s.costumeId) + 1) % s.costumeIds.length]!; return;
      case "looks_changesize": this.resize(s, s.size + number("DELTA")); return;
      case "looks_setsize": this.resize(s, number("SIZE")); return;
      case "looks_show": s.visible = true; return;
      case "looks_hide": s.visible = false; return;

      case "control_wait": return yield* this.pause(number("SECS"));
      case "control_repeat":
        for (let i = Math.round(number("TIMES")); i > 0 && still(); i--) { yield* this.inside(t, id, "DO"); yield; }
        return;
      case "control_forever":
        while (still()) { yield* this.inside(t, id, "DO"); yield; }
        return;
      case "control_repeatuntil":
        while (still() && !toBool(val("COND"))) { yield* this.inside(t, id, "DO"); yield; }
        return;
      case "control_waituntil":
        while (still() && !toBool(val("COND"))) yield;
        return;
      case "control_if": if (toBool(val("COND"))) yield* this.inside(t, id, "DO"); return;
      case "control_ifelse": return yield* this.inside(t, id, toBool(val("COND")) ? "DO" : "ELSE");
      case "control_stop":
        if (n.fields.WHAT === "all") this.stopAll(); else t.dead = true;
        yield; // never resumed
        return;

      case "data_set": { const v = this.variables.get(this.varId(n)); if (v) v.value = val("VALUE"); return; }
      case "data_change": { const v = this.variables.get(this.varId(n)); if (v) v.value = toNumber(v.value) + number("VALUE"); return; }
      case "data_show": { const v = this.variables.get(this.varId(n)); if (v) v.shown = true; return; }
      case "data_hide": { const v = this.variables.get(this.varId(n)); if (v) v.shown = false; return; }
      default: return; // a loose reporter: nothing to do
    }
  }

  private varId(n: Node): string { return String((n.fields.VAR as { id?: string } | undefined)?.id ?? ""); }

  private resize(s: VmSprite, size: number): void {
    s.size = Math.min(MAX_SIZE, Math.max(MIN_SIZE, size));
    this.place(s, s.x, s.y);
  }
  private target(s: VmSprite, what: unknown): { x: number; y: number } | null {
    if (what === MENU.mouse) return this.mouse;
    if (what === MENU.random) return { x: Math.round((this.random() - 0.5) * STAGE_W), y: Math.round((this.random() - 0.5) * STAGE_H) };
    return this.sprites.find((q) => q.id === what && q !== s) ?? null;
  }
  private bounce(s: VmSprite): void {
    const b = this.boundsOf(s);
    const room = { left: b.left + STAGE_W / 2, right: STAGE_W / 2 - b.right, bottom: b.bottom + STAGE_H / 2, top: STAGE_H / 2 - b.top };
    const [edge, least] = (Object.entries(room) as [keyof typeof room, number][]).reduce((m, q) => (q[1] < m[1] ? q : m));
    if (least > 0) return;
    const a = ((90 - s.direction) * Math.PI) / 180;
    let dx = Math.cos(a), dy = Math.sin(a);
    if (edge === "left") dx = Math.max(0.2, Math.abs(dx));
    if (edge === "right") dx = -Math.max(0.2, Math.abs(dx));
    if (edge === "bottom") dy = Math.max(0.2, Math.abs(dy));
    if (edge === "top") dy = -Math.max(0.2, Math.abs(dy));
    s.direction = wrapDirection(90 - (Math.atan2(dy, dx) * 180) / Math.PI);
    // turned: put it back inside
    const c = this.boundsOf(s);
    let { x, y } = s;
    if (c.left < -STAGE_W / 2) x += -STAGE_W / 2 - c.left; else if (c.right > STAGE_W / 2) x += STAGE_W / 2 - c.right;
    if (c.bottom < -STAGE_H / 2) y += -STAGE_H / 2 - c.bottom; else if (c.top > STAGE_H / 2) y += STAGE_H / 2 - c.top;
    this.place(s, x, y);
  }

  // ---- reporters -------------------------------------------------------------------------------------

  private input(t: Thread, id: string, name: string): Value {
    const program = t.program();
    const child = program?.nodes.get(id)?.inputs[name];
    return program && child ? this.value(t.sprite, program, child) : "";
  }

  private value(s: VmSprite, program: Program, id: string): Value {
    const n = program.nodes.get(id);
    if (!n) return "";
    const val = (name: string): Value => { const c = n.inputs[name]; return c ? this.value(s, program, c) : ""; };
    const number = (name: string): number => toNumber(val(name));
    switch (n.type) {
      case "la_number": return toNumber(n.fields.NUM as Value);
      case "la_text": return String(n.fields.TEXT ?? "");
      case "motion_x": return s.x;
      case "motion_y": return s.y;
      case "motion_direction": return s.direction;
      case "looks_size": return s.size;
      case "looks_costumenumber": return s.costumeIds.indexOf(s.costumeId) + 1;
      case "sensing_touching": return this.touching(s, n.fields.TARGET);
      case "sensing_key": return n.fields.KEY === MENU.any ? this.held.size > 0 : this.held.has(String(n.fields.KEY));
      case "sensing_mousedown": return this.mouse.down;
      case "sensing_mousex": return this.mouse.x;
      case "sensing_mousey": return this.mouse.y;
      case "op_add": return number("A") + number("B");
      case "op_subtract": return number("A") - number("B");
      case "op_multiply": return number("A") * number("B");
      case "op_divide": return number("A") / number("B");
      case "op_mod": { const a = number("A"), b = number("B"); const r = a % b; return r !== 0 && r < 0 !== b < 0 ? r + b : r; }
      case "op_round": return Math.round(number("A"));
      case "op_random": {
        const va = val("A"), vb = val("B"), a = toNumber(va), b = toNumber(vb), lo = Math.min(a, b), hi = Math.max(a, b);
        const fraction = (v: Value): boolean => String(v).includes(".");
        return fraction(va) || fraction(vb) ? lo + this.random() * (hi - lo) : lo + Math.floor(this.random() * (hi - lo + 1));
      }
      case "op_gt": return compare(val("A"), val("B")) > 0;
      case "op_lt": return compare(val("A"), val("B")) < 0;
      case "op_equals": return compare(val("A"), val("B")) === 0;
      case "op_and": return toBool(val("A")) && toBool(val("B"));
      case "op_or": return toBool(val("A")) || toBool(val("B"));
      case "op_not": return !toBool(val("A"));
      case "op_join": return String(val("A")) + String(val("B"));
      case "data_get": return this.variables.get(this.varId(n))?.value ?? 0;
      default: return "";
    }
  }
  private touching(s: VmSprite, what: unknown): boolean {
    if (!s.visible && what !== MENU.edge) return false;
    if (what === MENU.edge) return touchesEdge(this.boundsOf(s));
    if (what === MENU.mouse) return hit(s, this.mask(s), this.mouse.x, this.mouse.y);
    const o = this.sprites.find((q) => q.id === what);
    return !!o && o !== s && o.visible && overlaps(s, this.mask(s), o, this.mask(o));
  }
}
