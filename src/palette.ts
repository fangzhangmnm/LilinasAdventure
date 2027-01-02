// The palette of blocks: as wide as the person wants it, not as wide as its widest block. What does not fit is scrolled to sideways: the scrollbar under
// it, a trackpad, or Shift and the wheel. Its right edge is taken hold of; how wide it is and where it is scrolled to is remembered on this device (view.ts), not in the project.
// created 2026-12-29 by Claude Opus 5.6 · Claude Code
import { ContinuousCategory, ContinuousFlyout, ContinuousToolbox, RecyclableBlockFlyoutInflater } from "@blockly/continuous-toolbox";
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { letEdgeMove } from "./drag-edge.ts";
import { isUse } from "./procedures.ts";
import { FOR, IF, TABLE, isBoard, isSpawn } from "./project.ts";
import { ORIGINS, type Origin, buttonOf } from "./origins.ts";
import { ABREAST, BESIDE, type Stand, type Supplier, originOf } from "./shelves.ts";
import { nameDummies } from "./dummies.ts";
import { SUPPLIER_LOOKS, pictureOf } from "./stand-looks.ts";
import { LANGUAGE, T } from "./strings.ts";
import { SWAP, inPalette, keyOfBlock } from "./swap-field.ts";
import { WAY, groupOf, typeOf, wayOf } from "./swap-groups.ts";
import type { PalettePlace } from "./view.ts";
import { CAPTIONS } from "./words/captions.ts";

export const PALETTE = "LilinaPalette", SHELF_LIST = "LilinaShelfList", SUPPLIER_NAME = "supplier";
/** CSS pixels. To begin with most blocks fit; the least still shows what a block is. */
const USUAL = 190, LEAST = 90;
/** The bar over the list and the palette (shelf-top.ts): both begin under it. The list is told in styles.css. */
export const TOP = 46;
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
  if (!(e instanceof Blockly.BlockSvg) || e.type === FOR || (e.type === IF && e.saveExtraState?.())) return undefined; // the one with an "else" is there to be found: it is not another kind; and the loops that count, along one axis and along two
  return rowOf(e) ? undefined : groupOf(keyOfBlock(e));
}
const isScience = (b: Blockly.BlockSvg): boolean => originOf(b.getStyleName()) === ORIGINS.science || b.type === "la_number";
/** Those that stand side by side with it. */
const rowOf = (b: Blockly.BlockSvg): readonly string[] | undefined => ABREAST.find((q) => q.includes(b.type)) ?? BESIDE.find((q) => q.includes(keyOfBlock(b)));
/** How high the line over a block is, in units of the blocks, and how much of that its letters are above. */
const CAPTION = 20, LETTERS = 13;
/** What the small line over it says. `row`: it is the first of several. */
export function captionOf(b: Blockly.Block, row?: readonly string[]): string | undefined {
  const all = CAPTIONS[LANGUAGE], key = keyOfBlock(b), plain = [key, b.type].map((k) => all[k]).find(Boolean);
  if (row) return all[`${row[0]}+`];
  if (b.type === TABLE) return all[`${TABLE}:${(b as Blockly.Block & { shape?: readonly number[] }).shape?.length}`];
  return b.type === "la_number" ? all[`la_number:${b.getFieldValue("NUM")}`] : plain;
}
/** The one of each group that was picked last, for as long as the page is open. */
const picked = new Map<readonly string[], string>();
const behind = (e: unknown): boolean => e instanceof Blockly.BlockSvg && e.getSvgRoot().classList.contains(BEHIND);

/** What the menus on it offer that are made anew each time: they may ask the project, or go by whose scripts are open. null: more of it than its menus does, such as the variables there are. */
function menusSay(b: Blockly.Block): string | null {
  if (isBoard(b.type) || isSpawn(b.type) || isUse(b.type)) return null;
  let all = "";
  for (const input of b.inputList) {
    for (const f of input.fieldRow) {
      if (f.referencesVariables()) return null;
      if (f instanceof Blockly.FieldDropdown && f.isOptionListDynamic() && f.name !== SWAP) all += JSON.stringify(f.getOptions(false));
    }
    const inside = input.connection?.targetBlock(), more = inside ? menusSay(inside) : "";
    if (more === null) return null;
    all += more;
  }
  return all;
}
/** Filling the palette again takes what is there already, if it would come out the same: making all of it takes a quarter of a second, and a game may be running. `said`: of each one, what
    the palette says of it and what its menus said when it was made. `kept`: those that are not in the palette now, off the page, by the former. A thing nobody can tell this of is made
    again every time. (The plugin's own way knows a block by its type alone; here a type is there more than once.) */
