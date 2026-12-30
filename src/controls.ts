// Draws what stands on a block and is no block itself. Who puts one there says which kind it is, what is written on it and what a tap does; how it looks is in control-looks.ts.
// created 2026-12-29 by Claude Code, out of board-blocks.ts
import * as Blockly from "blockly/core";
import { compact } from "./block-look.ts";
import { type Kind, LOCK, PRESS_HIGH, RIM_HIGH, lookOf, stamp } from "./control-looks.ts";
import { originOf } from "./shelves.ts";

const { createSvgElement, getTextWidth } = Blockly.utils.dom, { Rect, Size, Svg } = Blockly.utils;

export const roundedBox = (x: number, y: number, w: number, h: number, r: number): string => `M ${x + r} ${y} h ${w - 2 * r} a ${r} ${r} 0 0 1 ${r} ${r} v ${h - 2 * r} a ${r} ${r} 0 0 1 ${-r} ${r} h ${2 * r - w} a ${r} ${r} 0 0 1 ${-r} ${-r} v ${2 * r - h} a ${r} ${r} 0 0 1 ${r} ${-r} z`;

/** Puts it behind the words in `root`, or changes what is there. */
export function paint(root: SVGElement, outline: string, kind: Kind, colour: string): SVGPathElement {
  const look = lookOf(kind, colour), face = root.querySelector<SVGPathElement>(":scope > .la-face") ?? createSvgElement(Svg.PATH, { class: "la-face" });
  if (!face.parentNode) root.prepend(face);
  for (const [k, v] of Object.entries({ d: outline, fill: look.face, "fill-opacity": look.faceOpacity, stroke: look.edge, "stroke-opacity": look.edgeOpacity, "stroke-dasharray": look.dash })) face.setAttribute(k, String(v));
  let rim = root.querySelector<SVGPathElement>(":scope > .la-rim");
  if (!look.rim) { rim?.remove(); return face; }
  if (!rim) { rim = createSvgElement(Svg.PATH, { class: "la-rim", transform: `translate(0 ${RIM_HIGH})` }); root.prepend(rim); }
  for (const [k, v] of Object.entries({ d: outline, fill: look.rim, stroke: look.rim })) rim.setAttribute(k, v);
  return face;
}
export function unpaint(root: SVGElement): void { for (const e of root.querySelectorAll(":scope > .la-face, :scope > .la-rim")) e.remove(); }

/** A padlock in front of the words, and the room it takes with the gap after it. */
export const LOCK_ROOM = 18;
export function drawLock(root: SVGElement, x: number, h: number): void {
  const lock = root.querySelector(":scope > .la-lock") ?? createSvgElement(Svg.PATH, { class: "la-lock", d: LOCK }, root);
  lock.setAttribute("transform", `translate(${x} ${h / 2 - 9})`);
}

export class Control extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  readonly kind: Kind;
  /** The variable it is about, if there is one. */
  readonly variable: string | undefined;
  private readonly tap: ((b: Blockly.BlockSvg, at: Control) => void) | undefined;
  constructor(kind: Kind, text: string, tap?: (b: Blockly.BlockSvg, at: Control) => void, variable?: string) {
    super(Blockly.Field.SKIP_SETUP);
    this.kind = kind; this.tap = tap; this.variable = variable;
    this.setValue(text);
  }
  show(text: string): void { if (text !== this.getValue()) this.setValue(text); }
  /** What is called by its name has the marks of where it comes from. */
  private get marks(): ReturnType<typeof originOf> { return this.kind === "piece" || this.kind === "absent" ? originOf(this.getSourceBlock()?.getStyleName() ?? "") : undefined; }
  private get lead(): number { return this.marks?.lock ? LOCK_ROOM : 0; }
  protected words(): number { return this.textElement_ ? getTextWidth(this.textElement_) : 0; }
  /** With the room at both ends. */
  protected wide(): number {
    const text = this.lead + this.words();
    if (this.kind === "value") return Math.max(44, text + 18);
    if (this.kind === "piece" || this.kind === "absent") return compact() ? Math.max(32, text + 20) : Math.max(40, text + 28);
    return [...this.getText()].length > 1 ? text + 16 : PRESS_HIGH;
  }
  protected outline(w: number, h: number): string {
    if (this.kind === "press" || this.kind === "sign") return roundedBox(0, (h - PRESS_HIGH) / 2, w, PRESS_HIGH, this.kind === "sign" ? 6 : PRESS_HIGH / 2);
    if (this.marks?.stamp) return stamp(0, 0, w, h);
    return roundedBox(0, 0, w, h, compact() ? (this.kind === "value" ? 6 : 8) : h / 2);
  }
  protected override initView(): void {
    createSvgElement(Svg.RECT, { class: "la-hit" }, this.fieldGroup_);
    this.createTextElement_();
    this.textContent_!.nodeValue = this.getValue(); // now: the others on a board ask how wide this one is
    this.fieldGroup_!.classList.add("la-control", `la-${this.kind}`);
    if (this.variable) this.fieldGroup_!.setAttribute("data-variable", this.variable);
  }
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, w = this.wide(), text = this.words(), lead = this.lead, hit = this.fieldGroup_?.querySelector(".la-hit");
    this.size_ = new Size(w, h);
    this.positionTextElement_((w - text + lead) / 2, text);
    if (lead && this.fieldGroup_) drawLock(this.fieldGroup_, (w - text - lead) / 2, h);
    hit?.setAttribute("width", String(w)); hit?.setAttribute("height", String(h));
    this.applyColour();
  }
  override applyColour(): void { if (this.fieldGroup_ && this.size_.width) paint(this.fieldGroup_, this.outline(this.size_.width, this.size_.height), this.kind, (this.getSourceBlock() as Blockly.BlockSvg).getColour()); }
  /** In the palette a block is only there to be taken. */
  override isClickableInFlyout(): boolean { return false; }
  /** Where a menu of it opens: at itself, and not at the end of its block. */
  override getScaledBBox(): Blockly.utils.Rect { const r = this.fieldGroup_!.getBoundingClientRect(); return new Rect(r.top, r.bottom, r.left, r.right); }
  protected override showEditor_(): void { this.tap?.(this.getSourceBlock() as Blockly.BlockSvg, this); }
}
