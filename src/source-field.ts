// The block whose sockets grow out of what is written on it: text with holes.
// What is written is the only thing saved; the sockets follow from it. Tapping it opens a sheet (source-sheet.ts).
// A variable in a slot is shown in the text itself, in every hole of that name, and its slot is not listed again to the right.
// It can be dragged out of any of these holes: they are one slot, so all of them are empty then.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { LinesDrag } from "./block-lines.ts";
import { pressedOn } from "./drag-piece.ts";
import { isParamBlock } from "./procedures.ts";
import { CONSTANT_BLOCK, INDEX_BLOCK, NAME_BLOCK } from "./project.ts";
import { readMarks, readTemplate, withHole } from "./template.ts";
import { SLOT, slotName } from "./vm.ts";

/** Filled in by the editor: lets the person change the text. Resolves to null when it stays as it is. */
export const sheet = { open: async (_source: string, _template = true): Promise<string | null> => null };

/** Blocks that are only a name: a variable, a constant, a parameter, the letter of a sum. */
export const isName = (b: Blockly.Block): boolean => b.type === NAME_BLOCK || b.type === CONSTANT_BLOCK || b.type === INDEX_BLOCK || isParamBlock(b.type);
const nameOn = (b: Blockly.Block): string => [...b.getFields()].map((f) => f.getText()).join(" ");

/** Blocks that are not drawn, because they are shown in the text. */
const folded = new WeakSet<Blockly.BlockSvg>();
/** What was changed while it was not drawn has been measured as nothing. */
function drawAgain(b: Blockly.BlockSvg): void {
  folded.delete(b);
  b.getSvgRoot().style.display = "block";
  b.outputConnection!.setTracking(true);
  b.markDirty();
  b.render();
}
function unfold(input: Blockly.Input): void {
  if (input.isVisible()) return;
  input.setVisible(true);
  const b = input.connection?.targetBlock() as Blockly.BlockSvg | null;
  if (b && folded.has(b)) drawAgain(b);
}

/** Blocks in sockets that go away are put down next to this one first, so that undo finds them in the right order. */
export function setAside(block: Blockly.BlockSvg, keep: ReadonlySet<string>): void {
  let row = 0;
  for (const input of [...block.inputList]) {
    const child = input.connection?.targetBlock() as Blockly.BlockSvg | null;
    if (!child || child.isShadow() || keep.has(input.name)) continue;
    unfold(input);
    child.unplug();
    const at = block.getRelativeToSurfaceXY(), from = child.getRelativeToSurfaceXY();
    child.moveBy(at.x + 24 - from.x, at.y + block.height + 16 + 56 * row++ - from.y);
  }
}

const { createSvgElement, getTextWidth } = Blockly.utils.dom, { Svg } = Blockly.utils;
/** Units of the workspace: from line to line, the frame round a hole, what is left free at its two ends and outside of it. */
const LINE = 26, FRAME = 22, INSIDE = 6, OUTSIDE = 2;
/** Between two characters where something can be put in: `at` in what is written, the rest on the field. */
interface Gap { at: number; x: number; line: number }
/** Plain words on one line; `ends` are the places in what is written before each of its characters and after the last one. */
interface Run { el: SVGTextElement; x: number; line: number; words: string; ends: number[] }

/** A literal. Keep Blockly's normal one-line geometry for the many small sockets.
    Line breaks in the value survive editing and saving. Soft wrapping belongs to the editor only. */
class PlainField extends Blockly.FieldTextInput {
  static override fromJson(options: { text?: string }): PlainField { return new PlainField(options.text ?? ""); }
  protected override showEditor_(): void {
    void sheet.open(this.getValue()!, false).then((text) => {
      if (text !== null && !this.getSourceBlock()?.isDeadOrDying()) this.setValue(text);
    });
  }
  protected override render_(): void {
    const group = this.fieldGroup_, c = this.getConstants(), text = this.getValue() ?? "";
    if (!group || !c || !this.textElement_) return;
    for (const el of group.querySelectorAll(".la-literal")) el.remove();
    this.textElement_.style.display = "";
    if (!text.includes("\n")) { super.render_(); return; }
    this.textElement_.style.display = "none";
    const pad = c.FIELD_BORDER_RECT_X_PADDING, top = 3;
    const lines = text.split("\n"), visible = lines.length > 12 ? [...lines.slice(0, 11), "…"] : lines;
    let width = 24;
    for (const [i, line] of visible.entries()) {
      const el = createSvgElement(Svg.TEXT, { class: "blocklyText blocklyFieldText la-literal", x: pad, y: top + (i + 0.5) * LINE, "dominant-baseline": "central" }, group);
      const chars = [...line];
      el.textContent = (chars.length > 100 ? chars.slice(0, 99).join("") + "…" : line).replace(/\s/g, "\u00a0");
      width = Math.max(width, getTextWidth(el) + pad * 2);
    }
    this.size_ = new Blockly.utils.Size(width, top + visible.length * LINE + 3);
    this.positionBorderRect_();
  }
}

