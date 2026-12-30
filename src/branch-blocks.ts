// "If" and "switch": a block with a mouth for each branch, which come and go. Every branch has a line: what it is for, what decides it, one sign, and what is done, under the line or to
// the right of it. The sign on the first line adds one; those on the others take their own line away. So there is one sign on each line, always in the same column
// (letLineUp in block-lines.ts), and the plus stays where it is. There may be an "else", always the last. What is in a branch that is taken away is put down next to the
// block, and one undo brings it back.
// A branch has an id and not a number, so that none of the others becomes another one when it goes.
// Saved in extraState: see project.ts. created 2026-12-29 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Control } from "./controls.ts";
import { quietly } from "./procedure-blocks.ts";
import { type Branches, CASE, CASE_DO, ELSE, IF, IF_ELSE, SWITCH } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

/** `head`: the inputs that are always there. `again`: the words of one more branch. `typed`: its socket can be typed into; without that it takes a condition. */
interface Kind { head: readonly string[]; again: string; choice: string; typed: boolean }
const KINDS: Readonly<Record<string, Kind>> = {
  [IF]: { head: ["COND", "DO"], again: T.elseIf, choice: T.elseIf, typed: false },
  [IF_ELSE]: { head: ["COND", "DO"], again: T.elseIf, choice: T.elseIf, typed: false },
  [SWITCH]: { head: ["VALUE"], again: T.switchCase, choice: T.addCase, typed: true },
};
type Branching = Blockly.BlockSvg & {
  shape: Branches;
  /** What was typed into branches that went away, in case that is undone. */
  typed: Map<string, Blockly.serialization.blocks.State>;
};
/** Ends of lines, with nothing but words and a sign on them: written afresh every time. */
const HEAD = "HEAD", THEN = "THEN_", OTHERWISE = "OTHERWISE";
const casesOf = (s: Branches): readonly string[] => s.cases ?? [];
/** An if from before the other kind could have an "else" always has one. */
const hasElse = (b: Branching, s: Branches): boolean => b.type === IF_ELSE || !!s.default;
const socketsOf = (b: Branching, s: Branches): Set<string> => new Set([...KINDS[b.type]!.head, ...casesOf(s).flatMap((id) => [CASE + id, CASE_DO + id]), ...(hasElse(b, s) ? [ELSE] : [])]);
const typedIn = (text: string): Blockly.serialization.blocks.State => ({ type: "la_text", fields: { TEXT: text } });
const written = (b: Branching): string => JSON.stringify(b.saveExtraState!(true) ?? null).replace(/^null$/, "");

function draw(b: Branching): void {
  const { shape } = b, { again, typed } = KINDS[b.type]!, want = socketsOf(b, shape);
  for (const i of [...b.inputList]) {
    if (want.has(i.name)) continue;
    const shadow = i.connection?.getShadowState(true);
    if (shadow) b.typed.set(i.name, shadow);
    b.removeInput(i.name);
  }
  const mouth = (name: string): void => { if (!b.getInput(name)) b.appendStatementInput(name); b.moveInputBefore(name, null); };
  const minus = (without: () => Branches): Control => new Control("minus", "−", () => change(b, without()));
  b.appendEndRowInput(HEAD).appendField(new Control("press", "＋", (_, f) => grow(b, f)));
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
  if (!want.has(ELSE)) return;
  const line = b.appendDummyInput(OTHERWISE).appendField(T.otherwise);
  if (b.type !== IF_ELSE) line.appendField(minus(() => ({ cases: [...casesOf(b.shape)] })));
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
  const more = (): void => change(b, { ...b.shape, cases: [...casesOf(b.shape), crypto.randomUUID()] });
  if (hasElse(b, b.shape)) { more(); return; }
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

export function registerBranchBlocks(): void {
  Blockly.Extensions.registerMutator("la_branches", {
    saveExtraState(this: Branching): Branches | null {
      const cases = casesOf(this.shape);
      return cases.length || this.shape.default ? { ...(cases.length ? { cases: [...cases] } : {}), ...(this.shape.default ? { default: true } : {}) } : null;
    },
    loadExtraState(this: Branching, s: Branches) {
      this.shape = { cases: [...s.cases ?? []], ...(s.default ? { default: true } : {}) };
      quietly(() => draw(this));
    },
  }, function (this: Branching) {
    this.typed = new Map();
    this.shape = {};
    quietly(() => draw(this));
  });
}