const said = new WeakMap<object, { key: string; menus: string }>(), kept = new Map<string, Blockly.FlyoutItem[]>();
/** Of one kind. The same block of several sprites differs in its menus. */
const MOST_KEPT = 6;
const rootOf = (item: Blockly.FlyoutItem): Element => { const e = item.getElement(); return e instanceof Blockly.BlockSvg ? e.getSvgRoot() : e.getFocusableElement(); };
const menusOf = (item: Blockly.FlyoutItem): string | null => { const e = item.getElement(); return e instanceof Blockly.BlockSvg ? menusSay(e) : ""; };
type Load = (info: object, flyout: Blockly.IFlyout) => Blockly.FlyoutItem;
function loadKept(kind: string, info: object, flyout: Blockly.IFlyout, load: Load): Blockly.FlyoutItem {
  const key = kind + JSON.stringify({ ...info, enabled: undefined }), list = kept.get(key) ?? []; // Blockly writes `enabled` into it
  const at = list.findIndex((q) => said.get(q.getElement())!.menus === menusOf(q));
  if (at >= 0) {
    const [old] = list.splice(at, 1), root = rootOf(old!);
    if (!root.isConnected) flyout.getWorkspace().getCanvas().append(root);
    return old!;
  }
  const item = load(info, flyout), menus = menusOf(item);
  if (menus !== null) said.set(item.getElement(), { key, menus });
  return item;
}
/** Whether it is kept. */
function keep(item: Blockly.FlyoutItem): boolean {
  const key = said.get(item.getElement())?.key;
  if (key !== undefined) kept.set(key, [...(kept.get(key) ?? []), item]);
  return key !== undefined;
}
class KeepingBlocks extends RecyclableBlockFlyoutInflater {
  override load(info: object, flyout: Blockly.IFlyout): Blockly.FlyoutItem { return loadKept("block", info, flyout, (i, f) => super.load(i, f)); }
  override disposeItem(item: Blockly.FlyoutItem): void { if (!keep(item)) super.disposeItem(item); }
}
class KeepingButtons extends Blockly.ButtonFlyoutInflater {
  override load(info: object, flyout: Blockly.IFlyout): Blockly.FlyoutItem { return loadKept("button", info, flyout, (i, f) => super.load(i, f)); }
  override disposeItem(item: Blockly.FlyoutItem): void { if (!keep(item)) super.disposeItem(item); }
}
class KeepingLabels extends Blockly.LabelFlyoutInflater {
  override load(info: object, flyout: Blockly.IFlyout): Blockly.FlyoutItem { return loadKept("label", info, flyout, (i, f) => super.load(i, f)); }
  override disposeItem(item: Blockly.FlyoutItem): void { if (!keep(item)) super.disposeItem(item); }
}

