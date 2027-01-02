// How the blocks are drawn: Blockly's zelos, side by side where the maker wants it (block-lines.ts), with three differences.
// A value block has one height, however many are nested in it; and a value block in one of its own colour is a shade darker,
// every other layer, because without an edge above and below the outlines alone do not tell the layers apart.
// A loop or an if has no closing bar, its inside is moved in instead, as far as one likes; or it has one, as in Scratch: setLook.
// Uses things Blockly marks as protected (finalize..._, draw..._, make..._): look at them again when Blockly is upgraded. Written against 13.5.1.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { type LinesConnection, LinesDrawer, LinesInfo, LinesPreviewer, LinesRenderer, lineOf } from "./block-lines.ts";
import { FOLD, FOLDED, GOLD, RING, TICK, fingers, setCompact, showVendors, teeth } from "./control-looks.ts";
import { type Signs } from "./boxes.ts";
import { dress, flat, misdrawn, onPaper, setPrint, shaded, tiny, typeset } from "./formula-look.ts";
import { hostOf, isAside, layDrawer } from "./drawer.ts";
import { dropKept, refreshPalette } from "./palette.ts";
import { drawPlate, redraw, tall } from "./param-lines.ts";
import { COMMAND_MISS } from "./command-blocks.ts";
import { TELL } from "./procedures.ts";
import { TABLE, isBoard as boardType } from "./project.ts";
import { ORIGINS, type Origin } from "./origins.ts";
import { originOf } from "./shelves.ts";
import { isTypedIn, letSocketType } from "./typed-sockets.ts";

const Z = Blockly.zelos, { createSvgElement } = Blockly.utils.dom, { Svg } = Blockly.utils;
export const RENDERER = "lilina";

/** How far the inside of a loop is moved in with bars, and the notch that holds a block to the next one: where it starts and how
    wide it is. Without bars it is smaller and further left, so that those of two layers are less in each other's way, and what is
    written on a block need not make room for it. A menu is then as wide as its words, with a small triangle in the corner; the arrow takes `arrow` units, its own 12 among them. */
const SCRATCH = { indent: 16, notch: 12, notchWidth: 36, arrow: 20 }, PLAIN = { notch: 4, notchWidth: 24, arrow: 0 };
/** One character, in the units of the workspace. */
const CHARACTER = 16;
/** `indent`: how many characters the inside is moved in without bars. `vendors`: the picture of its vendor in front of a block. `print`: the sciences are written as in a textbook. */
export interface Look { bars: boolean; indent: number; vendors: boolean; print: boolean }
let bars = false, indent = 1, vendors = true, print = true;

/** On the last line inside a loop or an if. */
function endsBody(b: Blockly.BlockSvg): boolean {
  if (lineOf(b).end.getNextBlock()) return false;
  let above = b.previousConnection?.targetConnection;
  while (above && !above.getParentInput()) above = above.getSourceBlock().previousConnection?.targetConnection;
  return !!above;
}

/** A row of 32-unit fields and sockets, with 4 above and 4 below. */
const HEIGHT = 40;
/** Without bars: how far the corners go in, and what is left between the edge and words, another value. In Scratch both ends are half as wide as the block is high. A question has the shape of any other value; an empty socket that asks for one says so with a tick. */
const ENDS = { cap: 8, words: 8, value: 4 };
/** Between the edge of a block that is round at both ends and what is on it. */
const PILL = 4;
/** A number or a text that is written in is at least this much wider than its two ends: a finger has to hit it. */
const FINGER = 16;

/** How much black goes into the darker layers. The owner chose it among 6, 10, 14 and 20 %. */
const SHADE = 0.06;

/** Of the head of a board: how far the shoulders reach in and down, and how round they are. The owner had three shapes to choose from (GPT-6.3 Astra, 2026-12-29); this is the first. */
export const SHOULDER = { in: 16, down: 18, corner: 4 };
const isBoard = (b: Blockly.Block): boolean => boardType(b.type);

/** Print is all on one paper, whatever a block is of its own (styles.css). */
document.documentElement.style.setProperty("--formula", ORIGINS.science.colour);

