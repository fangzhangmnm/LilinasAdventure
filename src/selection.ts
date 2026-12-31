// Several blocks at once. Scratch has nothing like it; the hands do what they do in the Blockly plugin of MIT App Inventor
// (workspace-multiselect): Shift and a click add a block or take it out, Shift and a drag draw a frame, a click elsewhere
// lets go. On empty ground a mouse or a pen draws a frame without Shift, as in Blender. What is lit is what is handled, with everything inside it; what hangs below and is not lit stays.
// Also here: duplicating as in Scratch, where the copy hangs on the mouse and brings along what is below it.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { standAlone, takePlace } from "./block-lines.ts";
import { type Block, type Carrier, DRAG, type Point } from "./carry.ts";
import { el } from "./dialogs.ts";
import { can } from "./editor-state.ts";
import type { BlockState } from "./project.ts";
import { canInline, canOpenCall, canWrap, inlineProcedure, isUnit, makeDo, makeMessage, makeProcedure, movable } from "./procedure-swap.ts";
import { freshCopy, numbersOn } from "./sum-blocks.ts";
import { T } from "./strings.ts";
import { isTable, shareScale } from "./table-blocks.ts";
import type { Table } from "./table-look.ts";

/** Blocks that hang together, from the top one down. */
type Run = Block[];

/** How far from the old one a copy goes when there is no mouse to hang it on (Scratch), and how far a pasted one, in units. */
const ASIDE = 100, STEP = 40;
/** A finger or a pen that stays this long (ms) asks for the menu, as everywhere in Blockly. */
const LONG_PRESS = 750;

export interface Selection {
  clear: () => void;
  /** A press here is about what is lit. */
  holds: (e: PointerEvent) => boolean;
}

