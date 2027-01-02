// The middle button moves the scripts, whatever it is pressed on. created 2026-12-26 by Claude Code
import { followPress } from "./input.ts";
import * as Blockly from "blockly/core";
import { type Carrier, within } from "./carry.ts";

export function middleButtonPans(host: HTMLElement, ws: Blockly.WorkspaceSvg, carrier: Carrier): void {
  host.addEventListener("mousedown", (e) => { if (e.button === 1) e.preventDefault(); }, true); // the browser would scroll by itself
  host.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 1 || !within(carrier.ground(), e)) return;
    e.preventDefault();
    e.stopPropagation(); // Blockly takes it for the left button
    if (ws.isDragging()) return;
    Blockly.hideChaff();
    const from = { x: ws.scrollX - e.clientX, y: ws.scrollY - e.clientY };
    const stop = (): void => { host.classList.remove("panning"); };
    host.classList.add("panning");
    followPress(e,{
      move(m) {
        if (!(m.buttons & 4)) { stop(); return false; }
        m.stopPropagation();
        ws.scroll(from.x + m.clientX, from.y + m.clientY);
      },
      end: stop,
    });
  }, true);
}
