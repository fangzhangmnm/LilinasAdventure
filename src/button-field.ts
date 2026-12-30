// Things that stand on a block and are not typed into: Plate, and Button, words that do something when they are tapped.
// created 2026-12-29 by Claude Code, out of board-blocks.ts
import * as Blockly from "blockly/core";

const { createSvgElement, getTextWidth } = Blockly.utils.dom, { Size, Svg } = Blockly.utils;

export abstract class Plate extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  constructor(text: string) { super(Blockly.Field.SKIP_SETUP); this.setValue(text); }
  protected words(): number { return this.textElement_ ? getTextWidth(this.textElement_) : 0; }
  /** In the palette a block is only there to be taken. */
  override isClickableInFlyout(): boolean { return false; }
}

export class Button extends Plate {
  private box: SVGRectElement | null = null;
  private readonly run: (b: Blockly.BlockSvg) => void;
  constructor(text: string, run: (b: Blockly.BlockSvg) => void) { super(text); this.run = run; }
  show(text: string): void { if (text !== this.getValue()) this.setValue(text); }
  protected override initView(): void {
    this.box = createSvgElement(Svg.RECT, {}, this.fieldGroup_);
    this.createTextElement_();
    this.fieldGroup_!.classList.add("la-press");
  }
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, text = this.words(), w = Math.max(h, text + 14);
    this.size_ = new Size(w, h);
    this.positionTextElement_((w - text) / 2, text);
    for (const [k, v] of Object.entries({ width: w, height: h, rx: 6, ry: 6 })) this.box?.setAttribute(k, String(v));
  }
  protected override showEditor_(): void { this.run(this.getSourceBlock() as Blockly.BlockSvg); }
}
