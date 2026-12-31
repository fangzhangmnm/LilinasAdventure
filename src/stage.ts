// The stage: draws the VM on a canvas, as the player sees it or as the place where things are put, and turns touches into
// mouse and click for the project, or into dragging sprites and moving about. Which of the two it is, is asked, not known here.
// created 2026-12-25 by Claude Code
import { ORIGINS } from "./origins.ts";
import { enlarged } from "./crisp.ts";
import { type CostumeMask, type Point, type Size, isBlank, orientation, outline, pixelSize, view } from "./geometry.ts";
import { type Picture, dressed, emphasisAt, tallOf } from "./looks.ts";
import type { Variable } from "./project.ts";
import { type Box, FONT, type Portrait, type Said, drawBox, drawBubble, drawPage } from "./speech.ts";
import { T } from "./strings.ts";
import type { Vm, VmSprite, Way } from "./vm.ts";
import { textOf } from "./values.ts";

export interface StageHooks {
  vm: () => Vm;
  image: (costumeId: string) => HTMLImageElement;
  /** What to call a variable in its readout. */
  label: (v: Variable) => string;
  /** What to call whoever says something; nothing: it is told, by a scene. */
  nameOf: (spriteId: string) => string;
  /** Whether variables, or messages, have their readouts at all, on the stage and in the film of it (view.ts). */
  readouts: (of: "variables" | "messages") => boolean;
}
/** Of the editor: putting things in place. */
export interface Editing {
  can: (action: "playPointer" | "dragSprite" | "moveEye") => boolean;
  /** The scene that is being put together. Each is looked at in its own way. */
  scene: () => string;
  /** Its camera. */
  camera: () => Point;
  /** Whether this one is here: drawn, and to be picked up. */
  present: (s: VmSprite) => boolean;
  /** What is drawn on top for whoever is putting things in place; null: only what the player sees. */
  marks: () => Marks | null;
  /** The pointer was let go of the sprite, or the clone of one, it went down on, dragged or not. */
  picked: (sprite: VmSprite) => void;
  /** A sprite was moved by hand; `done` on release. */
  moved: (done: boolean) => void;
  /** The sprite is in the hand, which is there on the page (null: it is in no hand any more). true: that is over its box. */
  overBox: (s: VmSprite, at: Point | null) => boolean;
  /** It was let go there, over the box, and is back where it stood before. */
  boxed: (s: VmSprite, at: Point) => void;
  /** Nothing in the project changed, but the picture or where() did. */
  looked: () => void;
}
const nothing = (): void => {};
/** Nobody puts anything in place: the pointer is the game's. */
const ONLY_PLAYED: Editing = { can: (a) => a === "playPointer", scene: () => "", camera: () => ({ x: 0, y: 0 }), present: () => false, marks: () => null, picked: nothing, moved: nothing, overBox: () => false, boxed: nothing, looked: nothing };
export interface Marks {
  /** The sprite whose scripts are open, or the clone of it that is looked at; null: they are those of a scene or of the app. */
  sprite: VmSprite | null;
  /** The colour of a collision category while collision shapes are shown, else null. */
  shapeColour: ((category: string) => string) | null;
}
export interface Stage {
  draw: () => void;
  /** The same picture on another canvas, at that canvas's own size. */
  drawOn: (other: HTMLCanvasElement) => void;
  resize: () => void;
  /** Look where the camera of the scene looks, and go on doing so until the view is moved by hand. */
  follow: () => void;
  /** The same for every scene: another project is here. */
  forget: () => void;
  /** Put this one in the middle of the view, and let its frame blink. */
  find: (s: VmSprite) => void;
  /** Where in the world that place on the page is, while things are put in place; null: it is not on the stage. */
  at: (client: Point) => Point | null;
  /** Where on the page that place in the world is, on the stage or past its edge. */
  onPage: (p: Point) => Point;
  /** CSS pixels for one unit of the world, while things are put in place. */
  unit: () => number;
  following: () => boolean;
  /** How many screens are looked at, across: 1, 2, 3 or 4. */
  screens: () => number;
  /** One more or one less. Nothing else zooms: not the wheel, not two fingers. */
  setScreens: (n: number) => void;
  /** Where in the world the pointer is, while things are put in place; null: it is not on the stage. */
  where: () => Point | null;
}
/** What is looked at: the middle, and how big it is next to the stage of the game. */
interface Eye extends Point { zoom: number }

