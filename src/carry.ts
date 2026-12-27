// Blocks that hang on the mouse: what was found by typing, what was just duplicated, several blocks at once.
// Blockly drags one block with the button held down; its Dragger does the work here as well, one for each block,
// while this file decides when it moves and when it is over. created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";

export type Block = Blockly.BlockSvg;
export type Point = { x: number; y: number };

/** Where on a block the mouse holds it, from its top left corner, in units of the workspace. */
const HOLD = { x: 16, y: 20 };
/** A press that moves further than this (px) before it is let go is a drag. */
export const DRAG = 6;

export interface How {
  /** The first block jumps to the mouse and the others keep their distance; or all of them move as the mouse does. */
  jump: boolean;
  /** The button is down already, and letting it go puts the blocks down. */
  pressed: boolean;
  /** Let go where it was pressed: they stay on the mouse until the next press. */
  clickHolds?: boolean;
  /** Something was done to the scripts for this (in the event group that is open now): giving up undoes it. */
  prepared?: boolean;
  /** The blocks as they are in the scripts: one from the palette is a copy. */
  started?: (blocks: Block[]) => void;
}
export interface Carrier {
  carry: (blocks: Block[], start: PointerEvent, how: How) => void;
  /** Puts a block from the palette down without a mouse. */
  put: (block: Block, where: Point, started?: (blocks: Block[]) => void) => void;
  /** Where the mouse is; null while it is a finger that touches the page. */
  mouse: () => PointerEvent | null;
  busy: () => boolean;
  /** Gives up: what hangs on the mouse goes back, or away. */
  giveUp: () => void;
  /** The part of the page where scripts are, without the palette. */
  ground: () => DOMRect;
  /** Over the scripts or the empty ground around them, not over a button, a scrollbar or a menu in front of them. */
  onGround: (e: PointerEvent) => boolean;
}

export function createCarrier(host: HTMLElement, ws: Blockly.WorkspaceSvg): Carrier {
  let mouse: PointerEvent | null = null, giveUp: (() => void) | null = null;
  const see = (e: PointerEvent): void => { mouse = e.pointerType === "mouse" ? e : null; };
  window.addEventListener("pointermove", see, true);
  window.addEventListener("pointerdown", see, true);

  const isDragging = ws.isDragging.bind(ws);
  ws.isDragging = () => giveUp !== null || isDragging(); // for everything that waits until the hand is empty

  function take(blocks: Block[], jump: boolean, start: Point): { drag: (p: Point, e?: PointerEvent) => void; draggers: Blockly.dragging.Dragger[]; held: Block[] } {
    const draggers = blocks.map((b) => new Blockly.dragging.Dragger(b));
    const held = draggers.map((d) => d.onDragStart() as Block); // a block from the palette makes its copy now
    const from = Blockly.utils.svgMath.wsToScreenCoordinates(ws, held[0]!.getRelativeToSurfaceXY());
    const off = jump ? { x: from.x + HOLD.x * ws.scale, y: from.y + HOLD.y * ws.scale } : start;
    return { draggers, held, drag: (p, e) => { for (const d of draggers) d.onDrag(e, new Blockly.utils.Coordinate(p.x - off.x, p.y - off.y)); } };
  }

  function carry(blocks: Block[], start: PointerEvent, how: How): void {
    if (giveUp || !blocks.length) return;
    if (!Blockly.Events.getGroup()) Blockly.Events.setGroup(true);
    const group = Blockly.Events.getGroup(), at = { x: start.clientX, y: start.clientY };
    const { drag, draggers, held } = take(blocks, how.jump, at);
    how.started?.(held);

    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let down = how.pressed, first = how.pressed;
    const eat = (e: Event): void => { e.preventDefault(); e.stopImmediatePropagation(); };
    /** Every one of them ends in the same step of the undo list. */
    const end = (finish: (d: Blockly.dragging.Dragger) => void, undo: boolean): void => {
      if (all.signal.aborted) return;
      all.abort();
      try { for (const d of draggers) { Blockly.Events.setGroup(group); finish(d); } }
      finally { giveUp = null; Blockly.Events.setGroup(false); }
      setTimeout(() => { if (document.activeElement === document.body && !giveUp) Blockly.getFocusManager().focusTree(ws); }, 60); // blocks that move about in the page drop the focus, and Ctrl+Z with it
      if (undo) requestAnimationFrame(() => setTimeout(() => setTimeout(() => ws.undo(false)))); // once these events are in the list
    };
    const back = (): void => end((d) => d.onDragRevert(), how.prepared === true);
    const drop = (e: PointerEvent): void => {
      drag({ x: e.clientX, y: e.clientY }, e);
      const over = ws.getDragTarget(new Blockly.utils.Coordinate(e.clientX, e.clientY));
      end((d) => d.onDragEnd(e), how.prepared === true && over !== null && held.some((b) => over.shouldPreventMove(b)));
    };
    giveUp = back;
    drag(at, start);

    window.addEventListener("pointermove", (e) => drag({ x: e.clientX, y: e.clientY }, e), on);
    window.addEventListener("pointerdown", (e) => { eat(e); if (e.button === 1) return; down = true; if (e.button !== 0) back(); }, on);
    window.addEventListener("pointerup", (e) => {
      eat(e);
      if (!down) return;
      down = false;
      const stay = first && how.clickHolds && Math.hypot(e.clientX - at.x, e.clientY - at.y) <= DRAG;
      first = false;
      if (!stay) drop(e);
    }, on);
    window.addEventListener("pointercancel", back, on);
    window.addEventListener("wheel", eat, { ...on, passive: false });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") { eat(e); back(); } }, on);
    // presses that were not meant for the page. The last click comes after the blocks are down
    const kinds = ["click", "auxclick", "contextmenu"];
    const click = (e: Event): void => { eat(e); if (all.signal.aborted) stop(); };
    const stop = (): void => { for (const k of kinds) window.removeEventListener(k, click, true); };
    for (const k of kinds) window.addEventListener(k, click, true);
    all.signal.addEventListener("abort", () => setTimeout(stop, 60));
  }

  function ground(): DOMRect {
    const r = host.getBoundingClientRect(), left = (ws.getFlyout() as Blockly.VerticalFlyout | null)?.getClientRect()?.right ?? r.left;
    const from = Math.min(Math.max(r.left, left), r.right);
    return new DOMRect(from, r.top, r.right - from, r.bottom - r.top);
  }
  return {
    carry,
    put(block, where, started) {
      const { drag, draggers, held } = take([block], true, where);
      started?.(held);
      drag(where);
      for (const d of draggers) d.onDragEnd();
    },
    mouse: () => mouse,
    busy: () => giveUp !== null,
    giveUp: () => giveUp?.(),
    ground,
    onGround: (e) => within(ground(), e) && e.target instanceof Element && ws.getParentSvg().contains(e.target) && !e.target.closest(".blocklyZoom, .blocklyScrollbarHandle, .blocklyScrollbarBackground, .blocklyFlyout"),
  };
}

export const within = (r: DOMRect, p: Point): boolean => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