export class SourceField extends Blockly.Field<string> {
  static override fromJson(options: object): SourceField { return new SourceField((options as { text: string }).text); }
  override SERIALIZABLE = true;
  /** How much of a long text is shown (Blockly cuts at 50). */
  override maxDisplayLength = 200;

  constructor(text: string) { super(Blockly.Field.SKIP_SETUP); this.setValue(text); }
  /** Nothing that cannot be read ever gets onto a block. */
  protected override doClassValidation_(text?: unknown): string | null {
    if (typeof text !== "string") return null;
    try { readTemplate(text); return text; } catch { return null; }
  }
  protected override doValueUpdate_(text: string): void {
    super.doValueUpdate_(text);
    (this.getSourceBlock() as SourceBlock | null)?.reshape?.();
  }
  protected override initView(): void {
    this.createBorderRect_();
  }

  // ---- what is seen: the lines as they are written, and each hole as its name in a frame ----
  /** What is in the slots, where that is only a name. */
  private names = new Map<string, { text: string; colour: string }>();
  /** Names go into the text and out of the row of slots. After anything on the workspace has changed. */
  fold(): void {
    const b = this.getSourceBlock() as Blockly.BlockSvg | null, names: typeof this.names = new Map();
    for (const input of b?.inputList ?? []) {
      if (!input.name.startsWith(SLOT)) continue;
      const held = input.connection!.targetBlock() as Blockly.BlockSvg | null;
      if (!held || held.isShadow() || !isName(held)) { unfold(input); continue; }
      names.set(input.name.slice(SLOT.length), { text: nameOn(held), colour: held.getColour() });
      if (input.isVisible()) { input.setVisible(false); folded.add(held); }
    }
    if (JSON.stringify([...names]) === JSON.stringify([...this.names])) return;
    this.names = names;
    this.forceRerender();
  }
  private holes: { slot: string; from: number; to: number; frame: SVGElement; words: SVGElement }[] = [];
  private runs: Run[] = [];
  /** Next to a hole, and on a line with nothing on it. */
  private edges: Gap[] = [];
  protected override render_(): void {
    const group = this.fieldGroup_, c = this.getConstants();
    if (!group || !c) return;
    for (const old of group.querySelectorAll(".la-written")) old.remove();
    this.runs = []; this.edges = []; this.holes = [];
    const text = this.getValue()!, all = readMarks(text), marks = all.slice(0, this.maxDisplayLength), pad = c.FIELD_BORDER_RECT_X_PADDING;
    let x = pad, line = 0, widest = 0, run: Run | null = null;
    const write = (words: string, cls = ""): SVGTextElement => {
      const el = createSvgElement(Svg.TEXT, { class: `blocklyText blocklyFieldText la-written ${cls}`, "dominant-baseline": "central", "aria-hidden": "true" }, group);
      el.textContent = words.replace(/\s/g, "\u00a0");
      return el;
    };
    const close = (): void => {
      if (!run) return;
      run.el = write(run.words);
      run.el.setAttribute("x", String(run.x));
      x += getTextWidth(run.el);
      this.runs.push(run);
      run = null;
    };
    const edge = (at: number): void => { this.edges.push({ at, x, line }); };
    edge(0);
    for (const m of marks) {
      if ("slot" in m) {
        close();
        edge(m.from);
        const frame = createSvgElement(Svg.RECT, { class: "la-written la-hole", x: x + OUTSIDE, height: FRAME, rx: 6, ry: 6 }, group);
        const name = this.names.get(m.slot);
        const words = write((name?.text ?? slotName(m.slot)) + m.format, name ? "la-hole-full" : ""), w = getTextWidth(words) + 2 * INSIDE;
        words.setAttribute("x", String(x + OUTSIDE + INSIDE));
        frame.setAttribute("width", String(w));
        if (name) { frame.style.fill = name.colour; frame.classList.add("la-hole-full"); }
        this.holes.push({ slot: m.slot, from: m.from, to: m.to, frame, words });
        for (const el of [frame, words]) el.dataset["line"] = String(line);
        x += w + 2 * OUTSIDE;
        edge(m.to);
      } else if (m.char === "\n") {
        close();
        edge(m.from);
        widest = Math.max(widest, x);
        x = pad; line++;
        edge(m.to);
      } else {
        run ??= { el: null as unknown as SVGTextElement, x, line, words: "", ends: [m.from] };
        run.words += m.char;
        run.ends.push(m.to);
      }
    }
    close();
    if (marks.length < all.length) { edge(text.length); const more = write("…"); more.setAttribute("x", String(x)); more.dataset["line"] = String(line); x += getTextWidth(more); }
    widest = Math.max(widest, x);
    const lines = line + 1;
    this.size_ = new Blockly.utils.Size(widest + pad, Math.max(c.FIELD_BORDER_RECT_HEIGHT, lines * LINE + 6));
    this.top = (this.size_.height - lines * LINE) / 2;
    for (const r of this.runs) r.el.dataset["line"] = String(r.line);
    for (const el of group.querySelectorAll<SVGElement>(".la-written")) {
      const middle = this.top + (Number(el.dataset["line"]) + 0.5) * LINE;
      el.setAttribute("y", String(el instanceof SVGRectElement ? middle - FRAME / 2 : middle));
    }
    this.positionBorderRect_();
  }