let wanted = USUAL;
/** Where it is scrolled to, one place for all scripts; and who is told when a person scrolls it. */
let place: PalettePlace | null = null, scrolled = (_: PalettePlace): void => {};
/** How far the hand is past the widest or the narrowest it can be, CSS pixels; 0 when nobody holds the edge. The edge gives way, less and less, and never more than GIVE. */
let past = 0;
const GIVE = 70, stretched = (d: number): number => Math.sign(d) * GIVE * (1 - 1 / (Math.abs(d) / (GIVE * 1.8) + 1));
class Palette extends ContinuousFlyout {
  /** Square: it ends at the bar. */
  override readonly CORNER_RADIUS = 0;
  override getFlyoutScale(): number { return this.targetWorkspace.options.zoomOptions.startScale; }
  /** Blockly asks for a reflow on every step of a pinch, even at the zoom limits. Only new contents,
      edits in this flyout and explicit changes of width or choice (again) affect its layout. */
  private needsLayout = false;
  override reflow(): void {
    if (!this.needsLayout) return;
    this.needsLayout = false;
    super.reflow();
  }
  override init(target: Blockly.WorkspaceSvg): void {
    super.init(target);
    const inside = this.getWorkspace();
    inside.addChangeListener((e) => {
      if (e.type === Blockly.Events.VIEWPORT_CHANGE) this.notePlace();
      // Flyout.show installs its reflow listener after this one.
      if (e.type === Blockly.Events.BLOCK_CHANGE || e.type === Blockly.Events.BLOCK_FIELD_INTERMEDIATE_CHANGE) this.needsLayout = true;
      if (e.type !== Blockly.Events.BLOCK_CHANGE) return;
      const b = inside.getBlockById((e as Blockly.Events.BlockChange).blockId ?? "")?.getRootBlock();
      if (b) said.delete(b); // changed in the palette: it is made again
    });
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
  /** Filled again: not a scroll of a person's, and what stands where may have changed. */
  override show(what: Blockly.utils.toolbox.FlyoutDefinition | string): void {
    this.needsLayout = true;
    super.show(what);
    nameDummies(this.getWorkspace());
    this.dropKept(MOST_KEPT);
    for (const item of [...kept.values()].flat()) rootOf(item).remove();
    this.toPlace();
    filled();
  }
  /** The oldest go, until there are this many of a kind. */
  dropKept(most: number): void {
    for (const list of kept.values()) for (const item of list.splice(0, Math.max(0, list.length - most))) { said.delete(item.getElement()); this.getInflaterForType(item.getType())?.disposeItem(item); }
  }
  private stands(): [Stand, number][] {
    const at = (this as unknown as { scrollPositions: Map<string, number> }).scrollPositions;
    return (Object.keys(T.stands) as Stand[]).flatMap((k): [Stand, number][] => { const y = at.get(T.stands[k]); return y === undefined ? [] : [[k, y]]; }).sort((a, b) => a[1] - b[1]);
  }
  /** What toPlace() last set, in units of its own. Being there is nothing new. */
  private put = 0;
  private notePlace(): void {
    const y = -this.workspace_.scrollY / this.workspace_.scale;
    if (Math.abs(y - this.put) < 1) return;
    const [stand, top] = this.stands().filter(([, t]) => t <= y + 1).at(-1) ?? [];
    if (stand === undefined) return;
    this.put = y;
    place = { stand, down: Math.max(0, Math.round(y - top!)) };
    scrolled(place);
  }
  /** The director has fewer stands. Without the one it was at it stays where it is, and that is not remembered. */
  private toPlace(): void {
    const top = this.stands().find(([k]) => k === place?.stand)?.[1];
    if (place && top !== undefined) this.workspace_.scrollbar?.setY((top + place.down) * this.workspace_.scale);
    this.put = -this.workspace_.scrollY / this.workspace_.scale;
    (this as unknown as { selectCategoryByScrollPosition: (y: number) => void }).selectCategoryByScrollPosition(-this.workspace_.scrollY); // the names on the left may be new ones
  }
  protected override positionAt_(width: number, height: number, x: number, y: number): void { super.positionAt_(width, Math.max(0, height - TOP), x, y + TOP); }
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
      // The three placement choices swap within a lifetime. Both lifetimes need a draggable front.
      const first = group && here.get(group)?.[0];
      if (first && isSpawn(first.type) && first.getFieldValue("LIFE") !== (e as Blockly.BlockSvg).getFieldValue("LIFE")) over();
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
    const canvas = this.workspace_.getCanvas();
    for (const old of canvas.querySelectorAll(":scope > .la-caption")) old.remove();
    const front = this.front(contents), first = new Map<Blockly.BlockSvg, Blockly.BlockSvg>(); // of a group: the one shown, by the one in whose place it is
    for (const [q, place] of front) if (!behind(q)) first.set(place, q);
    let skip = false, x = start, y = this.MARGIN, tall = 0, row: readonly string[] | undefined, bottom = 0, named = true;
    for (const item of contents) {
      const own = item.getElement(), gap = item.getType() === "sep", place = own instanceof Blockly.BlockSvg ? front.get(own) : undefined;
      if (!gap) skip = place !== undefined && place !== own; // with the gap under it
      if (skip) { if (gap) { const g = own.getBoundingRectangle(); own.moveBy(start - g.left, y - g.top); } continue; }
      const e = place ? first.get(place)! : own, r = e.getBoundingRectangle();
      const mine = e instanceof Blockly.BlockSvg ? rowOf(e) : undefined;
      if (gap && row) { tall = Math.max(tall, r.getHeight()); continue; } // the gap under the last one: only taken when the row is over
      if (row && (mine !== row || x + r.getWidth() > room)) { y += tall; x = start; tall = 0; }
      const label = labelled(item), owner = !!label && isOwner(label);
      if (owner) {
        if (bottom) y = Math.max(y, bottom + OVER_LINE) + UNDER_LINE;
        const group = label.getFocusableElement();
        group.querySelector("line")?.remove();
        if (bottom) Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.LINE, { x1: -start, x2: 4000, y1: -UNDER_LINE, y2: -UNDER_LINE }, group);
      } else if (label && !named && this.toolboxItemIsLabel(item)) y = Math.max(y, bottom + OVER_STAND);
      const line = e instanceof Blockly.BlockSvg && !gap && mine === undefined ? captionOf(e) : e instanceof Blockly.BlockSvg && mine && mine !== row ? captionOf(e, mine) : undefined;
      if (line && isScience(e as Blockly.BlockSvg)) { Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.TEXT, { class: "la-caption", x: start, y: y + LETTERS }, canvas).textContent = line; y += CAPTION; }
      if (!gap) { named = owner; bottom = y + r.getHeight(); }
      e.moveBy(x - r.left, y - r.top);
      if (mine) { x += r.getWidth() + 6; tall = Math.max(tall, r.getHeight() + this.GAP_Y); } else y += r.getHeight();
      row = mine;
    }
    for (const [q, place] of front) if (behind(q)) { const to = first.get(place)!.getBoundingRectangle(), r = q.getBoundingRectangle(); q.moveBy(to.left - r.left, to.top - r.top); }
  }
  /** From its left end again. */
  override scrollToCategory(category: Blockly.ISelectableToolboxItem): void { this.workspace_.scrollbar?.setX(0); super.scrollToCategory(category); }
  again(): void { super.reflow(); (this as unknown as { recordScrollPositions: () => void }).recordScrollPositions(); }
}
let edge = (): void => {};
/** Told when the palette is filled again, and when something in the list on the left is pressed. */
let filled = (): void => {}, listPressed = (): void => {};

