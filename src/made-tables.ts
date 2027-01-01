// Tables that are worked out, and one place of a table: blocks with a socket for each axis, which come and go with the two signs at the end. The plus adds an axis after the last one, the minus takes the last one away;
// what was in its socket is put down next to the block, and one undo brings it back.
//   op_filled, op_tabulate, op_randomtable: how long each axis is. An axis has an id, for in op_tabulate it has a letter too, a tile like the one of a sum: dragged, it gives a piece to use in what is worked out for each place.
//   op_at, op_with: an index for each axis, by its number.
//   op_sequence: always two, with a letter each, and no sign: the one before, and the number of the one that is worked out.
// Saved in extraState: see project.ts. What they do: vm.ts. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Control } from "./controls.ts";
import type { Giver } from "./dummies.ts";
import { NameField } from "./subs-blocks.ts";
import { quietly } from "./procedure-blocks.ts";
import { HABIT_LETTERS } from "./formula-rules.ts";
import { type Option, offer } from "./options.ts";
import { AXIS_NAME, HABITS, INDEX_AT, INDEX_BLOCK, MOST_AXES, SIZE, TABLE, TABULATE, WITH } from "./project.ts";
import { PHYSICAL, type PhysicalName } from "./quantities.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { TileDrag } from "./sum-blocks.ts";

type State = Blockly.serialization.blocks.State;
export type Block = Blockly.BlockSvg & Giver & {
  /** What was typed into sockets that went away, and what their axes were called, in case that is undone. */
  typed: Map<string, State>;
  called: Map<string, string>;
};
export type Sized = Block & { axes: readonly string[] };
type Placed = Block & { indices: number };

export const HEAD = "HEAD";
const LETTERS = ["i", "j", "k", "l", "m", "n", "p", "q"];
const typedIn = (NUM: number): State => ({ type: "la_number", fields: { NUM } });
const written = (b: Block): string => JSON.stringify(b.saveExtraState!(true));

/** At the end of the block, always both, so that nothing moves; one that can do nothing now is faint. */
export class Sign extends Control {
  readonly can: (b: Blockly.BlockSvg) => boolean;
  readonly says: string;
  constructor(sign: string, says: string, can: (b: Blockly.BlockSvg) => boolean, tap: (b: Blockly.BlockSvg) => void) {
    super("sign", sign, (b) => { if (can(b)) tap(b); });
    this.can = can; this.says = says;
    this.setTooltip(says);
  }
  protected override initView(): void { super.initView(); this.fieldGroup_!.classList.toggle("la-idle", !this.can(this.getSourceBlock() as Blockly.BlockSvg)); }
}
/** Takes away what is not wanted any more, and keeps what was typed there. */
export function clear(b: Block, want: ReadonlySet<string>): void {
  for (const i of [...b.inputList]) {
    if (want.has(i.name)) continue;
    const shadow = i.connection?.getShadowState(true);
    if (shadow) b.typed.set(i.name, shadow);
    for (const f of i.fieldRow) if (f.name) b.called.set(f.name, f.getText());
    b.removeInput(i.name);
  }
}
/** The socket of that name, after all that are there. */
export function socket(b: Block, name: string, first: number, ...words: (string | [Blockly.Field, string])[]): void {
  if (!b.getInput(name)) {
    const i = b.appendValueInput(name);
    for (const w of words) if (typeof w === "string") i.appendField(w); else i.appendField(...w);
    i.connection!.setShadowState(b.typed.get(name) ?? typedIn(first));
  }
  b.moveInputBefore(name, null);
}
/** One step of the undo list. */
export function change(b: Block, keep: ReadonlySet<string>, to: () => void): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    setAside(b, keep);
    const before = written(b);
    quietly(to);
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
  });
}

// ---- how long the axes are ------------------------------------------------------------------------------

/** The sockets that are there whatever the axes are. */
const besides = (b: Block): string[] => b.inputList.flatMap((i) => (i.name === HEAD || i.name.startsWith(SIZE) ? [] : [i.name]));
export const freeLetter = (b: Sized): string => { const used = new Set(b.axes.map((id) => b.getFieldValue(AXIS_NAME + id))); return LETTERS.find((q) => !used.has(q)) ?? LETTERS[0]!; };
function drawSizes(b: Sized): void {
  clear(b, new Set([...besides(b), ...b.axes.map((id) => SIZE + id)]));
  b.axes.forEach((id, d) => socket(b, SIZE + id, 2, ...(b.type === TABULATE ? [[new NameField(b.called.get(AXIS_NAME + id) ?? freeLetter(b)) as Blockly.Field, AXIS_NAME + id] as [Blockly.Field, string], T.indexFrom] : [d ? "×" : T.sizesWords])));
  b.appendDummyInput(HEAD).appendField(new Sign("＋", T.axisMore, (q) => (q as Sized).axes.length < MOST_AXES, (q) => setAxes(q as Sized, [...(q as Sized).axes, crypto.randomUUID()])))
    .appendField(new Sign("−", T.axisLess, (q) => (q as Sized).axes.length > 1, (q) => setAxes(q as Sized, (q as Sized).axes.slice(0, -1))));
}
function setAxes(b: Sized, to: readonly string[]): void { change(b, new Set([...besides(b), ...to.map((id) => SIZE + id)]), () => { b.axes = to; drawSizes(b); }); }
/** Each one that is taken from the palette has axes of its own. */
export function renew(b: Sized, ids: readonly string[] = b.axes.map(() => crypto.randomUUID())): void {
  const to = new Map(b.axes.map((id, d) => [id, ids[d]!]));
  for (const [id, fresh] of to) {
    for (const i of b.inputList) {
      if (i.name.endsWith(`_${id}`)) i.name = i.name.slice(0, -id.length) + fresh;
      for (const f of i.fieldRow) if (f.name === AXIS_NAME + id) f.name = AXIS_NAME + fresh;
    }
  }
  for (const q of b.getDescendants(false) as (Blockly.BlockSvg & { index?: string })[]) if (q.type === INDEX_BLOCK && to.has(q.index!)) q.index = to.get(q.index!)!; // written after this, and it goes along
  b.axes = [...to.values()];
}

