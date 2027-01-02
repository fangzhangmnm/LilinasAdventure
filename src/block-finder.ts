// Finding a block by typing: in the field that is always over the palette (shelf-top.ts), or in a small window that opens where
// the mouse is. The block that is picked hangs on the mouse until the next press puts it down, or is dragged straight out of the list. After "Insert blocks by name" of Scratch Addons, by what
// it does; none of its code.
// What can be found is what is in the palette right now, read off the palette itself. A new kind of block that shows up
// there can be found without being listed here; other names for it go into `also` in words/.
// (For now, until the library of blocks has a register of its own.) Variables are not in the palette: they are found on
// the boards of these scripts, so a shared one only when it is imported, and what is picked is the block that names one.
// created 2026-12-26 by Claude Code
import { styleOfScience } from "./both-blocks.ts";
import * as Blockly from "blockly/core";
import { boardsOf, cellsOn, iconOf, nameBlock } from "./board-blocks.ts";
import { wordsOf } from "./curve-blocks.ts";
import { fnWords } from "./fn-names.ts";
import { type Named, search } from "./block-match.ts";
import { type Block, type Carrier, type Point, within } from "./carry.ts";
import { type IconName, iconPath, roomOf } from "./control-looks.ts";
import { type Origin, inkOf, paintOf } from "./origins.ts";
import { IconField } from "./controls.ts";
import { el } from "./dialogs.ts";
import { type BlockState, SCOPE } from "./project.ts";
import { originOf, withoutSample } from "./shelves.ts";
import { T, otherNames } from "./strings.ts";
import { OTHER, SwapField } from "./swap-field.ts";
import { parametersOf } from "./timed.ts";
import { MENU } from "./vm.ts";


/** One menu on a block or on the grey block in one of its slots, and what to pick in it. */
interface Pick { slots: string[]; field: string; value: string }
/** `block`: the one in the palette that is copied. `piece`: there is none, this is made instead. */
interface Row { block: Block | null; piece: BlockState | null; origin: Origin | undefined; round: boolean; pick: Pick | null; parts: Part[]; note: string[] }
type Part = { kind: "word" | "slot" | "gate" | "choice"; text: string } | { kind: "icon"; icon: IconName } | { kind: "image"; src: string };

const WIDTH = 340, HEIGHT = 380;
export function fieldToType(): HTMLInputElement {
  const input = el("input", "field");
  input.type = "text"; input.autocomplete = "off"; input.spellcheck = false; input.placeholder = T.findBlock;
  input.setAttribute("aria-label", T.findBlock);
  return input;
}
/** Not things to pick: they ask for a name, or change the variable itself. */
const COMMANDS = new Set<string>([Blockly.RENAME_VARIABLE_ID, Blockly.DELETE_VARIABLE_ID, MENU.newMessage, MENU.otherZone]);

// ---- what is on a block ----------------------------------------------------------------------------------

interface MenuOn { slots: string[]; field: string; options: [string, string][] }

function menusOn(b: Blockly.Block, slots: string[] = []): MenuOn[] {
  if (b.type === SCOPE) return []; // an instrument is picked, and then set
  return b.inputList.flatMap((i) => {
    const own = i.fieldRow.filter((f): f is Blockly.FieldDropdown => f instanceof Blockly.FieldDropdown && !(f instanceof SwapField)).map((f): MenuOn => ({
      slots, field: f.name!,
      options: f.getOptions(false).flatMap((o): [string, string][] => (Array.isArray(o) && typeof o[0] === "string" && !COMMANDS.has(o[1]) && !o[1].startsWith(OTHER) ? [[o[0], o[1]]] : [])),
    }));
    const inside = i.connection?.targetBlock();
    return inside ? [...own, ...menusOn(inside, [...slots, i.name])] : own;
  });
}

const at = (b: Blockly.Block, slots: string[]): Blockly.Block | null => slots.reduce<Blockly.Block | null>((q, s) => q?.getInputTargetBlock(s) ?? null, b);

function partsOf(b: Blockly.Block, chosen: { pick: Pick; text: string } | null, slots: string[] = []): Part[] {
  if (b.type === SCOPE) return [{ kind: "word", text: T.scope.name }];
  const fn = chosen?.pick.field === "FN" && chosen.pick.slots.join() === slots.join() ? chosen.pick.value : null;
  const sockets = parametersOf(b.type, fn);
  if (sockets) return [{ kind: "choice", text: chosen!.text }, ...sockets.flatMap(({ start }, i): Part[] => [{ kind: "word", text: wordsOf(b.type, fn)[i]! }, typeof start === "number" ? { kind: "slot", text: String(start) } : { kind: "gate", text: "" }])];
  return b.inputList.flatMap((i) => {
    const named = fn === null ? null : fnWords(i, fn);
    const parts = named !== null ? (named ? [{ kind: "word" as const, text: named }] : []) : i.fieldRow.flatMap((f): Part[] => {
      if (f instanceof IconField) return f.isVisible() ? [{ kind: "icon", icon: f.icon }] : [];
      if (f instanceof Blockly.FieldImage) return [{ kind: "image", src: String(f.getValue()) }];
      if (f instanceof Blockly.FieldDropdown && !(f instanceof SwapField)) {
        const mine = chosen && chosen.pick.field === f.name && chosen.pick.slots.join() === slots.join();
        return [{ kind: "choice", text: mine ? chosen.text : f.getText() }];
      }
      const text = f.getText().trim();
      return text ? [{ kind: f instanceof Blockly.FieldLabel || f instanceof SwapField ? "word" : "slot", text }] : [];
    });
    if (i.type !== Blockly.inputs.inputTypes.VALUE) return parts; // the mouth of a loop is not part of its name
    const inside = i.connection?.targetBlock();
    if (inside) { const p = partsOf(inside, chosen, [...slots, i.name]); return [...parts, ...(p.length ? p : [{ kind: "slot" as const, text: "" }])]; }
    return [...parts, { kind: i.connection?.getCheck()?.includes("Boolean") ? "gate" as const : "slot" as const, text: "" }];
  });
}