  // ---- a variable is held over it, and let go ----
  private top = 0;
  /** The place between two characters that is nearest to a point of the page. */
  private gapAt(p: { x: number; y: number }): Gap {
    const r = this.borderRect_!.getBoundingClientRect(), k = r.width / this.size_.width;
    const x = (p.x - r.left) / k, last = Math.max(...this.edges.map((g) => g.line)), line = Math.min(last, Math.max(0, Math.floor(((p.y - r.top) / k - this.top) / LINE)));
    const gaps = this.edges.filter((g) => g.line === line);
    for (const q of this.runs.filter((r) => r.line === line)) {
      const whole = [...new Intl.Segmenter().segment(q.words)].map((s) => s.index); // not into the middle of an emoji
      for (const i of [...whole, q.words.length]) gaps.push({ at: q.ends[i]!, line, x: q.x + (i ? q.el.getSubStringLength(0, i) : 0) });
    }
    return gaps.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  }
  private holeAt(p: { x: number; y: number }): (typeof this.holes)[number] | undefined {
    return this.holes.find((h) => { const r = h.frame.getBoundingClientRect(); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; });
  }
  private bar: SVGElement | null = null;
  unmark(): void { this.bar?.remove(); this.bar = null; for (const h of this.holes) h.frame.classList.remove("la-aim"); }
  /** Shows where it would go in. */
  mark(p: { x: number; y: number }): void {
    const hole = this.holeAt(p);
    this.unmark();
    if (hole) { for (const h of this.holes) if (h.slot === hole.slot) h.frame.classList.add("la-aim"); return; } // all that would be filled
    const g = this.gapAt(p);
    this.bar = createSvgElement(Svg.RECT, { class: "la-caret", width: 4, height: LINE + 4, rx: 2, ry: 2 }, this.fieldGroup_!);
    this.bar.setAttribute("x", String(g.x - 2));
    this.bar.setAttribute("y", String(this.top + g.line * LINE - 2));
  }
  /** The hole the hand went down on, if there is a name in it. */
  pressed(): { from: number; block: Blockly.BlockSvg; input: Blockly.Input } | null {
    const h = this.holes.find((q) => this.names.has(q.slot) && (pressedOn(q.frame) || pressedOn(q.words)));
    const input = h && this.getSourceBlock()!.getInput(SLOT + h.slot), block = input?.connection?.targetBlock() as Blockly.BlockSvg | null | undefined;
    return h && input && block ? { from: h.from, block, input } : null;
  }
  /** Over a hole: into its slot. Between two characters: a new hole there, with the name of the block; or, when the block was taken
      out of the hole at `from` of this text, that hole goes there as it was written. All in the event group that is open. */
  insert(p: { x: number; y: number }, block: Blockly.BlockSvg, from: number | null): void {
    const home = this.getSourceBlock() as Blockly.BlockSvg, inside = (slot: string): Blockly.Block | null => home.getInput(SLOT + slot)?.connection?.targetBlock() ?? null;
    const what = (b: Blockly.Block): string => { const { type, fields, extraState } = Blockly.serialization.blocks.save(b)!; return JSON.stringify([type, fields, extraState]); };
    const over = this.holeAt(p), moved = this.holes.find((h) => h.from === from), was = this.getValue()!;
    let slot: string;
    if (over) slot = over.slot;
    else {
      const { at } = this.gapAt(p);
      if (moved && !moved.slot.startsWith("#")) { // one without a name is known by its place: that one is made anew
        slot = moved.slot;
        const hole = was.slice(moved.from, moved.to);
        this.setValue(at <= moved.from ? was.slice(0, at) + hole + was.slice(at, moved.from) + was.slice(moved.to) : was.slice(0, moved.from) + was.slice(moved.to, at) + hole + was.slice(at));
      } else {
        const next = withHole(was, at, nameOn(block), (s) => {
          const there = inside(s);
          return !there || (there.isShadow() ? there.getFieldValue("TEXT") === "" : what(there) === what(block));
        });
        slot = next.slot;
        this.setValue(next.text);
      }
    }
    const input = home.getInput(SLOT + slot)!, there = inside(slot);
    unfold(input);
    if (there && !there.isShadow() && what(there) === what(block)) there.dispose(false); // the same one: the block in the hand takes its place
    input.connection!.connect(block.outputConnection!); // anything else that was there is put aside
    this.fold();
  }
  protected override showEditor_(): void {
    void sheet.open(this.getValue()!).then((text) => { if (text !== null && text !== this.getValue() && !this.getSourceBlock()?.isDeadOrDying()) this.change(text); });
  }
  private change(text: string): void {
    const group = Blockly.Events.getGroup();
    if (!group) Blockly.Events.setGroup(true);
    try {
      setAside(this.getSourceBlock() as Blockly.BlockSvg, new Set(readTemplate(text).slots.map((s) => SLOT + s)));
      this.setValue(text);
    } finally { if (!group) Blockly.Events.setGroup(false); }
  }
}

