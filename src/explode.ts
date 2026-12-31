// "Take apart" in the menu of a block of the sciences: the formula it stands for comes in its place, with what was in its sockets after it. What each is made of is in definitions.ts.
// One undo makes it whole again. Nothing of this is saved: what comes is blocks like any others. created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { CURVE_BLOCK } from "./calc.ts";
import { wordsOf } from "./curve-blocks.ts";
import { definitionOf, explode } from "./definitions.ts";
import { nameDummies } from "./dummies.ts";
import { type BlockState, FORMULA } from "./project.ts";
import { T } from "./strings.ts";

const canOpen = (b: Blockly.Block | undefined): b is Blockly.BlockSvg => !!b && !b.isInFlyout && !b.isShadow() && !b.isDeadOrDying() && !!definitionOf(b.type, b.getFieldValue("FN"));

/** Where it is written as in a textbook. */
function inFormula(b: Blockly.Block): boolean {
  for (let inner = b, p = b.getSurroundParent(); p; inner = p, p = p.getSurroundParent()) if (p.type === FORMULA) return p.getInputWithBlock(inner)?.name === "BODY";
  return false;
}
function open(b: Blockly.BlockSvg): void {
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    // with the ids of what is in it: that moves along, it is no copy
    const old = Blockly.serialization.blocks.save(b, { addNextBlocks: false, saveIds: true }) as BlockState, ws = b.workspace, at = b.getRelativeToSurfaceXY();
    const made = explode(old, b.type === CURVE_BLOCK ? wordsOf(b.type, b.getFieldValue("FN")) : undefined, inFormula(b))!, outside = b.outputConnection?.targetConnection ?? null;
    b.unplug(false);
    b.dispose(false);
    const now = Blockly.serialization.blocks.append({ ...made, x: at.x, y: at.y } as Blockly.serialization.blocks.State, ws, { recordUndo: true }) as Blockly.BlockSvg;
    outside?.connect(now.outputConnection!);
    nameDummies(ws);
    setTimeout(() => { if (!now.isDeadOrDying()) Blockly.getFocusManager().focusNode(now); }); // after the menu has given the focus back
  } finally { if (!group) Blockly.Events.setGroup(false); }
}

export function letBlocksOpen(): void {
  const menu = Blockly.ContextMenuRegistry.registry;
  if (menu.getItem("la_explode")) return;
  menu.register({
    id: "la_explode", weight: 0.5, scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK, displayText: T.explode,
    preconditionFn: (s) => (canOpen(s.block) ? "enabled" : "hidden"),
    callback: (s) => { if (canOpen(s.block)) open(s.block); },
  });
}
