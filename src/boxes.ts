// What stands beside, above and below what on a value, when it is not simply one thing after the other: boxes that know where their axis is, the height at which what stands side by side is level.
// Formulas (formula-look.ts) and tables (table-look.ts) are laid out with them, after Blockly has measured. Knows nothing about what a block is.
// created 2026-12-31 by Claude Code, out of formula-look.ts
import * as Blockly from "blockly/core";

export type Info = Blockly.blockRendering.RenderInfo;
export type Input = Blockly.blockRendering.InlineInput;
export type Word = Blockly.blockRendering.Field;
const Types = Blockly.blockRendering.Types;

/** What is drawn on a block besides its words and sockets. */
export interface Signs {
  lines: string;
  letters: { text: string; x: number; y: number; small: boolean; slanted?: boolean }[];
  /** Words that are not shown, because the signs say it. */
  silent: Set<Blockly.Field>;
  /** The word that opens the list of what can stand here instead: the sign does it, so wide and high about the axis. */
  arrow: { field: Blockly.Field; w: number; up: number; down: number; front: boolean } | null;
}

/** From its axis up and down; `put` says where its left end and its axis are. */
export interface Box { w: number; up: number; down: number; put: (x: number, axis: number) => void }
const axes = new WeakMap<Blockly.Block, number>();
/** Between two things that are not fields; the ends of a block are part of what is in it. */
const GAP = 0;

export const row = (...all: Box[]): Box => ({
  w: all.reduce((w, b) => w + b.w, GAP * (all.length - 1)), up: Math.max(...all.map((b) => b.up)), down: Math.max(...all.map((b) => b.down)),
  put: (x, axis) => { for (const b of all) { b.put(x, axis); x += b.w + GAP; } },
});
export function boxOf(e: Input | Word): Box {
  const child = Types.isInlineInput(e) ? (e as Input).connectedBlock : null, up = (child && axes.get(child)) ?? e.height / 2;
  return { w: e.width, up, down: e.height - up, put: (x, axis) => { e.xPos = x; e.centerline = axis - up + e.height / 2; } };
}

/** Its height is this now, and its first line has its axis there. */
export function finish(info: Info, height: number, axis: number): void {
  const out = info.outputConnection!, side = (info as Blockly.zelos.RenderInfo).rightSide;
  info.height = height;
  info.bottomRow.baseline = height;
  info.bottomRow.yPos = height - info.bottomRow.height;
  out.height = height;
  out.connectionOffsetY = height / 2;
  if (side) { side.height = height; side.centerline = height / 2; }
  axes.set((info as unknown as { block_: Blockly.BlockSvg }).block_, axis);
}
