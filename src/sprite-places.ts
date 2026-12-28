// The other sprites in the box and the cards of its scene and of the director, as places to drop blocks on. As in Scratch: that sprite gets a copy, and what
// was dragged goes back to where it was. And the cards of the other scenes: held on one for a moment, the blocks get to its box.
// created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { standAlone } from "./block-lines.ts";
import type { BlockState } from "./project.ts";

/** How long (ms) blocks stay on a tab before it comes to the front. */
const TURN = 450;

class Place extends Blockly.DeleteArea {
  override id: string;
  private element: HTMLElement;
  private isNew: (b: Blockly.BlockSvg) => boolean;
  constructor(id: string, element: HTMLElement, isNew: (b: Blockly.BlockSvg) => boolean) {
    super();
    this.id = id; this.element = element; this.isNew = isNew;
  }
  /** The part of it that is not scrolled away. */
  override getClientRect(): Blockly.utils.Rect | null {
    const c = this.element.getBoundingClientRect(), l = this.element.closest("#sprites, #scenes")?.getBoundingClientRect() ?? c;
    const top = Math.max(c.top, l.top), bottom = Math.min(c.bottom, l.bottom), left = Math.max(c.left, l.left), right = Math.min(c.right, l.right);
    return top < bottom && left < right ? new Blockly.utils.Rect(top, bottom, left, right) : null;
  }
  /** What was in the scripts goes back; what comes straight from the palette, or is a copy, has no place to go back to. */
  override shouldPreventMove(e: Blockly.IDraggable): boolean { return !this.wouldDelete(e); }
  override wouldDelete(e: Blockly.IDraggable): boolean { return e instanceof Blockly.BlockSvg && this.isNew(e); }
  override onDragEnter(): void { this.element.classList.add("drop"); }
  override onDragExit(): void { this.element.classList.remove("drop"); }
  override onDrop(_: Blockly.IDraggable): void { this.element.classList.remove("drop"); }
}
class Holder extends Place {
  private give: (block: BlockState) => void;
  constructor(id: string, element: HTMLElement, isNew: (b: Blockly.BlockSvg) => boolean, give: (block: BlockState) => void) { super(`sprite ${id}`, element, isNew); this.give = give; }
  override onDrop(e: Blockly.IDraggable): void {
    super.onDrop(e);
    if (!(e instanceof Blockly.BlockSvg)) return;
    const block = Blockly.serialization.blocks.save(e, { addCoordinates: true, doFullSerialization: false }) as BlockState;
    standAlone(block);
    this.give(block);
  }
}
class Tab extends Place {
  private turn: () => void;
  private timer = 0;
  constructor(id: string, element: HTMLElement, isNew: (b: Blockly.BlockSvg) => boolean, turn: () => void) { super(`tab ${id}`, element, isNew); this.turn = turn; }
  override onDragEnter(): void { super.onDragEnter(); clearTimeout(this.timer); this.timer = window.setTimeout(this.turn, TURN); }
  override onDragExit(): void { super.onDragExit(); clearTimeout(this.timer); }
  override onDrop(e: Blockly.IDraggable): void { super.onDrop(e); clearTimeout(this.timer); }
}

export interface PlaceList {
  /** Whoever gets a copy of what is dropped on `element`. */
  holders: { id: string; element: HTMLElement }[];
  /** The cards of the other scenes. */
  tabs: { element: HTMLElement; turn: () => void }[];
}

/** Replaces the places. They are measured each time a drag begins, and here if one is under way. */
export function createPlaces(ws: Blockly.WorkspaceSvg, isNew: (b: Blockly.BlockSvg) => boolean, give: (sprite: string, block: BlockState) => void): (list: PlaceList) => void {
  let now: Place[] = [];
  const parts = ws.getComponentManager(), can = Blockly.ComponentManager.Capability;
  return (list) => {
    for (const p of now) parts.removeComponent(p.id);
    now = [...list.holders.map(({ id, element }) => new Holder(id, element, isNew, (b) => give(id, b))), ...list.tabs.map(({ element, turn }, i) => new Tab(String(i), element, isNew, turn))];
    // before the palette (0): everything to the left of that deletes, and the cards may be there
    for (const p of now) parts.addComponent({ component: p, weight: -1, capabilities: [can.DRAG_TARGET, can.DELETE_AREA] });
    if (ws.isDragging()) ws.recordDragTargets();
  };
}
