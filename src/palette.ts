// The palette of blocks: as wide as the person wants it, not as wide as its widest block. What does not fit is scrolled to sideways: the scrollbar under
// it, a trackpad, or Shift and the wheel. Its right edge is taken hold of; how wide it is is remembered on this device (view.ts), not in the project.
// created 2026-12-29 by Claude Opus 5.6 · Claude Code
import { ContinuousCategory, ContinuousFlyout, ContinuousToolbox } from "@blockly/continuous-toolbox";
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { letEdgeMove } from "./drag-edge.ts";
import { IF } from "./project.ts";
import { ABREAST, type Stand, originOf } from "./shelves.ts";
import { pictureOf } from "./stand-looks.ts";
import { T } from "./strings.ts";
import { inPalette, keyOfBlock } from "./swap-field.ts";
import { WAY, groupOf, typeOf, wayOf } from "./swap-groups.ts";

export const PALETTE = "LilinaPalette", SHELF_LIST = "LilinaShelfList", SUPPLIER_NAME = "supplier";
/** CSS pixels. To begin with most blocks fit; the least still shows what a block is. */
const USUAL = 190, LEAST = 90;
/** What is left for the scripts, whatever is asked for. */
const SCRIPTS = 160;
/** On the label that says whose the stands under it are. And the room over the name of a stand, over the line between two suppliers, under that line. */
const OWNER = "la-supplier", OVER_STAND = 26, OVER_LINE = 30, UNDER_LINE = 12;
const labelled = (item: Blockly.FlyoutItem): Blockly.FlyoutButton | null => { const e = item.getElement(); return e instanceof Blockly.FlyoutButton && e.isLabel() ? e : null; };
const isOwner = (label: Blockly.FlyoutButton): boolean => label.getFocusableElement().classList.contains(OWNER);

/** On those of a group that are not the one shown. They stay where it stands: found by typing, and there to be shown next. */
const BEHIND = "la-behind";
/** The group a block is shown as one with. Those that stand side by side are not. */
function groupOfItem(e: unknown): readonly string[] | undefined {
  if (!(e instanceof Blockly.BlockSvg) || (e.type === IF && e.saveExtraState?.())) return undefined; // the one with an "else" is there to be found: it is not another kind
  const group = groupOf(keyOfBlock(e));
  return group && !ABREAST.includes(group) ? group : undefined;
}
/** The one of each group that was picked last, for as long as the page is open. */
const picked = new Map<readonly string[], string>();
const behind = (e: unknown): boolean => e instanceof Blockly.BlockSvg && e.getSvgRoot().classList.contains(BEHIND);

