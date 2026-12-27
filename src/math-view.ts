// Mathematics in the editor: blocks inside blocks are shown as one line of typeset formula while nobody is working on them.
// Only a way of showing. The blocks stay where they are, hidden the way Blockly hides those of a collapsed block; nothing
// here fires an event, so nothing reaches the project, the undo list or the file.
// Uses four things Blockly marks as internal (Input.setVisible, BlockSvg.getConnections_, setConnectionTracking,
// bumpNeighbours): look at them again when Blockly is upgraded. Written against 13.5.1.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { type Leaf, RULES, blockTex } from "./block-tex.ts";
import { tall } from "./param-lines.ts";
import type { BlockState } from "./project.ts";
import { type Drawing, typeset } from "./typeset.ts";

type Block = Blockly.BlockSvg;

const PAD_X = 4, PAD_Y = 2, LEAST = 32;
/** The em of the letters, in workspace units. */
const MATH_SIZE = 18;

class MathField extends Blockly.Field<string> {
  override EDITABLE = false;
  override SERIALIZABLE = false;
  private drawn: SVGGElement | null = null;
  private drawing: Drawing;
  constructor(d: Drawing) { super(Blockly.Field.SKIP_SETUP); this.drawing = d; }
  protected override initView(): void { this.createBorderRect_(); this.getBorderRect().style.fill = "none"; }
  protected override getText_(): string { return ""; }
  show(d: Drawing): void { this.drawing = d; this.forceRerender(); }
  protected override render_(): void {
    this.drawn?.remove();
    const d = this.drawing, size = new Blockly.utils.Size(Math.max(LEAST, d.width + 2 * PAD_X), Math.max(LEAST, d.height + 2 * PAD_Y));
    const drawn = (this.drawn = d.svg.cloneNode(true) as SVGGElement);
    drawn.setAttribute("class", "la-math");
    this.fieldGroup_!.append(drawn);
    this.size_ = size;
    this.positionBorderRect_();
    // where the tips of a block get longer with its height (block-look.ts: with bars), it leaves a field 20 units from them; a tall one needs more, or its corners stick out; 6 for some green around them
    const ends = this.getConstants() as Blockly.zelos.ConstantProvider;
    const more = this.getSourceBlock()?.outputConnection?.getCheck()?.includes("Boolean") ? Math.max(0, (ends.HEXAGONAL!.width as (height: number) => number)(size.height) - 20 + 6) : 0;
    this.getBorderRect().setAttribute("x", String(more));
    drawn.setAttribute("transform", `translate(${more + (size.width - d.width) / 2} ${(size.height - d.height) / 2})`);
    this.size_ = new Blockly.utils.Size(size.width + 2 * more, size.height);
  }
}

const INPUT = "LA_MATH";
/** Held still this long (ms) over a formula, within this distance (px), a dragged block opens it. */
const DWELL = 300, STILL = 8;

export interface MathView {
  /** False: the blocks stay blocks, whatever is in them, and nothing here does anything. */
  setFormulas: (on: boolean) => void;
  /** Look at all the blocks again. Resolves when what had to be drawn is drawn. */
  refresh: () => Promise<void>;
  /** The workspace was emptied. */
  forget: () => void;
  /** A tap on a block. True if it opened a formula. */
  tap: (block: Block) => boolean;
  /** Shows the blocks as blocks while `run` moves them about, and puts the formulas back. */
  asBlocks: (run: () => void) => void;
  /** The formula that stands in front of this block, or the block itself. */
  front: (block: Block) => Block;
}

const isMath = (b: Blockly.Block | null): b is Block => b !== null && Object.hasOwn(RULES, b.type);
const inputsOf = (b: Block): Block[] => b.inputList.flatMap((i) => (i.connection?.targetBlock() as Block | null | undefined) ?? []);
const isRoot = (b: Block): boolean => isMath(b) && !(b.outputConnection?.isConnected() && isMath(b.getParent()));
/** One that somebody has written on several lines stays that way. */
const isNested = (b: Block): boolean => inputsOf(b).some(isMath) && !tall(b);

