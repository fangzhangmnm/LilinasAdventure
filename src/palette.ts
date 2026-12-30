// The palette of blocks: as wide as the person wants it, not as wide as its widest block. What does not fit is scrolled to sideways: the scrollbar under
// it, a trackpad, or Shift and the wheel. Its right edge is taken hold of; how wide it is is remembered on this device (view.ts), not in the project.
// created 2026-12-29 by Claude Opus 5.6 · Claude Code
import { ContinuousFlyout, ContinuousToolbox } from "@blockly/continuous-toolbox";
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { ABREAST } from "./shelves.ts";

export const PALETTE = "LilinaPalette", SHELF_LIST = "LilinaShelfList", SUPPLIER_NAME = "supplier";
/** CSS pixels. To begin with most blocks fit; the least still shows what a block is. */
const USUAL = 190, LEAST = 90;
/** What is left for the scripts, whatever is asked for. */
const SCRIPTS = 160;

let wanted = USUAL;
class Palette extends ContinuousFlyout {
  override init(target: Blockly.WorkspaceSvg): void {
    super.init(target);
    this.setRecyclingEnabled(false); // it keeps one block of a type and knows it by the type alone: here the same type is there more than once, with other things on it
    const inside = this.getWorkspace();
    inside.scrollbar?.dispose(); // that one only goes up and down
    inside.scrollbar = new Blockly.ScrollbarPair(inside, true, true, "blocklyFlyoutScrollbar", this.SCROLLBAR_MARGIN);
    inside.scrollbar.setContainerVisible(false);
  }
  protected override setMetrics_(ratio: { x: number; y: number }): void {
    if (this.isVisible() && typeof ratio.x === "number") {
      const m = this.workspace_.getMetricsManager(), all = m.getScrollMetrics(), view = m.getViewMetrics();
      this.workspace_.scrollX = -(all.left + (all.width - view.width) * ratio.x);
    }
    super.setMetrics_(ratio);
  }
  protected override wheel_(e: WheelEvent): void {
    const { x, y } = Blockly.browserEvents.getScrollDeltaPixels(e), aside = e.shiftKey && !x ? y : x;
    if (Math.abs(aside) <= (e.shiftKey ? 0 : Math.abs(y))) { super.wheel_(e); return; }
    const m = this.workspace_.getMetricsManager();
    this.workspace_.scrollbar?.setX(m.getViewMetrics().left - m.getScrollMetrics().left + aside);
    e.preventDefault(); e.stopPropagation();
  }
  protected override reflowInternal_(): void {
    this.workspace_.scale = this.getFlyoutScale();
    const widest = Math.max(0, ...this.getContents().map((c) => c.getElement().getBoundingRectangle().right)) - this.MARGIN - this.tabWidth_;
    const whole = (widest + this.MARGIN * 1.5 + this.tabWidth_) * this.workspace_.scale + Blockly.Scrollbar.scrollbarThickness;
    const most = this.targetWorkspace.getCachedParentSvgSize().width - (this.targetWorkspace.getToolbox()?.getWidth() ?? 0) - SCRIPTS;
    const width = Math.round(Math.max(LEAST, Math.min(whole, wanted, most)));
    if (this.getWidth() !== width) {
      this.width_ = width;
      this.position();
      this.targetWorkspace.resizeContents();
      this.targetWorkspace.recordDragTargets();
    }
    edge();
  }
  /** Small ones that belong together stand side by side, as many as there is room for. */
  protected override layout_(contents: Blockly.FlyoutItem[]): void {
    this.workspace_.scale = this.getFlyoutScale();
    const start = this.MARGIN + this.tabWidth_, room = (wanted - 8) / this.workspace_.scale; // the bar on the right is that thin
    let x = start, y = this.MARGIN, tall = 0, row: readonly string[] | undefined;
    for (const item of contents) {
      const e = item.getElement(), r = e.getBoundingRectangle(), gap = item.getType() === "sep";
      const mine = e instanceof Blockly.BlockSvg ? ABREAST.find((q) => q.includes(e.type)) : undefined;
      if (gap && row) { tall = Math.max(tall, r.getHeight()); continue; } // the gap under the last one: only taken when the row is over
      if (row && (mine !== row || x + r.getWidth() > room)) { y += tall; x = start; tall = 0; }
      e.moveBy(x - r.left, y - r.top);
      if (mine) { x += r.getWidth() + 6; tall = Math.max(tall, r.getHeight() + this.GAP_Y); } else y += r.getHeight();
      row = mine;
    }
  }
  /** From its left end again. */
  override scrollToCategory(category: Blockly.ISelectableToolboxItem): void { this.workspace_.scrollbar?.setX(0); super.scrollToCategory(category); }
  again(): void { this.reflow(); (this as unknown as { recordScrollPositions: () => void }).recordScrollPositions(); }
}
let edge = (): void => {};

/** The names on the left. The palette never closes, so one of them is always the one it shows: pressing that one goes back to where it begins. */
class ShelfList extends ContinuousToolbox {
  override clearSelection(): void { /* the plugin's own would leave none, and the first one after the next block taken out */ }
  protected override onClick_(e: PointerEvent): void {
    const before = this.getSelectedItem();
    super.onClick_(e);
    const pressed = this.getToolboxItemById((e.target as Element).getAttribute("id") ?? "");
    if (before && pressed === before) this.getFlyout().scrollToCategory(before);
  }
}

/** Over the names of its stands: whose they are. */
class SupplierName extends Blockly.ToolboxItem {
  private readonly div = el("div", "supplier");
  override init(): void { this.div.id = this.getId(); this.div.textContent = String((this.toolboxItemDef_ as { name?: string }).name); }
  override getDiv(): Element { return this.div; }
  override dispose(): void { this.div.remove(); }
}

/** Before the workspace is made. `width`: null, as usual. */
export function registerPalette(width: number | null): void {
  wanted = width ?? USUAL;
  Blockly.registry.register(Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX, PALETTE, Palette, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX, SHELF_LIST, ShelfList, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, SUPPLIER_NAME, SupplierName, true);
}
/** The edge to take hold of. Twice on it: as wide as usual again. `changed` is told once, on letting go. */
export function letPaletteWiden(host: HTMLElement, ws: Blockly.WorkspaceSvg, label: string, changed: (width: number | null) => void): void {
  const flyout = ws.getFlyout() as Palette, grip = el("div", "palette-edge");
  grip.title = label;
  host.append(grip);
  edge = () => { grip.style.left = `${flyout.getX() + flyout.getWidth()}px`; };
  const set = (w: number): void => { wanted = w; flyout.again(); Blockly.svgResize(ws); };
  grip.addEventListener("pointerdown", (e) => {
    if (e.button || ws.isDragging()) return;
    e.preventDefault(); e.stopPropagation();
    Blockly.hideChaff();
    grip.setPointerCapture(e.pointerId); grip.classList.add("held");
    const from = e.clientX - flyout.getWidth(), over = new AbortController();
    let moved = false;
    grip.addEventListener("pointermove", (m) => { if (!moved && Math.abs(m.clientX - e.clientX) < 3) return; moved = true; set(m.clientX - from); }, { signal: over.signal });
    const end = (): void => { over.abort(); grip.classList.remove("held"); if (moved) { wanted = flyout.getWidth(); changed(wanted); } };
    for (const k of ["pointerup", "pointercancel"] as const) grip.addEventListener(k, end, { signal: over.signal });
  });
  grip.addEventListener("dblclick", () => { set(USUAL); changed(null); });
  edge();
}