/** `ground`: Shift and a click on empty ground. */
export function createSelection(ws: Blockly.WorkspaceSvg, carrier: Carrier, ground: (at: Point) => void): Selection {
  const lit = new Set<Block>();
  /** What Ctrl+C took, if it was a selection; otherwise Blockly has it. */
  let copied: BlockState[] | null = null;

  const light = (b: Block): void => { lit.add(b); b.addSelect(); };
  const dim = (b: Block): void => { lit.delete(b); if (!b.isDeadOrDying()) b.removeSelect(); };
  const clear = (): void => { for (const b of [...lit]) dim(b); };
  function only(blocks: Block[]): void { clear(); Blockly.getFocusManager().focusTree(ws); blocks.forEach(light); }

  /** Inside something that is lit: it goes along with that anyway. */
  function covered(b: Blockly.Block): boolean {
    for (let p = b.getSurroundParent(); p; p = p.getSurroundParent()) if (lit.has(p as Block)) return true;
    return false;
  }
  function tidy(): void { for (const b of [...lit]) if (b.isDeadOrDying() || covered(b)) dim(b); }
  function runs(): Run[] {
    tidy();
    const above = (b: Block): Block | null => { const p = b.getPreviousBlock() as Block | null; return p && p.getNextBlock() === b && lit.has(p) ? p : null; };
    return [...lit].filter((b) => !above(b)).map((top) => {
      const run = [top];
      for (let n = top.getNextBlock() as Block | null; n && lit.has(n); n = n.getNextBlock() as Block | null) run.push(n);
      return run;
    });
  }

  /** What is lit, if it is one stack that can be written in another way. */
  function one(): Run | null { const all = runs(); return all.length === 1 ? movable(all[0]!) : null; }

  function save(run: Run): BlockState {
    const state = Blockly.serialization.blocks.save(run[0]!, { addCoordinates: true, saveIds: false }) as BlockState;
    let last = state;
    for (let i = 1; i < run.length; i++) last = last.next!.block!;
    delete last.next;
    standAlone(state);
    return state;
  }
  /** From a block to the end of its stack. */
  function below(b: Block): Run { const run = [b]; for (let n = b.getNextBlock(); n; n = n.getNextBlock()) run.push(n as Block); return run; }

  /** What a menu or a key is about when nothing is lit but the block they are used on. */
  const about = (b: Block): Run => (isUnit(b) ? [b] : below(b));

  function add(states: BlockState[], dx: number, dy: number): Block[] {
    return freshCopy(states, numbersOn(ws)).map((s) => Blockly.serialization.blocks.append(
      { ...s, x: (s.x ?? 0) + dx, y: (s.y ?? 0) + dy } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Block);
  }
  /** One step in the undo list. */
  function together<R>(run: () => R): R {
    const before = Blockly.Events.getGroup();
    if (!before) Blockly.Events.setGroup(true);
    try { return run(); } finally { if (!before) Blockly.Events.setGroup(false); }
  }

  /** The stack closes behind what is taken out. True if there was a stack. */
  function pull(run: Run): boolean {
    const top = run[0]!, last = run.at(-1)!, prev = top.previousConnection?.targetConnection ?? null, next = last.getNextBlock();
    if (!prev && !next && !top.outputConnection?.isConnected()) return false;
    if (next) { takePlace(next as Block, top); last.nextConnection!.disconnect(); }
    top.unplug(false);
    if (prev && next?.previousConnection && ws.connectionChecker.canConnect(prev, next.previousConnection, false)) prev.connect(next.previousConnection);
    return true;
  }

  function lift(start: PointerEvent): void {
    const all = runs();
    Blockly.Events.setGroup(true);
    const prepared = all.map(pull).includes(true); // every one of them, before any of them moves
    carrier.carry(all.map((r) => r[0]!), start, { jump: false, pressed: true, prepared });
  }
  function duplicate(all: Run[]): void {
    const states = all.map(save), mouse = carrier.mouse(), many = lit.size > 0;
    if (!mouse) { const made = together(() => add(states, ASIDE, ASIDE)); if (many) only(made); return; }
    Blockly.Events.setGroup(true);
    const made = add(states, 0, 0);
    if (many) only(made.flatMap((b) => below(b)));
    carrier.carry(made, mouse, { jump: true, pressed: false, prepared: true });
  }
  function remove(): void {
    const all = [...runs().flat()];
    clear();
    together(() => { for (const b of all) if (!b.isDeadOrDying() && b.isDeletable()) b.dispose(true); });
    Blockly.getFocusManager().focusTree(ws);
  }
  function paste(states: BlockState[]): void {
    // each one a step further; over there in another sprite the place may be out of sight
    for (const s of states) { s.x = (s.x ?? 0) + STEP; s.y = (s.y ?? 0) + STEP; }
    const view = ws.getMetricsManager().getViewMetrics(true), x = Math.min(...states.map((s) => s.x!)), y = Math.min(...states.map((s) => s.y!));
    const seen = x >= view.left && x <= view.left + view.width - STEP && y >= view.top && y <= view.top + view.height - STEP;
    const made = together(() => add(states, seen ? 0 : view.left + STEP - x, seen ? 0 : view.top + STEP - y));
    only(made.flatMap(below));
  }

  // ---- the hand ----

  function blockAt(e: Event): Block | null {
    const id = e.target instanceof Element ? e.target.closest("[data-id]")?.getAttribute("data-id") : null;
    let b = id ? ws.getBlockById(id) : null;
    while (b?.isShadow()) b = b.getParent() as Block | null;
    return b as Block | null;
  }
  function litAt(e: Event): Block | null {
    for (let b: Blockly.Block | null = blockAt(e); b; b = b.getSurroundParent()) if (lit.has(b as Block)) return b as Block;
    return null;
  }

  /** From this press until it is let go: `click` if it stayed where it was, else `move` from the first step on. `share`: Blockly sees the press as well, and a long one may open its menu: then this is over. `held`: a long press, where Blockly does not see it. */
  function follow(start: PointerEvent, click: () => void, move: (e: PointerEvent) => boolean, end: (e: PointerEvent | null) => void, share = false, held?: () => void): void {
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let moved = false;
    if (!share) { start.preventDefault(); start.stopPropagation(); }
    const mine = (e: PointerEvent): boolean => e.pointerId === start.pointerId;
    const timer = held && start.pointerType !== "mouse" ? setTimeout(() => { all.abort(); held(); }, LONG_PRESS) : undefined;
    all.signal.addEventListener("abort", () => clearTimeout(timer));
    window.addEventListener("pointermove", (e) => {
      if (!mine(e) || (!moved && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) <= DRAG)) return;
      if (!moved && share && Blockly.WidgetDiv.isVisible()) { all.abort(); return; }
      moved = true;
      clearTimeout(timer);
      if (!move(e)) all.abort();
    }, on);
    window.addEventListener("pointerup", (e) => { if (!mine(e)) return; all.abort(); if (moved) end(e); else click(); }, on);
    window.addEventListener("pointercancel", (e) => { if (mine(e)) { all.abort(); end(null); } }, on);
  }

  /** `more`: Shift. What the frame touches comes on top of what is lit, and a press without a frame is about one block. */
  function frame(start: PointerEvent, more: boolean): void {
    const box = el("div", "frame"), a = { x: start.clientX, y: start.clientY };
    let r = new DOMRect(a.x, a.y, 0, 0);
    follow(start, () => {
      if (!more) return; // Blockly has let go of its block already
      const b = blockAt(start);
      if (!b) { ground(a); return; }
      const known = litAt(start);
      if (known) dim(known); else { light(b); tidy(); }
    }, (e) => {
      r = new DOMRect(Math.min(a.x, e.clientX), Math.min(a.y, e.clientY), Math.abs(e.clientX - a.x), Math.abs(e.clientY - a.y));
      box.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px`;
      if (!box.isConnected) document.body.append(box);
      return true;
    }, (e) => {
      box.remove();
      if (!e) return;
      const hit = (ws.getAllBlocks(false) as Block[]).filter((b) => !b.isShadow() && !b.isInsertionMarker() && touches(r, b));
      hit.forEach(light);
      tidy();
    }, !more);
  }
  /** A frame inside the mouth of a loop does not touch the loop. */
  function touches(r: DOMRect, b: Block): boolean {
    const p = b.pathObject.svgPath.getBoundingClientRect();
    // the tab at the bottom reaches into the block below
    const bottom = p.bottom - (b.nextConnection ? ws.getRenderer().getConstants().NOTCH_HEIGHT * ws.scale : 0);
    if (r.right < p.left || r.left > p.right || r.bottom < p.top || r.top > bottom) return false;
    return !b.inputList.some((i) => {
      if (i.type !== Blockly.inputs.inputTypes.STATEMENT) return false;
      const inside = i.connection?.targetBlock() as Block | null | undefined;
      if (!inside) return false;
      const m = inside.getSvgRoot().getBoundingClientRect();
      return r.left >= m.left && r.top >= m.top && r.bottom <= m.bottom;
    });
  }

  window.addEventListener("pointerdown", (e) => { // anywhere on the page: Delete must not reach blocks one has turned away from
    if (e.target instanceof Element && e.target.closest(".blocklyWidgetDiv, .blocklyDropDownDiv")) return; // a menu: it acts when the button is let go
    if (carrier.busy() || !e.isPrimary || !carrier.onGround(e)) { if (e.button === 0 && !carrier.busy()) clear(); return; }
    const known = litAt(e);
    if (e.button === 2 && !known) clear();
    if (e.button !== 0) return;
    Blockly.hideChaff();
    const bare = e.pointerType !== "touch" && !blockAt(e);
    ws.options.moveOptions.drag = !bare; // a mouse or a pen draws a frame there; the middle button and a finger move the scripts
    if (e.shiftKey) frame(e, true);
    else if (bare) { clear(); frame(e, false); }
    else if (known) follow(e, () => { clear(); Blockly.getFocusManager().focusNode(blockAt(e) ?? known); }, (now) => { lift(e); now.stopPropagation(); return false; }, () => {}, false,
      () => { Blockly.getFocusManager().focusNode(known); known.showContextMenu(e); });
    else clear();
  }, true);

  window.addEventListener("keydown", (e) => {
    if (e.isComposing || !can("blockKeys") || document.querySelector("dialog[open]") || carrier.busy()) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]")) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.code === "KeyG" || (e.code === "KeyJ" && !e.altKey))) { // group and ungroup, and a frame around them, as with the nodes in Blender
      const b = (lit.size === 1 ? [...lit][0] : lit.size ? null : Blockly.getSelected()) as Block | null, run = lit.size ? one() : b instanceof Blockly.BlockSvg ? movable(about(b)) : null;
      e.preventDefault(); e.stopImmediatePropagation(); // not the browser's "find next" and downloads
      if (e.altKey) { if (b instanceof Blockly.BlockSvg && canInline(b)) { clear(); void inlineProcedure(b); } } else if (run && (e.code === "KeyG" || canWrap(run))) { clear(); void (e.code === "KeyG" ? makeProcedure : makeDo)(run); }
      return;
    }
    const ctrl = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey, key = e.key.toLowerCase(), some = lit.size > 0;
    const act = (run: () => void): void => { e.preventDefault(); e.stopImmediatePropagation(); run(); };
    if (ctrl && key === "a") act(() => only((ws.getTopBlocks(true) as Block[]).flatMap(below)));
    else if (ctrl && (key === "c" || key === "x")) {
      if (!some) { copied = null; return; } // Blockly's turn
      act(() => { copied = runs().map(save); if (key === "x") remove(); });
    } else if (ctrl && key === "d") act(() => { // as in its menu; and never the browser's bookmark
      if (e.repeat) return;
      let b = Blockly.getSelected() as Blockly.ISelectable | Block | null;
      while (b instanceof Blockly.BlockSvg && b.isShadow()) b = b.getParent();
      const all = some ? runs() : b instanceof Blockly.BlockSvg && b.workspace === ws && b.isDeletable() && b.isMovable() && b.isDuplicatable() ? [below(b)] : [];
      if (all.length) duplicate(all);
    });
    else if (ctrl && key === "v" && copied) { const c = copied; act(() => paste(c)); }
    else if (some && (e.key === "Delete" || e.key === "Backspace")) act(remove);
    else if (some && e.key === "Escape") act(clear);
  }, true);

  // Blockly draws its own selection over this one, and forgets it when a block is drawn anew
  ws.addChangeListener(() => { for (const b of [...lit]) if (b.isDeadOrDying()) lit.delete(b); else b.addSelect(); });

  // ---- the menu of a block, and copying one: with what is below, as in Scratch ----
  const menu = Blockly.ContextMenuRegistry.registry;
  type Item = Blockly.ContextMenuRegistry.RegistryItem & { callback: (scope: Blockly.ContextMenuRegistry.Scope, ...rest: never[]) => void; displayText: unknown };
  function replace(id: string, make: (old: Item) => Partial<Item>): void {
    const old = menu.getItem(id) as Item;
    menu.unregister(id);
    menu.register({ ...old, ...make(old) } as Blockly.ContextMenuRegistry.RegistryItem);
  }
  const amongLit = (s: Blockly.ContextMenuRegistry.Scope): boolean => { for (let b: Blockly.Block | null = s.block ?? null; b; b = b.getSurroundParent()) if (lit.has(b as Block)) return true; return false; };
  if (menu.getItem("blockInline")) menu.unregister("blockInline"); // Scratch has no "external inputs"
  replace("blockDuplicate", () => ({
    callback: (s) => { if (s.block) { const all = amongLit(s) ? runs() : [below(s.block)]; setTimeout(() => duplicate(all)); } }, // the menu closes first
  }));
  replace("blockDelete", (old) => ({
    displayText: (s: Blockly.ContextMenuRegistry.Scope) => (amongLit(s) && lit.size > 1 ? T.deleteLit(lit.size) : (old.displayText as (s: Blockly.ContextMenuRegistry.Scope) => string)(s)),
    callback: (s) => { if (amongLit(s)) remove(); else old.callback(s); },
  }));
  // what is lit; or, as in duplicating, a block and what is below it; a "do" by itself
  const chosen = (s: Blockly.ContextMenuRegistry.Scope): Run | null => (!s.block ? null : amongLit(s) ? one() : movable(about(s.block as Block)));
  /** The tables among what is lit, wherever they are in it. */
  const litTables = (s: Blockly.ContextMenuRegistry.Scope): Table[] => (amongLit(s) ? [...new Set([...lit].flatMap((b) => b.getDescendants(true)))].filter(isTable) : []);
  menu.register({
    id: "la_share_scale", weight: 0.43, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: (s) => T.scaleShare(litTables(s).length),
    preconditionFn: (s) => (litTables(s).length > 1 ? "enabled" : "hidden"),
    callback: (s) => shareScale(litTables(s)),
  });
  menu.register({
    id: "la_make_do", weight: 1.4, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.makeDo,
    preconditionFn: (s) => { const run = chosen(s); return run && canWrap(run) ? "enabled" : "hidden"; },
    callback: (s) => { const run = chosen(s); if (run) { clear(); void makeDo(run); } },
  });
  menu.register({
    id: "la_extract_procedure", weight: 1.5, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.extractProcedure,
    preconditionFn: (s) => (chosen(s) ? "enabled" : "hidden"),
    callback: (s) => { const run = chosen(s); if (run) { clear(); void makeProcedure(run); } },
  });
  menu.register({
    id: "la_extract_message", weight: 1.6, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.extractMessage,
    preconditionFn: (s) => (chosen(s) ? "enabled" : "hidden"),
    callback: (s) => { const run = chosen(s); if (run) { clear(); void makeMessage(run); } },
  });
  menu.register({
    id: "la_inline_procedure", weight: 0.5, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: (s) => (s.block && isUnit(s.block) ? T.openDo : T.inlineProcedure),
    preconditionFn: (s) => (canInline(s.block) ? "enabled" : "hidden"),
    callback: (s) => { if (s.block) { clear(); void inlineProcedure(s.block); } },
  });
  menu.register({
    id: "la_call_to_do", weight: 0.6, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.callToDo,
    preconditionFn: (s) => (canOpenCall(s.block) ? "enabled" : "hidden"),
    callback: (s) => { if (s.block) { clear(); void inlineProcedure(s.block, true); } },
  });
  const keys = Blockly.ShortcutRegistry.registry, name = Blockly.ShortcutItems.names.COPY, copy = keys.getRegistry()[name]!;
  keys.unregister(name);
  keys.register({
    ...copy,
    callback(w, e, shortcut, scope) {
      const b = scope.focusedNode;
      if (!(b instanceof Blockly.BlockSvg) || b.isInFlyout) return copy.callback?.(w, e, shortcut, scope) ?? false;
      const data = b.toCopyData(true);
      if (!data) return false;
      e.preventDefault();
      Blockly.clipboard.setLastCopiedData(data);
      Blockly.clipboard.setLastCopiedWorkspace(ws);
      Blockly.clipboard.setLastCopiedLocation(b.getRelativeToSurfaceXY());
      return true;
    },
  });

  return { clear, holds: (e) => litAt(e) !== null };
}
