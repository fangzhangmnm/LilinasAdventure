// Dragging a parameter by its name: down, and it starts a new line of its block; back up behind the one before it, and it
// joins that line again. The value in it goes along. Taken by the value, the value comes out as ever; taken anywhere else, the block moves.
// Dragged onto the palette it is thrown away with its value, as a block is, if its block can do without it (`lose`); else it goes back.
// While it is held the block is already laid out for the line the hand is nearest to, with a grey spot there.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { ownLine } from "./block-lines.ts";
import { type Block, nameOf, namedAt, redraw, setBreaks } from "./param-lines.ts";

/** Further than this (px) it is a drag. One less than for Blockly, which would take the whole block. */
const DRAG = 4;
/** Let go this far (units of the workspace) outside of both places and what is between them, it stays as it was. */
const FAR = 120;

interface Rect { x: number; y: number; width: number; height: number }
const { createSvgElement } = Blockly.utils.dom, { Svg } = Blockly.utils;

/** What is seen of a parameter: its name and what else is written before its value, and the value in it or the empty socket. */
function looks(input: Blockly.Input): { all: Element[]; edge: Element[] } {
  const name = input.fieldRow.flatMap((f) => f.isVisible() && f.getSvgRoot() || []), b = input.getSourceBlock() as Block, v = input.connection?.targetBlock() as Blockly.BlockSvg | null;
  if (v) return { all: [...name, v.getSvgRoot()], edge: [...name, v.pathObject.svgPath] };
  const socket = (b.pathObject as unknown as { outlines: Map<string, Element> }).outlines.get(input.name);
  return { all: socket ? [...name, socket] : name, edge: socket ? [...name, socket] : name };
}
function placeOf(input: Blockly.Input, ws: Blockly.WorkspaceSvg): Rect {
  const rs = looks(input).edge.map((q) => q.getBoundingClientRect());
  const at = (x: number, y: number): Blockly.utils.Coordinate => Blockly.utils.svgMath.screenToWsCoordinates(ws, new Blockly.utils.Coordinate(x, y));
  const a = at(Math.min(...rs.map((r) => r.left)), Math.min(...rs.map((r) => r.top))), z = at(Math.max(...rs.map((r) => r.right)), Math.max(...rs.map((r) => r.bottom)));
  return { x: a.x, y: a.y, width: z.x - a.x, height: z.y - a.y };
}

/** `lit`: this press is about several blocks at once. */
export function createParamDrag(ws: Blockly.WorkspaceSvg, lit: (e: PointerEvent) => boolean): void {
  function take(input: Blockly.Input): { to: (dx: number, dy: number, bin: boolean) => void; end: (keep: boolean) => void } {
    const b = input.getSourceBlock() as Block, was = b.breaks ?? [], here = b.getRelativeToSurfaceXY();
    const lists = [was.filter((q) => q !== input.name), [...was.filter((q) => q !== input.name), input.name]] as const, started = was.includes(input.name) ? 1 : 0;
    let now = -1;
    const set = (i: number): void => { b.breaks = [...lists[i]!]; redraw(b); now = i; };
    const from = placeOf(input, ws), { all } = looks(input);

    const held = createSvgElement(Svg.G, { class: "la-held" }, ws.getLayerManager()!.getDragLayer()); // over the palette, too
    let lost = false;
    const bin = (on: boolean): void => { lost = on; held.classList.toggle("la-lose", on); ws.getInjectionDiv().classList.toggle("la-bin", on); };
    createSvgElement(Svg.RECT, { x: -4, y: -4, width: from.width + 8, height: from.height + 8, rx: 10, ry: 10, fill: b.getColour() }, held);
    const copies = createSvgElement(Svg.G, { transform: `translate(${here.x - from.x} ${here.y - from.y})` }, held);
    for (const q of all) {
      const c = q.cloneNode(true) as Element;
      for (const d of [c, ...c.querySelectorAll("*")]) { d.removeAttribute("data-id"); d.removeAttribute("id"); }
      copies.append(c);
    }
    const places = [0, 1].map((i) => { set(i); return placeOf(input, ws); });

    let spot: Element | null = null;
    const bare = (): void => { spot?.remove(); spot = null; for (const q of looks(input).all) q.classList.remove("la-away"); };
    function show(i: number): void {
      if (i === now && spot) return;
      bare();
      if (i !== now) set(i);
      const at = b.getRelativeToSurfaceXY(), r = placeOf(input, ws);
      for (const q of looks(input).all) q.classList.add("la-away");
      spot = createSvgElement(Svg.RECT, { class: "la-spot", x: r.x - at.x, y: r.y - at.y, width: r.width, height: r.height, rx: 8, ry: 8 }, b.getSvgRoot());
    }
    show(started);
    return {
      to(dx, dy, over) {
        bin(over && !!b.lose);
        const x = from.x + dx, y = from.y + dy;
        held.setAttribute("transform", `translate(${x} ${y})`);
        // straight down is enough: which of the two lines it is nearer to
        const [a, z] = places as [Rect, Rect], out = (v: number, p: number, q: number): number => Math.max(Math.min(p, q) - v, v - Math.max(p, q));
        show(lost || Math.max(out(x, a.x, z.x), out(y, a.y, z.y)) > FAR ? started : Math.abs(z.y - y) < Math.abs(a.y - y) ? 1 : 0);
      },
      end(keep) {
        const to = keep ? now : started, gone = keep && lost;
        bin(false);
        held.remove();
        bare();
        b.breaks = [...was];
        if (gone) { redraw(b); b.lose!(input.name); return; }
        if (to === started) { redraw(b); return; }
        const group = Blockly.Events.getGroup();
        if (!group) Blockly.Events.setGroup(true);
        try { setBreaks(b, lists[to]!); if (to) ownLine(b); } finally { if (!group) Blockly.Events.setGroup(false); }
      },
    };
  }

  window.addEventListener("pointerdown", (start) => {
    if (!start.isPrimary || start.button !== 0 || start.shiftKey || start.ctrlKey || start.metaKey || ws.isDragging()) return;
    const input = namedAt(start.target);
    if (!input || input.getSourceBlock().workspace !== ws || lit(start)) return;
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let held: ReturnType<typeof take> | null = null;
    const eat = (e: Event): void => { e.preventDefault(); e.stopImmediatePropagation(); };
    const over = (keep: boolean): void => { all.abort(); held?.end(keep); held = null; };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerId !== start.pointerId) return;
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      if (!held) {
        if (Math.hypot(dx, dy) <= DRAG) return;
        if (ws.isDragging() || input.getSourceBlock().isDeadOrDying()) { over(false); return; }
        ws.cancelCurrentGesture();
        Blockly.getFocusManager().focusNode(input.getSourceBlock() as Block);
        ws.recordDragTargets();
        held = take(input);
      }
      eat(e);
      const under = ws.getDragTarget(new Blockly.utils.Coordinate(e.clientX, e.clientY));
      held.to(dx / ws.scale, dy / ws.scale, under !== null && (under === ws.getToolbox() as unknown || under === ws.getFlyout() as unknown));
    }, on);
    window.addEventListener("pointerup", (e) => { if (e.pointerId !== start.pointerId) return; if (held) eat(e); over(true); }, on);
    window.addEventListener("pointercancel", () => over(false), on);
    window.addEventListener("pointerdown", (e) => { if (held) eat(e); over(false); }, on); // a second finger
    window.addEventListener("wheel", (e) => { if (held) eat(e); }, { ...on, passive: false });
    window.addEventListener("keydown", (e) => { if (held) { eat(e); if (e.key === "Escape") over(false); } }, on);
  }, true);
}
