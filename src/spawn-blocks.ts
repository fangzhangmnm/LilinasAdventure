// Spawn arguments are declared by each on-stage hat. Its tiles give read-only locals in the stack below.
// A filled socket whose parameter was removed stays visible so its contents can be taken out or recovered on undo.
// Claude Code · 2026-12-28. Hat parameters by GPT-6 (minor version and variant unknown) · Codex · 2027-01-01.
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { type Giver, type Dummy, DummyField } from "./dummies.ts";
import { Sign } from "./made-tables.ts";
import { NameField } from "./subs-blocks.ts";
import { TileDrag } from "./sum-blocks.ts";
import { type Source, drawOutputs, giveOutputs } from "./output-blocks.ts";
import { type Outs, SPAWNS } from "./outputs.ts";
import { type Slot, lay, quietly } from "./procedure-blocks.ts";
import { ARG, type Param } from "./procedures.ts";
import { messageLocal, SENDS, BIRTH_NAME, BIRTH_VALUE, ON_STAGE, type BlockState, GIVE, givenBy, isSpawn, walkBlocks } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

/** Filled in by the app. */
export const births = {
  canDeclare: (): boolean => false,
  isSelf: (_target: string): boolean => false,
  of: (_target: string): { id: string; name: string }[] => [],
};

type Hat = Blockly.BlockSvg & Giver & { birth: string[]; called: Map<string, string> };
const hats = (ws: Blockly.Workspace) => (ws.getBlocksByType(ON_STAGE, false) as Hat[]).filter((b) => !b.isInsertionMarker());
const names = (ws: Blockly.Workspace) => hats(ws).flatMap((b) => (b.dummies?.() ?? []).map(({ id, name }) => ({ id, name })));
function drawHat(b: Hat): void {
  const row = "PARAMS";
  if (b.getInput(row)) {
    for (const f of b.getInput(row)!.fieldRow) if (f.name) b.called.set(f.name, f.getText());
    b.removeInput(row);
  }
  if (!births.canDeclare() && !b.birth.length) return;
  const line = b.appendDummyInput(row);
  for (const id of b.birth) {
    const key = BIRTH_NAME + id;
    line.appendField(new NameField(b.called.get(key) ?? "a") as Blockly.Field, key);
  }
  line.appendField(new Sign("＋", T.birthMore, () => true, () => {
    const used = new Set(names(b.workspace).map(({ name }) => name)), id = crypto.randomUUID();
    let n = 0;
    while (used.has(label(n))) n++;
    b.called.set(BIRTH_NAME + id, label(n));
    changeHat(b, [...b.birth, id]);
  }));
  if (b.birth.length) line.appendField(new Sign("−", T.birthLess, () => true, () => changeHat(b, b.birth.slice(0, -1))));
}
const label = (n: number) => n < 26 ? String.fromCharCode(97 + n) : "a" + (n - 24);

function changeHat(b: Hat, ids: string[]): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    const state = () => JSON.stringify(b.saveExtraState!(true) ?? {});
    const before = state();
    b.birth = ids;
    quietly(() => drawHat(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, state()));
  });
}

type Spawn = Source & {
  reshape?: () => void;
  lastTarget?: string;
  typed?: Map<string, Blockly.serialization.blocks.State>;
  /** Parameters whose sockets have to be there whatever the menu says: something was in them when the block was loaded. */
  more?: string[];
  /** What the sockets were last made for. */
  laid?: string;
};
const BIRTH_END = "BIRTH_END";
const spawns = (ws: Blockly.Workspace): Spawn[] => SPAWNS.flatMap((t) => ws.getBlocksByType(t, false) as Spawn[]);

function reshape(this: Spawn): void {
  const target = String(this.getFieldValue("TARGET")), own = params(this, target), lost = (this.more ?? []).filter((id) => !own.some((v) => v.id === id));
  const all = [...own, ...lost.map((id) => ({ id, name: "?" }))], now = JSON.stringify(all);
  this.lastTarget = target;
  if (now === this.laid) return;
  this.laid = now;
  quietly(() => lay(this, all.map((v): Slot => ({ name: GIVE + v.id, label: v.name, blank: { type: BIRTH_VALUE, fields: { TEXT: "" } } })), (name) => name.startsWith(GIVE), BIRTH_END));
}

