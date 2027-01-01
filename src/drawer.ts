// The keywords of a block (keywords.ts) and its outputs that are not asked for every day (`aside` in outputs.ts): while the block is chosen they are seen in a drawer beside it, else not at all. It is only how the block is shown.
// They are sockets and tiles of the block as all others: something can be dropped in there and taken out, a copy has them, the undo list knows them. Nothing else moves for the drawer, and the block is as large as it is without.
// It stays open while something is being fetched for it: from the palette, from elsewhere on the ground. It closes when another block is chosen or the ground is pressed.
//   layDrawer, for block-look.ts: what is in it, where. hostOf, for whoever asks what a value lies in: what lies in a drawer lies in nothing. openDrawers, one for the scripts.
// On the block a keyword that is not as by default leaves a letter: MarkField, where its definition says so. created 2027-01-01 by Claude Code
import * as Blockly from "blockly/core";
import { KEYWORD_LETTERS } from "./formula-rules.ts";
import { PICK, isKey, keywordOf, keywordsOf, usual, wordFor } from "./keywords.ts";
import { T } from "./strings.ts";

const { Field, InlineInput } = Blockly.blockRendering;
type Placed = Blockly.blockRendering.Field | Blockly.blockRendering.InlineInput;

/** A call of a custom block: which of its sockets are for parameters that have a default (procedure-blocks.ts). */
export type HasAsides = Blockly.Block & { asides?: ReadonlySet<string> };
/** The input whose tiles are in the drawer, and the one with the menu of what a round of a loop takes (pace-blocks.ts). */
export const ASIDE = "ASIDE", PACE_ASIDE = "PACE_ASIDE";
export const isAside = (i: Blockly.Input): boolean => i.name === ASIDE || i.name === PACE_ASIDE || !!(i.getSourceBlock() as HasAsides).asides?.has(i.name) || !!keywordOf(i.getSourceBlock().type, i.name);
/** Whether a value lies in the drawer of another block. */
const inDrawer = (b: Blockly.Block): boolean => { const i = b.outputConnection?.targetConnection?.getParentInput(); return !!i && isAside(i); };
/** The block that a value lies in, as it is seen. */
export const hostOf = (b: Blockly.Block): Blockly.Block | null => (inDrawer(b) ? null : b.outputConnection?.targetBlock() ?? null);

// ---- what is left of it on the block ----------------------------------------
/** The letter of a keyword. Nothing while it is as by default; three dots for a choice that a block makes. */
function letterOf(b: Blockly.Block, name: string): string {
  const k = keywordOf(b.type, name), held = b.getInput(name)?.connection?.targetBlock();
  if (!k || !held) return "";
  const word = wordFor(name, k);
  if ("picks" in k) { const now = isKey(held.type) ? String(held.getFieldValue(PICK)) : null; return now === k.picks[0] ? "" : now === null ? "…" : KEYWORD_LETTERS[word]![now]!; }
  return "number" in k && held.type === "la_number" && Number(held.getFieldValue("NUM")) === k.number ? "" : KEYWORD_LETTERS[word]!.set!;
}
/** Words that go by what is in the block. With none it is not there. */
export class SaidField extends Blockly.FieldLabel {
  private readonly say: (b: Blockly.Block, name: string) => string;
  constructor(say: (b: Blockly.Block, name: string) => string) { super(""); this.say = say; }
  override isSerializable(): boolean { return false; }
  get said(): string { const b = this.getSourceBlock(); return b ? this.say(b, this.name ?? "") : ""; }
  /** Asked when the block is laid out (block-look.ts). */
  override isVisible(): boolean {
    const { said } = this, root = this.getSvgRoot(), yes = super.isVisible() && said !== "";
    if (yes && this.value_ !== said) { this.value_ = said; this.isDirty_ = true; }
    if (root) root.style.display = yes ? "block" : "none";
    return yes;
  }
}
export class MarkField extends SaidField {
  static override fromJson(): MarkField { return new MarkField(letterOf); }
  override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-keymark"); }
  get letter(): string { return this.said; }
}

