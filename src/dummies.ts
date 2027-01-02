// Dummy variables on the workspace: names that count only inside the block that gives them, as the index of a sum or a parameter. The block that gives one has a tile of it, a piece is that tile taken off.
// Here is how both are drawn, and that every one of them shows what its source is called now. What gives them, and what they are worth, is none of this file's business: a block says so with `dummies` and `dummyId`.
// created 2026-12-30 by Claude Code, out of what sum-blocks.ts and procedure-blocks.ts each did for their own
import * as Blockly from "blockly/core";
import { type IconName, roomOf } from "./control-looks.ts";
import { drawIcon, paint, roundedBox } from "./controls.ts";
import { type Mark, animalOf, drawingOf } from "./dummy-looks.ts";
import type { PortType } from "./procedures.ts";
import { dummyOn } from "./origins.ts";
import { T } from "./strings.ts";

const { createSvgElement, getTextWidth } = Blockly.utils.dom, { Size, Svg } = Blockly.utils;

/** What shows a mark: a tile, or what is written on a piece. */
export interface Marked { showMark: (mark: Mark | null, icon?: PortType) => void }
/** `number`: the animal it has while it has no name. `within`: the input it counts in, null for all that hangs below the block. `holds`: the only thing it can be. `style`: of its pieces, where they are not what they always are. */
export interface Dummy { id: string; name: string; number?: number; holds?: PortType; tile: Marked; within: string | null; style?: string }
export type Giver = Blockly.Block & { dummies?: () => Dummy[] };
/** `dummyId` is null on a piece that does not know yet. */
export type Piece = Blockly.Block & { dummyId?: () => string | null };

/** What a piece says when what it came from is gone. */
const LOST = "?";
const callOf = (d: Dummy): string => d.name || T.animals[animalOf(d.number ?? 1)];

/** How many around it are called the same: it is told apart from those by its dot. */
function depth(giver: Blockly.Block, name: string): number {
  let n = 0;
  for (let inner = giver, b = giver.getParent() as Giver | null; b; inner = b, b = b.getParent()) {
    const at = b.getInputWithBlock(inner)?.name ?? null;
    if (b.dummies?.().some((q) => q.name === name && q.within === at)) n++;
  }
  return n;
}

/** Every tile and every piece shows its source as that is now. After anything on the workspace has changed. */
export function nameDummies(ws: Blockly.Workspace): void {
  const all = ws.getAllBlocks(false), known = new Map<string, { text: string; mark: Mark; holds: PortType | undefined; style: string | undefined }>();
  for (const b of all as Giver[]) if (b.dummies && !b.isInsertionMarker()) for (const d of b.dummies()) {
    const mark = d.name ? { spot: depth(b, d.name) } : { animal: d.number ?? 1 };
    known.set(d.id, { text: callOf(d), mark, holds: d.holds, style: d.style });
    d.tile.showMark(mark, d.holds);
  }
  Blockly.Events.disable(); // follows from the source: undoing what happened there undoes this
  try {
    for (const b of all as Piece[]) {
      const id = b.dummyId?.();
      if (id === undefined || id === null) continue;
      const field = b.getField("NAME") as DummyField, it = known.get(id);
      if (it?.style && b.getStyleName() !== it.style) b.setStyle(it.style);
      field.showMark(it?.mark ?? null, it?.holds);
      if (field.getValue() !== (it?.text ?? LOST)) field.setValue(it?.text ?? LOST);
    }
  } finally { Blockly.Events.enable(); }
}

/** Where its middle is, and where the words after it begin; how much is left after them. An animal is alone in a circle. */
const DOT = 14, WORDS = 24, END = 12, GROWN = 1.1;
/** On both sides of the circle of a tile: it is there to be taken hold of. */
const HOLD = 4;
const same = (a: Mark | null, b: Mark | null): boolean => JSON.stringify(a) === JSON.stringify(b);