const words = (parts: Part[], kinds: string[]): string => parts.map((p) => ("text" in p && kinds.includes(p.kind) ? p.text : "")).filter(Boolean).join(T.gap);

/** Everything in the palette, from top to bottom; what is in several parts of it, once. */
function readPalette(palette: Blockly.WorkspaceSvg): Named<Row>[] {
  const seen = new Set<string>();
  const once = (key: unknown[]): boolean => { const k = JSON.stringify(key); return !seen.has(k) && !!seen.add(k); };
  return palette.getTopBlocks(true).flatMap((block) => {
    const parts = partsOf(block, null);
    const print = !!styleOfScience(block); // what the basic language and the sciences both have is there twice
    if (!once(["block", block.type, parts, print])) return [];
    const menus = menusOn(block), other = otherNames(block.type), note = other.shown;
    const look = { block, piece: null, origin: originOf(block.getStyleName()), round: !!block.outputConnection, note };
    const picks = menus.flatMap((m) => m.options.flatMap(([text, value]) => {
      const pick: Pick = { slots: m.slots, field: m.field, value }, p = partsOf(block, { pick, text });
      const called = m.slots.length ? { shown: [], all: [] } : otherNames(`${block.type}:${value}`);
      return once([block.type, words(p, ["word", "choice"]), value, print]) ? [{ names: [words(p, ["word", "choice"]), ...called.all], row: { ...look, pick, parts: p, note: called.shown.length ? called.shown : note } }] : [];
    }));
    return [{ names: [words(parts, ["word"]), ...other.all], row: { ...look, pick: null, parts }, picks }];
  });
}
/** The variables and constants on the boards of these scripts, each as the block that names it. */
function readBoards(ws: Blockly.WorkspaceSvg): Named<Row>[] {
  return boardsOf(ws).flatMap((b) => cellsOn(b).map((id) => {
    const text = ws.getVariableMap().getVariableById(id)?.getName() ?? "", icon = iconOf(id, b);
    return { names: [text], row: { block: null, piece: nameBlock(id, b.type), origin: originOf(b.getStyleName()), round: true, pick: null, parts: [...(icon ? [{ kind: "icon" as const, icon }] : []), { kind: "choice" as const, text }], note: [] }, picks: [] };
  }));
}

// ---- the window -------------------------------------------------------------

export interface Finder {
  /** Opens at a place, or where the mouse is if it is over the scripts, or in the middle of them. */
  open: (where?: Point) => void;
  close: () => void;
  /** Lists in `list` what matches what is typed in `input`. */
  listIn: (input: HTMLInputElement, list: HTMLElement, its: Listing) => Lister;
}
export interface Listing {
  /** Where a block goes when there is no mouse to hang it on. */
  where: () => Point;
  /** One is taken: before it is picked up. */
  took: () => void;
  /** Escape, with nothing typed. */
  left: () => void;
}
export interface Lister {
  /** Reads off the palette and the boards again what there is. */
  read: () => void;
  show: () => void;
}