let wanted = USUAL;
/** How far the hand is past the widest or the narrowest it can be, CSS pixels; 0 when nobody holds the edge. The edge gives way, less and less, and never more than GIVE. */
let past = 0;
const GIVE = 70, stretched = (d: number): number => Math.sign(d) * GIVE * (1 - 1 / (Math.abs(d) / (GIVE * 1.8) + 1));
class Palette extends ContinuousFlyout {
  override init(target: Blockly.WorkspaceSvg): void {
    super.init(target);
    this.setRecyclingEnabled(false); // it keeps one block of a type and knows it by the type alone: here the same type is there more than once, with other things on it
    const inside = this.getWorkspace();
    inside.scrollbar?.dispose(); // that one only goes up and down
    inside.scrollbar = new Blockly.ScrollbarPair(inside, true, true, "blocklyFlyoutScrollbar", this.SCROLLBAR_MARGIN);
    inside.scrollbar.setContainerVisible(false);
    // the first stand of a supplier begins where the name of the supplier does
    const self = this as unknown as { recordScrollPositions: () => void; scrollPositions: Map<string, number> }, plugin = self.recordScrollPositions.bind(this);
    self.recordScrollPositions = () => {
      plugin();
      let owner: number | null = null;
      for (const item of this.getContents()) {
        const label = labelled(item);
        if (!label) continue;
        if (isOwner(label)) owner = Math.max(0, label.getPosition().y - UNDER_LINE);
        else if (owner !== null && this.toolboxItemIsLabel(item)) { self.scrollPositions.set(label.getButtonText(), owner); owner = null; }
      }
    };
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
    const widest = Math.max(0, ...this.getContents().filter((c) => !behind(c.getElement())).map((c) => c.getElement().getBoundingRectangle().right)) - this.MARGIN - this.tabWidth_;
    this.whole = (widest + this.MARGIN * 1.5 + this.tabWidth_) * this.workspace_.scale;
    this.fit();
    edge();
  }
  /** As wide as all that is in it, in CSS pixels. */
  private whole = 0;
  /** How wide it is when nobody pulls at it. */
  rest = USUAL;
  /** As wide as is wanted and as there is room for. true: that is another width than before. */
  fit(): boolean {
    const most = this.targetWorkspace.getCachedParentSvgSize().width - (this.targetWorkspace.getToolbox()?.getWidth() ?? 0) - SCRIPTS;
    this.rest = Math.round(Math.max(LEAST, Math.min(this.whole, wanted, most)));
    const width = Math.round(this.rest + stretched(past));
    if (this.getWidth() === width) return false;
    this.width_ = width;
    this.position();
    this.targetWorkspace.resizeContents();
    this.targetWorkspace.recordDragTargets();
    return true;
  }
  /** Of each group one is shown in a stand, where the first of them is: the one that was picked last, or that first one. Where the blocks behind the others stand. */
  private front(contents: Blockly.FlyoutItem[]): Map<Blockly.BlockSvg, Blockly.BlockSvg> {
    const at = new Map<Blockly.BlockSvg, Blockly.BlockSvg>();
    let here = new Map<readonly string[], Blockly.BlockSvg[]>();
    const over = (): void => {
      for (const [group, blocks] of here) {
        const key = picked.get(group) ?? "", front = blocks.find((q) => keyOfBlock(q) === key) ?? blocks.find((q) => q.type === typeOf(key)) ?? blocks[0]!;
        if (front.type === typeOf(key) && keyOfBlock(front) !== key) front.setFieldValue(wayOf(key), WAY[front.type]!);
        for (const q of blocks) { q.getSvgRoot().classList.toggle(BEHIND, q !== front); q.canBeFocused = () => q === front; at.set(q, blocks[0]!); }
      }
      here = new Map();
    };
    for (const item of contents) {
      const e = item.getElement(), group = groupOfItem(e), label = labelled(item);
      if (label && this.toolboxItemIsLabel(item)) over();
      if (group) here.set(group, [...(here.get(group) ?? []), e as Blockly.BlockSvg]);
    }
    over();
    Blockly.renderManagement.triggerQueuedRenders(this.getWorkspace());
    return at;
  }
  /** Small ones that belong together stand side by side, as many as there is room for. Room over the name of a stand, and a line between two suppliers. */
  protected override layout_(contents: Blockly.FlyoutItem[]): void {
    this.workspace_.scale = this.getFlyoutScale();
    const start = this.MARGIN + this.tabWidth_, room = (wanted - 8) / this.workspace_.scale; // the bar on the right is that thin
    const front = this.front(contents), first = new Map<Blockly.BlockSvg, Blockly.BlockSvg>(); // of a group: the one shown, by the one in whose place it is
    for (const [q, place] of front) if (!behind(q)) first.set(place, q);
    let skip = false, x = start, y = this.MARGIN, tall = 0, row: readonly string[] | undefined, bottom = 0, named = true;
    for (const item of contents) {
      const own = item.getElement(), gap = item.getType() === "sep", place = own instanceof Blockly.BlockSvg ? front.get(own) : undefined;
      if (!gap) skip = place !== undefined && place !== own; // with the gap under it
      if (skip) { if (gap) { const g = own.getBoundingRectangle(); own.moveBy(start - g.left, y - g.top); } continue; }
      const e = place ? first.get(place)! : own, r = e.getBoundingRectangle();
      const mine = e instanceof Blockly.BlockSvg ? ABREAST.find((q) => q.includes(e.type)) : undefined;
      if (gap && row) { tall = Math.max(tall, r.getHeight()); continue; } // the gap under the last one: only taken when the row is over
      if (row && (mine !== row || x + r.getWidth() > room)) { y += tall; x = start; tall = 0; }
      const label = labelled(item), owner = !!label && isOwner(label);
      if (owner) {
        if (bottom) y = Math.max(y, bottom + OVER_LINE) + UNDER_LINE;
        const group = label.getFocusableElement();
        group.querySelector("line")?.remove();
        if (bottom) Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.LINE, { x1: -start, x2: 4000, y1: -UNDER_LINE, y2: -UNDER_LINE }, group);
      } else if (label && !named && this.toolboxItemIsLabel(item)) y = Math.max(y, bottom + OVER_STAND);
      if (!gap) { named = owner; bottom = y + r.getHeight(); }
      e.moveBy(x - r.left, y - r.top);
      if (mine) { x += r.getWidth() + 6; tall = Math.max(tall, r.getHeight() + this.GAP_Y); } else y += r.getHeight();
      row = mine;
    }
    for (const [q, place] of front) if (behind(q)) { const to = first.get(place)!.getBoundingRectangle(), r = q.getBoundingRectangle(); q.moveBy(to.left - r.left, to.top - r.top); }
  }
  /** From its left end again. */
  override scrollToCategory(category: Blockly.ISelectableToolboxItem): void { this.workspace_.scrollbar?.setX(0); super.scrollToCategory(category); }
  again(): void { this.reflow(); (this as unknown as { recordScrollPositions: () => void }).recordScrollPositions(); }
}
let edge = (): void => {};

