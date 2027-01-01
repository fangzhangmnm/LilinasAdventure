// The 5 x 5 lights of a micro:bit on the block that shows them: small on the block, and large under it after a tap, where they are painted on and off. Its value is a text of 25 zeros and ones, as in Scratch.
// created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { HEART, NO_LEDS, ledsIn } from "./microbit.ts";
import { T } from "./strings.ts";

const { createSvgElement } = Blockly.utils.dom, { Size, Svg } = Blockly.utils;
/** On the block: one light, and from one to the next. */
const DOT = 4, STEP = 5.2, EDGE = 4;

class LedsField extends Blockly.Field<string> {
  static override fromJson(options: object): LedsField { return new LedsField((options as { leds?: string }).leds ?? HEART); }
  override SERIALIZABLE = true;
  private dots: SVGRectElement[] = [];
  constructor(leds: string) { super(Blockly.Field.SKIP_SETUP); this.setValue(leds); }
  protected override doClassValidation_(leds?: unknown): string | null { return typeof leds === "string" ? ledsIn(leds) : null; }
  protected override initView(): void {
    createSvgElement(Svg.RECT, { class: "la-hit" }, this.fieldGroup_);
    this.fieldGroup_!.classList.add("la-leds");
    this.dots = Array.from({ length: 25 }, () => createSvgElement(Svg.RECT, { width: DOT, height: DOT, rx: 1 }, this.fieldGroup_));
  }
  protected override updateSize_(): void {
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, wide = 4 * STEP + DOT + 2 * EDGE, hit = this.fieldGroup_?.querySelector(".la-hit");
    this.size_ = new Size(wide, h);
    hit?.setAttribute("width", String(wide)); hit?.setAttribute("height", String(h));
    this.dots.forEach((d, i) => { d.setAttribute("x", String(EDGE + (i % 5) * STEP)); d.setAttribute("y", String((h - 4 * STEP - DOT) / 2 + Math.floor(i / 5) * STEP)); });
  }
  protected override render_(): void {
    this.updateSize_();
    this.dots.forEach((d, i) => d.classList.toggle("on", this.getValue()?.[i] === "1"));
  }
  override getText(): string { return ""; }
  protected override showEditor_(): void {
    const pop = Blockly.DropDownDiv, grid = el("div", "leds"), b = this.getSourceBlock() as Blockly.BlockSvg, before = Blockly.Events.getGroup();
    const buttons = Array.from({ length: 25 }, (_, i) => { const q = el("button"); q.type = "button"; q.dataset.at = String(i); q.setAttribute("aria-label", T.microbitLight(Math.floor(i / 5) + 1, i % 5 + 1)); return q; });
    const show = (): void => buttons.forEach((q, i) => q.setAttribute("aria-pressed", String(this.getValue()![i] === "1")));
    /** One way over all of them is one step to undo. */
    let paint: string | null = null, group = "";
    const set = (to: string): void => { Blockly.Events.setGroup(group || true); this.setValue(to); Blockly.Events.setGroup(before || false); show(); };
    const at = (e: PointerEvent): void => {
      const q = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-at]"), i = Number(q?.dataset.at);
      if (!q || paint === null || this.getValue()![i] === paint) return;
      const now = [...this.getValue()!]; now[i] = paint; set(now.join(""));
    };
    grid.addEventListener("pointerdown", (e) => {
      const i = (e.target as HTMLElement).dataset.at;
      if (i === undefined) return;
      e.preventDefault(); grid.setPointerCapture(e.pointerId);
      group = Blockly.utils.idGenerator.genUid(); paint = this.getValue()![Number(i)] === "1" ? "0" : "1"; at(e);
    });
    grid.addEventListener("pointermove", at);
    for (const end of ["pointerup", "pointercancel"] as const) grid.addEventListener(end, () => { paint = null; group = ""; });
    grid.addEventListener("click", (e) => { const i = (e.target as HTMLElement).dataset.at; if (i !== undefined && e.detail === 0) { const now = [...this.getValue()!]; now[Number(i)] = now[Number(i)] === "1" ? "0" : "1"; set(now.join("")); } }); // with the keyboard
    grid.append(...buttons);
    const row = el("div", "leds-row"), all = (text: string, to: string): void => { const q = el("button", "btn", text); q.type = "button"; q.addEventListener("click", () => set(to)); row.append(q); };
    all(T.microbitAllOff, NO_LEDS); all(T.microbitAllOn, "1".repeat(25));
    show();
    pop.hideWithoutAnimation(); pop.clearContent();
    pop.getContentDiv().append(grid, row);
    pop.setColour(b.getColour(), b.getColourTertiary());
    pop.showPositionedByField(this as unknown as Blockly.Field);
  }
}
export function registerLeds(): void { Blockly.fieldRegistry.register("la_ledlights", LedsField as unknown as Blockly.fieldRegistry.RegistrableField); }