/** The names on the left. The palette never closes, so one of them is always the one it shows: pressing that one goes back to where it begins. */
class ShelfList extends ContinuousToolbox {
  /** Every supplier with its stands, as they are in the list. */
  suppliers(): { name: string; stands: StandButton[] }[] {
    const all: { name: string; stands: StandButton[] }[] = [];
    for (const item of this.getToolboxItems()) if (item instanceof SupplierName) all.push({ name: item.supplier, stands: [] }); else if (item instanceof StandButton) all.at(-1)?.stands.push(item);
    return all;
  }
  /** To where a stand begins. Of one that is folded up, its supplier is what is seen in the list. */
  goTo(stand: StandButton): void {
    if (this.getSelectedItem() === stand) this.getFlyout().scrollToCategory(stand); else this.setSelectedItem(stand);
    const supplier = [...this.folds()].find(([q, of]) => of.includes(stand) && !unfolded.has(q.key))?.[0];
    (supplier ?? stand).getDiv()?.scrollIntoView({ block: "nearest" });
  }
  /** The names of the suppliers are in the palette as well; of one that is a single stand it is the name of that. The plugin calls this without `this`. */
  protected override convertToolboxItemToFlyoutItems(item: Blockly.IToolboxItem): Blockly.utils.toolbox.FlyoutItemInfoArray {
    if (item instanceof SupplierName) return item.alone ? [] : [{ kind: "label", text: item.supplier, "web-class": OWNER } as Blockly.utils.toolbox.FlyoutItemInfo];
    const all = super.convertToolboxItemToFlyoutItems(item);
    if (item instanceof StandButton && item.alone) (all[0] as { "web-class"?: string })["web-class"] = OWNER;
    return all;
  }
  /** Each supplier that can be folded up, with its stands. */
  private folds(): Map<SupplierName, StandButton[]> {
    const all = new Map<SupplierName, StandButton[]>();
    let of: SupplierName | null = null;
    for (const item of this.getToolboxItems()) if (item instanceof SupplierName) { of = item; if (of.folds) all.set(of, []); } else if (of?.folds && item instanceof StandButton) all.get(of)!.push(item);
    return all;
  }
  /** What is folded up is still in the palette, and can be scrolled to: then its supplier is the one that is lit. Only a press opens one or shuts it, for what is under it moves. */
  private showFolds(): void {
    const now = this.getSelectedItem();
    for (const [supplier, stands] of this.folds()) {
      const open = unfolded.has(supplier.key);
      supplier.show(open, !open && stands.some((q) => q === now));
      for (const q of stands) { const { classList } = q.getDiv()!; classList.add("inside"); classList.toggle("folded", !open); }
    }
  }
  override render(what: Blockly.utils.toolbox.ToolboxInfo): void {
    super.render(what);
    for (const [supplier, stands] of this.folds()) supplier.pressed = () => {
      listPressed();
      const open = !unfolded.has(supplier.key), here = stands.some((q) => q === this.getSelectedItem());
      if (open) unfolded.add(supplier.key); else unfolded.delete(supplier.key);
      foldsChanged([...unfolded]);
      if (open && !here) this.setSelectedItem(stands[0]!);
      this.showFolds();
      if (open) for (const e of [stands.at(-1)!.getDiv(), supplier.getDiv()]) e?.scrollIntoView({ block: "nearest" });
    };
    this.showFolds();
  }
  protected override selectItem_(before: Blockly.ISelectableToolboxItem | null, now: Blockly.ISelectableToolboxItem): void { super.selectItem_(before, now); this.showFolds(); }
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
    if (pressed instanceof StandButton) listPressed();
  }
}