/** Every text on the workspace shows what is in its slots now. */
export function foldNames(ws: Blockly.WorkspaceSvg): void {
  for (const b of ws.getBlocksByType("op_format", false)) { const f = b.getField("TEMPLATE"); if (f instanceof SourceField && !b.isInsertionMarker()) f.fold(); }
  for (const b of ws.getAllBlocks(false) as Blockly.BlockSvg[]) if (folded.has(b) && (b.outputConnection!.targetConnection?.getParentInput()?.isVisible() ?? true)) drawAgain(b); // undo took it out
}

/** Which hole of which text a block in the hand came from. */
export const cameFrom = new WeakMap<Blockly.BlockSvg, { field: SourceField; from: number }>();
/** A drag that begins on a name in the text takes the name out; the block stays where it is. */
class TextDrag extends LinesDrag {
  private out: Blockly.BlockSvg | null = null;
  protected override getTargetBlock(): Blockly.BlockSvg {
    this.out = null;
    const field = this.block.getField("TEMPLATE") as SourceField, hit = this.block.isInFlyout ? null : field.pressed();
    if (!hit) return super.getTargetBlock();
    unfold(hit.input);
    this.block.render();
    cameFrom.set(hit.block, { field, from: hit.from });
    return this.out = hit.block;
  }
  override startDrag(e?: PointerEvent | KeyboardEvent): Blockly.IDraggable {
    const held = super.startDrag(e), { out } = this;
    if (out && e instanceof PointerEvent) { // from where the slot is to under the hand
      const p = Blockly.utils.svgMath.screenToWsCoordinates(out.workspace, new Blockly.utils.Coordinate(e.clientX, e.clientY)), size = out.getHeightWidth();
      out.moveDuringDrag(new Blockly.utils.Coordinate(p.x - size.width / 2, p.y - size.height / 2));
    }
    (this.block.getField("TEMPLATE") as SourceField | null)?.fold();
    return held;
  }
}

type SourceBlock = Blockly.Block & { reshape?: () => void; typed?: Map<string, Blockly.serialization.blocks.State> };

/** Sockets in the order of the text. One that stays keeps what is in it; one that comes back gets back what had been typed there. */
function reshape(this: SourceBlock): void {
  const text = this.getFieldValue("TEMPLATE") as unknown;
  if (typeof text !== "string") return;
  const typed = (this.typed ??= new Map()), slots = readTemplate(text).slots, names = slots.map((s) => SLOT + s);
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
        input.appendField(slotName(slots[i]!));
        input.connection!.setShadowState(typed.get(name) ?? { type: "la_text", fields: { TEXT: "" } });
      }
      this.moveInputBefore(name, null);
    }
  } finally { Blockly.Events.enable(); }
}

export function registerSourceBlocks(): void {
  Blockly.fieldRegistry.register("la_plain", PlainField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.fieldRegistry.register("la_source", SourceField as unknown as Blockly.fieldRegistry.RegistrableField);
  Blockly.Extensions.register("la_slots", function (this: SourceBlock) { this.reshape = reshape; this.reshape();
    if (this instanceof Blockly.BlockSvg) this.setDragStrategy(new TextDrag(this));
  });
}