// ---- which place ---------------------------------------------------------------------------------------

const indexNames = (n: number): string[] => Array.from({ length: n }, (_, i) => INDEX_AT + i);
function drawIndices(b: Placed): void {
  const names = indexNames(b.indices);
  clear(b, new Set(["A", ...names, ...(b.type === WITH ? ["VALUE"] : [])]));
  names.forEach((name, i) => socket(b, name, 0, i ? "," : T.indexOpen));
  if (b.type === WITH) socket(b, "VALUE", 0, T.withBy);
  const end = b.appendDummyInput(HEAD);
  if (b.type !== WITH) end.appendField(T.indexClose);
  end.appendField(new Sign("＋", T.indexMore, (q) => (q as Placed).indices < MOST_AXES, (q) => setIndices(q as Placed, (q as Placed).indices + 1)))
    .appendField(new Sign("−", T.indexLess, (q) => (q as Placed).indices > 1, (q) => setIndices(q as Placed, (q as Placed).indices - 1)));
}
function setIndices(b: Placed, to: number): void { change(b, new Set(["A", "VALUE", ...indexNames(to)]), () => { b.indices = to; drawIndices(b); }); }

/** Ten digits at most, and a power of ten where there are many zeros. */
function written10(x: number): string {
  const [digits, power] = x.toExponential(9).split("e"), n = Number(power);
  return n < -3 || n > 5 ? `${Number(digits)} × 10${[...String(n)].map((q) => (q === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(q)]!)).join("")}` : String(Number(x.toPrecision(10)));
}
const PHYSICAL_NAMES = Object.keys(PHYSICAL) as PhysicalName[];
/** All of it: what it is called, its letter, how much it is and of what. */
const sayPhysical = (k: PhysicalName): string => { const [value, letter, unit] = PHYSICAL[k]; return `${T.physical[k]} ${letter} = ${written10(value)}${unit ? ` ${unit}` : ""}`; };
/** In print they are not on the block, but beside it while it is chosen; and there the conventions of any block are written out. */
export function printOptions(b: Blockly.BlockSvg): Option[] {
  if (b.type === TABLE) return [];
  if (b.type === "op_physical") return [{ kind: "pick", name: "FN", says: T.physicalWhich, choices: PHYSICAL_NAMES.map((k) => ({ value: k, label: sayPhysical(k) })), now: String(b.getFieldValue("FN")), take: (v) => { if (!b.isDeadOrDying()) b.setFieldValue(v, "FN"); } }];
  const signs = !b.getSvgRoot().classList.contains("la-paper") ? [] : b.inputList.flatMap((i) => i.fieldRow).filter((f): f is Sign => f instanceof Sign);
  return [
    ...signs.map((f): Option => ({ kind: "press", name: f.getText() === "＋" ? "more" : "less", text: f.says, idle: !f.can(b), run: () => { if (!b.isDeadOrDying()) f.press(); } })),
    ...Object.entries(HABITS[b.type] ?? {}).filter(([name]) => name in HABIT_LETTERS).map(([name, all]): Option => ({ kind: "pick", name, says: T.conventions, choices: all.map((value) => ({ value, label: T.habits[name]![value]! })), now: String(b.getFieldValue(name)), take: (v) => { if (!b.isDeadOrDying()) b.setFieldValue(v, name); } })),
  ];
}

export function registerMadeTables(): void {
  offer(printOptions);
  Blockly.Extensions.registerMutator("la_sequence", {
    saveExtraState(this: Sized) { if (this.isInFlyout) renew(this); return { axes: [...this.axes] }; },
    loadExtraState(this: Sized, s: { axes: string[] }) { renew(this, s.axes); },
  }, function (this: Sized) {
    this.axes = ["before", "number"]; // as the two fields are called in block-defs.ts
    renew(this);
    this.dummies = () => this.axes.map((id) => ({ id, name: String(this.getFieldValue(AXIS_NAME + id)), tile: this.getField(AXIS_NAME + id) as unknown as NameField, within: "EACH" }));
    this.setDragStrategy(new TileDrag(this));
  });
  Blockly.Extensions.registerMutator("la_axes", {
    saveExtraState(this: Sized) { if (this.isInFlyout) renew(this); return { axes: [...this.axes] }; }, // its sockets are written after this
    loadExtraState(this: Sized, s: { axes: string[] }) { this.axes = [...s.axes]; quietly(() => drawSizes(this)); },
  }, function (this: Sized) {
    this.typed = new Map(); this.called = new Map();
    this.axes = [crypto.randomUUID(), crypto.randomUUID()];
    if (this.type === TABULATE) {
      this.dummies = () => this.axes.map((id) => ({ id, name: String(this.getFieldValue(AXIS_NAME + id)), tile: this.getField(AXIS_NAME + id) as unknown as NameField, within: "EACH" }));
      this.setDragStrategy(new TileDrag(this));
    }
    quietly(() => drawSizes(this));
  });
  Blockly.Extensions.registerMutator("la_indices", {
    saveExtraState(this: Placed) { return { indices: this.indices }; },
    loadExtraState(this: Placed, s: { indices: number }) { this.indices = s.indices; quietly(() => drawIndices(this)); },
  }, function (this: Placed) {
    this.typed = new Map(); this.called = new Map();
    this.indices = 2;
    quietly(() => drawIndices(this));
  });
}
