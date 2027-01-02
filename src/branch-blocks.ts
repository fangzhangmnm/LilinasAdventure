// "If", "switch" and what the player can pick: a block with a mouth for each branch, which come and go. Every branch has a line: what it is for, what decides it, one sign, and what is done, under the line or to
// the right of it. The sign on the first line adds one; those on the others take their own line away. So there is one sign on each line, always in the same column
// (letLineUp in block-lines.ts), and the plus stays where it is. There may be an "else", always the last. What is in a branch that is taken away is put down next to the
// block, and one undo brings it back.
// A branch has an id and not a number, so that none of the others becomes another one when it goes.
// Saved in extraState: see project.ts. created 2026-12-29 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { actors } from "./values.ts";
import { DummyField, type Marked } from "./dummies.ts";
import { TileDrag } from "./sum-blocks.ts";
import { Control } from "./controls.ts";
import { type Outs, CHOOSE } from "./outputs.ts";
import { type Source, drawOutputs, giveOutputs } from "./output-blocks.ts";
import { quietly } from "./procedure-blocks.ts";
import { type Branches, CASE, CASE_DO, ELSE, IF, IF_ITEM, IF_KEY, IF_POSITION, IF_ROLE, isBinding, SWITCH, headOf } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

/** `head`: the inputs that are always there. `again`: the words of one more branch. `typed`: its socket can be typed into; without that it takes a condition. */
/** `outputs`: it has a row of them, under everything (output-blocks.ts), and no "else". */
interface Kind { again: string; choice: string; typed: boolean; outputs?: true }
const KINDS: Readonly<Record<string, Kind>> = {
  [IF_KEY]: { again: "", choice: "", typed: false },
  control_iftouch: { again:"", choice:"", typed:false },
  [IF_ROLE]: { again: "", choice: "", typed: false },
  [IF_POSITION]: { again: "", choice: "", typed: false },
  [IF_ITEM]: { again: "", choice: "", typed: false },
  [IF]: { again: T.elseIf, choice: T.elseIf, typed: false },
  [SWITCH]: { again: T.switchCase, choice: T.addCase, typed: true },
  [CHOOSE]: { again: T.picked, choice: "", typed: true, outputs: true },
};
type Lookup = Branching & { index?: string };
type Branching = Source & {
  shape: Branches;
  /** What was typed into branches that went away, in case that is undone. */
  typed: Map<string, Blockly.serialization.blocks.State>;
};
/** Ends of lines, with nothing but words and a sign on them: written afresh every time. */
const HEAD = "HEAD", THEN = "THEN_", OTHERWISE = "OTHERWISE";
const casesOf = (s: Branches): readonly string[] => s.cases ?? [];
const socketsOf = (b: Branching, s: Branches): Set<string> => new Set([...headOf(b.type), ...casesOf(s).flatMap((id) => [CASE + id, CASE_DO + id]), ...(s.default ? [ELSE] : [])]);
const typedIn = (text: string): Blockly.serialization.blocks.State => ({ type: "la_text", fields: { TEXT: text } });
const written = (b: Branching): string => JSON.stringify(b.saveExtraState!(true) ?? null).replace(/^null$/, "");

function draw(b: Branching): void {
  const { shape } = b, { again, typed, outputs } = KINDS[b.type]!, want = socketsOf(b, shape);
  for (const i of [...b.inputList]) {
    if (want.has(i.name) || i.name === "FOUND") continue;
    const shadow = i.connection?.getShadowState(true);
    if (shadow) b.typed.set(i.name, shadow);
    b.removeInput(i.name);
  }
  const mouth = (name: string): void => { if (!b.getInput(name)) b.appendStatementInput(name); b.moveInputBefore(name, null); };
  const minus = (without: () => Branches): Control => new Control("sign", "−", () => change(b, without()));
  const head = b.appendEndRowInput(HEAD);
  if (!isBinding(b.type) || !shape.default) head.appendField(new Control("sign", "＋", (_, f) => grow(b, f)));
  if (want.has("DO")) mouth("DO");
  for (const id of casesOf(shape)) {
    if (!b.getInput(CASE + id)) {
      const socket = b.appendValueInput(CASE + id).appendField(again);
      if (typed) socket.connection!.setShadowState(b.typed.get(CASE + id) ?? typedIn("")); else socket.setCheck("Boolean");
    }
    b.moveInputBefore(CASE + id, null);
    b.appendDummyInput(THEN + id).appendField(minus(() => ({ ...b.shape, cases: casesOf(b.shape).filter((q) => q !== id) })));
    mouth(CASE_DO + id);
  }
  if (outputs) drawOutputs(b);
  if (!want.has(ELSE)) return;
  const line = b.appendDummyInput(OTHERWISE).appendField(isBinding(b.type) && b.type !== IF_ROLE && b.type !== "control_iftouch" ? T.itemMissing : T.otherwise);
  line.appendField(minus(() => ({ cases: [...casesOf(b.shape)] })));
  mouth(ELSE);
}