class Info extends LinesInfo {
  /** Written as in a textbook (formula-look.ts), and always with short ends. */
  private readonly paper = onPaper(this.block_);
  signs: Signs | null = null;
  /** What is not shown takes no room, and what is in a drawer neither (drawer.ts). */
  override createRows_(): void {
    const away = this.block_.inputList.filter((i) => isAside(i) && i.isVisible()) as unknown as { visible: boolean }[];
    for (const i of away) i.visible = false; // the field behind isVisible(): setVisible() would do more
    try { super.createRows_(); } finally { for (const i of away) i.visible = true; }
    const { Types } = Blockly.blockRendering;
    for (const row of this.inputRows) row.elements = row.elements.filter((e) => !Types.isField(e) || (e as Blockly.blockRendering.Field).field.isVisible());
  }
  protected override populateBottomRow_(): void {
    super.populateBottomRow_();
    if (this.block_.type === TELL && !this.block_.statementInputCount) this.bottomRow.minHeight += 9;
  }
  override measure(): void {
    dress(this.block_);
    super.measure();
    if (this.paper) this.signs = typeset(this, this.block_);
  }
  protected override get closed(): boolean { return bars; }
  protected override get clearsNotch(): boolean { return bars; }
  protected override finalizeVerticalAlignment_(): void {
    super.finalizeVerticalAlignment_();
    if (bars || !this.openBelow) return;
    this.rows[this.rows.length - 2]!.height = 0; // the space between the inside and the bar, and the bar
    this.bottomRow.height = this.bottomRow.descenderHeight;
  }
  protected override getNegativeSpacing_(elem: Blockly.blockRendering.Measurable): number {
    const T = Blockly.blockRendering.Types, out = this.outputConnection;
    if (out && this.pill && T.isField(elem)) return out.width - PILL; // it has room of its own at its ends
    if (bars && !this.paper || !elem || !out) return super.getNegativeSpacing_(elem);
    if (this.inputRows.length > 1) return 0;
    const { cap, words, value } = ENDS;
    if (T.isField(elem)) return cap - (bareMenu((elem as Blockly.blockRendering.Field).field) ? 0 : words); // that one has 8 of its own at each end
    if (!T.isInlineInput(elem)) return super.getNegativeSpacing_(elem);
    return cap - value;
  }
  private get pill(): boolean { return !!originOf(this.block_.getStyleName())?.pill; }
  /** A round one may be as narrow as it is high. */
  protected override finalizeHorizontalAlignment_(): void {
    const c = this.constants_, least = c.MIN_BLOCK_WIDTH;
    if (this.pill) c.MIN_BLOCK_WIDTH = 0;
    try { super.finalizeHorizontalAlignment_(); } finally { c.MIN_BLOCK_WIDTH = least; }
  }
  /** What is written on the head of a board stands between its shoulders. */
  protected override addElemSpacing_(): void {
    super.addElemSpacing_();
    const head = isBoard(this.block_) ? this.inputRows[0]?.elements : undefined;
    if (head) for (const e of [head[0], head[head.length - 1]]) if (e && Blockly.blockRendering.Types.isSpacer(e)) e.width += SHOULDER.in;
    if (golden(this.block_)) for (const row of this.inputRows) { const end = row.elements[row.elements.length - 1]; if (end && Blockly.blockRendering.Types.isSpacer(end)) end.width += GOLD.room; }
    const { asked } = this.block_ as { asked?: number }, last = head?.[head.length - 1]; // of a board: how wide it was made by hand
    const short = asked && head ? asked - head.reduce((w, e) => w + e.width, 0) : 0;
    if (last && short > 0) last.width += short;
  }
  protected override finalizeOutputConnection_(): void {
    const row = this.inputRows[0];
    // Taller things keep the height they need.
    if (this.outputConnection && !this.hasStatementInput && this.inputRows.length === 1 && row && row.height <= HEIGHT && !this.block_.isShadow() && !isTypedIn(this.block_)) { // what is typed in is as high as where it is typed
      const spare = HEIGHT - this.rows.reduce((h, r) => h + r.height, 0);
      this.topRow.height += spare / 2;
      this.bottomRow.height += spare / 2;
    }
    super.finalizeOutputConnection_();
  }
}

/** A value that is a menu and nothing else, as a variable is: its name stands on the block itself, without a frame in between. */
function bareMenu(f: Blockly.Field): boolean {
  const b = f.getSourceBlock();
  return !bars && f instanceof Blockly.FieldDropdown && !!b?.outputConnection && !b.isShadow() && b.inputList.length === 1 && !b.inputList[0]!.connection && b.inputList[0]!.fieldRow.filter((q) => q.isVisible()).length === 1;
}

