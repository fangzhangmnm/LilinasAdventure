// The empty sockets of a block of the sciences: one presses on one and types. What is typed becomes a number of its own in there, as in a place of a table (table-blocks.ts): deleted again the
// socket is empty, and what is dropped on it takes its place. Tab goes to the next socket of the block. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { step } from "./board-blocks.ts";
import { ask, toast } from "./dialogs.ts";
import { keywordOf } from "./keywords.ts";
import { ORIGINS } from "./origins.ts";
import { TABLE } from "./project.ts";
import { originOf } from "./shelves.ts";
import { T } from "./strings.ts";
import { coarse, numberState } from "./table-blocks.ts";
import { typedNumber } from "./values.ts";

type State = Blockly.serialization.blocks.State;
/** Whether one types into its sockets. */
export const typesIn = (b: Blockly.Block | null | undefined): boolean => !!b && b.type !== TABLE && b instanceof Blockly.BlockSvg && originOf(b.getStyleName()) === ORIGINS.science;
/** And into a keyword that is empty by default. */
const typesInto = (b: Blockly.Block | null | undefined, name: string): boolean => { const k = b && keywordOf(b.type, name); return typesIn(b) || !!k && "none" in k; };
/** Whether this is a number that was typed into one. */
export const isTypedIn = (b: Blockly.Block | null): boolean => { const to = b?.type === "la_number" && !b.isShadow() ? b.outputConnection?.targetBlock() : null; return !!to && typesInto(to, to.getInputWithBlock(b!)!.name); };

const outline = (b: Blockly.BlockSvg, name: string): SVGElement => (b.pathObject as Blockly.zelos.PathObject).getOutlinePath(name);
const takesNumbers = (i: Blockly.Input): boolean => i.type === Blockly.inputs.inputTypes.VALUE && i.isVisible() && !i.connection!.targetBlock() && (i.connection!.getCheck()?.includes("Number") ?? true);
function put(b: Blockly.BlockSvg, name: string, text: string): boolean {
  if (!text.trim()) return true;
  const n = typedNumber(text), to = b.isDeadOrDying() ? null : b.getInput(name)?.connection;
  if (n === null) { toast(T.tableNotNumber(text.trim())); return false; }
  if (to && !to.targetBlock()) step(() => {
    const made = Blockly.serialization.blocks.append({ ...numberState(n), x: 0, y: 0 } as State, b.workspace, { recordUndo: true });
    to.connect(made.outputConnection!);
    void (made as Blockly.BlockSvg).queueRender(); // in there it is lower
  });
  return true;
}
/** The next one of them that is empty, or the one before. */
export function typeNextTo(b: Blockly.BlockSvg, name: string, back: boolean): void {
  const all = b.inputList, from = all.findIndex((i) => i.name === name), to = back ? all.slice(0, from).filter(takesNumbers).at(-1) : all.slice(from + 1).find(takesNumbers);
  if (!to) Blockly.getFocusManager().focusNode(b); // for the keys that undo
  else void Blockly.renderManagement.finishQueuedRenders().then(() => { if (!b.isDeadOrDying()) type(b, to.name); });
}
function type(b: Blockly.BlockSvg, name: string): void {
  const i = b.getInput(name);
  if (!i || !takesNumbers(i)) return;
  if (coarse()) { void ask(T.socketNumber, "", { number: true, complex: true }).then((text) => { if (text !== null) put(b, name, text); }); return; }
  const r = outline(b, name).getBoundingClientRect(), input = document.createElement("input"), off = new AbortController(), w = Math.max(r.width, 34);
  input.className = "socket-number"; input.setAttribute("aria-label", T.socketNumber); input.spellcheck = false; input.autocomplete = "off";
  Object.assign(input.style, { left: `${r.left + (r.width - w) / 2}px`, top: `${r.top}px`, width: `${w}px`, height: `${r.height}px`, fontSize: `${Math.max(11, Math.min(r.height * 0.62, 20 * b.workspace.getAbsoluteScale()))}px` });
  const close = (keep: boolean): void => { if (off.signal.aborted) return; off.abort(); const text = input.value; input.remove(); if (keep) put(b, name, text); };
  input.addEventListener("input", () => { input.style.width = `${w}px`; if (input.scrollWidth > w) input.style.width = `${input.scrollWidth + 6}px`; }, { signal: off.signal });
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === "Enter") close(true); else if (e.key === "Escape") close(false); else if (e.key === "Tab") { e.preventDefault(); close(true); typeNextTo(b, name, e.shiftKey); } else return;
    if (e.key !== "Tab") Blockly.getFocusManager().focusNode(b);
  }, { signal: off.signal });
  input.addEventListener("blur", () => close(true), { signal: off.signal });
  window.addEventListener("wheel", () => close(true), { capture: true, passive: true, signal: off.signal });
  document.body.append(input);
  input.focus();
}
/** A listener on the socket itself lets touch hit testing distinguish a small exponent from the menu beside it.
    Blockly reuses the path on redraw. Leave pointer events free to start a drag or pinch. */
export function letSocketType(b: Blockly.BlockSvg, i: Blockly.Input): void {
  if (!typesInto(b, i.name) || !takesNumbers(i)) return;
  const socket = outline(b, i.name);
  if (socket.onclick) return;
  let down: PointerEvent | null = null;
  socket.onpointerdown = (e) => { down = e; };
  socket.onclick = (e) => {
    const at = down;
    down = null;
    if (e.button || !at || Math.hypot(at.clientX - e.clientX, at.clientY - e.clientY) > 5) return;
    setTimeout(() => { if (!b.isDeadOrDying()) type(b, i.name); }); // after Blockly has given the block the focus
  };
}