function change(b: Branching, to: Branches): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    setAside(b, socketsOf(b, to));
    const before = written(b);
    b.shape = to;
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
  });
}
/** The plus: one more branch; while there is no "else", it asks which of the two. */
function grow(b: Branching, at: Blockly.Field): void {
  if (isBinding(b.type)) return change(b, { default: true });
  const more = (): void => change(b, { ...b.shape, cases: [...casesOf(b.shape), crypto.randomUUID()] });
  if (b.shape.default || KINDS[b.type]!.outputs) { more(); return; }
  const menu = new Blockly.Menu(), pop = Blockly.DropDownDiv;
  menu.setRole(Blockly.utils.aria.Role.MENU);
  for (const [label, run] of [[KINDS[b.type]!.choice, more], [T.otherwise, () => change(b, { ...b.shape, default: true })]] as const) {
    const item = new Blockly.MenuItem(label);
    item.setRole(Blockly.utils.aria.Role.MENUITEM);
    item.onAction(() => { pop.hideWithoutAnimation(); run(); }, item);
    menu.addChild(item);
  }
  pop.clearContent();
  menu.render(pop.getContentDiv());
  pop.setColour(b.getColour(), b.getColourTertiary());
  pop.showPositionedByField(at, () => menu.dispose());
}

const saved = ({ shape }: Branching): Branches => ({ ...(casesOf(shape).length ? { cases: [...casesOf(shape)] } : {}), ...(shape.default ? { default: true } : {}) });
function load(b: Branching, s: Branches): void {
  b.shape = { cases: [...s.cases ?? []], ...(s.default ? { default: true } : {}) };
  quietly(() => draw(b));
}
function begin(b: Branching): void {
  b.typed = new Map();
  b.shape = {};
  quietly(() => draw(b));
}
export function registerBranchBlocks(): void {
  Blockly.Extensions.registerMutator("la_branches", {
    saveExtraState(this: Branching): Branches | null { const s = saved(this); return Object.keys(s).length ? s : null; },
    loadExtraState(this: Branching, s: Branches) { load(this, s); },
  }, function (this: Branching) { begin(this); });
  // The tile stays in the head when the optional branch opens or closes.
  Blockly.Extensions.registerMutator("la_lookup", {
    saveExtraState(this: Lookup) { return this.index ? { ...saved(this), index: this.index } : null; },
    loadExtraState(this: Lookup, s: Branches & { index: string }) { this.index = s.index; load(this, s); },
  }, function (this: Lookup) {
    if (!this.isInFlyout) this.index = crypto.randomUUID();
    const role = this.type === IF_ROLE;
    const name = this.type === "control_iftouch" ? T.contactActor : this.type === IF_POSITION ? T.foundPosition : T.thisItem;
    const tile = role ? this.getField("TARGET")! as Blockly.Field & Marked : new DummyField(name, this.getColour());
    if (!role) this.getInput("FOUND")!.appendField(tile);
    const label = () => role ? T.thisRole(actors.nameOf(String(this.getFieldValue("TARGET"))) ?? tile.getText()) : name;
    this.dummies = () => this.index ? [{ id: this.index, name: label(), tile, within: "DO", style: "control_dummy" }] : [];
    this.setDragStrategy(new TileDrag(this));
    begin(this);
  });
  Blockly.Extensions.registerMutator("la_choices", {
    saveExtraState(this: Branching) { return { ...saved(this), ...(this.outs ? { outs: { ...this.outs } } : {}) }; },
    loadExtraState(this: Branching, s: Branches & { outs?: Outs }) { if (s.outs) this.outs = { ...s.outs }; load(this, s); }, // from the palette it comes without
  }, function (this: Branching) { begin(this); giveOutputs(this); });
}
