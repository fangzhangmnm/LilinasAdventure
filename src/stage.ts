// The stage: draws the VM on a canvas and turns touches into mouse / click / drag.
// created 2026-12-25 by Claude Code
import { PIXEL, STAGE_H, STAGE_W, orientation } from "./geometry.ts";
import type { Variable } from "./project.ts";
import { type Vm, type VmSprite, show } from "./vm.ts";

export interface StageHooks {
  vm: () => Vm;
  image: (costumeId: string) => CanvasImageSource;
  /** Sprites can be dragged while editing, not while the stage is enlarged. */
  draggable: () => boolean;
  /** A sprite was moved by hand; `done` on release. */
  moved: (spriteId: string, done: boolean) => void;
}
export interface Stage { draw: () => void; resize: () => void; dragging: () => string | null }

const FONT = "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
const TAP_SLOP = 5;

export function createStage(canvas: HTMLCanvasElement, hooks: StageHooks): Stage {
  const g = canvas.getContext("2d")!;
  let scale = 1;

  function resize(): void {
    const w = canvas.clientWidth;
    if (!w) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round((w * dpr * STAGE_H) / STAGE_W);
    scale = canvas.width / STAGE_W;
    draw();
  }

  function draw(): void {
    const vm = hooks.vm();
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = "#e6f3fb";
    g.fillRect(0, 0, STAGE_W, STAGE_H);
    g.imageSmoothingEnabled = false;
    for (const s of vm.sprites) if (s.visible) drawSprite(vm, s);
    for (const s of vm.sprites) if (s.visible && s.bubble !== null) drawBubble(vm, s, s.bubble);
    let y = 6;
    for (const v of vm.variables.values()) if (v.shown) y = drawReadout(v, y);
  }

  function drawSprite(vm: Vm, s: VmSprite): void {
    const m = vm.mask(s), k = (PIXEL * s.size) / 100;
    const { mirror, angle } = orientation(s, m.faces);
    g.save();
    g.translate(STAGE_W / 2 + s.x, STAGE_H / 2 - s.y);
    g.rotate(angle);
    g.scale(mirror ? -1 : 1, 1);
    g.drawImage(hooks.image(s.costumeId), (-m.w / 2) * k, (-m.h / 2) * k, m.w * k, m.h * k);
    g.restore();
  }

  function wrap(text: string, width: number): string[] {
    const lines: string[] = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (const ch of para) {
        if (line && g.measureText(line + ch).width > width) { lines.push(line); line = ch; } else line += ch;
      }
      lines.push(line);
    }
    return lines.length > 6 ? [...lines.slice(0, 5), "…"] : lines;
  }
  function drawBubble(vm: Vm, s: VmSprite, text: string): void {
    g.font = `15px ${FONT}`;
    const lines = wrap(text, 150), lh = 20, pad = 10;
    const w = Math.max(28, ...lines.map((l) => g.measureText(l).width)) + pad * 2, h = lines.length * lh + pad * 2 - 6;
    const b = vm.boundsOf(s);
    const right = STAGE_W / 2 + b.right + 6 + w <= STAGE_W - 4;
    const anchor = STAGE_W / 2 + (right ? b.right - 6 : b.left + 6);
    const x = Math.min(STAGE_W - w - 4, Math.max(4, right ? anchor : anchor - w));
    const y = Math.min(STAGE_H - h - 14, Math.max(4, STAGE_H / 2 - b.top - h - 4));
    const tip = Math.min(x + w - 18, Math.max(x + 18, right ? x + 18 : x + w - 18));
    g.beginPath();
    g.roundRect(x, y, w, h, 12);
    g.moveTo(tip - 7, y + h); g.lineTo(right ? tip - 9 : tip + 9, y + h + 10); g.lineTo(tip + 7, y + h);
    g.strokeStyle = "#b9c3cf"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#fff"; g.fill();
    g.fillStyle = "#2b2f3a"; g.textBaseline = "middle"; g.textAlign = "left";
    lines.forEach((l, i) => g.fillText(l, x + pad, y + pad - 3 + lh * (i + 0.5)));
  }
  function drawReadout(v: Variable, y: number): number {
    g.font = `13px ${FONT}`;
    g.textBaseline = "middle"; g.textAlign = "left";
    const value = show(v.value).slice(0, 24);
    const nw = g.measureText(v.name).width, vw = Math.max(26, g.measureText(value).width + 12);
    const w = 8 + nw + 8 + vw + 5;
    g.fillStyle = "rgba(255,255,255,.88)"; g.beginPath(); g.roundRect(6, y, w, 24, 6); g.fill();
    g.fillStyle = "#4a4f5c"; g.fillText(v.name, 14, y + 12.5);
    g.fillStyle = "#f07f2e"; g.beginPath(); g.roundRect(6 + 8 + nw + 8, y + 3, vw, 18, 5); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(value, 6 + 8 + nw + 8 + vw / 2, y + 12.5);
    return y + 28;
  }

  // ---- pointer ---------------------------------------------------------------------------------------

  const at = (e: PointerEvent): { x: number; y: number } => {
    const r = canvas.getBoundingClientRect();
    const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));
    return {
      x: clamp(((e.clientX - r.left) / r.width - 0.5) * STAGE_W, STAGE_W / 2),
      y: clamp((0.5 - (e.clientY - r.top) / r.height) * STAGE_H, STAGE_H / 2),
    };
  };
  let hold: { pointer: number; sprite: VmSprite | null; dx: number; dy: number; x: number; y: number; moved: boolean } | null = null;

  canvas.addEventListener("pointerdown", (e) => {
    if (hold || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const vm = hooks.vm(), p = at(e);
    Object.assign(vm.mouse, p, { down: true });
    const s = vm.spriteAt(p.x, p.y);
    hold = { pointer: e.pointerId, sprite: s, dx: s ? s.x - p.x : 0, dy: s ? s.y - p.y : 0, x: e.clientX, y: e.clientY, moved: false };
    if (s && !hooks.draggable()) vm.clickSprite(s.id);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (hold && e.pointerId !== hold.pointer) return;
    const vm = hooks.vm(), p = at(e);
    Object.assign(vm.mouse, p);
    if (!hold?.sprite || !hooks.draggable()) return;
    if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < TAP_SLOP) return;
    hold.moved = true;
    vm.place(hold.sprite, Math.round(p.x + hold.dx), Math.round(p.y + hold.dy));
    hooks.moved(hold.sprite.id, false);
  });
  const release = (e: PointerEvent): void => {
    if (!hold || e.pointerId !== hold.pointer) return;
    const { sprite, moved } = hold;
    hold = null;
    const vm = hooks.vm();
    vm.mouse.down = false;
    if (!sprite) return;
    if (moved) hooks.moved(sprite.id, true);
    else if (e.type === "pointerup" && hooks.draggable()) vm.clickSprite(sprite.id);
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  return { draw, resize, dragging: () => (hold?.moved ? hold.sprite?.id ?? null : null) };
}
