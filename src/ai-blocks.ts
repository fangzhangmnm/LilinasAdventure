// The place for the key on the block that says which big model is asked. It says whether there is one on this device for the address that is typed there, and a tap opens the window to type it in. Nothing of it is in the
// project. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { AI_USE, pathFor, typedAddress } from "./ai-talk.ts";
import { Control } from "./controls.ts";
import { placeOf } from "./net.ts";
import type { BlockState } from "./project.ts";
import { T } from "./strings.ts";

/** What the page does with them: app.ts. */
export const aiKeys = {
  has: (_origin: string): boolean => false,
  /** null: the block does not say where, as it is worked out, or is no address yet. */
  edit: (_origin: string | null): void => {},
};

/** Where it goes; undefined: that is worked out by a block. null: that is no address. */
function goesTo(b: Blockly.Block): string | null | undefined {
  const at = b.getInputTargetBlock("ADDRESS");
  const typed = typedAddress({ type: AI_USE, inputs: { ADDRESS: { block: at ? { type: at.type, fields: { TEXT: at.getFieldValue("TEXT") } } : undefined } } } as BlockState);
  return typed === null ? undefined : placeOf(pathFor({ use: "answer", address: typed }))?.origin ?? null;
}
class KeyField extends Control {
  static override fromJson(): KeyField { return new KeyField(); }
  constructor() { super("value", T.keyNone, (b) => aiKeys.edit(goesTo(b) ?? null)); }
  tell(): void {
    const b = this.getSourceBlock(), to = b && goesTo(b);
    this.show(to === undefined ? T.keyElse : to !== null && aiKeys.has(to) ? T.keyThere : T.keyNone);
  }
}
const tell = (b: Blockly.Block): void => { if (!b.isDeadOrDying()) (b.getField("KEY") as KeyField | null)?.tell(); };
/** There is a key more, or one less. */
export function keysChanged(): void { for (const ws of Blockly.common.getAllWorkspaces()) for (const b of ws.getBlocksByType(AI_USE, false)) tell(b); }

export function registerAiBlocks(): void {
  Blockly.fieldRegistry.register("la_key", KeyField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.register("la_key", function (this: Blockly.Block) {
    this.setOnChange(() => tell(this)); // what is typed there is a block of its own
    setTimeout(() => tell(this)); // when that is in it
  });
}