/** How many blocks of its own colour a block sits in, one directly in the other. */
function layer(b: Blockly.BlockSvg): number {
  const p = hostOf(b) as Blockly.BlockSvg | null;
  return p && !b.isShadow() && p.getColour() === b.getColour() ? layer(p) + 1 : 0;
}

/** Those that go from one colour to the next, by the name of what paints them. One for the page: every drawing on it finds them, in the palette as among the scripts. */
const sheens = new Map<Origin, string>();
{
  const svg = createSvgElement(Svg.SVG, { width: 0, height: 0, style: "position:absolute", "aria-hidden": "true" }, document.body), defs = createSvgElement(Svg.DEFS, {}, svg);
  for (const [name, origin] of Object.entries(ORIGINS) as [string, Origin][]) {
    if (!origin.sheen) continue;
    const { stops, slant } = origin.sheen, id = `la-sheen-${name}`, sheen = createSvgElement(new Svg<SVGLinearGradientElement>("linearGradient"), { id, x1: 0, y1: 0, x2: slant ? 1 : 0, y2: slant ? 0.4 : 1 }, defs);
    stops.forEach((c, i) => createSvgElement(new Svg("stop"), { offset: i / (stops.length - 1), "stop-color": c }, sheen));
    sheens.set(origin, `url(#${id})`);
  }
}
/** What a block is filled with when it lies in none of its own colour. */
const paint = (b: Blockly.BlockSvg): string => sheens.get(originOf(b.getStyleName())!) ?? b.getColour();
/** What is on a page is print, and looks the same wherever it is from. As it was last drawn: to ask onPaper() would note down that it is drawn already for where it is now (formula-look.ts). */
const printed = (b: Blockly.BlockSvg): boolean => b.getSvgRoot().classList.contains("la-paper");

/** Whether it has gold fingers: of an origin that does, and no value, which goes into other blocks. */
const golden = (b: Blockly.BlockSvg): boolean => !!originOf(b.getStyleName())?.gold && !b.outputConnection;

