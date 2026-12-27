// Finding a block by typing. A small window opens where the mouse is; the block that is picked hangs on the mouse until the
// next press puts it down, or is dragged straight out of the list. After "Insert blocks by name" of Scratch Addons, by what
// it does; none of its code.
// What can be found is what is in the palette right now, read off the palette itself. A new kind of block that shows up
// there can be found without being listed here; other names for it go into ALSO_KNOWN in block-defs.ts.
// (For now, until the library of blocks has a register of its own.)
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { ALSO_KNOWN } from "./block-defs.ts";
import { type Named, search } from "./block-match.ts";
import { el } from "./dialogs.ts";
import { T } from "./strings.ts";
import { MENU } from "./vm.ts";

type Block = Blockly.BlockSvg;
type Point = { x: number; y: number };

/** One menu on a block or on the grey block in one of its slots, and what to pick in it. */
interface Pick { slots: string[]; field: string; value: string }
interface Row { block: Block; pick: Pick | null; parts: Part[]; note: string }
type Part = { kind: "word" | "slot" | "gate" | "choice"; text: string } | { kind: "image"; src: string };

const WIDTH = 340, HEIGHT = 380;
/** Where on the block the mouse holds it, from its top left corner, in units of the workspace. */
const HOLD = { x: 16, y: 20 };
/** A press on a row that moves further than this (px) before it is let go is a drag. */
const DRAG = 6;
/** Not things to pick: they ask for a name, or change the variable itself. */
const COMMANDS = new Set<string>([Blockly.RENAME_VARIABLE_ID, Blockly.DELETE_VARIABLE_ID, MENU.newMessage]);

// ---- what is on a block ----------------------------------------------------------------------------------

interface MenuOn { slots: string[]; field: string; options: [string, string][] }

function menusOn(b: Blockly.Block, slots: string[] = []): MenuOn[] {
  return b.inputList.flatMap((i) => {
    const own = i.fieldRow.filter((f) => f instanceof Blockly.FieldDropdown).map((f): MenuOn => ({
      slots, field: f.name!,
      options: f.getOptions(false).flatMap((o): [string, string][] => (Array.isArray(o) && typeof o[0] === "string" && !COMMANDS.has(o[1]) ? [[o[0], o[1]]] : [])),
    }));
    const inside = i.connection?.targetBlock();
    return inside ? [...own, ...menusOn(inside, [...slots, i.name])] : own;
  });
}

const at = (b: Blockly.Block, slots: string[]): Blockly.Block | null => slots.reduce<Blockly.Block | null>((q, s) => q?.getInputTargetBlock(s) ?? null, b);

function partsOf(b: Blockly.Block, chosen: { pick: Pick; text: string } | null, slots: string[] = []): Part[] {
  return b.inputList.flatMap((i) => {
    const parts = i.fieldRow.flatMap((f): Part[] => {
      if (f instanceof Blockly.FieldImage) return [{ kind: "image", src: String(f.getValue()) }];
      if (f instanceof Blockly.FieldDropdown) {
        const mine = chosen && chosen.pick.field === f.name && chosen.pick.slots.join() === slots.join();
        return [{ kind: "choice", text: mine ? chosen.text : f.getText() }];
      }
      const text = f.getText().trim();
      return text ? [{ kind: f instanceof Blockly.FieldLabel ? "word" : "slot", text }] : [];
    });
    if (i.type !== Blockly.inputs.inputTypes.VALUE) return parts; // the mouth of a loop is not part of its name
    const inside = i.connection?.targetBlock();
    if (inside) { const p = partsOf(inside, chosen, [...slots, i.name]); return [...parts, ...(p.length ? p : [{ kind: "slot" as const, text: "" }])]; }
    return [...parts, { kind: i.connection?.getCheck()?.includes("Boolean") ? "gate" as const : "slot" as const, text: "" }];
  });
}

const words = (parts: Part[], kinds: string[]): string => parts.map((p) => (p.kind !== "image" && kinds.includes(p.kind) ? p.text : "")).join("");

/** Everything in the palette, from top to bottom. */
function readPalette(palette: Blockly.WorkspaceSvg): Named<Row>[] {
  const seen = new Set<string>();
  const once = (key: unknown[]): boolean => { const k = JSON.stringify(key); return !seen.has(k) && !!seen.add(k); };
  return palette.getTopBlocks(true).map((block) => {
    const parts = partsOf(block, null), menus = menusOn(block), note = ALSO_KNOWN[block.type] ?? "";
    const picks = menus.flatMap((m) => m.options.flatMap(([text, value]) => {
      const pick: Pick = { slots: m.slots, field: m.field, value }, p = partsOf(block, { pick, text });
      // each variable has a block of its own in the palette, and every one of those has all of them in its menu
      return once([block.type, words(p, ["word", "choice"]), value]) ? [{ name: words(p, ["word", "choice"]), row: { block, pick, parts: p, note } }] : [];
    }));
    return { names: [words(parts, ["word"]), ...note.split(" ")], row: { block, pick: null, parts, note }, picks };
  });
}

