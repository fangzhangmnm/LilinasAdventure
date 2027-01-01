// Subs, as SymPy calls it: what is in its first socket, worked out with values put in for the names in it. How it is written is no business of it (formula-look.ts).
// After it stands "x = …": a name for a value, which means something in this formula and nowhere else. The name is a tile, as the letter of a sum is: dragged, it
// gives a piece to use, and tapped, it can be changed. The button after them, "x =", adds one: a plus would be read as part of the formula. They all stand on the
// line of the formula; dragged down by the grip in front of it, one starts a new line, as any parameter does (param-lines.ts), and dragged onto the palette it is gone.
// Saved in extraState: see project.ts. created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Control, paint, roundedBox } from "./controls.ts";
import { DummyInput, type Giver } from "./dummies.ts";
import { type Block, type Gripped, startsRow } from "./param-lines.ts";
import { quietly } from "./procedure-blocks.ts";
import { WHERE, WHERE_NAME } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { TileDrag } from "./sum-blocks.ts";

type Formula = Block & Giver & {
  /** The ids of its lines, in order. */
  where: readonly string[];
  /** What was typed into lines that went away, and what they were called, in case that is undone. */
  typed: Map<string, Blockly.serialization.blocks.State>;
  called: Map<string, string>;
};
const HEAD = "HEAD", ZERO: Blockly.serialization.blocks.State = { type: "la_number", fields: { NUM: 0 } };
/** The name on a line: there always is one. */
export class NameField extends DummyInput {
  protected override colour(): string { return (this.getSourceBlock() as Blockly.BlockSvg).getColour(); }
  protected override unnamed(): void {}
  /** Left empty, it keeps the one it had. */
  protected override doClassValidation_(text?: unknown): string { return super.doClassValidation_(text) || (this.getValue() ?? NAMES[0]!); }
  override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-where"); }
  /** Narrow, for several stand side by side; written as it is in the formula. */
  protected override updateSize_(): void {
    if (!this.fieldGroup_ || !this.textElement_) return;
    const h = this.getConstants()!.FIELD_BORDER_RECT_HEIGHT, words = Blockly.utils.dom.getTextWidth(this.textElement_), w = Math.max(HIGH, words + 16);
    paint(this.fieldGroup_, roundedBox(0, (h - HIGH) / 2, w, HIGH, HIGH / 2), "dummy", this.colour());
    this.size_ = new Blockly.utils.Size(w, h);
    this.positionTextElement_((w - words) / 2, words);
    this.positionBorderRect_();
  }
}
/** The tile of a name. */
const HIGH = 26;
/** In front of a name, to take hold of its line: the grip, and before that a comma where the line goes on. */
class LineWord extends Blockly.FieldLabel implements Gripped {
  gripAt = 0;
  constructor() { super(T.subsAnd); }
  protected override getDisplayText_(): string {
    const input = this.getParentInput();
    return !input || startsRow(input) ? "" : T.subsAnd;
  }
  /** It depends on where it stands, so it is looked at each time. */
  override getSize(): Blockly.utils.Size {
    this.isDirty_ = true;
    const s = super.getSize(), words = this.getDisplayText_() ? s.width : 0;
    this.gripAt = words + 4;
    return this.size_ = new Blockly.utils.Size(words + 9, s.height);
  }
}
const NAMES = ["x", "y", "z", "u", "v", "w"];
/** The first that none of its lines has. */
const freeName = (b: Formula): string => { const used = new Set(b.where.map((id) => b.getFieldValue(WHERE_NAME + id))); return NAMES.find((q) => !used.has(q)) ?? NAMES[0]!; };
/** Adds a name, and says which. */
class More extends Control {
  constructor() { super("press", `${NAMES[0]} =`, () => { const b = this.getSourceBlock() as Formula, id = crypto.randomUUID(); b.called.set(id, freeName(b)); change(b, [...b.where, id]); }); }
  protected override getDisplayText_(): string { const b = this.getSourceBlock() as Formula | null; return b ? `${freeName(b)} =` : super.getDisplayText_(); }
  protected override initView(): void { super.initView(); this.fieldGroup_!.classList.add("la-where"); }
  /** The names can have changed, so it is looked at each time. */
  override getSize(): Blockly.utils.Size { this.isDirty_ = true; return super.getSize(); }
}
const written = (b: Formula): string => JSON.stringify(b.saveExtraState!(true) ?? null).replace(/^null$/, "");

/** In the palette, before it is copied out of there: each copy has lines with ids of its own, and what stands for one of them in it goes along. Its fields and sockets are written after this. */
function renew(b: Formula): void {
  const pieces = b.getDescendants(false) as (Blockly.Block & { index?: string })[];
  b.where = b.where.map((id) => {
    const to = crypto.randomUUID();
    b.getInput(WHERE + id)!.name = WHERE + to; b.getField(WHERE_NAME + id)!.name = WHERE_NAME + to;
    for (const q of pieces) if (q.index === id) q.index = to;
    return to;
  });
}

function draw(b: Formula): void {
  for (const i of [...b.inputList]) {
    const id = i.name.startsWith(WHERE) ? i.name.slice(WHERE.length) : undefined;
    if (i.name === "BODY" || id !== undefined && b.where.includes(id)) continue;
    if (id !== undefined) {
      const shadow = i.connection!.getShadowState(true);
      if (shadow) b.typed.set(id, shadow);
      b.called.set(id, String(b.getFieldValue(WHERE_NAME + id)));
    }
    b.removeInput(i.name);
  }
  for (const id of b.where) {
    if (!b.getInput(WHERE + id)) {
      b.appendValueInput(WHERE + id).appendField(new LineWord()).appendField(new NameField(b.called.get(id) ?? NAMES[0]!) as Blockly.Field, WHERE_NAME + id).appendField("=")
        .connection!.setShadowState(b.typed.get(id) ?? ZERO);
    }
    b.moveInputBefore(WHERE + id, null);
  }
  b.appendDummyInput(HEAD).appendField(new More());
}
function change(b: Formula, to: readonly string[]): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    setAside(b, new Set(["BODY", ...to.map((id) => WHERE + id)]));
    const before = written(b);
    // what stood on a line behind one that goes stays on that line
    if (b.breaks) b.breaks = [...new Set(b.breaks.flatMap((q) => { const i = b.where.findIndex((id) => WHERE + id === q), next = b.where.slice(i).find((id) => to.includes(id)); return i < 0 ? [q] : next ? [WHERE + next] : []; }))];
    b.where = to;
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
  });
}
/** With the value in it, as when a block is thrown away. */
function lose(b: Formula, input: string): void {
  step(() => {
    const child = b.getInputTargetBlock(input);
    if (child && !child.isShadow()) child.dispose(false);
    change(b, b.where.filter((id) => WHERE + id !== input));
  });
}

export function registerSubsBlocks(): void {
  Blockly.Extensions.registerMutator("la_subs", {
    saveExtraState(this: Formula) { if (this.isInFlyout) renew(this); return this.where.length ? { where: [...this.where] } : null; },
    loadExtraState(this: Formula, s: { where?: string[] }) { this.where = [...s.where ?? []]; quietly(() => draw(this)); },
  }, function (this: Formula) {
    this.where = [];
    this.lose = (input) => lose(this, input);
    this.dummies = () => this.where.map((id) => ({ id, name: String(this.getFieldValue(WHERE_NAME + id)), tile: this.getField(WHERE_NAME + id) as unknown as NameField, within: "BODY" }));
    this.typed = new Map(); this.called = new Map();
    this.setDragStrategy(new TileDrag(this));
    quietly(() => draw(this));
  });
}
