// The block whose sockets grow out of what is written on it: text with holes.
// What is written is the only thing saved; the sockets follow from it. Tapping it opens a sheet (source-sheet.ts).
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { readTemplate } from "./template.ts";
import { SLOT, slotName } from "./vm.ts";

/** Filled in by the editor: lets the person change the text. Resolves to null when it stays as it is. */
export const sheet = { open: async (_source: string): Promise<string | null> => null };

/** Blocks in sockets that go away are put down next to this one first, so that undo finds them in the right order. */
export function setAside(block: Blockly.BlockSvg, keep: ReadonlySet<string>): void {
  let row = 0;
  for (const input of [...block.inputList]) {
    const child = input.connection?.targetBlock() as Blockly.BlockSvg | null;
    if (!child || child.isShadow() || keep.has(input.name)) continue;
    child.unplug();
    const at = block.getRelativeToSurfaceXY(), from = child.getRelativeToSurfaceXY();
    child.moveBy(at.x + 24 - from.x, at.y + block.height + 16 + 56 * row++ - from.y);
  }
}

class SourceField extends Blockly.Field<string> {
  static override fromJson(options: object): SourceField { return new SourceField((options as { text: string }).text); }
  override SERIALIZABLE = true;
  /** How much of a long text is shown (Blockly cuts at 50). */
  override maxDisplayLength = 200;

  constructor(text: string) { super(Blockly.Field.SKIP_SETUP); this.setValue(text); }
  /** Nothing that cannot be read ever gets onto a block. */
  protected override doClassValidation_(text?: unknown): string | null {
    if (typeof text !== "string") return null;
    try { readTemplate(text); return text; } catch { return null; }
  }
  protected override doValueUpdate_(text: string): void {
    super.doValueUpdate_(text);
    (this.getSourceBlock() as SourceBlock | null)?.reshape?.();
  }
  protected override initView(): void {
    this.createBorderRect_();
    this.createTextElement_();
  }
  protected override showEditor_(): void {
    void sheet.open(this.getValue()!).then((text) => { if (text !== null && text !== this.getValue() && !this.getSourceBlock()?.isDeadOrDying()) this.change(text); });
  }
  private change(text: string): void {
    const group = Blockly.Events.getGroup();
    if (!group) Blockly.Events.setGroup(true);
    try {
      setAside(this.getSourceBlock() as Blockly.BlockSvg, new Set(readTemplate(text).slots.map((s) => SLOT + s)));
      this.setValue(text);
    } finally { if (!group) Blockly.Events.setGroup(false); }
  }
}

type SourceBlock = Blockly.Block & { reshape?: () => void; typed?: Map<string, Blockly.serialization.blocks.State> };

/** Sockets in the order of the text. One that stays keeps what is in it; one that comes back gets back what had been typed there. */
function reshape(this: SourceBlock): void {
  const text = this.getFieldValue("TEMPLATE") as unknown;
  if (typeof text !== "string") return;
  const typed = (this.typed ??= new Map()), slots = readTemplate(text).slots, names = slots.map((s) => SLOT + s);
  Blockly.Events.disable(); // all this follows from the text: undoing the text undoes it
  try {
    for (const input of this.inputList.filter((i) => i.name.startsWith(SLOT) && !names.includes(i.name))) {
      const s = input.connection!.getShadowState(true);
      if (s) typed.set(input.name, s);
      this.removeInput(input.name);
    }
    for (const [i, name] of names.entries()) {
      if (!this.getInput(name)) {
        const input = this.appendValueInput(name);
        input.appendField(slotName(slots[i]!));
        input.connection!.setShadowState(typed.get(name) ?? { type: "la_text", fields: { TEXT: "" } });
      }
      this.moveInputBefore(name, null);
    }
  } finally { Blockly.Events.enable(); }
}

export function registerSourceBlocks(): void {
  Blockly.fieldRegistry.register("la_source", SourceField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.register("la_slots", function (this: SourceBlock) { this.reshape = reshape; this.reshape(); });
}