/** The names on the left. The palette never closes, so one of them is always the one it shows: pressing that one goes back to where it begins. */
class ShelfList extends ContinuousToolbox {
  /** The names of the suppliers are in the palette as well. The plugin calls this without `this`. */
  protected override convertToolboxItemToFlyoutItems(item: Blockly.IToolboxItem): Blockly.utils.toolbox.FlyoutItemInfoArray {
    return item instanceof SupplierName ? [{ kind: "label", text: item.supplier, "web-class": OWNER } as Blockly.utils.toolbox.FlyoutItemInfo] : super.convertToolboxItemToFlyoutItems(item);
  }
  /** Not after every change to a block, as the plugin has it: what is in the palette does not follow from that, and making all of it again takes long enough to be felt. */
  override refreshSelection(): void {}
  /** Made again: what is in it is not the same any more. */
  refresh(): void { super.refreshSelection(); }
  override clearSelection(): void { /* the plugin's own would leave none, and the first one after the next block taken out */ }
  protected override onClick_(e: PointerEvent): void {
    const before = this.getSelectedItem();
    super.onClick_(e);
    const pressed = this.getToolboxItemById((e.target as Element).getAttribute("id") ?? "");
    if (before && pressed === before) this.getFlyout().scrollToCategory(before);
  }
}

/** A button: the picture of the stand on its colour, and its name, which is shorter here if it has to be. */
class StandButton extends ContinuousCategory {
  private get stand(): Stand { return (this.toolboxItemDef_ as { categorystyle: string }).categorystyle.replace(/_category$/, "") as Stand; }
  override createIconDom_(): Element {
    const icon = super.createIconDom_();
    icon.classList.toggle("light", !!originOf(`${this.stand}_block`)?.ink);
    icon.innerHTML = pictureOf(this.stand, this.colour_);
    return icon;
  }
  override createLabelDom_(name: string): Element { return super.createLabelDom_(T.shortStands[this.stand] ?? name); }
  protected override createDom_(): HTMLDivElement { const div = super.createDom_(); div.title = this.name_; return div; }
}