export function createFinder(host: HTMLElement, ws: Blockly.WorkspaceSvg, carrier: Carrier): Finder {
  let box: HTMLElement | null = null;

  /** What was picked in the menu of a row. */
  const set = (row: Row) => ([block]: Block[]): void => { const p = row.pick; if (p && block) at(block, p.slots)?.setFieldValue(p.value, p.field); };
  /** The block of a row to pick up: the one in the palette, or one made for it in the scripts, in a step of the undo list that the caller closes or hands on. */
  const blockOf = (row: Row): Block | null => {
    if (row.block) return row.block.isDeadOrDying() ? null : row.block;
    Blockly.Events.setGroup(true);
    return Blockly.serialization.blocks.append(withoutSample(row.piece!), ws, { recordUndo: true }) as Block;
  };
  const carry = (row: Row, start: PointerEvent, pressed: boolean): void => {
    const block = blockOf(row);
    if (block) carrier.carry([block], start, { jump: true, pressed, clickHolds: true, started: set(row), prepared: !row.block });
  };
  /** There is no mouse to hang it on: it goes down where the window was. */
  const put = (row: Row, where: Point): void => {
    const block = blockOf(row);
    if (block) try { carrier.put(block, where, set(row)); } finally { if (!row.block) Blockly.Events.setGroup(false); }
  };

  function close(): void { const b = box; box = null; b?.remove(); } // removing it blurs it, which closes it

  function listIn(input: HTMLInputElement, list: HTMLElement, { where, took, left }: Listing): Lister {
    let all: Named<Row>[] = [], rows: Row[] = [], picked = 0;
    const mark = (i: number, scroll: boolean): void => {
      list.children[picked]?.classList.remove("on");
      picked = i;
      const line = list.children[i];
      line?.classList.add("on");
      if (scroll) line?.scrollIntoView({ block: "nearest" });
    };
    const read = (): void => { const palette = ws.getFlyout()?.getWorkspace(); all = palette ? [...readBoards(ws), ...readPalette(palette)] : []; };
    const show = (): void => {
      rows = search(input.value, all);
      list.replaceChildren(...(rows.length ? rows.map(line) : [el("p", "", T.findNothing)]));
      list.scrollTop = 0;
      mark(0, false);
    };
    function line(row: Row, i: number): HTMLElement {
      const e = el("div", "finder-row"), b = el("span", `finder-block${row.round ? " round" : ""}`);
      const light = row.origin?.light;
      if (row.origin) b.style.background = paintOf(row.origin);
      b.style.color = inkOf(row.origin); b.classList.toggle("light", !!light); if (light) b.style.setProperty("--edge", light.edge);
      for (const p of row.parts) {
        if (p.kind === "image") { const img = el("img"); img.src = p.src; img.alt = ""; b.append(img); } else if (p.kind === "icon") { const s = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.SVG, { class: "icon", width: roomOf(p.icon), height: 18 }, b); Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, iconPath(p.icon, inkOf(row.origin)), s); }
        else b.append(el("span", p.kind, p.text));
      }
      e.append(b, el("small", "", row.note.join(", ")));
      let byMouse = false;
      e.addEventListener("pointermove", () => { if (i !== picked) mark(i, false); });
      e.addEventListener("pointerdown", (ev) => {
        ev.preventDefault(); // the letters keep the focus
        byMouse = ev.pointerType === "mouse";
        if (!byMouse || ev.button !== 0) return;
        took();
        carry(row, ev, true);
      });
      e.addEventListener("click", () => { if (!byMouse) { const at = where(); took(); put(row, at); } }); // a finger: the mouse has it already
      return e;
    }

    input.addEventListener("input", (e) => { if (!(e as InputEvent).isComposing) show(); });
    input.addEventListener("compositionend", show);
    input.addEventListener("keydown", (e) => {
      if (e.isComposing || e.keyCode === 229) return; // that Enter belongs to the input method
      const row = rows[picked];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (rows.length) mark((picked + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length, true); }
      else if (e.key === "Tab") { if (row) { input.value = words(row.parts, ["word", "choice"]) || row.note[0]!; show(); } }
      else if (e.key === "Escape") { if (input.value) { input.value = ""; show(); } else left(); }
      else if (e.key === "Enter") {
        if (!row) return;
        const mouse = carrier.mouse(), at = where();
        took();
        if (mouse && within(carrier.ground(), mouse)) carry(row, mouse, false); else put(row, at);
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    return { read, show };
  }

  function open(where: Point): void {
    close();
    if (ws.isDragging() || !ws.getFlyout()) return;
    Blockly.hideChaff();
    const mine = (box = el("div", "finder")), input = fieldToType(), list = el("div", "finder-list");
    mine.append(input, list);
    const width = Math.min(WIDTH, innerWidth - 16), height = Math.min(HEIGHT, innerHeight - 16);
    mine.style.cssText = `width:${width}px;height:${height}px;left:${Math.max(8, Math.min(where.x, innerWidth - width - 8))}px;top:${Math.max(8, Math.min(where.y, innerHeight - height - 8))}px`;
    const { read, show } = listIn(input, list, { where: () => where, took: close, left: close });
    input.addEventListener("blur", () => { if (box === mine && document.activeElement !== input) close(); }); // not when it is the browser that goes to the back
    read();
    show();
    document.body.append(mine);
    input.focus();
  }

  const menu = Blockly.ContextMenuRegistry.registry;
  if (!menu.getItem("la_find")) menu.register({ // on empty ground: the right button, or a long press
    id: "la_find", weight: -1, scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE, displayText: T.findBlock,
    preconditionFn: () => "enabled",
    callback: (_scope, _opened, _picked, at) => open({ x: at.x, y: at.y }),
  });
  window.addEventListener("pointerdown", (e) => { if (box && !(e.target instanceof Node && box.contains(e.target))) close(); }, true);
  host.addEventListener("mousedown", (e) => { if (box) e.preventDefault(); }, true);

  return {
    open(where) {
      const r = carrier.ground(), mouse = carrier.mouse();
      open(where ?? (mouse && within(r, mouse) ? { x: mouse.clientX, y: mouse.clientY } : { x: r.left + Math.max(0, (r.width - WIDTH) / 2), y: r.top + r.height / 5 }));
    },
    close,
    listIn,
  };
}