interface Laid { width: number; words: number }
/** `raised`: the tile on the block that gives it; otherwise the block behind it is the shape. `colour`: of the origin, or of that block. */
function draw(root: SVGElement, mark: Mark | null, icon: IconName | undefined, words: number, h: number, colour: string, raised: boolean): Laid {
  const alone = !!mark && "animal" in mark, from = raised && alone ? HOLD : 0, before = mark ? WORDS : END, start = before + (alone ? 0 : roomOf(icon)), w = alone ? h : start + words + END;
  if (raised) paint(root, roundedBox(from, 0, w, h, h / 2), "dummy", colour);
  const g = root.querySelector<SVGGElement>(":scope > .la-mark") ?? createSvgElement(Svg.G, { class: "la-mark" }, root);
  g.setAttribute("transform", `translate(${from + (alone ? h / 2 : DOT)} ${h / 2})${alone ? ` scale(${GROWN})` : ""}`);
  g.innerHTML = mark ? drawingOf(mark)(0, 0, raised ? dummyOn(colour).face : colour) : "";
  drawIcon(root, alone ? undefined : icon, from + before, h);
  return { width: w + 2 * from, words: from + start };
}

/** The name of a dummy variable with its mark. As it is in the definition of a block it is what is written on a piece; made with a colour, a tile. */
export class DummyField extends Blockly.Field<string> implements Marked {
  static override fromJson(): DummyField { return new DummyField(""); }
  override EDITABLE = false;
  override SERIALIZABLE = false;
  private mark: Mark | null = { animal: 1 };
  private icon: IconName | undefined;
  private readonly colour: string | undefined;
  constructor(text: string, colour?: string) {
    super(Blockly.Field.SKIP_SETUP);
    this.colour = colour;
    if (text) this.mark = { spot: 0 };
    this.setValue(text);
  }
  showMark(mark: Mark | null, icon?: PortType): void {
    if (same(mark, this.mark) && icon === this.icon) return;
    this.mark = mark;
    this.icon = icon;
    this.setTooltip(icon ? T.portKinds[icon] : null);
    this.forceRerender();
  }
  protected override getDisplayText_(): string { return this.mark && "animal" in this.mark ? "" : super.getDisplayText_(); }
  protected override initView(): void {
    this.createTextElement_();
    this.fieldGroup_!.classList.add("la-dummy", ...(this.colour ? ["la-tile"] : []));
  }
  protected override updateSize_(): void {
    if (!this.fieldGroup_ || !this.textElement_) return;
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, words = getTextWidth(this.textElement_);
    const laid = draw(this.fieldGroup_, this.mark, this.icon, words, h, this.colour ?? (this.getSourceBlock() as Blockly.BlockSvg).getColour(), !!this.colour);
    this.size_ = new Size(laid.width, h);
    this.positionTextElement_(laid.words, words);
  }
}

/** A tile whose name is written on the block itself. Left empty, it has no name. */
export abstract class DummyInput extends Blockly.FieldTextInput implements Marked {
  private mark: Mark | null = { animal: 1 };
  /** Its name was taken away. */
  protected abstract unnamed(): void;
  /** The colour of where it comes from. */
  protected abstract colour(): string;
  showMark(mark: Mark | null): void { if (!same(mark, this.mark)) { this.mark = mark; this.forceRerender(); } }
  protected override doClassValidation_(text?: unknown): string { return String(text ?? "").trim(); }
  protected override doValueUpdate_(text: string): void {
    const had = this.getValue();
    super.doValueUpdate_(text);
    if (had && !text) this.unnamed();
  }
  override initView(): void { super.initView(); this.fieldGroup_?.classList.add("la-dummy", "la-tile"); }
  protected override updateSize_(): void {
    if (!this.fieldGroup_ || !this.textElement_) return;
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, text = this.getText(), words = text ? getTextWidth(this.textElement_) : 0;
    // by what is written, at once: what is around it is only looked at afterwards
    const mark: Mark | null = text ? (this.mark && "spot" in this.mark ? this.mark : { spot: 0 }) : this.mark && "animal" in this.mark ? this.mark : { animal: 1 };
    const laid = draw(this.fieldGroup_, mark, undefined, words, h, this.colour(), true);
    this.size_ = new Size(laid.width, h);
    this.positionTextElement_(laid.words, words);
    this.positionBorderRect_();
  }
}

export function registerDummies(): void { Blockly.fieldRegistry.register("la_dummy", DummyField as unknown as Blockly.fieldRegistry.RegistrableField); }