/** What is written on a block and in it, in a row. Blockly's own toString() leaves out which sum comes first. */
function wordsOn(b: Block): string {
  const inside = (c: Block): string => (isMath(b) && isMath(c) ? `(${wordsOn(c)})` : wordsOn(c));
  return b.inputList.flatMap((i) => {
    const c = i.connection?.targetBlock() as Block | null | undefined;
    return [...i.fieldRow.map((f) => f.getText()), ...(i.connection ? [c ? inside(c) : "?"] : [])];
  }).filter(Boolean).join(" ");
}

/** `formulas`: how it starts, see setFormulas. `changed`: some blocks are now hidden behind another one, or no longer are. */
export function createMathView(ws: Blockly.WorkspaceSvg, formulas: boolean, changed: () => void): MathView {
  const shown = new Map<Block, { tex: string; field: MathField }>();
  /** Blocks that were a formula a moment ago and go back to being one, whatever is selected. */
  const again = new Set<string>();
  let round = 0, waiting = false;

  const inside = (root: Block, b: Blockly.Block | null): boolean => { for (; b; b = b.getParent()) if (b === root) return true; return false; };

  let hand: string | null = null;
  /** The block being worked on. It stays that until something else is picked among the scripts, or the empty ground there:
      fetching the next block from the palette, undoing and typing a number on the keypad are all part of the work. */
  function inHand(): Blockly.Block | null {
    const focus = Blockly.getFocusManager(), n = focus.getFocusedNode();
    if (n && focus.getFocusedTree() === ws) {
      const b = n instanceof Blockly.BlockSvg ? n : n instanceof Blockly.Field || n instanceof Blockly.RenderedConnection ? n.getSourceBlock() : null;
      hand = b?.id ?? null;
    }
    return hand === null ? null : ws.getBlockById(hand);
  }

  /** Renders now, and pushes no neighbour away: a formula that opens or closes must not move other blocks. */
  function renderStill(b: Block): void {
    const top = b.getRootBlock();
    top.bumpNeighbours = () => {};
    try { b.render(); } finally { delete (top as Partial<Block>).bumpNeighbours; }
  }

  function close(root: Block, tex: string, d: Drawing): void {
    for (const i of root.inputList) i.setVisible(false);
    // the empty places inside are out of reach: nothing snaps to them, nothing is pushed away by them
    root.getConnections_ = (all) => (all ? Blockly.BlockSvg.prototype.getConnections_.call(root, true) : [root.outputConnection as Blockly.RenderedConnection]);
    root.setConnectionTracking = (track) => { (root.outputConnection as Blockly.RenderedConnection).setTracking(track); };
    const field = new MathField(d);
    root.appendDummyInput(INPUT).appendField(field);
    shown.set(root, { tex, field });
    renderStill(root);
  }

  function open(root: Block): void {
    shown.delete(root);
    if (root.isDeadOrDying()) return;
    delete (root as Partial<Block>).getConnections_;
    delete (root as Partial<Block>).setConnectionTracking;
    root.removeInput(INPUT);
    for (const i of root.inputList) i.setVisible(true);
    for (const b of root.getDescendants(false)) { b.markDirty(); void b.queueRender(); } // what changed while hidden was measured as nothing
    renderStill(root);
  }

  const leaf = (s: BlockState): Leaf => {
    const b = ws.getBlockById(s.id ?? "");
    if (s.type === "la_text") return { text: String(s.fields?.TEXT ?? ""), fill: "#e8e8e8", ink: "#2f3440" };
    return { text: b ? wordsOn(b) : s.type, fill: b?.getColour() ?? "#8a8f9c", ink: "#ffffff" };
  };

  async function refresh(): Promise<void> {
    const now = ++round, drawing: Promise<void>[] = [];
    if (!formulas) return;
    for (const b of [...shown.keys()]) if (b.isDeadOrDying() || !isRoot(b) || !isNested(b)) open(b);
    if (ws.isDragging()) return;
    const at = inHand(), all = ws.getAllBlocks(false).filter((b) => isRoot(b) && isNested(b) && !b.isInsertionMarker());
    for (const id of [...again]) if (!all.some((b) => b.id === id)) again.delete(id);
    const wanted = all.filter((b) => shown.has(b) || again.has(b.id) || !inside(b, at));
    for (const root of wanted) {
      if (wanted.some((b) => b !== root && inside(b, root))) { if (shown.has(root)) open(root); continue; } // hidden behind that one
      const { tex } = blockTex(Blockly.serialization.blocks.save(root, { addCoordinates: false }) as BlockState, leaf);
      if (shown.get(root)?.tex === tex) continue;
      drawing.push(typeset(tex, MATH_SIZE).then((d) => {
        if (now !== round || root.isDeadOrDying()) return;
        const s = shown.get(root);
        if (s) { s.tex = tex; s.field.show(d); renderStill(root); } else close(root, tex, d);
        again.delete(root.id);
        changed();
      }, () => { /* offline and never fetched: the blocks stay blocks */ }));
    }
    changed();
    await Promise.all(drawing);
  }
  /** After what is being rendered now, once for a burst of events. */
  function soon(): void {
    if (waiting) return;
    waiting = true;
    void Blockly.renderManagement.finishQueuedRenders().then(() => { waiting = false; return refresh(); });
  }

  function openNow(root: Block): void { again.delete(root.id); open(root); changed(); }

  ws.addChangeListener((e) => { if (e.type !== Blockly.Events.VIEWPORT_CHANGE) soon(); });

  // ---- a block held over a formula ----
  let timer = 0, from = { x: 0, y: 0 }, over: Block | null = null;
  function under(x: number, y: number, dragged: Block): Block | null {
    const plug = dragged.outputConnection;
    if (!plug || ws.getDragTarget(new Blockly.utils.Coordinate(x, y))) return null;
    const p = Blockly.utils.svgMath.wsToScreenCoordinates(ws, Blockly.utils.Coordinate.sum(dragged.getRelativeToSurfaceXY(), (plug as Blockly.RenderedConnection).getOffsetInBlock()));
    for (const root of shown.keys()) {
      if (root.isDeadOrDying() || inside(dragged, root)) continue;
      const r = root.pathObject.svgPath.getBoundingClientRect();
      if ([{ x, y }, p].some((q) => q.x >= r.left && q.x <= r.right && q.y >= r.top && q.y <= r.bottom)) return root;
    }
    return null;
  }
  document.addEventListener("pointermove", (e) => {
    if (!shown.size || !ws.isDragging()) { clearTimeout(timer); over = null; return; }
    const dragged = ws.getTopBlocks(false).find((b) => b.isDragging());
    const root = dragged ? under(e.clientX, e.clientY, dragged) : null;
    if (root && root === over && Math.hypot(e.clientX - from.x, e.clientY - from.y) <= STILL) return;
    clearTimeout(timer);
    over = root;
    from = { x: e.clientX, y: e.clientY };
    if (!root || !dragged) return;
    timer = window.setTimeout(() => {
      over = null;
      if (!ws.isDragging() || !dragged.isDragging() || !shown.has(root)) return;
      openNow(root);
      dragged.drag(dragged.getRelativeToSurfaceXY()); // the sockets are there now: look for one without waiting for the next move
    }, DWELL);
  }, true);

  return {
    setFormulas(on) {
      if (on === formulas) return;
      formulas = on;
      if (on) { // all of them, the one in hand too: whoever asks for formulas wants to see them
        const all = ws.getAllBlocks(false).filter((b) => isRoot(b) && isNested(b));
        for (const b of all) if (!all.some((r) => r !== b && inside(r, b))) again.add(b.id);
      } else { again.clear(); for (const root of [...shown.keys()]) open(root); changed(); }
      void refresh();
    },
    refresh,
    forget() { round++; shown.clear(); again.clear(); hand = null; },
    tap(block) { if (!shown.has(block)) return false; openNow(block); return true; },
    asBlocks(run) {
      for (const root of [...shown.keys()]) { again.add(root.id); open(root); }
      try { run(); } finally { void refresh(); }
    },
    front(block) {
      let f = block;
      for (let b: Block | null = block; b; b = b.getParent()) if (shown.has(b)) f = b;
      return f;
    },
  };
}
