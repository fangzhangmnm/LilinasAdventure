// The stage: draws the VM on a canvas and turns touches into mouse / click / drag.
// created 2026-12-25 by Claude Code
import { type CostumeMask, type Point, STAGE_H, STAGE_W, orientation, outline, pixelSize } from "./geometry.ts";
import type { Variable } from "./project.ts";
import { T } from "./strings.ts";
import { type Vm, type VmSprite, show } from "./vm.ts";

export interface StageHooks {
  vm: () => Vm;
  image: (costumeId: string) => CanvasImageSource;
  /** What to call a variable in its readout. */
  label: (v: Variable) => string;
  /** Whether a sprite may be dragged right now. While it may, a click is one only once the pointer is let go without having moved. */
  draggable: () => boolean;
  /** The colour of a collision category while collision shapes are shown, else null. */
  shapeColour: () => ((category: string) => string) | null;
  /** The pointer was let go of the sprite (or the clone of it) it went down on, dragged or not. */
  picked: (spriteId: string) => void;
  /** A sprite was moved by hand; `done` on release. */
  moved: (done: boolean) => void;
}
export interface Stage {
  draw: () => void;
  /** The same picture on another canvas, at that canvas's own size. */
  drawOn: (other: HTMLCanvasElement) => void;
  resize: () => void;
}

const FONT = "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
const TAP_SLOP = 5;

export function createStage(canvas: HTMLCanvasElement, hooks: StageHooks): Stage {
  let g = canvas.getContext("2d")!;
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
    for (const s of vm.sprites) if (s.visible) drawSprite(vm, s);
    const colour = hooks.shapeColour();
    if (colour) for (const s of vm.sprites) if (s.visible) drawShapes(vm, s, colour);
    for (const s of vm.sprites) if (s.visible && s.bubble !== null) drawBubble(vm, s, s.bubble);
    let y = 6;
    for (const v of vm.variables.values()) if (v.shown) y = drawReadout(hooks.label(v), show(vm.valueOf(v)).slice(0, 24), y);
    y = 6;
    if (vm.messagesShown) for (const m of vm.sentMessages()) y = drawReadout(T.messageReadout(m.name.slice(0, 24)), String(m.times), y, true, m.lit ? "#f07f2e" : "#a9adb8");
  }

  function drawOn(other: HTMLCanvasElement): void {
    const kept = [g, scale] as const;
    [g, scale] = [other.getContext("2d")!, other.width / STAGE_W];
    try { draw(); } finally { [g, scale] = kept; }
  }

  /** From here on 0, 0 is the middle of the costume and it looks right. */
  function enter(vm: Vm, s: VmSprite): void {
    const { mirror, angle } = orientation(s);
    g.translate(STAGE_W / 2 + s.x - vm.camera.x, STAGE_H / 2 - s.y + vm.camera.y);
    g.rotate(angle);
    g.scale(mirror ? -1 : 1, 1);
  }
  const outlines = new WeakMap<CostumeMask, Path2D>();
  /** What counts for touching: its shapes, or a dashed line around the picture. */
  function drawShapes(vm: Vm, s: VmSprite, colour: (category: string) => string): void {
    const m = vm.mask(s), k = pixelSize(s, m);
    if (!(k > 0)) return;
    g.save();
    enter(vm, s);
    g.scale(k, k);
    g.translate(-m.w / 2, -m.h / 2);
    g.lineWidth = 1.5 / k;
    if (!m.shapes.length) {
      let path = outlines.get(m);
      if (!path) {
        path = new Path2D();
        for (const [a, b] of outline(m)) { path.moveTo(a.x, a.y); path.lineTo(b.x, b.y); }
        outlines.set(m, path);
      }
      g.strokeStyle = "#4a4f5c"; g.setLineDash([3 / k, 2 / k]); g.stroke(path);
    }
    for (const q of m.shapes) {
      g.beginPath();
      for (const r of q.points) g.lineTo(r.x, r.y);
      g.closePath();
      g.strokeStyle = g.fillStyle = colour(q.category);
      g.globalAlpha = 0.25; g.fill(); g.globalAlpha = 1; g.stroke();
    }
    g.restore();
  }

  function drawSprite(vm: Vm, s: VmSprite): void {
    const m = vm.mask(s), k = pixelSize(s, m);
    g.save();
    g.imageSmoothingEnabled = k * scale < 1; // crisp when enlarged, smooth when a fine picture is shrunk
    enter(vm, s);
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
    const w0 = vm.boundsOf(s), { x: cx, y: cy } = vm.camera;
    const b = { left: w0.left - cx, right: w0.right - cx, top: w0.top - cy };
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
  function drawReadout(name: string, value: string, y: number, right = false, colour = "#f07f2e"): number {
    g.font = `13px ${FONT}`;
    g.textBaseline = "middle"; g.textAlign = "left";
    const nw = g.measureText(name).width, vw = Math.max(26, g.measureText(value).width + 12);
    const w = 8 + nw + 8 + vw + 5, x = right ? STAGE_W - 6 - w : 6;
    g.fillStyle = "rgba(255,255,255,.88)"; g.beginPath(); g.roundRect(x, y, w, 24, 6); g.fill();
    g.fillStyle = "#4a4f5c"; g.fillText(name, x + 8, y + 12.5);
    g.fillStyle = colour; g.beginPath(); g.roundRect(x + 8 + nw + 8, y + 3, vw, 18, 5); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(value, x + 8 + nw + 8 + vw / 2, y + 12.5);
    return y + 28;
  }

  // ---- pointer ---------------------------------------------------------------------------------------

  /** Moves the pointer there and says where that is in the world. */
  const point = (e: PointerEvent): Point => {
    const r = canvas.getBoundingClientRect();
    const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));
    const vm = hooks.vm();
    vm.mouse.x = clamp(((e.clientX - r.left) / r.width - 0.5) * STAGE_W, STAGE_W / 2);
    vm.mouse.y = clamp((0.5 - (e.clientY - r.top) / r.height) * STAGE_H, STAGE_H / 2);
    return vm.pointer;
  };
  let hold: { pointer: number; sprite: VmSprite | null; dx: number; dy: number; x: number; y: number; moved: boolean } | null = null;

  canvas.addEventListener("pointerdown", (e) => {
    if (hold || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const vm = hooks.vm(), p = point(e);
    vm.mouseDown();
    const s = vm.spriteAt(p.x, p.y);
    hold = { pointer: e.pointerId, sprite: s, dx: s ? s.x - p.x : 0, dy: s ? s.y - p.y : 0, x: e.clientX, y: e.clientY, moved: false };
    if (s && !hooks.draggable()) vm.clickSprite(s);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (hold && e.pointerId !== hold.pointer) return;
    const vm = hooks.vm(), p = point(e);
    if (!hold?.sprite || !hooks.draggable()) return;
    if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < TAP_SLOP) return;
    hold.moved = true;
    vm.place(hold.sprite, Math.round(p.x + hold.dx), Math.round(p.y + hold.dy));
    hooks.moved(false);
  });
  const release = (e: PointerEvent): void => {
    if (!hold || e.pointerId !== hold.pointer) return;
    const { sprite, moved } = hold;
    hold = null;
    const vm = hooks.vm();
    vm.mouseUp();
    if (!sprite) return;
    if (moved) hooks.moved(true);
    else if (e.type === "pointerup" && hooks.draggable()) vm.clickSprite(sprite);
    if (e.type === "pointerup") hooks.picked(sprite.id);
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  return { draw, drawOn, resize };
}