/** Whether it has a line inside its edge: one of that origin that is in no other value of the same one. */
function ringed(b: Blockly.BlockSvg): boolean {
  const origin = originOf(b.getStyleName());
  if (!origin?.ring || b.isShadow() || b.isInsertionMarker() || printed(b) && !b.getSvgRoot().classList.contains("la-print")) return false;
  for (let p = hostOf(b); p; p = hostOf(p)) if (originOf(p.getStyleName()) === origin) return false;
  return true;
}
let rings = 0;
class Path extends Z.PathObject {
  private answerEdge?: SVGPathElement;
  /** A directed command returns control even when it has no outputs to drag. */
  command(width: number, baseline: number): void {
    this.answerEdge ??= createSvgElement(Svg.PATH, { stroke: "white", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.85, "pointer-events": "none" }, this.svgRoot);
    this.answerEdge.setAttribute("d", `M 9 ${baseline - 6} H ${width - 9}`);
  }
  private ticks: SVGPathElement | null = null;
  private ring: SVGGElement | null = null;
  private signs: SVGGElement | null = null;
  /** What is written between its sockets in a formula. */
  write(s: Signs | null): void {
    this.signs?.remove(); this.signs = null;
    if (!s) return;
    this.signs = createSvgElement(Svg.G, { class: "la-signs" }, this.svgRoot);
    createSvgElement(Svg.PATH, { d: s.lines }, this.signs);
    for (const { text, x, y, small, slanted } of s.letters) createSvgElement(Svg.TEXT, { x, y, class: `${small ? "la-script" : ""} ${slanted ? "la-slanted" : ""}` }, this.signs).textContent = text;
  }
  private room: SVGRectElement | null = null;
  /** More room to take hold of a small one, mostly above it, where nothing else is; and of a table, whose inside is places to write in, all around it. */
  reach(size: { width: number; height: number } | null, around = false): void {
    if (!size) { this.room?.remove(); this.room = null; return; }
    if (!this.room) this.svgRoot.prepend(this.room = createSvgElement(Svg.RECT, { class: "la-hit" }));
    const [x, y, w, h] = around ? [-10, -10, 20, 20] : [-3, -7, 8, 9];
    for (const [k, v] of Object.entries({ x, y, width: size.width + w, height: size.height + h })) this.room.setAttribute(k, String(v));
  }
  /** Where the empty sockets for questions have their middle. */
  tick(at: readonly { x: number; y: number }[]): void {
    if (!at.length) { this.ticks?.remove(); this.ticks = null; return; }
    this.ticks ??= createSvgElement(Svg.PATH, { class: "la-tick" }, this.svgRoot);
    this.ticks.setAttribute("d", at.map(({ x, y }) => `M ${x} ${y} ${TICK}`).join(" "));
  }
  private drawer: SVGGElement | null = null;
  /** What its keywords and tiles lie on, beside it: as the block itself. Null: it is shut. */
  lay(b: Blockly.BlockSvg, at: { x: number; y: number; w: number; h: number } | null): void {
    if (!at) { this.drawer?.remove(); this.drawer = null; return; }
    const drawer = this.drawer ??= createSvgElement(Svg.G, { class: "la-drawer" });
    if (!drawer.firstChild) for (const name of ["la-drawer-edge", "la-drawer-ring"]) createSvgElement(Svg.RECT, { class: name }, drawer);
    const [edge, ring] = drawer.querySelectorAll("rect"), line = originOf(b.getStyleName())?.ring, put = (on: Element, by: number, rx: number): void => { for (const [k, v] of Object.entries({ x: at.x + by, y: at.y + by, width: at.w - 2 * by, height: at.h - 2 * by, rx })) on.setAttribute(k, String(v)); };
    put(edge!, 0, 6); put(ring!, (RING.from + RING.to) / 2, 4);
    edge!.setAttribute("fill", paint(b)); edge!.setAttribute("stroke", b.getColourTertiary()); ring!.setAttribute("stroke", line ?? "none");
    this.svgPath.after(drawer);
  }
  private folded: SVGPathElement | null = null;
  /** The corner of a note that is turned over, from there on its upper edge. */
  fold(x: number, y: number): void {
    this.folded ??= createSvgElement(Svg.PATH, { class: "la-dogear" }, this.svgRoot);
    this.folded.setAttribute("d", `M ${x} ${y} ${FOLDED}`);
  }
  /** The ink, and the line inside the edge. That one is over everything that is in the block: a value in it is as high as it is, and would cut the line in two. */
  frame(b: Blockly.BlockSvg): void {
    const ink = printed(b) ? undefined : originOf(b.getStyleName())?.light?.ink; // what is drawn on it takes its colour from here, and a block in it has one of its own again
    this.svgRoot.style.color = ink ?? ""; this.svgRoot.classList.toggle("la-light", !!ink);
    if (!ringed(b)) { this.ring?.remove(); this.ring = null; return; }
    if (!this.ring) {
      const id = `la-ring-${++rings}`, clip = createSvgElement(Svg.CLIPPATH, { id }, this.ring = createSvgElement(Svg.G, { class: "la-ring" }));
      createSvgElement(Svg.PATH, {}, clip);
      const inside = createSvgElement(Svg.G, { "clip-path": `url(#${id})` }, this.ring);
      createSvgElement(Svg.PATH, { "stroke-width": 2 * RING.to }, inside);
      createSvgElement(Svg.PATH, { "stroke-width": 2 * RING.from }, inside);
    }
    const [line, outside] = this.ring.querySelectorAll(":scope > g > path"); // its style may have changed: a menu that takes a function of somebody else
    line!.setAttribute("stroke", originOf(b.getStyleName())!.ring!); outside!.setAttribute("stroke", paint(b));
    for (const p of this.ring.querySelectorAll("path")) p.setAttribute("d", this.svgPath.getAttribute("d") ?? "");
    this.svgRoot.append(this.ring);
  }
  private fingers: SVGGElement | null = null;
  /** In front of the line inside the edge, which goes down on their left instead: from `top`, so wide and so high. */
  gild(b: Blockly.BlockSvg, size: { width: number; top: number; high: number } | null): void {
    this.fingers?.remove(); this.fingers = null;
    if (!size || !golden(b)) return;
    const { width, top, high } = size, x = width - GOLD.room, mid = (RING.from + RING.to) / 2, ring = originOf(b.getStyleName())!.ring!;
    this.fingers = createSvgElement(Svg.G, { class: "la-gold", transform: `translate(0 ${top})` }, this.svgRoot);
    createSvgElement(Svg.PATH, { d: `M ${x} ${RING.from - 0.3} H ${width - 1} V ${high - RING.from + 0.3} H ${x} z`, fill: paint(b) }, this.fingers);
    createSvgElement(Svg.PATH, { d: `M ${x} ${mid} V ${high - mid}`, stroke: ring, "stroke-width": RING.to - RING.from, "stroke-linecap": "square" }, this.fingers);
    createSvgElement(Svg.PATH, { d: fingers(width, high), fill: GOLD.face, stroke: GOLD.edge, "stroke-width": 0.8 }, this.fingers);
  }
  override applyColour(block: Blockly.BlockSvg): void {
    super.applyColour(block);
    if (!block.getRootBlock().isDragging()) { this.svgRoot.classList.toggle("la-inner", shaded(block)); this.svgRoot.classList.toggle("la-flat", flat(block)); }
    if (layer(block) % 2) this.svgPath.setAttribute("fill", Blockly.utils.colour.blend("#000000", block.getColour(), SHADE) ?? block.getColour());
    else if (!block.isShadow()) this.svgPath.setAttribute("fill", paint(block));
    this.svgRoot.classList.toggle("la-note", !!originOf(block.getStyleName())?.note);
    this.frame(block);
  }
}