/** The current workspace can be a change ahead of the project being saved. */
const params = (b: Blockly.Block, target: string) => births.isSelf(target) && !b.isInFlyout ? names(b.workspace) : births.of(target);
function filled(b: Spawn): string[] {
  return b.inputList.filter((i) => {
    const child = i.name.startsWith(GIVE) ? i.connection?.targetBlock() : null;
    return child && !(child.isShadow() && child.type === BIRTH_VALUE && !child.getFieldValue("TEXT"));
  }).map((i) => i.name.slice(GIVE.length));
}

export function syncSpawns(ws: Blockly.Workspace): void {
  for (const b of ws.getBlocksByType(MESSAGE_HAT,false) as Receiver[]) if (!b.isInsertionMarker()) drawReceiver(b);
  for (const type of SENDS) for (const b of ws.getBlocksByType(type,false) as Spawn[]) if (!b.isInsertionMarker()) drawSender(b);
  for (const b of spawns(ws)) {
    const target = String(b.getFieldValue("TARGET")), own = new Set(params(b, target).map((v) => v.id));
    const lost = (b.lastTarget === target ? filled(b) : b.more ?? []).filter((id) => !own.has(id));
    if (lost.length) b.more = lost; else delete b.more;
    b.reshape?.();
    b.getSvgRoot().classList.toggle("la-lost", !!b.more);
  }
}

/** Someone else is about to be picked in the menu: blocks in sockets that one does not have are put down next to it. */
export function changeTarget(b: Blockly.Block | null, to: string, change: () => void): void {
  if (!b || !isSpawn(b.type) || b.isInFlyout) { change(); return; }
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    setAside(b as Spawn, new Set(["X", "Y", ...[...params(b, to).map((v) => v.id), ...((b as Spawn).more ?? [])].map((id) => GIVE + id)]));
    change();
  } finally { if (!group) Blockly.Events.setGroup(false); }
}

/** Blocks about to be put on a workspace. Each says which sockets it has something in, for Blockly refuses one that is not there; empty ones come by themselves. */
export function readySpawns<B extends BlockState>(blocks: B[]): B[] {
  const copy = structuredClone(blocks);
  for (const b of walkBlocks(copy)) if (SENDS.includes(b.type)) {
    const more = Object.keys(b.inputs ?? {}).filter(k=>k.startsWith(ARG)).map(k=>k.slice(ARG.length));
    if (more.length) b.extraState = { ...b.extraState as object, more };
  } else if (isSpawn(b.type)) {
    const more = givenBy(b), { more: _, ...kept } = (b.extraState ?? {}) as { more?: string[] };
    for (const name of Object.keys(b.inputs ?? {})) if (name.startsWith(GIVE) && !more.includes(name.slice(GIVE.length))) delete b.inputs![name];
    b.extraState = { ...kept, ...(more.length ? { more } : {}) };
    if (!Object.keys(b.extraState as object).length) delete b.extraState;
  }
  return copy;
}

/** An unfilled slot gives 0. */
class BirthField extends Blockly.FieldTextInput {
  static override fromJson(options: object): BirthField { return new BirthField((options as { text: string }).text); }
  protected override getDisplayText_(): string { return this.getValue() ? super.getDisplayText_() : "0"; }
  protected override render_(): void {
    super.render_();
    this.fieldGroup_?.classList.toggle("la-unset", !this.getValue());
  }
}