// ---- how it looks ----------------------------------------------------------
const opened = new Map<Blockly.BlockSvg, { x: number; y: number; w: number; h: number }>();
/** Between its edge and what is in it, between two lines of it, between a word and its socket, from the block. */
const PAD = 10, LINE = 6, GAP = 8, AWAY = 8;
/** What is in the drawer of this block, each thing where it belongs, and how large the whole is; null while it is closed. */
export function layDrawer(b: Blockly.BlockSvg, c: Blockly.blockRendering.ConstantProvider): { parts: Placed[]; x: number; y: number; w: number; h: number } | null {
  const at = opened.get(b);
  if (!at) return null;
  const lines = b.inputList.filter((i) => isAside(i) && i.isVisible()).map((i) => ({ words: i.fieldRow.map((f) => new Field(c, f, i)), socket: i.connection ? new InlineInput(c, i) : null }));
  const column = Math.max(0, ...lines.flatMap(({ words, socket }) => (socket ? [words.reduce((w, f) => w + f.width, 0) + GAP] : [])));
  let y = at.y + PAD, right = 0;
  const parts: Placed[] = [];
  for (const { words, socket } of lines) {
    for (const { field } of words) field.getSvgRoot()?.classList.add("la-aside");
    const high = Math.max(...[...words, ...(socket ? [socket] : [])].map((q) => q.height)), put = (q: Placed, x: number): void => { q.xPos = at.x + PAD + x; q.centerline = y + high / 2; parts.push(q); right = Math.max(right, x + q.width); };
    let x = 0;
    for (const f of words) { put(f, x); x += f.width + GAP; }
    if (socket) put(socket, column);
    y += high + LINE;
  }
  at.w = right + 2 * PAD; at.h = y - LINE + PAD - at.y;
  return { parts, x: at.x, y: at.y, w: at.w, h: at.h };
}