class Drawer extends LinesDrawer {
  private asks: { x: number; y: number }[] = [];
  override drawInlineInput_(input: Blockly.blockRendering.InlineInput): void {
    super.drawInlineInput_(input);
    if (input.connectedBlock || this.info_.isInsertionMarker) return;
    if (input.input.connection?.getCheck()?.includes("Boolean")) this.asks.push({ x: input.xPos + input.width / 2, y: input.centerline });
    if (!this.block_.isInFlyout) letSocketType(this.block_, input.input);
  }
  /** And its drawer: what is in there is drawn as anything on it. */
  override drawInternals_(): void {
    super.drawInternals_();
    const drawer = this.info_.isInsertionMarker ? null : layDrawer(this.block_, this.constants_);
    (this.block_.pathObject as Path).lay(this.block_, drawer);
    for (const q of drawer?.parts ?? []) if (Blockly.blockRendering.Types.isInlineInput(q)) this.drawInlineInput_(q as Blockly.blockRendering.InlineInput); else this.layoutField_(q as Blockly.blockRendering.Field);
  }
  override draw(): void {
    super.draw();
    const path = this.block_.pathObject as Path;
    path.tick(this.asks); const free = this.block_.type === TABLE && !this.block_.getParent();
    path.reach(!this.info_.isInsertionMarker && (free || tiny(this.block_)) ? this.info_ : null, free); path.write(this.info_.isInsertionMarker ? null : (this.info_ as Info).signs); path.frame(this.block_);
    const { startY, bottomRow, rows } = this.info_, first = rows[0]!; // a hat has its bow above
    if (this.block_.type === TELL && !this.info_.isInsertionMarker) {
      // The command ends above the miss branch. The last row can be inside that branch.
      const miss = this.block_.statementInputCount && rows.find((row) => row.elements.some((e) =>
        Blockly.blockRendering.Types.isField(e) && (e as Blockly.blockRendering.Field).parentInput.name === COMMAND_MISS));
      path.command(first.width, miss ? miss.yPos + 4 : bottomRow.baseline);
    }
    path.gild(this.block_, this.info_.isInsertionMarker ? null : { width: first.width, top: startY, high: bottomRow.baseline - startY });
  }
  private get note(): boolean { return !!originOf(this.block_.getStyleName())?.note; }
  /** A board is no script and must not look like one: over its shoulders stands a plate with its name, as wide as the board, where an event has a bow at its left end. */
  protected override drawTop_(): void {
    if (this.note) { // the upper right corner is folded over
      const { topRow, startY } = this.info_, r = this.constants_.CORNER_RADIUS, fold = topRow.xPos + topRow.width - FOLD;
      this.positionPreviousConnection_();
      const notch = topRow.hasPreviousConnection ? `H ${this.constants_.NOTCH_OFFSET_LEFT} ${this.constants_.NOTCH.pathLeft}` : "";
      this.outlinePath_ += `M ${topRow.xPos} ${startY + r} q 0 ${-r} ${r} ${-r} ${notch} H ${fold} l ${FOLD} ${FOLD} `;
      (this.block_.pathObject as Path).fold(fold, startY);
      return;
    }
    if (!isBoard(this.block_)) { super.drawTop_(); return; }
    const { topRow, startY } = this.info_, { in: x, down: y, corner: r } = SHOULDER, right = topRow.xPos + topRow.width;
    this.positionPreviousConnection_();
    this.outlinePath_ += `M ${topRow.xPos} ${startY + y + r} q 0 ${-r} ${r} ${-r} H ${topRow.xPos + x} v ${-(y - 6)} q 0 -6 6 -6 H ${right - x - 6} q 6 0 6 6 v ${y - 6} H ${right - r} q ${r} 0 ${r} ${r} `;
  }
  /** Two short lines at the right edge of a board: there it is taken hold of to make it wider. */
  override drawLeft_(): void {
    super.drawLeft_();
    if (!isBoard(this.block_) || this.block_.isInFlyout) return;
    const { width, startY } = this.info_, top = startY + SHOULDER.down + 5; // beside the title, where nothing else ever is
    this.outlinePath_ += ` M ${width - 7} ${top} v 12 M ${width - 4} ${top} v 12`;
  }
  /** The right side of a board begins at the shoulder, that of a note under the fold. */
  protected override drawRightSideRow_(row: Blockly.blockRendering.Row): void {
    const begins = this.note ? FOLD : isBoard(this.block_) ? SHOULDER.down + SHOULDER.corner : -Infinity;
    if (row.yPos + row.height > this.info_.startY + begins) super.drawRightSideRow_(row);
  }
  override layoutField_(info: Blockly.blockRendering.Icon | Blockly.blockRendering.Field): void {
    super.layoutField_(info);
    const { signs } = this.info_ as Info, of = Blockly.blockRendering.Types.isField(info) ? (info as Blockly.blockRendering.Field).field : null, on = of?.getSvgRoot();
    if (on) {
      const arrow = signs?.arrow?.field === of ? signs!.arrow : null;
      on.classList.toggle("la-silent", !!signs?.silent.has(of!));
      on.classList.toggle("la-arrow", !!arrow);
      on.querySelector(":scope > .la-more")?.remove();
      if (arrow) {
        const mid = info.height / 2, more = createSvgElement(Svg.G, { class: "la-more" }, on);
        createSvgElement(Svg.RECT, { class: "la-hit", y: mid - arrow.up, width: arrow.w, height: arrow.up + arrow.down }, more);
        if (arrow.front) this.block_.getSvgRoot().append(on);
        createSvgElement(Svg.PATH, { d: `M ${arrow.w} ${mid + arrow.down} h -6 l 6 -6 z` }, more);
      }
    }
    if (Blockly.blockRendering.Types.isField(info)) drawPlate((info as Blockly.blockRendering.Field).field, info.width, info.height);
    const field = (info as Blockly.blockRendering.Field).field, root = field instanceof Blockly.FieldDropdown && field.isClickable() ? field.getSvgRoot() : null; // one that only names something has no menu
    if (!root) return;
    root.classList.toggle("la-menu", !bars);
    root.classList.remove("la-bare");
    root.querySelector(".la-corner")?.remove();
    if (bars) { root.querySelector("rect")?.setAttribute("x", "0"); return; }
    const { width: w, height: h } = info, frame = root.querySelector("rect"), framed = frame !== null, bare = bareMenu(field);
    root.classList.toggle("la-bare", bare);
    frame?.setAttribute("x", bare ? "4" : "0");
    if (bare) frame?.setAttribute("width", String(w - 8)); // still what is pressed for the menu; outside of it one takes the block
    Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, { class: "la-corner", d: framed ? `M ${w - 3} ${h - 3} h -6 l 6 -6 z` : `M ${w + 6} ${h / 2 + 8} h -6 l 6 -6 z` }, root); // without a frame it is a round block, all menu
  }
  override drawStatementInput_(row: Blockly.blockRendering.Row): void {
    if (bars) { super.drawStatementInput_(row); return; }
    const input = row.getLastInput() as Blockly.blockRendering.StatementInput, corner = this.constants_.INSIDE_CORNERS, notch = input.shape as Blockly.blockRendering.Notch;
    this.outlinePath_ += `H ${input.xPos + input.notchOffset + notch.width} ${notch.pathRight} H ${input.xPos + corner.width} ${corner.pathTop}`;
    if (row !== this.info_.rows[this.info_.rows.length - 3]) this.outlinePath_ += `V ${row.yPos + row.height} H ${row.xPos + row.width}`; // an else comes
    this.positionStatementInputConnection_(row);
  }
  override drawBottom_(): void {
    const { bottomRow } = this.info_, open = (this.info_ as Info).openBelow, c = this.constants_, ends = endsBody(this.block_);
    if (bars || !bottomRow.hasNextConnection && !open || !open && !ends) { super.drawBottom_(); return; }
    this.positionNextConnection_();
    // The bump under a block goes into the one below. At the end of a body it would lie over whatever comes after the loop.
    const bump = bottomRow.hasNextConnection && !ends && (bottomRow.connection!.shape as Blockly.blockRendering.Notch).height ? `H ${c.NOTCH_OFFSET_LEFT + c.NOTCH_WIDTH} ${c.NOTCH.pathRight}` : "";
    const right = open ? `V ${bottomRow.baseline}` : `V ${bottomRow.baseline - c.CORNER_RADIUS} ${c.OUTSIDE_CORNERS.bottomRight}`;
    this.outlinePath_ += `${right} ${bump} H ${bottomRow.xPos}`;
  }
}