/** The message owns the signature. A sender saves only the ids of occupied inputs for undo and paste. */
export const messageArgs = {
  of: (_id: string): readonly Param[] => [],
  edit: (_id: string): void => {},
};
const MESSAGE_HAT = "event_received";
type Receiver = Source & { laid?: string };
function drawReceiver(b: Receiver): void {
  const id = String(b.getFieldValue("MESSAGE")), params = messageArgs.of(id), now = JSON.stringify([id,params]);
  if (b.laid === now) return;
  b.laid = now;
  quietly(() => {
    if (b.getInput("PARAMS")) b.removeInput("PARAMS");
    const line = b.appendDummyInput("PARAMS"), pieces: Dummy[] = [];
    for (const q of params) {
      const tile = new DummyField(q.name, b.getColour());
      line.appendField(tile);
      pieces.push({id:messageLocal(q.param), name:q.name, tile, within:null, style:"message_dummy", ...(q.kind==="value"?{}:{holds:q.kind})});
    }
    b.dummies = () => pieces;
    line.appendField(new Sign("＋", T.editMessage, () => true, () => { if (!b.isInFlyout) messageArgs.edit(id); }));
  });
}
const sentArgs = (b: Spawn) => b.inputList.filter(i=>i.name.startsWith(ARG) && i.connection?.targetBlock()).map(i=>i.name.slice(ARG.length));
function drawSender(b: Spawn): void {
  const child = b.getInputTargetBlock("MESSAGE"), shadow = b.getInput("MESSAGE")?.connection?.getShadowState();
  const id = String(child?.type==="la_message" ? child.getFieldValue("MESSAGE") : shadow?.fields?.MESSAGE);
  const params = messageArgs.of(id), lost = [...new Set([...(b.more ?? []), ...sentArgs(b)])].filter(k=>!params.some(q=>q.param===k));
  const now = JSON.stringify([params,lost]);
  if (b.laid === now) return;
  b.laid = now;
  delete b.more;
  const slots: Slot[] = params.map(q=>({name:ARG+q.param,label:q.name,param:q}));
  for (const k of lost) slots.push({name:ARG+k,label:"?"});
  quietly(()=>lay(b,slots,name=>name.startsWith(ARG),BIRTH_END));
  b.getSvgRoot().classList.toggle("la-lost",!!lost.length);
}

function registerMessages(): void {
  Blockly.Extensions.registerMutator("la_messagehat", { saveExtraState() { return null; }, loadExtraState() {} }, function(this:Receiver) {
    this.setDragStrategy(new TileDrag(this));
    drawReceiver(this);
  });
  Blockly.Extensions.registerMutator("la_send", {
    saveExtraState(this: Spawn, full?:boolean) {
      const more = sentArgs(this);
      return full && more.length ? {more} : null;
    },
    loadExtraState(this: Spawn, s:{more?:string[]}) {
      this.more = s.more ?? [];
      drawSender(this);
    },
  }, function(this: Spawn) {
    this.appendEndRowInput(BIRTH_END);
    drawSender(this);
  });
}

export function registerSpawnBlocks(): void {
  registerMessages();
  Blockly.Extensions.registerMutator("la_onstage", {
    saveExtraState(this: Hat) { return this.birth.length ? { birth: [...this.birth] } : null; },
    loadExtraState(this: Hat, state: { birth?: string[] }) {
      this.birth = [...state.birth ?? []];
      quietly(() => drawHat(this));
    },
  }, function (this: Hat) {
    this.birth = [];
    this.called = new Map();
    this.dummies = () => this.birth.map((id) => ({ id, name: String(this.getFieldValue(BIRTH_NAME + id)),
      tile: this.getField(BIRTH_NAME + id) as unknown as NameField, within: null, style: this.getStyleName().replace(/_(hat|block)$/, "_dummy") }));
    this.setDragStrategy(new TileDrag(this));
    quietly(() => drawHat(this));
  });
  Blockly.fieldRegistry.register("la_birth", BirthField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.registerMutator("la_spawn", {
    // Only undo and copying need a list of sockets: readySpawns derives it from the file.
    saveExtraState(this: Spawn, full?: boolean) {
      const saved = this.outs ? { outs: { ...this.outs } } : null;
      if (!full) return saved;
      const more = [...new Set([...filled(this), ...(this.more ?? [])])];
      return more.length ? { ...saved, more } : saved;
    },
    loadExtraState(this: Spawn, s: { more?: string[]; outs?: Outs }) {
      if (s.outs) this.outs = { ...s.outs };
      if (s.more) this.more = [...s.more]; else delete this.more;
      this.reshape?.();
    },
  }, function (this: Spawn) {
    this.appendEndRowInput(BIRTH_END);
    drawOutputs(this);
    giveOutputs(this);
    this.reshape = reshape;
    this.reshape();
  });
}
