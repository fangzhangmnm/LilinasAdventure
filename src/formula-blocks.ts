// The formula: a block with one socket, and what is in it is written as in a textbook (formula-look.ts). It gives the value of what is in it, no more.
// Under it there can be lines "where x = …": a name for a value, which means something in this formula and nowhere else. The name is a tile, as the letter of a sum is: dragged, it
// gives a piece to use, tapped, it can be changed. The plus on the first line adds such a line, and each of them has a minus that takes it away.
// Saved in extraState: see project.ts. created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Control } from "./controls.ts";
import { quietly } from "./procedure-blocks.ts";
import { WHERE, WHERE_NAME } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { LetterDrag, TileField, freeLetter } from "./sum-blocks.ts";

type Formula = Blockly.BlockSvg & {
  /** The ids of its lines, in order. */
  where: readonly string[];
  /** What was typed into lines that went away, and what they were called, in case that is undone. */
  typed: Map<string, Blockly.serialization.blocks.State>;
  called: Map<string, string>;
};
const HEAD = "HEAD", LESS = "LESS_", ZERO: Blockly.serialization.blocks.State = { type: "la_number", fields: { NUM: 0 } };
const written = (b: Formula): string => JSON.stringify(b.saveExtraState!(true) ?? null).replace(/^null$/, "");

function draw(b: Formula): void {
  for (const i of [...b.inputList]) {
    const id = i.name.startsWith(WHERE) ? i.name.slice(WHERE.length) : undefined;
    if (i.name === "BODY" || id !== undefined && b.where.includes(id)) continue;
    if (id !== undefined) {
      const shadow = i.connection!.getShadowState(true);
      if (shadow) b.typed.set(id, shadow);
      b.called.set(id, String(b.getFieldValue(WHERE_NAME + id)));
    }
    b.removeInput(i.name);
  }
  b.appendEndRowInput(HEAD).appendField(new Control("sign", "＋", () => { const id = crypto.randomUUID(); b.called.set(id, freeLetter(b)); change(b, [...b.where, id]); }));
  for (const id of b.where) {
    if (!b.getInput(WHERE + id)) {
      b.appendValueInput(WHERE + id).appendField(T.formulaWhere).appendField(new TileField(b.called.get(id) ?? "x") as Blockly.Field, WHERE_NAME + id).appendField("=")
        .connection!.setShadowState(b.typed.get(id) ?? ZERO);
    }
    b.moveInputBefore(WHERE + id, null);
    b.appendEndRowInput(LESS + id).appendField(new Control("sign", "−", () => change(b, b.where.filter((q) => q !== id))));
  }
}
function change(b: Formula, to: readonly string[]): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    setAside(b, new Set(["BODY", ...to.map((id) => WHERE + id)]));
    const before = written(b);
    b.where = to;
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
  });
}

export function registerFormulaBlocks(): void {
  Blockly.Extensions.registerMutator("la_formula", {
    saveExtraState(this: Formula) { return this.where.length ? { where: [...this.where] } : null; },
    loadExtraState(this: Formula, s: { where?: string[] }) { this.where = [...s.where ?? []]; quietly(() => draw(this)); },
  }, function (this: Formula) {
    this.where = [];
    this.typed = new Map(); this.called = new Map();
    this.setDragStrategy(new LetterDrag(this));
    quietly(() => draw(this));
  });
}
