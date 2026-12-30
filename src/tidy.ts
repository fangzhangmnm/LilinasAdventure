// "Tidy the blocks", in the menu of empty ground: the stacks and boards that lie about come close together, each still on the side of the others it was on (pack.ts). One step to undo.
// It stands where Blockly has its own, which puts all of them under one another.
// created 2026-12-30 by Claude Code
import * as Blockly from "blockly/core";
import { pack } from "./pack.ts";
import { T } from "./strings.ts";

const HOW = { gapX: 40, gapY: 32, nearX: 60, nearY: 40 };
/** Between them and the edge of what is seen. */
const ROOM = 24;

export function tidyScripts(ws: Blockly.WorkspaceSvg): void {
  Blockly.renderManagement.triggerQueuedRenders();
  const all = ws.getTopBlocks(false).filter((b) => b.isMovable()), at = all.map((b) => b.getBoundingRectangle());
  if (!all.length) return;
  const to = pack(at.map((r) => ({ x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top })), HOW);
  const before = Blockly.Events.getGroup();
  if (!before) Blockly.Events.setGroup(true);
  try { for (const [i, b] of all.entries()) if (to[i]!.x !== at[i]!.left || to[i]!.y !== at[i]!.top) b.moveBy(to[i]!.x - at[i]!.left, to[i]!.y - at[i]!.top, ["cleanup"]); } finally { Blockly.Events.setGroup(before); }
  ws.resizeContents();
  const { scale } = ws; // to where they are now
  ws.scroll(ROOM - Math.min(...to.map((p) => p.x)) * scale, ROOM - Math.min(...to.map((p) => p.y)) * scale);
}

export function letTidy(): void {
  const menu = Blockly.ContextMenuRegistry.registry, theirs = menu.getItem("cleanWorkspace");
  if (!theirs) return;
  menu.unregister("cleanWorkspace");
  menu.register({
    id: "la_tidy", weight: theirs.weight, scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE, displayText: T.tidyBlocks,
    preconditionFn: ({ workspace }) => ((workspace?.getTopBlocks(false).length ?? 0) > 1 ? "enabled" : "disabled"),
    callback: ({ workspace }) => { if (workspace) tidyScripts(workspace); },
  });
}