// ---- when it is open ---------------------------------------------------------
type Rect = { l: number; t: number; r: number; b: number };
const rectOf = (b: Blockly.BlockSvg): Rect => { const { x, y } = b.getRelativeToSurfaceXY(); return { l: x, t: y, r: x + b.width, b: y + b.height }; };
const common = (p: Rect, q: Rect): number => Math.max(0, Math.min(p.r, q.r) - Math.max(p.l, q.l)) * Math.max(0, Math.min(p.b, q.b) - Math.max(p.t, q.t));
/** To the right of what the block is in, where no menu of it opens, or under it, over it, to the left: the first of them where it is seen and covers least. */
function place(b: Blockly.BlockSvg): boolean {
  const at = opened.get(b)!, own = rectOf(b), ws = b.workspace;
  let root: Blockly.BlockSvg = b;
  for (let q; (q = hostOf(root) as Blockly.BlockSvg | null); ) root = q;
  const all = rectOf(root), view = ws.getMetricsManager().getViewMetrics(true), seen: Rect = { l: view.left, t: view.top, r: view.left + view.width, b: view.top + view.height };
  const others = (ws.getAllBlocks(false) as Blockly.BlockSvg[]).filter((q) => !q.outputConnection?.isConnected() && !q.isInsertionMarker()).map(rectOf);
  for (const [q, o] of opened) if (q !== b) { const { l, t } = rectOf(q); others.push({ l: l + o.x, t: t + o.y, r: l + o.x + o.w, b: t + o.y + o.h }); }
  const cost = ([x, y]: readonly [number, number]): number => { const r = { l: x, t: y, r: x + at.w, b: y + at.h }; return others.reduce((n, q) => n + common(r, q), 0) + 2 * (at.w * at.h - common(r, seen)); };
  const spots = ([[all.r + AWAY, own.t], [own.l, all.b + AWAY], [own.l, all.t - AWAY - at.h], [all.l - AWAY - at.w, own.t]] as const), costs = spots.map(cost), [x, y] = spots[costs.indexOf(Math.min(...costs))]!;
  if (Math.abs(at.x - (x - own.l)) < 0.5 && Math.abs(at.y - (y - own.t)) < 0.5) return false;
  at.x = x - own.l; at.y = y - own.t;
  return true;
}
function draw(b: Blockly.BlockSvg): void { b.markDirty(); void b.queueRender(); }
function turn(b: Blockly.BlockSvg, yes: boolean): void {
  if (yes) opened.set(b, { x: 0, y: 0, w: 0, h: 0 }); else opened.delete(b);
  if (b.isDeadOrDying()) return;
  for (const i of b.inputList) if (isAside(i) && i.isVisible() !== yes) for (const inside of i.setVisible(yes)) for (const d of inside.getDescendants(false) as Blockly.BlockSvg[]) draw(d); // what was changed while it was not drawn has been measured as nothing
  draw(b);
}
const hasDrawer = (b: Blockly.Block): boolean => b.inputList.some(isAside);
/** Those of the chosen one, or of the one that it is a number in, and of all that it lies in the drawers of. */
function wanted(chosen: Blockly.BlockSvg): Set<Blockly.BlockSvg> {
  const all = new Set<Blockly.BlockSvg>();
  for (let b: Blockly.BlockSvg | null = chosen; b; b = b.getParent()) { if (hasDrawer(b)) { all.add(b); break; } if (b.type !== "la_number" && !b.isShadow()) break; }
  for (let b: Blockly.BlockSvg | null = chosen; b; b = b.getParent()) if (inDrawer(b)) all.add(b.getParent()!);
  return all;
}
/** `busy`: something is in the hand. `changed`: one was opened or closed, or is somewhere else. */
export function openDrawers(ws: Blockly.WorkspaceSvg, busy: () => boolean, changed: () => void): void {
  let ground = false, asked = false;
  function show(): void {
    for (const b of opened.keys()) if (b.isDeadOrDying()) opened.delete(b);
    if (ws.isDragging() || busy()) return;
    const chosen = Blockly.getSelected(), ours = chosen instanceof Blockly.BlockSvg && chosen.workspace === ws && !chosen.isDeadOrDying();
    if (!ours && !ground) return;
    ground = false;
    const want = ours ? wanted(chosen) : new Set<Blockly.BlockSvg>(), before = opened.size;
    let other = false;
    for (const b of [...opened.keys()]) if (!want.has(b)) { turn(b, false); other = true; }
    for (const b of want) if (!opened.has(b)) { turn(b, true); other = true; }
    if (!before && !opened.size) return;
    Blockly.renderManagement.triggerQueuedRenders(ws); // only then it is known how large they are
    let moved = false;
    for (const b of opened.keys()) if (place(b)) { draw(b); moved = true; }
    if (moved) Blockly.renderManagement.triggerQueuedRenders(ws);
    if (other || moved) changed();
  }
  const later = (): void => { if (asked) return; asked = true; void Blockly.renderManagement.finishQueuedRenders().then(() => requestAnimationFrame(() => { asked = false; show(); })); };
  ws.addChangeListener((e) => {
    if (e.type === Blockly.Events.CLICK && (e as Blockly.Events.Click).targetType === "workspace") ground = true;
    // what is in a drawer was changed: the letter on the block may be another
    if (e instanceof Blockly.Events.BlockBase && !e.isUiEvent) {
      const { oldParentId } = e as Blockly.Events.BlockMove, b = ws.getBlockById(e.blockId ?? ""), host = b && inDrawer(b) ? b.getParent() : null;
      for (const q of [host, oldParentId ? ws.getBlockById(oldParentId) : null]) if (q && hasDrawer(q)) draw(q);
    }
    if (e.type !== Blockly.Events.VIEWPORT_CHANGE) later();
  });
}

/** An input that was just made: seen if the drawer is open. */
export const putAside = (i: Blockly.Input): void => { i.setVisible(opened.has(i.getSourceBlock() as Blockly.BlockSvg)); };
/** What is in it is not seen until it is opened, and nothing is dropped into it. */
export function keepShut(b: Blockly.BlockSvg): void {
  for (const i of b.inputList) if (isAside(i)) i.setVisible(false);
  const { setConnectionTracking } = b;
  b.setConnectionTracking = (yes) => { setConnectionTracking.call(b, yes); if (yes) for (const i of b.inputList) if (isAside(i) && !i.isVisible()) (i.connection as Blockly.RenderedConnection | null)?.stopTrackingAll(); };
}
/** `quietly`: without a step in the undo list; given, because where that is from needs this file. */
export function registerKeywords(quietly: (run: () => void) => void): void {
  Blockly.fieldRegistry.register("la_keymark", MarkField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.register("la_keywords", function (this: Blockly.Block) {
    quietly(() => {
      for (const [name, k] of keywordsOf(this.type)) {
        const i = this.appendValueInput(name).appendField(T.keywords[wordFor(name, k)]!), state = usual(name, k);
        if (state) i.connection!.setShadowState(state as Blockly.serialization.blocks.State);
      }
      keepShut(this as Blockly.BlockSvg);
    });
  });
}
