// The formula: a block with one socket, and what is in it is written as in a textbook (formula-look.ts). It gives the value of what is in it, no more.
// After it there can be "where x = …": a name for a value, which means something in this formula and nowhere else. The name is a tile, as the letter of a sum is: dragged, it
// gives a piece to use, tapped, it can be changed, and left empty its line goes away. The word "where" is a button and adds one: a plus would be read as part of the formula. They all stand on the
// line of the formula; dragged down by the grip in front of it, one starts a new line, as any parameter does (param-lines.ts).
// Saved in extraState: see project.ts. created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { Control, paint, roundedBox } from "./controls.ts";
import { DummyInput, type Giver } from "./dummies.ts";
import { startsRow } from "./param-lines.ts";
import { quietly } from "./procedure-blocks.ts";
import { WHERE, WHERE_NAME } from "./project.ts";
import { setAside } from "./source-field.ts";
import { T } from "./strings.ts";
import { TileDrag } from "./sum-blocks.ts";

type Formula = Blockly.BlockSvg & Giver & {
  /** The ids of its lines, in order. */
  where: readonly string[];
  /** What was typed into lines that went away, and what they were called, in case that is undone. */
  typed: Map<string, Blockly.serialization.blocks.State>;
  called: Map<string, string>;
};
const HEAD = "HEAD", ZERO: Blockly.serialization.blocks.State = { type: "la_number", fields: { NUM: 0 } };
/** The name on a line: there always is one. */
class NameField extends DummyInput {
  protected override colour(): string { return (this.getSourceBlock() as Blockly.BlockSvg).getColour(); }
  protected override unnamed(): void {}
  private emptied = false;
  /** There always is a name; what was typed last says whether the line is wanted. */
  protected override doClassValidation_(text?: unknown): string { const to = super.doClassValidation_(text); this.emptied = !to; return to || (this.getValue() ?? NAMES[0]!); }
  override onFinishEditing_(): void {
    const b = this.getSourceBlock() as Formula | null;
    if (this.emptied && b) setTimeout(() => change(b, b.where.filter((id) => WHERE_NAME + id !== this.name))); // after the editor has closed
    this.emptied = false;
  }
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
/** In front of a name, to take hold of its line: a comma where it goes on on the same line, else only the grip. */
class LineWord extends Blockly.FieldLabel {
  constructor() { super(T.formulaAnd); }
  protected override getDisplayText_(): string {
    const input = this.getParentInput(), b = this.getSourceBlock() as Formula | null;
    return !b || !input || input.name === WHERE + b.where[0] || startsRow(input) ? "" : T.formulaAnd;
  }
  /** It depends on where it stands, so it is looked at each time. */
  override getSize(): Blockly.utils.Size {
    this.isDirty_ = true;
    const s = super.getSize();
    return this.getDisplayText_() ? s : this.size_ = new Blockly.utils.Size(6, s.height);
  }
}
const NAMES = ["x", "y", "z", "u", "v", "w"];
/** The first that none of its lines has. */
const freeName = (b: Formula): string => { const used = new Set(b.where.map((id) => b.getFieldValue(WHERE_NAME + id))); return NAMES.find((q) => !used.has(q)) ?? NAMES[0]!; };
const written = (b: Formula): string => JSON.stringify(b.saveExtraState!(true) ?? null).replace(/^null$/, "");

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
  b.appendDummyInput(HEAD).appendField(new Control("press", T.formulaWhere, () => { const id = crypto.randomUUID(); b.called.set(id, freeName(b)); change(b, [...b.where, id]); }));
  for (const id of b.where) {
    if (!b.getInput(WHERE + id)) {
      b.appendValueInput(WHERE + id).appendField(new LineWord()).appendField(new NameField(b.called.get(id) ?? NAMES[0]!) as Blockly.Field, WHERE_NAME + id).appendField("=")
        .connection!.setShadowState(b.typed.get(id) ?? ZERO);
    }
    b.moveInputBefore(WHERE + id, null);
  }
}
function change(b: Formula, to: readonly string[]): void {
  if (b.isInFlyout || b.isDeadOrDying()) return;
  step(() => {
    setAside(b, new Set(["BODY", ...to.map((id) => WHERE + id)]));
    const before = written(b);
    b.where = to;
    quietly(() => draw(b));
    Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE) as typeof Blockly.Events.BlockChange)(b, "mutation", null, before, written(b)));
  });
}

export function registerFormulaBlocks(): void {
  Blockly.Extensions.registerMutator("la_formula", {
    saveExtraState(this: Formula) { return this.where.length ? { where: [...this.where] } : null; },
    loadExtraState(this: Formula, s: { where?: string[] }) { this.where = [...s.where ?? []]; quietly(() => draw(this)); },
  }, function (this: Formula) {
    this.where = [];
    this.dummies = () => this.where.map((id) => ({ id, name: String(this.getFieldValue(WHERE_NAME + id)), tile: this.getField(WHERE_NAME + id) as unknown as NameField, within: "BODY" }));
    this.typed = new Map(); this.called = new Map();
    this.setDragStrategy(new TileDrag(this));
    quietly(() => draw(this));
  });
}