/** Over the names of its stands: whose they are. */
class SupplierName extends Blockly.ToolboxItem {
  private readonly div = el("div", "supplier");
  get supplier(): string { return String((this.toolboxItemDef_ as { name?: string }).name); }
  override init(): void { this.div.id = this.getId(); this.div.textContent = (this.toolboxItemDef_ as { short?: string }).short ?? this.supplier; }
  override getDiv(): Element { return this.div; }
  override dispose(): void { this.div.remove(); }
}

/** After the page gave the scripts more room, or less. */
export function resizeWithPalette(ws: Blockly.WorkspaceSvg): void {
  Blockly.svgResize(ws);
  if ((ws.getFlyout() as Palette).fit()) Blockly.svgResize(ws);
  edge();
}
export function refreshPalette(ws: Blockly.WorkspaceSvg): void { (ws.getToolbox() as ShelfList | null)?.refresh(); }
inPalette.show = (b, key) => {
  const group = groupOf(key);
  if (!group) return;
  picked.set(group, key);
  setTimeout(() => { // after the list has given the focus back
    if (b.isDeadOrDying()) return;
    (b.workspace.targetWorkspace!.getFlyout() as Palette).again();
    const near = (q: Blockly.BlockSvg): number => Blockly.utils.Coordinate.distance(q.getRelativeToSurfaceXY(), b.getRelativeToSurfaceXY()); // it can be in several stands
    const front = (b.workspace as Blockly.WorkspaceSvg).getTopBlocks(false).filter((q) => !behind(q) && keyOfBlock(q) === key).sort((p, q) => near(p) - near(q))[0];
    if (front) Blockly.getFocusManager().focusNode(front);
  });
};

/** Before the workspace is made. `width`: null, as usual. */
export function registerPalette(width: number | null): void {
  wanted = width ?? USUAL;
  Blockly.registry.register(Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX, PALETTE, Palette, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX, SHELF_LIST, ShelfList, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, SUPPLIER_NAME, SupplierName, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName, StandButton, true);
}
/** The edge to take hold of. Twice on it: as wide as usual again. `changed` is told once, on letting go. */
export function letPaletteWiden(host: HTMLElement, ws: Blockly.WorkspaceSvg, label: string, changed: (width: number | null) => void): void {
  const flyout = ws.getFlyout() as Palette, grip = el("div", "palette-edge");
  grip.title = label;
  host.append(grip);
  edge = () => { grip.style.left = `${flyout.getX() + flyout.getWidth()}px`; };
  let back = 0;
  const show = (): void => { flyout.again(); Blockly.svgResize(ws); };
  const set = (w: number): void => { cancelAnimationFrame(back); wanted = Math.max(LEAST, w); past = 0; show(); };
  const settle = (): void => { if (flyout.fit()) Blockly.svgResize(ws); edge(); };
  /** The edge goes on with the hand a little when it can go no further, and springs back when it is let go. */
  const pull = (w: number): void => { set(w); past = w - flyout.rest; settle(); };
  const spring = (from: number, since = performance.now()): void => {
    const t = Math.min(1, (performance.now() - since) / 220);
    past = t < 1 ? from * (1 - t) ** 3 : 0;
    settle();
    if (past) back = requestAnimationFrame(() => spring(from, since));
  };
  letEdgeMove(grip, {
    hold(e) {
      if (ws.isDragging()) return null;
      Blockly.hideChaff();
      cancelAnimationFrame(back); past = 0;
      const from = e.clientX - flyout.getWidth();
      return (at) => pull(at.clientX - from);
    },
    done: () => { wanted = flyout.rest; changed(wanted); spring(past); },
    usual: () => { set(USUAL); changed(null); },
  });
  edge();
}