/** What is round in the list: a picture on the colour of where it is from. */
function dress(icon: HTMLElement, origin: Origin, picture: string): void {
  const { paint, edge } = buttonOf(origin);
  icon.classList.add("categoryBubble");
  icon.classList.toggle("light", !!edge);
  icon.classList.toggle("note", !!origin.note);
  icon.style.background = paint;
  if (edge) icon.style.setProperty("--edge", edge);
  icon.innerHTML = picture;
}
/** A button: the picture of the stand on its colour, and its name, which is shorter here if it has to be. */
class StandButton extends ContinuousCategory {
  private get stand(): Stand { return (this.toolboxItemDef_ as { categorystyle: string }).categorystyle.replace(/_category$/, "") as Stand; }
  /** Its picture and its name once more, to press. */
  again(): HTMLButtonElement {
    const all = el("button", "stand"), icon = el("div");
    dress(icon, originOf(`${this.stand}_block`)!, pictureOf(this.stand, this.colour_));
    all.type = "button"; all.title = this.name_;
    all.append(icon, el("span", "", T.shortStands[this.stand] ?? this.name_));
    return all;
  }
  /** The only one of its supplier. */
  get alone(): boolean { return !!(this.toolboxItemDef_ as { alone?: boolean }).alone; }
  override createIconDom_(): Element {
    const icon = super.createIconDom_();
    dress(icon as HTMLElement, originOf(`${this.stand}_block`)!, pictureOf(this.stand, this.colour_));
    return icon;
  }
  override createLabelDom_(name: string): Element { return super.createLabelDom_(T.shortStands[this.stand] ?? name); }
  protected override createDom_(): HTMLDivElement { const div = super.createDom_(); div.title = this.name_; return div; }
}

