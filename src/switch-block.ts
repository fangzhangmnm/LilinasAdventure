// "Switch": one value, and a mouth for each thing it may be. Cases are added with the button on the last line of the block and taken away with the minus on
// their own line; one always stays. There may be a default, which is added and taken away in the same way. What is in a case that is taken away is put down next
// to the block, and one undo brings it back.
// A case has an id and not a number, so that none of the others becomes another one when it goes.
// Saved in extraState: see project.ts. created 2026-12-29 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Button } from "./button-field.ts";
import { quietly } from "./procedure-blocks.ts";
import { CASE, CASE_DO, ELSE, type SwitchShape } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";

type Switch = Blockly.BlockSvg & {
  shape: SwitchShape;
  /** What was typed into cases that went away, in case that is undone. */
  typed: Map<string, Blockly.serialization.blocks.State>;
};
/** Lines with nothing but words and buttons on them: written afresh every time. */
const THEN = "THEN_", OTHERWISE = "OTHERWISE", ADD = "ADD";
const socketsOf = (s: SwitchShape): string[] => [...s.cases.flatMap((id) => [CASE + id, CASE_DO + id]), ...(s.default ? [ELSE] : [])];
const typedIn = (text: string): Blockly.serialization.blocks.State => ({ type: "la_text", fields: { TEXT: text } });
const written = (b: Switch): string => JSON.stringify(b.saveExtraState!(true));

function draw(b: Switch): void {
  const { shape } = b, want = new Set(["VALUE", ...socketsOf(shape)]);
  for (const i of [...b.inputList]) {
    if (!i.name || want.has(i.name)) continue; // the end of the first line has no name
    const shadow = i.connection?.getShadowState(true);
    if (shadow) b.typed.set(i.name, shadow);
    b.removeInput(i.name);
  }
  const last = (name: string): void => b.moveInputBefore(name, null);
  const mouth = (name: string): void => { if (!b.getInput(name)) b.appendStatementInput(name); last(name); };
  for (const id of shape.cases) {
    if (!b.getInput(CASE + id)) b.appendValueInput(CASE + id).appendField(T.switchCase).connection!.setShadowState(b.typed.get(CASE + id) ?? typedIn(""));
    last(CASE + id);
    const then = b.appendDummyInput(THEN + id).appendField(T.switchThen);
    if (shape.cases.length > 1) then.appendField(new Button("−", () => change(b, { ...b.shape, cases: b.shape.cases.filter((q) => q !== id) })));
    mouth(CASE_DO + id);
  }
  if (shape.default) {
    b.appendDummyInput(OTHERWISE).appendField(T.switchDefault).appendField(new Button("−", () => change(b, { cases: b.shape.cases })));
    mouth(ELSE);
  }
  const add = b.appendDummyInput(ADD).appendField(new Button(T.addCase, () => change(b, { ...b.shape, cases: [...b.shape.cases, crypto.randomUUID()] })));
  if (!shape.default) add.appendField(new Button(T.addDefault, () => change(b, { ...b.shape, default: true })));
}

function change(b: Switch, to: SwitchShape): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    setAside(b, new Set(["VALUE", ...socketsOf(to)]));
    const before = written(b);
    b.shape = to;
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
  });
}

export function registerSwitchBlock(): void {
  Blockly.Extensions.registerMutator("la_switch", {
    saveExtraState(this: Switch): SwitchShape { return { cases: [...this.shape.cases], ...(this.shape.default ? { default: true } : {}) }; },
    loadExtraState(this: Switch, s: SwitchShape) {
      this.shape = { cases: [...s.cases], ...(s.default ? { default: true } : {}) };
      quietly(() => draw(this));
    },
  }, function (this: Switch) { // out of the palette: two cases, with something in them to type over
    const cases = [crypto.randomUUID(), crypto.randomUUID()];
    this.typed = new Map(cases.map((id, i) => [CASE + id, typedIn(String(i + 1))]));
    this.shape = { cases };
    quietly(() => draw(this));
  });
}
