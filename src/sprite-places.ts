// The cards of the other sprites, and the names of the scenes, as places to drop blocks on. As in Scratch: that sprite gets a copy, and what was dragged
// goes back to where it was. created 2026-12-26 by Claude Code
import * as Blockly from "blockly/core";
import { standAlone } from "./block-lines.ts";
import type { BlockState } from "./project.ts";

class Place extends Blockly.DeleteArea {
  override id: string;
  private card: HTMLElement;
  private isNew: (b: Blockly.BlockSvg) => boolean;
  private give: (block: BlockState) => void;
  constructor(sprite: string, card: HTMLElement, isNew: (b: Blockly.BlockSvg) => boolean, give: (block: BlockState) => void) {
    super();
    this.id = `sprite ${sprite}`;
    this.card = card; this.isNew = isNew; this.give = give;
  }
  /** The part of the card that is not scrolled away. */
  override getClientRect(): Blockly.utils.Rect | null {
    const c = this.card.getBoundingClientRect(), l = this.card.closest("#sprites")?.getBoundingClientRect() ?? c;
    const top = Math.max(c.top, l.top), bottom = Math.min(c.bottom, l.bottom), left = Math.max(c.left, l.left), right = Math.min(c.right, l.right);
    return top < bottom && left < right ? new Blockly.utils.Rect(top, bottom, left, right) : null;
  }
  /** What was in the scripts goes back; what comes straight from the palette, or is a copy, has no place to go back to. */
  override shouldPreventMove(e: Blockly.IDraggable): boolean { return !this.wouldDelete(e); }
  override wouldDelete(e: Blockly.IDraggable): boolean { return e instanceof Blockly.BlockSvg && this.isNew(e); }
  override onDragEnter(): void { this.card.classList.add("drop"); }
  override onDragExit(): void { this.card.classList.remove("drop"); }
  override onDrop(e: Blockly.IDraggable): void {
    this.card.classList.remove("drop");
    if (!(e instanceof Blockly.BlockSvg)) return;
    const block = Blockly.serialization.blocks.save(e, { addCoordinates: true, doFullSerialization: false }) as BlockState;
    standAlone(block);
    this.give(block);
  }
}

export type PlaceList = { id: string; card: HTMLElement }[];

/** Replaces the places. They are measured each time a drag begins. */
export function createPlaces(ws: Blockly.WorkspaceSvg, isNew: (b: Blockly.BlockSvg) => boolean, give: (sprite: string, block: BlockState) => void): (list: PlaceList) => void {
  let now: Place[] = [];
  const parts = ws.getComponentManager(), can = Blockly.ComponentManager.Capability;
  return (list) => {
    for (const p of now) parts.removeComponent(p.id);
    now = list.map(({ id, card }) => new Place(id, card, isNew, (b) => give(id, b)));
    // before the palette (0): everything to the left of that deletes, and the cards may be there
    for (const p of now) parts.addComponent({ component: p, weight: -1, capabilities: [can.DRAG_TARGET, can.DELETE_AREA] });
  };
}