type Shape = ReturnType<Blockly.zelos.ConstantProvider["makeRounded"]>;
type Dynamic = Extract<Shape, { isDynamic: true }>;
class Constants extends Z.ConstantProvider {
  /** The outline of a value whose origin has the edge of a stamp. */
  private stamped!: Shape;
  /** The one that has short ends whatever the look. */
  private short!: Shape;
  /** Of one that is round at both ends, however high. */
  private pill!: Shape;
  override init(): void { this.fit(); super.init(); }
  override shapeFor(c: Blockly.RenderedConnection): ReturnType<Blockly.zelos.ConstantProvider["shapeFor"]> {
    if (c.type !== Blockly.ConnectionType.INPUT_VALUE && c.type !== Blockly.ConnectionType.OUTPUT_VALUE) return super.shapeFor(c);
    const origin = c.type === Blockly.ConnectionType.OUTPUT_VALUE ? originOf(c.getSourceBlock().getStyleName()) : undefined;
    return onPaper(c.getSourceBlock()) ? this.short : origin?.stamp ? this.stamped : origin?.pill ? this.pill : this.ROUNDED!;
  }
  private capped<T>(cap: number, make: () => T): T {
    const was = this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH;
    if (!bars) this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH = cap;
    try { return make(); } finally { this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH = was; }
  }
  protected override makeRounded(): Shape { return this.capped(ENDS.cap, () => super.makeRounded()); }
  /** The measures for with or without bars. */
  fit(): void {
    const m = bars ? SCRATCH : PLAIN;
    this.STATEMENT_INPUT_PADDING_LEFT = bars ? SCRATCH.indent : indent * CHARACTER;
    this.NOTCH_OFFSET_LEFT = m.notch;
    this.NOTCH_WIDTH = m.notchWidth;
    this.FIELD_DROPDOWN_SVG_ARROW_PADDING = m.arrow - this.FIELD_DROPDOWN_SVG_ARROW_SIZE;
    this.NOTCH = this.makeNotch();
    this.ROUNDED = this.makeRounded();
    this.pill = this.capped(Infinity, () => super.makeRounded());
    const cap = ENDS.cap;
    const most = this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH;
    this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH = cap;
    this.short = super.makeRounded();
    this.MAX_DYNAMIC_CONNECTION_SHAPE_WIDTH = most;
    this.stamped = { ...(this.ROUNDED as Dynamic), width: () => cap, pathRightDown: (h) => `h ${cap} ${teeth(h, true)} h ${-cap}`, pathUp: (h) => `h ${-cap} ${teeth(h, false)} h ${cap}` };
    this.MIN_BLOCK_WIDTH = bars ? 8 : FINGER;
    this.STATEMENT_INPUT_NOTCH_OFFSET = m.notch + this.CORNER_RADIUS;
  }
}

