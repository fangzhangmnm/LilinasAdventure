// Copies off a table, one after the other: the sign ⧉ beside it, while it or something in one of its places is chosen, is dragged, and what comes along is a copy of that; what was chosen stays, and stays
// chosen. A mouse can also hold Alt and drag the thing itself. And the key that pastes puts a table over the places from the chosen one on. created 2026-12-31 by Claude Code
import * as Blockly from "blockly/core";
import { type Block, type Carrier, DRAG } from "./carry.ts";
import { toast } from "./dialogs.ts";
import { can } from "./editor-state.ts";
import { whenOptionsChange } from "./options.ts";
import { type BlockState, TABLE } from "./project.ts";
import { T } from "./strings.ts";
import { freshCopy, numbersOn } from "./sum-blocks.ts";
import { isTable, placeOf, spreadState } from "./table-blocks.ts";
import { type Table, placesOf } from "./table-look.ts";

const { createSvgElement } = Blockly.utils.dom, { Svg } = Blockly.utils;
/** Units of the workspace: how large the sign is, what a finger has around it, and how far it stands from the table. */
const SIZE = 28, REACH = 8, AWAY = 8;

/** What a copy would be of: a table, or what is in a place of one, whichever is nearest. */
function sourceOf(b: Blockly.Block | null): Block | null {
  for (let q = b; q; q = q.getParent()) if (isTable(q) || !q.isShadow() && placeOf(q)) return q as Block;
  return null;
}

/** Before the selection listens: a press that is about a copy is not about anything else. */
export function letTablesCopy(ws: Blockly.WorkspaceSvg, carrier: Carrier): void {
  const sign = createSvgElement(Svg.G, { class: "la-copy", role: "button", "aria-label": T.copyOff });
  createSvgElement(new Svg("title"), {}, sign).textContent = T.copyOff;
  createSvgElement(Svg.RECT, { class: "la-hit", x: -REACH, y: -REACH, width: SIZE + 2 * REACH, height: SIZE + 2 * REACH }, sign);
  createSvgElement(Svg.RECT, { class: "la-copy-face", width: SIZE, height: SIZE, rx: 8 }, sign);
  createSvgElement(Svg.PATH, { class: "la-copy-line", d: "M 11 11 h 10 v 10 h -10 z M 17 11 v -4 h -10 v 10 h 4" }, sign);
  let source: Block | null = null;

  const chosen = (): Blockly.Block | null => { const b = Blockly.getSelected(); return b instanceof Blockly.BlockSvg && b.workspace === ws ? b : null; };
  function show(): void {
    const b = chosen();
    source = ws.isDragging() || carrier.busy() ? null : sourceOf(b);
    if (!source || b!.isInFlyout || source.isDeadOrDying()) { source = null; sign.remove(); return; }
    const place = placeOf(source), table = isTable(source) ? source : place!.table, from = table.getRelativeToSurfaceXY(), at = place && !isTable(source) ? placesOf(table).find((q) => String(q.at) === String(place.at)) : undefined;
    const y = at ? at.y + at.h / 2 - SIZE / 2 : 2;
    sign.setAttribute("transform", `translate(${from.x + table.width + AWAY} ${from.y + y})`);
    if (!sign.parentNode) ws.getBubbleCanvas().append(sign);
  }
  let asked = false;
  const later = (): void => { if (asked) return; asked = true; void Blockly.renderManagement.finishQueuedRenders().then(() => requestAnimationFrame(() => { asked = false; show(); })); };
  ws.addChangeListener(later);
  whenOptionsChange(later); // it may be as wide as something else now

  function take(from: Block, start: PointerEvent): void {
    const at = from.getRelativeToSurfaceXY(), state = Blockly.serialization.blocks.save(from, { addCoordinates: false, addNextBlocks: false, saveIds: false }) as BlockState;
    Blockly.Events.setGroup(true);
    const copy = Blockly.serialization.blocks.append({ ...freshCopy([state], numbersOn(ws))[0]!, x: at.x, y: at.y } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Block, pushed = copy.getRelativeToSurfaceXY();
    copy.moveBy(at.x - pushed.x, at.y - pushed.y); // over the first one: Blockly has moved it off its sockets, and then it would not be under the hand
    sign.remove();
    const done = new AbortController(), over = (): void => { done.abort(); setTimeout(() => { if (!from.isDeadOrDying() && !carrier.busy()) Blockly.getFocusManager().focusNode(from); later(); }, 90); }; // once the carrier has put it down and the focus is where it leaves it
    window.addEventListener("pointerup", over, { capture: true, signal: done.signal });
    window.addEventListener("pointercancel", over, { capture: true, signal: done.signal });
    carrier.carry([copy], start, { jump: false, pressed: true, prepared: true });
  }
  window.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || carrier.busy() || !(e.target instanceof Element)) return;
    const onSign = sign.contains(e.target), id = e.altKey && carrier.onGround(e) ? e.target.closest("[data-id]")?.getAttribute("data-id") : null, from = onSign ? source : id ? sourceOf(ws.getBlockById(id)) : null;
    if (!from) return;
    e.preventDefault(); e.stopImmediatePropagation();
    Blockly.hideChaff();
    const all = new AbortController(), on = { capture: true, signal: all.signal };
    window.addEventListener("pointermove", (now) => { if (now.pointerId === e.pointerId && Math.hypot(now.clientX - e.clientX, now.clientY - e.clientY) > DRAG) { all.abort(); take(from, e); } }, on);
    window.addEventListener("pointerup", () => { all.abort(); if (onSign) toast(T.copyOffHint); }, on);
    window.addEventListener("pointercancel", () => all.abort(), on);
  }, true);

  window.addEventListener("keydown", (e) => {
    if (e.isComposing || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "v" || !can("blockKeys") || carrier.busy() || document.querySelector("dialog[open]")) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]")) return;
    const b = chosen(), place = placeOf(b), data = Blockly.clipboard.getLastCopiedData() as { blockState?: BlockState } | undefined;
    if (!place || data?.blockState?.type !== TABLE) return;
    e.preventDefault(); e.stopImmediatePropagation();
    spreadState(place.table as Table, place.at, freshCopy([data.blockState], numbersOn(ws))[0]!);
  }, true);
}
