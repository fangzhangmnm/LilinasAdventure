// "Take apart" in the menu of a block of the sciences: the formula it stands for comes in its place, with what was in its sockets after it. What each is made of is in definitions.ts.
// One undo makes it whole again. Nothing of this is saved: what comes is blocks like any others. created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { CURVE_BLOCK, calcOf } from "./calc.ts";
import { wordsOf } from "./curve-blocks.ts";
import { definitionOf, explode } from "./definitions.ts";
import { nameDummies } from "./dummies.ts";
import { type BlockState, FORMULA, INDEX_BLOCK, WHERE } from "./project.ts";
import { T } from "./strings.ts";

const canOpen = (b: Blockly.Block | undefined): b is Blockly.BlockSvg => !!b && !b.isInFlyout && !b.isShadow() && !b.isDeadOrDying() && !!definitionOf(b.type, b.getFieldValue("FN"));

/** Where it is written as in a textbook. */
function inFormula(b: Blockly.Block): boolean {
  for (let inner = b, p = b.getSurroundParent(); p; inner = p, p = p.getSurroundParent()) if (p.type === FORMULA) return p.getInputWithBlock(inner)?.name === "BODY";
  return false;
}
/** Of a block that gives one number whatever is in it, and of one that works it out of what is in it. */
const SINGLE = /^(la_|motion_|sensing_|camera_|looks_|control_|op_(constant|physical|det|trace|norm|dot|cross2|length|randomint|randomreal|find|count|gt|lt|ge|le|equals|ne|approx|and|or|not|gate)$)/;
/** Whether many numbers may come out of it. What is in a variable, or handed to a custom block, one cannot see here. */
function mayBeTable(b: Blockly.Block): boolean {
  if (SINGLE.test(b.type)) return false;
  if (b.type === INDEX_BLOCK) {
    const index = (b.saveExtraState?.() as { index: string } | null)?.index ?? "";
    for (let p = b.getSurroundParent(); p; p = p.getSurroundParent()) { const on = p.type === FORMULA ? p.getInput(WHERE + index) : null; if (on) { const given = on.connection!.targetBlock(); return !!given && mayBeTable(given); } }
    return false;
  }
  return calcOf(b.type) || /^op_(add|subtract|multiply|divide|negate|mod|round|sum|product|integral|derivative|solve|choose|real|imag|modulus|angle|conj|complexpolar|realharmonic|complexharmonic|spinharmonic)$/.test(b.type) ? b.getChildren(false).some(mayBeTable) : true;
}
function open(b: Blockly.BlockSvg): void {
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    // with the ids of what is in it: that moves along, it is no copy
    const old = Blockly.serialization.blocks.save(b, { addNextBlocks: false, saveIds: true }) as BlockState, ws = b.workspace, at = b.getRelativeToSurfaceXY();
    const made = explode(old, b.type === CURVE_BLOCK ? wordsOf(b.type, b.getFieldValue("FN")) : undefined, inFormula(b), b.getChildren(false).some(mayBeTable))!, outside = b.outputConnection?.targetConnection ?? null;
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