class Renderer extends LinesRenderer {
  protected override makeConstants_(): Blockly.zelos.ConstantProvider { return new Constants(); }
  protected override makeDrawer_(block: Blockly.BlockSvg, info: Blockly.blockRendering.RenderInfo): Drawer { return new Drawer(block, info as Info); }
  protected override makeRenderInfo_(block: Blockly.BlockSvg): Info { return new Info(this, block); }
  override makePathObject(root: SVGElement, style: Blockly.Theme.BlockStyle): Blockly.zelos.PathObject { return new Path(root, style, this.getConstants()); }
}
Blockly.blockRendering.register(RENDERER, Renderer);

/** With or without the bar that closes a loop or an if, and how far its inside is moved in. Before the workspace is made: how it starts. No block moves away for it. */
export function setLook(look: Look, ws?: Blockly.WorkspaceSvg): void {
  if (ws && look.bars === bars && look.vendors === vendors && look.print === print && (bars || look.indent === indent)) return;
  ({ bars, indent, vendors, print } = look);
  setCompact(!bars); showVendors(vendors); setPrint(print);
  document.documentElement.classList.toggle("la-compact", !bars);
  document.documentElement.classList.toggle("la-no-vendors", !vendors); // Blockly draws nothing again that is not visible, and leaves what was drawn
  if (!ws) return;
  dropKept(ws);
  const palette = ws.getFlyout()?.getWorkspace(); // it keeps its blocks and uses them again
  for (const w of palette ? [ws, palette] : [ws]) {
    (w.getRenderer().getConstants() as Constants).fit();
    for (const b of w.getAllBlocks(false) as Blockly.BlockSvg[]) { b.applyColour(); for (const f of b.getFields()) f.forceRerender(); }
    for (const top of w.getTopBlocks(false)) redraw(top);
  }
  refreshPalette(ws); // lays the palette out for the new sizes
}

