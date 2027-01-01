// Arithmetic that the basic language and the sciences both have (OF_BOTH in project.ts): two blocks each, which do the same. That of the sciences is grey and written as in a textbook, by itself as
// well as in a formula; the other one is written in words. The owner, 2026-12-29: "两边都有的可以做两个功能一样身份不同的模块". Which of the two it is, is on the block from the time it is made, and another one
// that is picked in its list is of the same side. Saved in extraState: { science: true }. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { OF_BOTH } from "./project.ts";

type Both = Blockly.BlockSvg & { science?: boolean };
const STYLE = "arithmetic_block";
/** The style of this one, if it is that of the sciences: not what the word picked on it would have. */
export const styleOfScience = (b: Blockly.Block | null): string | undefined => ((b as Both | null)?.science ? STYLE : undefined);

/** Once the blocks are defined. */
export function letBothBe(): void {
  for (const type of new Set([...OF_BOTH].map((k) => k.split(":")[0]!))) {
    const def = Blockly.Blocks[type] as { init(this: Both): void }, init = def.init;
    def.init = function () {
      init.call(this);
      const { saveExtraState: save, loadExtraState: load } = this; // what the block has to remember by itself
      this.saveExtraState = (full) => {
        const own = save?.call(this, full) as object | null | undefined;
        return this.science ? { ...own, science: true } : own ?? null;
      };
      this.loadExtraState = (state: { science?: boolean }) => {
        load?.call(this, state);
        if (!state.science || this.science) return;
        this.science = true;
        this.setStyle(STYLE);
      };
    };
  }
}