const TAP_SLOP = 5;
/** Screens across, one step at a time: enough to find what is off the stage, and never bigger than in the game. */
export const MOST_SCREENS = 4;
/** Units between the lines of the fine grid, and how many CSS pixels apart they must be to be drawn. It divides the usual screen both ways. */
const FINE = 60, FINE_ROOM = 12;
/** How long (ms) the frame of the one that was looked for is wide, or thin, and how many times. */
const BLINK = 130, BLINKS = 6;

export function createStage(canvas: HTMLCanvasElement, game: StageHooks, editing = ONLY_PLAYED): Stage {
  const hooks = { ...game, ...editing };
  let g = canvas.getContext("2d")!;
  /** Pixels of the canvas for one unit of the stage, and for one CSS pixel. */
  let scale = 1, dense = 1;
  /** By scene. None: it follows the camera of the scene. */
  const eyes = new Map<string, Eye>();
  /** Whose frame blinks, and since when. */
  let found: { sprite: VmSprite; since: number } | null = null;
  const through = (camera: Point): Eye => ({ x: camera.x, y: camera.y, zoom: 1 });
  const editorEye = (): Eye => eyes.get(hooks.scene()) ?? through(hooks.camera());
  /** Of the picture being drawn. */
  let eye: Eye = { x: 0, y: 0, zoom: 1 };

  const size = (): Size => hooks.vm().stage;
  function resize(): void {
    document.documentElement.style.setProperty("--ratio", String(size().width / size().height)); // the page makes room for it by this
    const w = canvas.clientWidth;
    if (!w) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    const { width, height } = size();
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.max(1, Math.round((w * dpr * height) / width));
    scale = canvas.width / width;
    dense = canvas.width / w;
    draw();
  }

  function draw(): void {
    const marks = hooks.marks();
    if (marks) paint(editorEye(), marks, hooks.present); else paint(null, null, vmHas);
  }
  /** What the player sees, whatever is on the screen here. */
  function drawOn(other: HTMLCanvasElement): void {
    const kept = [g, scale] as const;
    [g, scale] = [other.getContext("2d")!, other.width / size().width];
    try { paint(null, null, vmHas); } finally { [g, scale] = kept; }
  }

  /** For the player: only what is in play. */
  const vmHas = (s: VmSprite): boolean => hooks.vm().inPlay(s);
  /** `from`: what is looked at, all through this one eye; null: the game, where each is seen through its own camera. */
  function paint(from: Eye | null, marks: Marks | null, present: (s: VmSprite) => boolean): void {
    const vm = hooks.vm();
    /** From here on the units are those of the scene, with y down. */
    const look = (next: Eye): void => {
      eye = next;
      const k = scale * eye.zoom;
      g.setTransform(k, 0, 0, k, scale * (size().width / 2) - k * eye.x, scale * (size().height / 2) + k * eye.y);
    };
    const lookAt = (s: VmSprite): void => {
      if (!from) { look(through(vm.middleFor(s))); return; }
      if (s.goesWith === "scene") { look(from); return; }
      const c = vm.cameraOf(s); // it is where the camera shows it
      look({ x: from.x - c.x, y: from.y - c.y, zoom: from.zoom });
    };
    /** What is said stays where it is while the whole picture is emphasized. */
    const lookShaken = (s: VmSprite): void => {
      lookAt(s);
      const scene = s.parent, e = scene && vm.emphasisOf(scene);
      if (!e) return;
      const { dx, dy, size: k } = emphasisAt(e.how, e.t), c = vm.middleFor(s);
      g.translate(c.x + dx, -c.y - dy); g.scale(k, k); g.translate(-c.x, c.y);
    };
    if (from) eye = from;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = "#e6f3fb";
    g.fillRect(0, 0, size().width, size().height);
    if (marks) drawGrid();
    const there = vm.inOrder().filter((s) => s.kind !== "app" && present(s)), here = there.filter((s) => s.visible); // the app is nowhere
    for (const s of here) { lookShaken(s); drawSprite(vm, s); }
    for (const s of there) if (s.kind === "scene") {
      const e = vm.emphasisOf(s), white = e ? emphasisAt(e.how, e.t).white : 0;
      if (white) { lookAt(s); const v = view(vm.cameraOf(s), size()); g.fillStyle = `rgba(255, 255, 255, ${white})`; g.fillRect(v.left, -v.top, v.right - v.left, v.top - v.bottom); }
    }
    if (marks?.shapeColour) for (const s of here) { lookAt(s); drawShapes(vm, s, marks.shapeColour); }
    drawSpeech(vm, here, there, lookAt);
    if (marks && from) { look(from); drawFrames(vm, marks.sprite, lookAt); }
    g.setTransform(scale, 0, 0, scale, 0, 0);
    let y = 6;
    if (hooks.readouts("variables")) for (const v of vm.variables.values()) if (v.shown) y = drawReadout(hooks.label(v), textOf(vm.valueOf(v)).slice(0, 24), y, false, v.spriteId === null ? ORIGINS.shared.colour : ORIGINS.variable.colour);
    y = 6;
    if (hooks.readouts("messages") && vm.messagesShown) for (const m of vm.sentMessages()) y = drawReadout(T.messageReadout(m.name.slice(0, 24)), String(m.times), y, true, m.lit ? ORIGINS.event.colour : "#a9adb8");
  }

  /** A big cell is a screen, and one of them is the screen the camera sees at 0, 0. */
  function drawGrid(): void {
    const k = scale * eye.zoom, w = canvas.width, h = canvas.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.lineWidth = Math.max(1, Math.round(dense));
    const lines = (stepX: number, stepY: number, x0: number, y0: number, colour: string): void => {
      const sharp = (v: number): number => Math.round(v) + (g.lineWidth % 2) / 2;
      const left = eye.x - w / 2 / k, right = eye.x + w / 2 / k, bottom = eye.y - h / 2 / k, top = eye.y + h / 2 / k;
      g.beginPath();
      for (let i = Math.ceil((left - x0) / stepX); x0 + i * stepX <= right; i++) { const x = sharp((x0 + i * stepX - left) * k); g.moveTo(x, 0); g.lineTo(x, h); }
      for (let i = Math.ceil((bottom - y0) / stepY); y0 + i * stepY <= top; i++) { const y = sharp((top - y0 - i * stepY) * k); g.moveTo(0, y); g.lineTo(w, y); }
      g.strokeStyle = colour;
      g.stroke();
    };
    if (FINE * k >= FINE_ROOM * dense) lines(FINE, FINE, 0, 0, "rgba(58, 92, 125, .13)");
    const { width, height } = size();
    lines(width, height, width / 2, height / 2, "rgba(58, 92, 125, .42)");
  }
  /** What the camera sees, and the sprite whose scripts are open. */
  function drawFrames(vm: Vm, s: VmSprite | null, lookAt: (s: VmSprite) => void): void {
    const px = dense / (scale * eye.zoom), v = view(hooks.camera(), size());
    g.lineWidth = 3 * px; g.strokeStyle = "#f07f2e";
    g.strokeRect(v.left, -v.top, v.right - v.left, v.top - v.bottom);
    const since = found ? performance.now() - found.since : Infinity;
    if (found && since < BLINKS * BLINK && hooks.present(found.sprite)) { // a hidden one too
      lookAt(found.sprite);
      drawFrame(vm, found.sprite, px, Math.floor(since / BLINK) % 2 ? 3 : 7);
      if (found.sprite === s) return;
    }
    if (s?.visible) { lookAt(s); drawFrame(vm, s, px, 3); }
  }
  function drawFrame(vm: Vm, s: VmSprite, px: number, width: number): void {
    /** Like that around its card: yellow, with a dark edge. */
    const ring = (): void => { for (const [w, colour] of [[width + 3, "#2f3440"], [width, "#ffd43b"]] as const) { g.lineWidth = w * px; g.strokeStyle = colour; g.stroke(); } };
    // nothing to see on it: a cross where it is
    const b = isBlank(vm.mask(s)) ? { left: s.x, right: s.x, top: s.y, bottom: s.y } : vm.boundsOf(s), room = (2 + width / 2) * px;
        if (b.left === b.right) { const r = 8 * px; g.beginPath(); g.moveTo(s.x - r, -s.y); g.lineTo(s.x + r, -s.y); g.moveTo(s.x, -s.y - r); g.lineTo(s.x, -s.y + r); ring(); return; }
    g.beginPath(); g.rect(b.left - room, -b.top - room, b.right - b.left + 2 * room, b.top - b.bottom + 2 * room);
    ring();
  }

  /** From here on 0, 0 is the middle of the costume and it looks right. */
  function enter(s: VmSprite): void {
    const { mirror, angle } = orientation(s);
    g.translate(s.x, -s.y);
    g.rotate(angle);
    g.scale(mirror ? -1 : 1, 1);
  }
  const outlines = new WeakMap<CostumeMask, Path2D>();
  /** What counts for touching: its shapes, or a dashed line around the picture. */
  function drawShapes(vm: Vm, s: VmSprite, colour: (category: string) => string): void {
    const m = vm.mask(s), k = pixelSize(s, m);
    if (!(k > 0)) return;
    g.save();
    enter(s);
    g.scale(k, k);
    g.translate(-m.w / 2, -m.h / 2);
    g.lineWidth = 1.5 / (k * eye.zoom);
    if (!m.shapes.length) {
      let path = outlines.get(m);
      if (!path) {
        path = new Path2D();
        for (const [a, b] of outline(m)) { path.moveTo(a.x, a.y); path.lineTo(b.x, b.y); }
        outlines.set(m, path);
      }
      g.strokeStyle = "#4a4f5c"; g.setLineDash([3 / (k * eye.zoom), 2 / (k * eye.zoom)]); g.stroke(path);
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
    const costume = hooks.image(s.costumeId), e = s.kind === "scene" ? null : vm.emphasisOf(s), { dx, dy, size: more, white } = emphasisAt(e?.how ?? "flash", e?.t ?? 1);
    g.translate(dx, -dy);
    enter(s);
    g.scale(more, more);
    if (s.look.stretch) { const tall = tallOf(s.look), foot = (m.h / 2) * k; g.translate(0, foot); g.scale(1 / tall, tall); g.translate(0, -foot); } // it stays on its feet
    const put = (image: Picture, alpha: number): void => {
      const smooth = enlarged(image, k * scale * eye.zoom);
      g.imageSmoothingEnabled = smooth !== null;
      g.globalAlpha = alpha;
      g.drawImage(smooth ?? image, (-m.w / 2) * k, (-m.h / 2) * k, m.w * k, m.h * k);
    };
    const seen = 1 - s.look.ghost / 100;
    const unit = 1 / m.unitsPerPixel; // the mask has the pixels of the costume
    if (seen) put(dressed(costume, s.look, unit), seen);
    if (seen && white) put(dressed(costume, s.look, unit, true), seen * white);
    g.restore();
  }

  /** The costume as it is in the file, as big as goes into the square, in the middle of it. */
  const portrait: Portrait = (costumeId, x, y, side) => {
    const pic = hooks.image(costumeId), k = side / Math.max(pic.naturalWidth, pic.naturalHeight), w = pic.naturalWidth * k, h = pic.naturalHeight * k;
    const smooth = enlarged(pic, k * Math.abs(g.getTransform().a));
    g.save();
    g.imageSmoothingEnabled = smooth !== null;
    g.drawImage(smooth ?? pic, x + (side - w) / 2, y + (side - h) / 2, w, h);
    g.restore();
  };
  const saidBy = (vm: Vm, s: VmSprite): Said => ({ text: s.bubble!, thought: s.thinks, speech: s.speech, name: hooks.nameOf(s.id), waits: vm.waitsForPress(s) });
  /** What a press can answer, the one in front at the end. `box`: where it is, in units of the world, y down; null: a press anywhere will do. */
  const answers: { sprite: VmSprite; eye: Eye; box: Box | null }[] = [];
  /** What is said by these, `present` or not to be seen, and on the pages of their scenes. */
  function drawSpeech(vm: Vm, seen: readonly VmSprite[], present: readonly VmSprite[], lookAt: (s: VmSprite) => void): void {
    answers.length = 0;
    for (const s of seen) if (s.bubble !== null && s.speech.way === "bubble") {
      lookAt(s);
      const b = vm.boundsOf(s), w = size().width / eye.zoom, h = size().height / eye.zoom;
      answers.push({ sprite: s, eye, box: drawBubble(g, saidBy(vm, s), { left: b.left, right: b.right, top: -b.top }, { x: eye.x - w / 2, y: -eye.y - h / 2, w, h }, portrait) });
    }
    /** The corner of the screen of the scene this one is in becomes 0, 0. */
    const enterScreen = (s: VmSprite): void => { lookAt(s); const c = vm.middleFor(s); g.translate(c.x - size().width / 2, -c.y - size().height / 2); };
    const latest = (way: Way): VmSprite | undefined => present.filter((s) => s.bubble !== null && s.speech.way === way).reduce<VmSprite | undefined>((a, s) => (a && a.spoke > s.spoke ? a : s), undefined);
    const reader = latest("page"), speaker = latest("box");
    for (const s of present) if (s.kind === "scene" && vm.pageOf(s).length) { enterScreen(s); drawPage(g, vm.pageOf(s), hooks.nameOf, !!reader && vm.waitsForPress(reader), size(), portrait); }
    if (speaker) { enterScreen(speaker); drawBox(g, saidBy(vm, speaker), size(), portrait); }
    for (const s of [reader, speaker]) if (s && vm.waitsForPress(s)) answers.push({ sprite: s, eye, box: null });
  }
  function drawReadout(name: string, value: string, y: number, right: boolean, colour: string): number {
    g.font = `13px ${FONT}`;
    g.textBaseline = "middle"; g.textAlign = "left";
    const nw = g.measureText(name).width, vw = Math.max(26, g.measureText(value).width + 12);
    const w = 8 + nw + 8 + vw + 5, x = right ? size().width - 6 - w : 6;
    g.fillStyle = "rgba(255,255,255,.88)"; g.beginPath(); g.roundRect(x, y, w, 24, 6); g.fill();
    g.fillStyle = "#4a4f5c"; g.fillText(name, x + 8, y + 12.5);
    g.fillStyle = colour; g.beginPath(); g.roundRect(x + 8 + nw + 8, y + 3, vw, 18, 5); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(value, x + 8 + nw + 8 + vw / 2, y + 12.5);
    return y + 28;
  }

  // ---- pointer ---------------------------------------------------------------------------------------

  /** On the stage, from its middle, y up; at its edge when the pointer is past it. */
  const local = (e: MouseEvent): Point => inside({ x: e.clientX, y: e.clientY });
  const inside = (client: Point): Point => {
    const p = away(client), clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));
    return { x: clamp(p.x, size().width / 2), y: clamp(p.y, size().height / 2) };
  };
  const away = (client: Point): Point => {
    const r = canvas.getBoundingClientRect();
    return { x: ((client.x - r.left) / r.width - 0.5) * size().width, y: (0.5 - (client.y - r.top) / r.height) * size().height };
  };
  const world = (p: Point): Point => { const { x, y, zoom } = editorEye(); return { x: x + p.x / zoom, y: y + p.y / zoom }; };
  const tellGame = (e: MouseEvent): void => { const p = local(e), { mouse } = hooks.vm(); mouse.x = p.x; mouse.y = p.y; };

  /** What was under `from` is now under `to`. */
  function moveEye(from: Point, to: Point): void {
    const { x, y, zoom } = editorEye(), a = away(from), b = away(to);
    eyes.set(hooks.scene(), { x: x + (a.x - b.x) / zoom, y: y + (a.y - b.y) / zoom, zoom });
    hooks.looked();
  }

  /** The sprite in the hand goes where the hand is, there on the stage. */
  const bring = (d: { sprite: VmSprite; dx: number; dy: number }, to: Point): void => { const p = world(to); hooks.vm().place(d.sprite, Math.round(p.x + d.dx), Math.round(p.y + d.dy)); };

  /** The pointer the project holds for its mouse button. What a press is, is settled when it begins. */
  let playing: number | null = null;
  let drag: { pointer: number; type: string; sprite: VmSprite; dx: number; dy: number; start: Point; from: Point; last: Point; moved: boolean } | null = null;
  /** The pointer, or the two fingers, that move the view, and where they were last. */
  const grips = new Map<number, Point>();
  let gripType = "", panning = false;
  /** Where the pointer was last while things are put in place. */
  let hover: Point | null = null;

  /** The middle between the fingers, or where the one pointer is. */
  const grasp = (): Point => { const l = [...grips.values()]; return { x: l.reduce((n, q) => n + q.x, 0) / l.length, y: l.reduce((n, q) => n + q.y, 0) / l.length }; };

  canvas.addEventListener("mousedown", (e) => { if (e.button === 1 && hooks.can("moveEye")) e.preventDefault(); }); // the browser would scroll by itself
  // the other buttons of the mouse in the game. Not by pointerdown: that is not said again while one button is held
  canvas.addEventListener("mousedown", (e) => {
    if (!hooks.can("playPointer") || (e.button !== 1 && e.button !== 2)) return;
    e.preventDefault();
    tellGame(e);
    const vm = hooks.vm(), s = vm.spriteUnderPointer();
    if (s) vm.clickSprite(s, e.button === 1 ? "middle" : "right");
  });
  canvas.addEventListener("contextmenu", (e) => { if (hooks.can("playPointer")) e.preventDefault(); });
  canvas.addEventListener("pointerdown", (e) => {
    const at = { x: e.clientX, y: e.clientY }, vm = hooks.vm(), mouse = e.pointerType === "mouse";
    if (playing !== null || (mouse && e.button > 1)) return;
    if (hooks.can("playPointer")) {
      if (drag || grips.size || (mouse && e.button !== 0)) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      playing = e.pointerId;
      tellGame(e);
      vm.mouseDown();
      const p = local(e), over = [...answers].reverse().find(({ eye: e, box: q }) => { if (!q) return true; const x = e.x + p.x / e.zoom - q.x, y = -e.y - p.y / e.zoom - q.y; return x >= 0 && x <= q.w && y >= 0 && y <= q.h; });
      if (over && vm.clickBubble(over.sprite)) return;
      const s = vm.spriteUnderPointer();
      if (s) vm.clickSprite(s);
      return;
    }
    if (drag || grips.size) { // a second finger: from now on the two of them move the view
      if (e.pointerType !== "touch" || (drag?.type ?? gripType) !== "touch" || grips.size > 1 || !hooks.can("moveEye")) return;
      if (drag) { grips.set(drag.pointer, drag.last); gripType = "touch"; if (drag.moved) { bring(drag, inside(drag.last)); hooks.overBox(drag.sprite, null); hooks.moved(true); } drag = null; }
      panning = true;
    }
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    hover = local(e);
    hooks.looked();
    const p = world(hover), s = grips.size || (mouse && e.button === 1) ? null : vm.spriteAt(p.x, p.y, hooks.present);
    if (s && hooks.can("dragSprite")) drag = { pointer: e.pointerId, type: e.pointerType, sprite: s, dx: s.x - p.x, dy: s.y - p.y, start: { x: s.x, y: s.y }, from: at, last: at, moved: false };
    else if (hooks.can("moveEye")) { grips.set(e.pointerId, at); gripType = e.pointerType; }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (hooks.can("playPointer")) { if (playing === null || playing === e.pointerId) tellGame(e); return; }
    const at = { x: e.clientX, y: e.clientY };
    if (drag ? drag.pointer === e.pointerId : !grips.size || grips.has(e.pointerId)) { hover = local(e); hooks.looked(); }
    if (drag?.pointer === e.pointerId) {
      drag.last = at;
      if (!drag.moved && Math.hypot(at.x - drag.from.x, at.y - drag.from.y) < TAP_SLOP) return;
      drag.moved = true;
      bring(drag, away(at)); // also past the edge: only let go there does it stay on the stage
      hooks.overBox(drag.sprite, at);
      hooks.moved(false);
      return;
    }
    const last = grips.get(e.pointerId);
    if (!last || (!panning && Math.hypot(at.x - last.x, at.y - last.y) < TAP_SLOP)) return;
    panning = true;
    const before = grasp();
    grips.set(e.pointerId, at);
    moveEye(before, grasp());
  });
  const release = (e: PointerEvent): void => {
    if (playing === e.pointerId) { playing = null; hooks.vm().mouseUp(); return; }
    if (grips.delete(e.pointerId)) { panning &&= grips.size > 0; return; }
    if (drag?.pointer !== e.pointerId) return;
    const held = drag, { sprite, moved, start, last } = held;
    drag = null;
    if (moved) {
      const over = hooks.overBox(sprite, last);
      hooks.overBox(sprite, null);
      if (over && e.type === "pointerup") { hooks.vm().place(sprite, start.x, start.y); hooks.boxed(sprite, last); } else bring(held, inside(last));
      hooks.moved(true);
    }
    if (e.type === "pointerup") hooks.picked(sprite);
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => { if (hover) { hover = null; hooks.looked(); } });
  const screens = (): number => Math.round(1 / editorEye().zoom);
  /** The middle stays where it is. */
  function setScreens(n: number): void {
    if (n < 1 || n > MOST_SCREENS) return;
    eyes.set(hooks.scene(), { ...editorEye(), zoom: 1 / n });
    hooks.looked();
  }

  function find(s: VmSprite): void {
    eyes.set(hooks.scene(), { x: s.x, y: s.y, zoom: editorEye().zoom });
    found = { sprite: s, since: performance.now() };
    for (let i = 0; i <= BLINKS; i++) setTimeout(hooks.looked, i * BLINK + 5);
  }
  function at(client: Point): Point | null {
    const p = away(client);
    return Math.abs(p.x) <= size().width / 2 && Math.abs(p.y) <= size().height / 2 ? world(p) : null;
  }

  function onPage(p: Point): Point {
    const r = canvas.getBoundingClientRect(), { x, y, zoom } = editorEye();
    return { x: r.left + (((p.x - x) * zoom) / size().width + 0.5) * r.width, y: r.top + (0.5 - ((p.y - y) * zoom) / size().height) * r.height };
  }

  return { draw, drawOn, resize, find, at, onPage, unit: () => (canvas.clientWidth / size().width) * editorEye().zoom,
    follow: () => { eyes.delete(hooks.scene()); hooks.looked(); }, forget: () => { eyes.clear(); found = null; hooks.looked(); }, following: () => !eyes.has(hooks.scene()), screens, setScreens, where: () => (hover ? world(hover) : null) };
}