/** Where everything hangs while no grey copy stands anywhere: read once for each drag. */
let places: { conn: Blockly.RenderedConnection; x: number; y: number }[] | null = null;
function readPlaces(ws: Blockly.WorkspaceSvg): NonNullable<typeof places> {
  Blockly.renderManagement.triggerQueuedRenders(ws); // what the held block left behind closes up first
  return (ws.getAllBlocks(false) as Blockly.BlockSvg[]).filter((b) => !b.isDragging() && !b.isInsertionMarker())
    .flatMap((b) => (b.getConnections_(false) as Blockly.RenderedConnection[]).filter((c) => c.type === Blockly.ConnectionType.NEXT_STATEMENT).map((conn) => ({ conn, x: conn.x, y: conn.y })));
}

/** Blockly shows where a held block would land with a grey copy, and everything below makes room. Without bars the end of a body
    and the place after its loop are at one height, a step to the side of each other: when the first gets room the second runs away
    from the hand. So the hand is compared with the places as they were before anything made room. */
class Previewer extends LinesPreviewer {
  private readonly top: LinesConnection | null;
  override readonly still = !bars;
  constructor(held: Blockly.BlockSvg) {
    super(held);
    places = null;
    this.top = bars ? null : held.previousConnection as LinesConnection | null;
    const top = this.top;
    if (top) top.nearest = (limit, by) => {
      let connection: Blockly.RenderedConnection | null = null, radius = limit;
      for (const p of places ??= readPlaces(held.workspace)) {
        const d = Math.hypot(top.x + by.x - p.x, top.y + by.y - p.y);
        if (d <= radius && held.workspace.connectionChecker.canConnect(top, p.conn, true, Infinity)) { connection = p.conn; radius = d; }
      }
      return { connection, radius };
    };
  }
  override dispose(): void {
    if (this.top) this.top.nearest = null;
    super.dispose();
  }
}
Blockly.registry.register(Blockly.registry.Type.CONNECTION_PREVIEWER, RENDERER, Previewer);

/** What depends on where a block is: a block that went in or out of another one takes the shades of its new place, and so does
    all that is in it; the last line of a stack has a bump below it or not; one that is written on several lines gives the block it is in a line to itself. */
export function keepLook(ws: Blockly.WorkspaceSvg): void {
  ws.addChangeListener((e) => {
    if (e.type !== Blockly.Events.BLOCK_MOVE && e.type !== Blockly.Events.BLOCK_CREATE) return;
    const b = ws.getBlockById((e as Blockly.Events.BlockBase).blockId ?? "");
    for (const d of b?.getDescendants(false) ?? []) if (d.outputConnection) d.applyColour();
    if (b?.outputConnection && tall(b)) for (const id of new Set([b.getRootBlock().id, (e as Blockly.Events.BlockMove).oldParentId])) { const p = id ? ws.getBlockById(id) : null; if (p) redraw(p); }
    if (b?.outputConnection && misdrawn(b)) redraw(b);
    const last = !bars && b?.previousConnection ? b.lastConnectionInStack(false)?.getSourceBlock() as Blockly.BlockSvg | undefined : undefined;
    if (last) { const { start } = lineOf(last); start.markDirty(); void start.queueRender(); }
  });
}
