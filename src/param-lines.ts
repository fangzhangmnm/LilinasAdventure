// A block with several parameters can be written on several lines, as a long call is in Python: any parameter that has its
// name in front of it can start a new line, and those after it go along. The maker decides where, nothing folds by itself.
// This is the state and the look; taking hold of a name and dragging it is param-drag.ts.
// Knows Blockly and nothing about sprites or stages: letBreakBefore(which) once the blocks are defined, and a renderer that
// asks startsRow and draws with drawPlate (block-lines.ts does).
// Saved in extraState: { breaks: [names of inputs] }. The name of an input that is not there, or has no words, means nothing.
// created 2026-12-27 by Claude Code
import * as Blockly from "blockly/core";
import { GRIP } from "./control-looks.ts";
import { roundedBox } from "./controls.ts";
import { isAside } from "./drawer.ts";
import { setInPrint } from "./formula-look.ts";

/** `lose`: the block can do without this parameter, and lets go of it with the value in it. */
export type Block = Blockly.BlockSvg & { breaks?: string[]; lose?: (input: string) => void };
/** The words in front of a parameter that have the grip somewhere else than in front of them: so far from their left end. */
export interface Gripped { gripAt?: number }
const VALUE = Blockly.inputs.inputTypes.VALUE;

/** For each type of block: the inputs that can start a line, or "all": every one that has words of its own but the first. */
const which = new Map<string, readonly string[] | "all">();

/** The word that opens the list of what can stand here instead (swap-field.ts) is one too. */
const isWord = (f: Blockly.Field): boolean => f instanceof Blockly.FieldLabel || f.name === "SWAP";
/** The words in front of a parameter, if it can start a line. */
export function nameOf(input: Blockly.Input): Blockly.Field | null {
  const b = input.getSourceBlock(), can = which.get(b.type), first = input.fieldRow[0];
  if (!can || input.type !== VALUE || !input.isVisible() || isAside(input) || !first || !isWord(first) || !first.getText().trim()) return null;
  return (can === "all" ? b.inputList[0] !== input : can.includes(input.name)) ? first : null;
}
export const startsRow = (input: Blockly.Input): boolean => { const b = input.getSourceBlock() as Block; return (b.breaks?.includes(input.name) ?? false) && nameOf(input) !== null && !setInPrint(b); };
/** Whether a block, or a value in it, is written on several lines. Such a block has a line of the script to itself. */
export function tall(b: Blockly.Block): boolean {
  return b.inputList.some((i) => { if (startsRow(i)) return true; const v = i.type === VALUE ? i.connection?.targetBlock() : null; return !!v && tall(v); });
}

/** A whole stack is drawn again in a moment. */
function soil(b: Blockly.BlockSvg): void { for (const d of b.getRootBlock().getDescendants(false)) { d.markDirty(); void d.queueRender(); } }
/** Draws a whole stack again, now, and pushes no other stack away. */
export function redraw(b: Blockly.BlockSvg): void {
  const top = b.getRootBlock();
  soil(top);
  top.bumpNeighbours = () => {};
  try { top.render(); } finally { delete (top as Partial<Blockly.BlockSvg>).bumpNeighbours; }
}

const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((q, i) => q === b[i]);
export function setBreaks(b: Block, to: readonly string[]): void {
  if (same(b.breaks ?? [], to)) return;
  const state = (): string => JSON.stringify(b.saveExtraState?.(true) ?? null).replace(/^null$/, ""), was = state();
  b.breaks = [...to];
  Blockly.Events.fire(new (Blockly.Events.get(Blockly.Events.BLOCK_CHANGE))(b, "mutation", null, was, state()));
  redraw(b);
}

export function letBreakBefore(table: Readonly<Record<string, readonly string[] | "all">>): void {
  for (const [type, can] of Object.entries(table)) {
    which.set(type, can);
    const def = Blockly.Blocks[type] as { init(this: Block): void }, init = def.init;
    def.init = function () {
      init.call(this);
      const { saveExtraState: save, loadExtraState: load } = this; // what the block has to remember by itself
      this.saveExtraState = (full) => {
        const own = save?.call(this, full) as object | null | undefined;
        return this.breaks?.length ? { ...own, breaks: [...this.breaks] } : own ?? null;
      };
      this.loadExtraState = (state: { breaks?: string[] }) => {
        load?.call(this, state);
        const to = state.breaks ?? [];
        if (same(this.breaks ?? [], to)) return;
        this.breaks = [...to];
        if (this.width) soil(this); // not one that is still being made. Undone: what stands around it may change as well
      };
    };
  }
}

// ---- the grip in front of a name, and the plate behind both: what can be taken hold of --------------------------------------------------

/** How far the plate reaches past the words, and to the left past the grip; how high it is, and how narrow it may get: a comma has to be hit by a finger. The grip lies in the room there is between two parameters anyway: nothing moves for it. */
const GRIP_AT = -4.5, BEFORE = 10, REACH = 5, HEIGHT = 26, LEAST = 20;
const plates = new WeakMap<Element, Blockly.Input>();
/** After the words of `field` are in their place. They are words and look like it: nothing comes off here, so it does not stand out as a piece does. When the grip is seen is up to styles.css. */
export function drawPlate(field: Blockly.Field, width: number, height: number): void {
  if (!isWord(field)) return;
  const root = field.getSvgRoot(), b = field.getSourceBlock() as Blockly.BlockSvg | null, input = field.getParentInput();
  if (!root || !b) return;
  const yes = !b.isInFlyout && !b.isInsertionMarker() && input !== null && nameOf(input) === field;
  root.classList.toggle("la-name", yes);
  const there = root.querySelector(":scope > .la-plate");
  if (!yes) { there?.remove(); root.querySelector(":scope > .la-grip")?.remove(); return; }
  const at = (field as Gripped).gripAt ?? GRIP_AT, from = at - GRIP_AT - BEFORE, w = Math.max(LEAST, width + REACH - from), plate = there ?? Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, { class: "la-plate" });
  plate.setAttribute("d", roundedBox(from, (height - HEIGHT) / 2, w, HEIGHT, 6));
  if (!there) root.prepend(plate);
  const grip = root.querySelector(":scope > .la-grip") ?? Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, { class: "la-grip", d: GRIP }, root);
  grip.setAttribute("transform", `translate(${at} ${height / 2})`);
  plates.set(plate, input!);
}
/** The parameter whose name this is. */
export function namedAt(target: EventTarget | null): Blockly.Input | null {
  const plate = target instanceof Element ? target.closest(".la-name")?.querySelector(".la-plate") : null;
  return (plate && plates.get(plate)) ?? null;
}