/** Over the names of its stands: whose they are. One of ours is only said; one that folds is a button; of one with a single stand there is a line, and the stand says the rest. */
class SupplierName extends Blockly.ToolboxItem {
  private readonly div = el("div", "supplier");
  private get said(): { supplier: Supplier["key"]; name: string; short?: string; folds: boolean; alone: boolean } { return this.toolboxItemDef_ as never; }
  get supplier(): string { return this.said.name; }
  get key(): string { return this.said.supplier; }
  get folds(): boolean { return this.said.folds; }
  get alone(): boolean { return this.said.alone; }
  pressed = (): void => {};
  override init(): void {
    const { div } = this, name = this.said.short ?? this.supplier, look = SUPPLIER_LOOKS[this.said.supplier];
    div.id = this.getId();
    if (this.alone) { div.classList.add("alone"); return; }
    if (!this.folds) { div.textContent = name; return; }
    div.classList.add("folds"); div.title = this.supplier; div.tabIndex = 0; div.setAttribute("role", "button");
    const icon = el("div");
    if (look) dress(icon, look.origin, look.picture);
    div.append(icon, el("div", "name", name));
    div.addEventListener("click", () => this.pressed());
    div.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); this.pressed(); } });
  }
  show(open: boolean, on: boolean): void { this.div.classList.toggle("open", open); this.div.classList.toggle("on", on); this.div.setAttribute("aria-expanded", String(open)); }
  override getDiv(): Element { return this.div; }
  override dispose(): void { this.div.remove(); }
}
/** The keys of the suppliers that are open, on this device. */
const unfolded = new Set<string>();
let foldsChanged = (_: readonly string[]): void => {};

/** After the page gave the scripts more room, or less. */
export function resizeWithPalette(ws: Blockly.WorkspaceSvg): void {
  Blockly.svgResize(ws);
  if ((ws.getFlyout() as Palette).fit()) Blockly.svgResize(ws);
  edge();
}
/** Before all blocks get another look: those off the page cannot be measured. */
export function dropKept(ws: Blockly.WorkspaceSvg): void { (ws.getFlyout() as Palette | null)?.dropKept(0); }
export function refreshPalette(ws: Blockly.WorkspaceSvg): void { (ws.getToolbox() as ShelfList | null)?.refresh(); }
inPalette.show = (b, key) => {
  const group = groupOf(key);
  if (!group) return;
  if (rowOf(b) && typeOf(key) === b.type) { b.setFieldValue(wayOf(key), WAY[b.type]!); return; }
  picked.set(group, key);
  setTimeout(() => { // after the list has given the focus back
    if (b.isDeadOrDying()) return;
    (b.workspace.targetWorkspace!.getFlyout() as Palette).again();
    const near = (q: Blockly.BlockSvg): number => Blockly.utils.Coordinate.distance(q.getRelativeToSurfaceXY(), b.getRelativeToSurfaceXY()); // it can be in several stands
    const front = (b.workspace as Blockly.WorkspaceSvg).getTopBlocks(false).filter((q) => !behind(q) && q.getSvgRoot().isConnected && keyOfBlock(q) === key).sort((p, q) => near(p) - near(q))[0];
    if (front) Blockly.getFocusManager().focusNode(front);
  });
};

/** Before the workspace is made. `width`: null, as usual; `at`: null, from the top. `open`: the suppliers that are unfolded. `told.shelf` is told where it is after every scroll, `told.unfolded` what is open after every press. */
export function registerPalette(width: number | null, at: PalettePlace | null, open: readonly string[], told: { shelf: (at: PalettePlace) => void; unfolded: (keys: readonly string[]) => void }): void {
  wanted = width ?? USUAL; place = at; scrolled = told.shelf; foldsChanged = told.unfolded;
  for (const key of open) unfolded.add(key);
  for (const [kind, inflater] of [["block", KeepingBlocks], ["button", KeepingButtons], ["label", KeepingLabels]] as const) Blockly.registry.register(Blockly.registry.Type.FLYOUT_INFLATER, kind, inflater, true);
  Blockly.registry.register(Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX, PALETTE, Palette, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX, SHELF_LIST, ShelfList, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, SUPPLIER_NAME, SupplierName, true);
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName, StandButton, true);
}
/** For the bar over it and what is shown in its place (shelf-top.ts). `moved` is told where it is, and how wide, in CSS pixels. */
export function overPalette(ws: Blockly.WorkspaceSvg, told: { moved: (left: number, width: number) => void; filled: () => void; listPressed: () => void }): ShelfList {
  const flyout = ws.getFlyout() as Palette, before = edge;
  edge = () => { before(); told.moved(flyout.getX(), flyout.getWidth()); };
  filled = told.filled; listPressed = told.listPressed;
  edge();
  return ws.getToolbox() as ShelfList;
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
