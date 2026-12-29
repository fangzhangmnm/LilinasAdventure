// The names of the parameters of a function (calc.ts), as the words have them, written on its block in front of each one, for the function picked now.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { T } from "./strings.ts";

const NAMED_FNS = new Set(["op_fn2", "op_fn3"]), INPUTS = ["A", "B", "C"], WORDS = "WORDS_";
/** The words in front of parameter `i`. */
const wordsBefore = (fn: string, i: number): string => T.fnParams[fn]?.[i] ?? (i ? "," : "");
/** What stands in this place of the block when it is `fn`; null if it is not one of these words. For lists that show a block with another function picked. */
export function fnWords(input: Blockly.Input, fn: string): string | null {
  const i = INPUTS.indexOf(input.name);
  return i < 0 || !NAMED_FNS.has(input.getSourceBlock().type) ? null : wordsBefore(fn, i);
}

function write(b: Blockly.Block, fn: string): void {
  INPUTS.forEach((name, i) => {
    const input = b.getInput(name), field = WORDS + name, words = wordsBefore(fn, i);
    if (!input || (b.getField(field)?.getText() ?? "") === words) return;
    input.removeField(field, true);
    if (words) input.insertFieldAt(0, new Blockly.FieldLabel(words), field);
  });
}
export function registerFnNames(): void {
  Blockly.Extensions.register("la_fn_names", function (this: Blockly.Block) {
    const fn = this.getField("FN")!;
    write(this, String(fn.getValue()));
    fn.setValidator((to: string) => { write(this, to); return undefined; });
  });
}