// ---- the window, and the block on the mouse --------------------------------------------------------------

export interface Finder {
  /** Opens where the mouse is, if it is over the scripts; in the middle of them if not. */
  open: () => void;
  /** Puts away the window, and the block on the mouse. */
  close: () => void;
}

export function createFinder(host: HTMLElement, ws: Blockly.WorkspaceSvg): Finder {
  let box: HTMLElement | null = null;
  /** A block hangs on the mouse. Calling it throws the block away. */
  let carried: (() => void) | null = null;
  /** The last thing the mouse did; null while it is a finger that touches the page. */
  let mouse: PointerEvent | null = null;

  const isDragging = ws.isDragging.bind(ws);
  ws.isDragging = () => carried !== null || isDragging(); // for everything that waits until the hand is empty

  /** The part of the page where scripts are, without the palette. */
  function ground(): DOMRect {
    const all = host.getBoundingClientRect(), left = (ws.getFlyout() as Blockly.VerticalFlyout | null)?.getClientRect()?.right ?? all.left;
    const from = Math.min(Math.max(all.left, left), all.right);
    return new DOMRect(from, all.top, all.right - from, all.bottom - all.top);
  }
  const within = (r: DOMRect, p: Point): boolean => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;

  function take(row: Row): { block: Block; dragger: Blockly.dragging.Dragger; to: (p: Point) => Blockly.utils.Coordinate } | null {
    if (row.block.isDeadOrDying()) return null;
    const dragger = new Blockly.dragging.Dragger(row.block); // a block from the palette: it makes its own copy, and one step to undo
    const block = dragger.onDragStart() as Block;
    const p = row.pick;
    if (p) at(block, p.slots)?.setFieldValue(p.value, p.field);
    const from = Blockly.utils.svgMath.wsToScreenCoordinates(ws, block.getRelativeToSurfaceXY());
    return { block, dragger, to: (q) => new Blockly.utils.Coordinate(q.x - HOLD.x * ws.scale - from.x, q.y - HOLD.y * ws.scale - from.y) };
  }

  /** There is no mouse to hang it on: it goes down where the window was. */
  function put(row: Row, where: Point): void {
    const t = take(row);
    if (!t) return;
    t.dragger.onDrag(undefined, t.to(where));
    t.dragger.onDragEnd();
  }

  function carry(row: Row, start: PointerEvent, pressed: boolean): void {
    const t = take(row);
    if (!t) return;
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    let down = pressed;
    const eat = (e: Event): void => { e.preventDefault(); e.stopImmediatePropagation(); };
    const end = (finish: () => void): void => {
      if (all.signal.aborted) return;
      all.abort();
      try { finish(); } finally { carried = null; }
    };
    const drop = (e: PointerEvent): void => end(() => { t.dragger.onDrag(e, t.to(e)); t.dragger.onDragEnd(e); });
    const discard = (): void => end(() => t.dragger.onDragRevert()); // it came from the palette: this throws it away
    carried = discard;
    t.dragger.onDrag(start, t.to(start));
    window.addEventListener("pointermove", (e) => { t.dragger.onDrag(e, t.to(e)); }, on);
    window.addEventListener("pointerdown", (e) => { eat(e); down = true; if (e.button !== 0) discard(); }, on);
    window.addEventListener("pointerup", (e) => {
      eat(e);
      if (!down) return;
      down = false;
      // a click on a row: it stays on the mouse. The press that puts it down counts wherever it is
      if (pressed && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) <= DRAG) { pressed = false; return; }
      drop(e);
    }, on);
    window.addEventListener("pointercancel", discard, on);
    window.addEventListener("wheel", eat, { ...on, passive: false });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") { eat(e); discard(); } }, on);
    // what follows a press that was not meant for the page. The last click comes after the block is down
    const click = (e: Event): void => { eat(e); if (all.signal.aborted) stop(); };
    const stop = (): void => { for (const k of ["click", "auxclick", "contextmenu"]) window.removeEventListener(k, click, true); };
    for (const k of ["click", "auxclick", "contextmenu"]) window.addEventListener(k, click, true);
    all.signal.addEventListener("abort", () => setTimeout(stop, 60));
  }

  function close(): void { const b = box; box = null; b?.remove(); } // removing it blurs it, which closes it

  function open(where: Point): void {
    close();
    if (ws.isDragging()) return;
    const palette = ws.getFlyout()?.getWorkspace();
    if (!palette) return;
    Blockly.hideChaff();
    const all = readPalette(palette);
    const mine = (box = el("div", "finder")), input = el("input", "field"), list = el("div", "finder-list");
    input.type = "text"; input.autocomplete = "off"; input.spellcheck = false; input.placeholder = T.findBlock;
    input.setAttribute("aria-label", T.findBlock);
    mine.append(input, list);
    const width = Math.min(WIDTH, innerWidth - 16), height = Math.min(HEIGHT, innerHeight - 16);
    mine.style.cssText = `width:${width}px;height:${height}px;left:${Math.max(8, Math.min(where.x, innerWidth - width - 8))}px;top:${Math.max(8, Math.min(where.y, innerHeight - height - 8))}px`;

    let rows: Row[] = [], picked = 0;
    const mark = (i: number, scroll: boolean): void => {
      list.children[picked]?.classList.remove("on");
      picked = i;
      const line = list.children[i];
      line?.classList.add("on");
      if (scroll) line?.scrollIntoView({ block: "nearest" });
    };
    const show = (): void => {
      rows = search(input.value, all);
      list.replaceChildren(...(rows.length ? rows.map(line) : [el("p", "", T.findNothing)]));
      list.scrollTop = 0;
      mark(0, false);
    };
    function line(row: Row, i: number): HTMLElement {
      const e = el("div", "finder-row"), b = el("span", `finder-block${row.block.outputConnection ? " round" : ""}`);
      b.style.background = row.block.getColour();
      for (const p of row.parts) {
        if (p.kind === "image") { const img = el("img"); img.src = p.src; img.alt = ""; b.append(img); } else b.append(el("span", p.kind, p.text));
      }
      e.append(b, el("small", "", row.note));
      e.addEventListener("pointermove", () => { if (i !== picked) mark(i, false); });
      e.addEventListener("pointerdown", (ev) => {
        ev.preventDefault(); // the letters keep the focus
        if (ev.pointerType !== "mouse" || ev.button !== 0) return;
        close();
        carry(row, ev, true);
      });
      e.addEventListener("click", () => { if (box === mine) { close(); put(row, where); } }); // a finger: the mouse has it already
      return e;
    }

    input.addEventListener("input", (e) => { if (!(e as InputEvent).isComposing) show(); });
    input.addEventListener("compositionend", show);
    input.addEventListener("keydown", (e) => {
      if (e.isComposing || e.keyCode === 229) return; // that Enter belongs to the input method
      const row = rows[picked];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (rows.length) mark((picked + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length, true); }
      else if (e.key === "Tab") { if (row) { input.value = words(row.parts, ["word", "choice"]) || row.note.split(" ")[0]!; show(); } }
      else if (e.key === "Escape") { if (input.value) { input.value = ""; show(); } else close(); }
      else if (e.key === "Enter") {
        if (!row) return;
        close();
        if (mouse && within(ground(), mouse)) carry(row, mouse, false); else put(row, where);
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    input.addEventListener("blur", () => { if (box === mine && document.activeElement !== input) close(); }); // not when it is the browser that goes to the back
    show();
    document.body.append(mine);
    input.focus();
  }

  window.addEventListener("pointermove", (e) => { mouse = e.pointerType === "mouse" ? e : null; }, true);
  window.addEventListener("pointerdown", (e) => {
    mouse = e.pointerType === "mouse" ? e : null;
    if (box && !(e.target instanceof Node && box.contains(e.target))) close();
  }, true);

  // the middle button anywhere over the scripts; Shift and a click on the empty ground
  const wanted = (e: PointerEvent): boolean => e.pointerType === "mouse" && within(ground(), e) &&
    (e.button === 1 || (e.button === 0 && e.shiftKey && e.target instanceof Element && !e.target.closest(".blocklyDraggable, .blocklyZoom, .blocklyScrollbarHandle")));
  host.addEventListener("pointerdown", (e) => {
    if (!wanted(e)) return;
    e.preventDefault(); // no autoscroll, and no focus for the ground
    e.stopPropagation();
    if (e.button === 1) { // on Linux the middle button pastes, too, once it is let go
      const no = (p: Event): void => { p.preventDefault(); p.stopPropagation(); };
      window.addEventListener("paste", no, true);
      window.addEventListener("pointerup", () => setTimeout(() => window.removeEventListener("paste", no, true), 50), { capture: true, once: true });
    }
    open({ x: e.clientX, y: e.clientY });
  }, true);
  host.addEventListener("mousedown", (e) => { if (e.button === 1 || box) e.preventDefault(); }, true);

  return {
    open() {
      const r = ground();
      open(mouse && within(r, mouse) ? { x: mouse.clientX, y: mouse.clientY } : { x: r.left + Math.max(0, (r.width - WIDTH) / 2), y: r.top + r.height / 5 });
    },
    close() { close(); carried?.(); },
  };
}
