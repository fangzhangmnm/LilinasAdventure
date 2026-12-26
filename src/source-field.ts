// The two blocks whose sockets grow out of what is written on them: text with holes, and a formula.
// What is written is the only thing saved; the sockets follow from it. Tapping it opens a sheet (source-sheet.ts).
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { readFormula } from "./formula.ts";
import { readTemplate } from "./template.ts";
import { type Drawing, typeset } from "./typeset.ts";
import { SLOT, slotName } from "./vm.ts";

export type SourceKind = "template" | "formula";
export const slotsOf = (kind: SourceKind, source: string): string[] => (kind === "template" ? readTemplate(source) : readFormula(source)).slots;
/** Filled in by the editor: lets the person change the text. Resolves to null when it stays as it is. */
export const sheet = { open: async (_kind: SourceKind, _source: string): Promise<string | null> => null };

const PAD_X = 10, PAD_Y = 6, MATH = 18, LEAST = 32;

class SourceField extends Blockly.Field<string> {
  static override fromJson(options: object): SourceField { const o = options as { kind: SourceKind; text: string }; return new SourceField(o.text, o.kind); }
  override SERIALIZABLE = true;
  /** How much of a long text is shown (Blockly cuts at 50). */
  override maxDisplayLength = 200;
  readonly kind: SourceKind;
  private drawing: Drawing | null = null;
  private drawn: SVGGElement | null = null;

  constructor(text: string, kind: SourceKind) { super(Blockly.Field.SKIP_SETUP); this.kind = kind; this.setValue(text); }
  /** Nothing that cannot be read ever gets onto a block. */
  protected override doClassValidation_(text?: unknown): string | null {
    if (typeof text !== "string") return null;
    try { slotsOf(this.kind, text); return text; } catch { return null; }
  }
  protected override doValueUpdate_(text: string): void {
    super.doValueUpdate_(text);
    this.drawing = null;
    (this.getSourceBlock() as SourceBlock | null)?.reshape?.();
    if (this.fieldGroup_) this.typeset();
  }
  protected override initView(): void {
    this.createBorderRect_();
    this.createTextElement_();
    this.typeset();
  }
  private typeset(): void {
    const text = this.getValue();
    if (this.kind !== "formula" || text === null) return;
    typeset(text, MATH).then((d) => {
      if (this.getValue() !== text || !this.fieldGroup_ || this.getSourceBlock()?.isDeadOrDying()) return;
      this.drawing = d;
      this.forceRerender();
    }, () => { /* offline and never fetched: the block shows the LaTeX itself */ });
  }
  protected override render_(): void {
    this.drawn?.remove();
    this.drawn = null;
    const d = this.drawing;
    this.getTextElement().style.display = d ? "none" : "";
    if (!d) { super.render_(); return; }
    const width = Math.max(LEAST, d.width + 2 * PAD_X), height = Math.max(LEAST, d.height + 2 * PAD_Y);
    this.drawn = d.svg.cloneNode(true) as SVGGElement;
    this.drawn.setAttribute("class", "la-math");
    this.drawn.setAttribute("transform", `translate(${(width - d.width) / 2} ${(height - d.height) / 2})`);
    this.fieldGroup_!.append(this.drawn);
    this.size_ = new Blockly.utils.Size(width, height);
    this.positionBorderRect_();
  }
  protected override showEditor_(): void {
    const old = this.getValue()!;
    void sheet.open(this.kind, old).then((text) => { if (text !== null && text !== this.getValue() && !this.getSourceBlock()?.isDeadOrDying()) this.change(text); });
  }
  /** Blocks in sockets that go away are put down next to this one first, so that undo finds them in the right order. */
  private change(text: string): void {
    const block = this.getSourceBlock() as Blockly.BlockSvg, keep = new Set(slotsOf(this.kind, text).map((s) => SLOT + s));
    const group = Blockly.Events.getGroup();
    if (!group) Blockly.Events.setGroup(true);
    try {
      let row = 0;
      for (const input of [...block.inputList]) {
        const child = input.connection?.targetBlock() as Blockly.BlockSvg | null;
        if (!child || child.isShadow() || keep.has(input.name)) continue;
        child.unplug();
        const at = block.getRelativeToSurfaceXY(), from = child.getRelativeToSurfaceXY();
        child.moveBy(at.x + 24 - from.x, at.y + block.height + 16 + 56 * row++ - from.y);
      }
      this.setValue(text);
    } finally { if (!group) Blockly.Events.setGroup(false); }
  }
}

type SourceBlock = Blockly.Block & { reshape?: () => void; typed?: Map<string, Blockly.serialization.blocks.State> };

/** Sockets in the order of the text. One that stays keeps what is in it; one that comes back gets back what had been typed there. */
function reshape(this: SourceBlock): void {
  const field = this.getField(this.type === "op_format" ? "TEMPLATE" : "TEX") as SourceField | null, text = field?.getValue();
  if (!field || typeof text !== "string") return;
  const typed = (this.typed ??= new Map()), slots = slotsOf(field.kind, text), names = slots.map((s) => SLOT + s);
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
        input.appendField(field.kind === "formula" ? `${slotName(slots[i]!)} =` : slotName(slots[i]!));
        input.connection!.setShadowState(typed.get(name) ?? (field.kind === "formula" ? { type: "la_number", fields: { NUM: 0 } } : { type: "la_text", fields: { TEXT: "" } }));
      }
      this.moveInputBefore(name, null);
    }
  } finally { Blockly.Events.enable(); }
}

export function registerSourceBlocks(): void {
  Blockly.fieldRegistry.register("la_source", SourceField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.register("la_slots", function (this: SourceBlock) { this.reshape = reshape; this.reshape(); });
}
