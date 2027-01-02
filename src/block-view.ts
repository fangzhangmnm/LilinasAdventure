// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// Keep Blockly geometry, connections and search intact. Only skip painting out-of-view SVG groups.
import { onDrag } from "./input.ts";
import * as Blockly from "blockly/core";
import { el } from "./dialogs.ts";
import { T } from "./strings.ts";

function clip(canvas: SVGGElement): void {
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.target.parentNode === canvas) e.target.classList.toggle("la-outside", !e.isIntersecting);
  });
  for (const root of canvas.children) watch.observe(root);
  // Blocks can move to a drag layer, join another stack, or return from the flyout cache.
  new MutationObserver((records) => {
    for (const change of records) {
      for (const node of change.removedNodes) if (node instanceof Element) {
        watch.unobserve(node);
        node.classList.remove("la-outside");
      }
      for (const node of change.addedNodes) if (node instanceof Element && node.parentNode === canvas) watch.observe(node);
    }
  }).observe(canvas, { childList: true });
}

export function blockView(host: HTMLElement, ws: Blockly.WorkspaceSvg): () => void {
  clip(ws.getCanvas());
  const shelf = ws.getFlyout()?.getWorkspace();
  if (shelf) clip(shelf.getCanvas());

  const panel = el("div", "block-map"), toggle = el("button"), map = el("canvas");
  panel.append(map, toggle);
  host.append(panel);
  const w = 180, h = 120;
  map.width = w * 2; map.height = h * 2;
  map.hidden = true;
  toggle.title = T.blockMap;
  toggle.setAttribute("aria-expanded", "false");
  const pen = map.getContext("2d")!;
  pen.scale(2, 2);
  let left = 0, top = 0, scale = 1, dirty = true, queued = false;
  let tiles: { x: number; y: number; width: number; height: number; colour: string }[] = [];
  function draw(): void {
    queued = false;
    if (map.hidden) return;
    const view = ws.getMetricsManager().getViewMetrics(true);
    if (dirty) {
      dirty = false;
      tiles = ws.getAllBlocks(false).filter((b) => !b.isShadow() && !b.isInsertionMarker()).map((b) => {
        const r = b.getBoundingRectangleWithoutChildren();
        return { x: r.left, y: r.top, width: r.getWidth(), height: r.getHeight(), colour: b.getColour() };
      });
      toggle.textContent = T.blockCount(tiles.length);
    }
    const bounds = ws.getBlocksBoundingBox();
    scale = Math.min((w - 12) / Math.max(1, bounds.getWidth(), view.width), (h - 12) / Math.max(1, bounds.getHeight(), view.height));
    left = (bounds.left + bounds.right - w / scale) / 2;
    top = (bounds.top + bounds.bottom - h / scale) / 2;
    pen.clearRect(0, 0, w, h);
    for (const t of tiles) {
      pen.fillStyle = t.colour;
      pen.fillRect((t.x - left) * scale, (t.y - top) * scale, Math.max(1, t.width * scale), Math.max(1, t.height * scale));
    }
    pen.lineWidth = 1.5;
    pen.strokeStyle = "#164baf";
    pen.fillStyle = "#488cfc30";
    pen.beginPath();
    pen.rect((view.left - left) * scale, (view.top - top) * scale, view.width * scale, view.height * scale);
    pen.fill(); pen.stroke();
  }
  const refresh = (changed = true): void => {
    dirty ||= changed;
    if (!queued && !map.hidden) { queued = true; requestAnimationFrame(draw); }
  };
  toggle.textContent = T.blockMap;
  toggle.onclick = () => {
    map.hidden = !map.hidden;
    toggle.setAttribute("aria-expanded", String(!map.hidden));
    toggle.textContent = T.blockMap;
    refresh();
  };
  const go = (e: {clientX:number;clientY:number}): void => {
    const r = map.getBoundingClientRect(), view = ws.getMetricsManager().getViewMetrics(true);
    const x = left + (e.clientX - r.left) * w / r.width / scale;
    const y = top + (e.clientY - r.top) * h / r.height / scale;
    ws.scroll((view.width / 2 - x) * ws.scale, (view.height / 2 - y) * ws.scale);
  };
  onDrag(map, e => {
    go(e);
    return { move: p => go({clientX:p.x,clientY:p.y}), end() {} };
  });
  ws.addChangeListener((e) => {
    if (e.type === Blockly.Events.VIEWPORT_CHANGE) refresh(false);
    else if (!e.isUiEvent) refresh();
  });
  new ResizeObserver(() => refresh(false)).observe(host);
  return refresh;
}
