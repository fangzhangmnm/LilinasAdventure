// The stage: draws the VM on a canvas, as the player sees it or as the place where things are put, and turns touches into
// mouse and click for the project, or into dragging sprites and moving about. Which of the two it is, is asked, not known here.
// It is where the VM is, in a thread without a page: how big it is there, and what a hand does on it, it is told (game-talk.ts).
// created 2026-12-25 by Claude Code
import { ORIGINS } from "./origins.ts";
import { enlarged } from "./crisp.ts";
import { type Camera, type CostumeMask, type Point, type Pose, type Size, bounds, fromScreen, isBlank, orientation, outline, pixelSize, toScreen } from "./geometry.ts";
import { type Pen, type Sheet, newSheet } from "./canvas.ts";
import type { Field, Spot, Touch } from "./game-talk.ts";
import { type Look, PLAIN, type Picture, dressed, emphasisAt, recolour, tallOf } from "./looks.ts";
import { createScreenEffects, isPlain } from "./screen-effects.ts";
import type { Variable } from "./project.ts";
import { type Asked, type Box, FONT, type Portrait, type Said, drawBox, drawBubble, drawPage } from "./speech.ts";
import { type Eye, MOST_SCREENS, inWorld, screensOf } from "./stage-eye.ts";
import { T } from "./strings.ts";
import type { Cast, Question, Vm, VmSprite, Way } from "./vm.ts";
import { type PictureValue, glance } from "./values.ts";

export interface StageHooks {
  vm: () => Vm;
  image: (costumeId: string) => ImageBitmap;
  pixelated: (costumeId: string) => boolean;
  /** What to call a variable in its readout. */
  label: (v: Variable) => string;
  /** What to call whoever says something; nothing: it is told, by a scene. */
  nameOf: (spriteId: string) => string;
  /** Whether variables, or messages, have their readouts at all, on the stage and in the film of it (view.ts). */
  readouts: (of: "variables" | "messages") => boolean;
  /** playPointer: the pointer is the game's. The others are for putting things in place. With dragSprite as well, one that is dragged is put somewhere, and one that is only pressed is clicked in the game once it is let go. */
  can: (action: "playPointer" | "dragSprite" | "moveEye") => boolean;
  /** The scene that is being put together. Each is looked at in its own way. */
  scene: () => string;
  /** Its camera. */
  camera: () => Camera;
  /** Whether this one is here: drawn, and to be picked up. */
  present: (s: VmSprite) => boolean;
  /** What is drawn on top for whoever is putting things in place; null: only what the player sees. */
  marks: () => Marks | null;
  /** The pointer was let go of the sprite, or the clone of one, it went down on, dragged or not. */
  picked: (sprite: VmSprite) => void;
  /** The sprite is in the hand; null: it is in no hand any more. */
  carried: (s: VmSprite | null) => void;
  /** A sprite was moved by hand, and let go. */
  moved: () => void;
  /** It was let go over the box, there on the page, and is back where it stood before. */
  boxed: (s: VmSprite, at: Point) => void;
  /** Nothing in the project changed, but the picture or where() did. */
  looked: () => void;
}
export interface Marks {
  /** The sprite whose scripts are open, or the clone of it that is looked at; null: they are those of a scene or of the app. */
  sprite: VmSprite | null;
  /** The colour of a collision category while collision shapes, and rays, are shown, else null. */
  shapeColour: ((category: string) => string) | null;
}
export interface Stage {
  draw: () => void;
  /** What the player sees, whatever is on the screen here, on another canvas, at that canvas's own size. */
  drawOn: (sheet: Sheet, pen: Pen) => void;
  /** So wide it is on the page, in CSS pixels, with so many real ones to each. */
  room: (width: number, dpr: number) => void;
  touch: (t: Touch) => void;
  /** Where the player types, in the picture that was drawn last; null: nothing is to be typed, or whoever asks is not here. */
  field: () => Field | null;
  /** Look where the camera of the scene looks, and go on doing so until the view is moved by hand. */
  follow: () => void;
  /** Put this one in the middle of the view, and let its frame blink. */
  find: (s: VmSprite) => void;
  /** What the scene that is put together is looked at with. */
  eye: () => Eye;
  following: () => boolean;
  /** One screen more to be looked at across, or one less, from 1 to MOST_SCREENS. Nothing else zooms: not the wheel, not two fingers. */
  zoom: (by: 1 | -1) => void;
  /** Where in the world the pointer is, while things are put in place; null: it is not on the stage. */
  where: () => Point | null;
}

const TAP_SLOP = 5;
/** Units between the lines of the fine grid, and how many CSS pixels apart they must be to be drawn. It divides the usual screen both ways. */
const FINE = 60, FINE_ROOM = 12;
/** How long (ms) the frame of the one that was looked for is wide, or thin, and how many times. */
const BLINK = 130, BLINKS = 6;

export function createStage(canvas: Sheet, hooks: StageHooks): Stage {
  let g = (canvas as OffscreenCanvas).getContext("2d")! as Pen;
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
  let wide = 0, sharp = 1;
  function room(width: number, dpr: number): void { [wide, sharp] = [width, dpr]; hooks.looked(); }
  /** Setting its size empties a canvas, so not before there is something to draw on it. */
  function fit(): void {
    if (!wide) return;
    const { width, height } = size(), w = Math.round(wide * sharp), h = Math.max(1, Math.round((wide * sharp * height) / width));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    scale = w / width;
    dense = w / wide;
  }

  function draw(): void {
    fit();
    field = picks = null;
    const marks = hooks.marks();
    if (marks) paint(editorEye(), marks, hooks.present); else paint(null, null, vmHas);
  }
  function drawOn(sheet: Sheet, pen: Pen): void {
    const kept = [g, scale] as const, here = [field, picks] as const, hand = mouse; // on another canvas they are somewhere else
    [g, scale] = [pen, sheet.width / size().width];
    mouse = null;
    try { paint(null, null, vmHas); } finally { [g, scale] = kept; [field, picks] = here; mouse = hand; }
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
    const lookAt = (s: VmSprite): void => { if (from && s.goesWith === "scene") look(from); else { lookAtScreen(s); if (s.goesWith === "scene") enterCamera(vm.cameraOf(s)); } };
    /** 0, 0 is the middle of the screen of its scene, and nothing of the camera is in it. In the editor that is where the camera is. */
    const lookAtScreen = (s: VmSprite): void => {
      look(from ?? { x: 0, y: 0, zoom: 1 });
      if (!from) return;
      const c = vm.cameraOf(s), k = 100 / c.zoom;
      g.translate(c.x, -c.y); g.rotate((c.angle * Math.PI) / 180); g.scale(k, k);
      eye = { ...from, zoom: from.zoom * k };
    };
    const enterCamera = (c: Camera): void => {
      const k = c.zoom / 100;
      g.scale(k, k); g.rotate((-c.angle * Math.PI) / 180); g.translate(-c.x, c.y);
      eye = { x: c.x, y: c.y, zoom: eye.zoom * k };
    };
    /** What is said stays where it is while the whole picture is emphasized. */
    const lookShaken = (s: VmSprite): void => {
      const scene = s.parent, e = scene && vm.emphasisOf(scene);
      if (!e) { lookAt(s); return; }
      const { dx, dy, size: k } = emphasisAt(e.how, e.t);
      lookAtScreen(s);
      g.translate(dx, -dy); g.scale(k, k);
      if (s.goesWith === "scene") enterCamera(vm.cameraOf(s));
    };
    if (from) eye = from;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    const there = vm.inOrder().filter((s) => s.kind !== "app" && present(s)), here = there.filter((s) => s.visible); // the app is nowhere
    /** What the camera of its scene does to all that is in it, in the game. The editor shows what there is, and where the camera is. */
    const filmed = (s: VmSprite): Look => (from ? PLAIN : (s.parent ?? s).look);
    // the ground is that of the first scene that is on
    const first = there.find((s) => s.kind === "scene");
    g.fillStyle = groundWith(first ? filmed(first) : PLAIN);
    g.fillRect(0, 0, size().width, size().height);
    if (marks) drawGrid();
    for (let i = 0; i < here.length;) { // as many as come one after the other and are in the same scene go through its camera together
      const scene = here[i]!.parent ?? here[i]!, look = filmed(scene), all: VmSprite[] = [];
      for (; i < here.length && (here[i]!.parent ?? here[i]!) === scene; i++) all.push(here[i]!);
      const draw = (): void => { for (const s of all) { lookShaken(s); drawSprite(vm, s); } };
      if (isPlain(look)) draw(); else drawFilmed(look, draw);
    }
    for (const s of there) if (s.kind === "scene") {
      const e = vm.emphasisOf(s), white = e ? emphasisAt(e.how, e.t).white : 0;
      if (white) { const { width: w, height: h } = size(); lookAtScreen(s); g.fillStyle = `rgba(255, 255, 255, ${white})`; g.fillRect(-w / 2, -h / 2, w, h); }
    }
    if (marks?.shapeColour) for (const s of here) { lookAt(s); drawShapes(vm, s, marks.shapeColour); }
    if (marks?.shapeColour) for (const r of vm.casts()) if (present(r.by)) { lookAt(r.by); drawRay(r); }
    // upright and as big as ever, whatever the camera does: in the game on the screen, in the editor in the scene
    drawSpeech(vm, here, there, (s) => { look(from ?? { x: 0, y: 0, zoom: 1 }); return from ? vm.inScene(s) : vm.onScreen(s); }, lookAtScreen);
    if (marks && from) { look(from); drawFrames(vm, marks.sprite, lookAt); }
    g.setTransform(scale, 0, 0, scale, 0, 0);
    let y = 6;
    if (hooks.readouts("variables")) for (const v of vm.variables.values()) if (v.shown) y = drawReadout(hooks.label(v), glance(vm.valueOf(v)).slice(0, 24), y, false, v.spriteId === null ? ORIGINS.shared.colour : ORIGINS.variable.colour);
    y = 6;
    if (hooks.readouts("messages") && vm.messagesShown) for (const m of vm.sentMessages()) y = drawReadout(T.messageReadout(m.name.slice(0, 24)), String(m.times), y, true, m.lit ? ORIGINS.event.colour : "#a9adb8");
  }

  /** Nothing of a shape can be seen on it, and behind what is see-through there is only itself. */
  function groundWith(look: Look): string {
    const px = new Uint8ClampedArray([0xe6, 0xf3, 0xfb, 255]);
    recolour(px, look);
    return `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
  }
  const effects = createScreenEffects();
  function drawFilmed(look: Look, draw: () => void): void {
    const { width, height } = g.canvas, kept = g, layer = effects.layer(width, height), seen = 1 - look.ghost / 100;
    if (!seen) return;
    g = layer.pen;
    try { draw(); } finally { g = kept; }
    const pic = effects.apply(layer, look, scale), tall = tallOf(look); // the lower edge stays, as the feet of a sprite
    g.save();
    g.setTransform(1 / tall, 0, 0, tall, (width - width / tall) / 2, height - height * tall);
    g.globalAlpha = seen;
    g.drawImage(pic, 0, 0);
    g.restore();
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
    const c = hooks.camera(), w = (size().width * 100) / c.zoom, h = (size().height * 100) / c.zoom;
    g.save();
    g.translate(c.x, -c.y); g.rotate((c.angle * Math.PI) / 180);
    g.lineWidth = (3 * dense) / (scale * eye.zoom); g.strokeStyle = "#f07f2e";
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.restore();
    const since = found ? performance.now() - found.since : Infinity;
    if (found && since < BLINKS * BLINK && hooks.present(found.sprite)) { // a hidden one too
      lookAt(found.sprite);
      drawFrame(vm, found.sprite, Math.floor(since / BLINK) % 2 ? 3 : 7);
      if (found.sprite === s) return;
    }
    if (s?.visible) { lookAt(s); drawFrame(vm, s, 3); }
  }
  function drawFrame(vm: Vm, s: VmSprite, width: number): void {
    const px = dense / (scale * eye.zoom);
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

  /** To where it met something, with a dot there; dashed is what it did not get to, or all of it when there was nothing. */
  function drawRay({ from, to, end, hit }: Cast): void {
    const px = dense / (scale * eye.zoom), line = (a: Point, b: Point): void => { g.beginPath(); g.moveTo(a.x, -a.y); g.lineTo(b.x, -b.y); g.stroke(); };
    g.save();
    g.lineWidth = 2 * px; g.strokeStyle = g.fillStyle = "#c2255c";
    if (hit) { line(from, to); g.beginPath(); g.arc(to.x, -to.y, 4 * px, 0, 2 * Math.PI); g.fill(); g.globalAlpha = 0.35; }
    g.setLineDash([6 * px, 4 * px]);
    line(hit ? to : from, end);
    g.restore();
  }

  const sheets = new WeakMap<PictureValue, Sheet>();
  /** The same picture as a canvas, made when somebody wears it where it is seen. */
  function sheetOf(p: PictureValue): Sheet {
    let it = sheets.get(p);
    if (!it) {
      const { width, height, data } = p.dots!, { sheet, pen } = newSheet(width, height);
      pen.putImageData(new ImageData(data, width, height), 0, 0);
      sheets.set(p, it = sheet);
    }
    return it;
  }
  function drawSprite(vm: Vm, s: VmSprite): void {
    const m = vm.mask(s), k = pixelSize(s, m);
    const look = s.kind === "scene" ? PLAIN : s.look; // that of a scene is of the whole picture
    g.save();
    const costume = s.painted ? sheetOf(s.painted) : hooks.image(s.costumeId), e = s.kind === "scene" ? null : vm.emphasisOf(s), { dx, dy, size: more, white } = emphasisAt(e?.how ?? "flash", e?.t ?? 1);
    g.translate(dx, -dy);
    enter(s);
    g.scale(more, more);
    if (look.stretch) { const tall = tallOf(look), foot = (m.h / 2) * k; g.translate(0, foot); g.scale(1 / tall, tall); g.translate(0, -foot); } // it stays on its feet
    const put = (image: Picture, alpha: number): void => {
      const smooth = m.pixelated ? enlarged(image, k * scale * eye.zoom) : image;
      g.imageSmoothingEnabled = smooth !== null; g.imageSmoothingQuality = m.pixelated ? "low" : "high";
      g.globalAlpha = alpha;
      g.drawImage(smooth ?? image, (-m.w / 2) * k, (-m.h / 2) * k, m.w * k, m.h * k);
    };
    const seen = 1 - look.ghost / 100;
    const unit = costume.width / m.w / m.unitsPerPixel; // the mask has the pixels of the costume; what is drawn of an SVG has more
    if (seen) put(dressed(costume, look, unit), seen);
    if (seen && white) put(dressed(costume, look, unit, true), seen * white);
    g.restore();
  }

  /** The costume as it is in the file, as big as goes into the square, in the middle of it. */
  const portrait: Portrait = (costumeId, x, y, side) => {
    const pic = hooks.image(costumeId), k = side / Math.max(pic.width, pic.height), w = pic.width * k, h = pic.height * k;
    const pixelated = hooks.pixelated(costumeId), smooth = pixelated ? enlarged(pic, k * Math.abs(g.getTransform().a)) : pic;
    g.save();
    g.imageSmoothingEnabled = smooth !== null; g.imageSmoothingQuality = pixelated ? "low" : "high";
    g.drawImage(smooth ?? pic, x + (side - w) / 2, y + (side - h) / 2, w, h);
    g.restore();
  };
  const saidBy = (vm: Vm, s: VmSprite): Said => ({ text: s.bubble!, thought: s.thinks, speech: s.speech, name: hooks.nameOf(s.id), waits: vm.waitsForPress(s) });
  /** What a press can answer, the one in front at the end. `box`: where it is, in units of the world, y down; null: a press anywhere will do. */
  const answers: { sprite: VmSprite; eye: Eye; box: Box | null }[] = [];
  let field: Field | null = null;
  /** What can be picked in it, and from where on the stage, from its middle, y up, to there. */
  let picks: { n: number; slots: Box[]; to: (p: Point) => Point } | null = null;
  /** Where a mouse is on the stage; a finger is nowhere before it presses. */
  let mouse: Point | null = null;
  const within = (b: Box, { x, y }: Point): boolean => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  /** What is asked, as it is to be drawn now that the units and the corner are those of whoever asks, and what becomes of its slots afterwards. */
  function asking(q: Question, drawIt: (asked: Asked) => void): void {
    const k = 1 / scale, m = g.getTransform(), slots: Box[] = [], back = m.inverse();
    const to = (p: Point): Point => { const x = (p.x + size().width / 2) / k, y = (size().height / 2 - p.y) / k; return { x: back.a * x + back.c * y + back.e, y: back.b * x + back.d * y + back.f }; }, hand = mouse && to(mouse);
    drawIt({ of: q, over: (b) => hand !== null && within(b, hand), slots });
    if (q.items) picks = { n: q.n, slots, to };
    const [at] = slots;
    if (!q.items && at) field = { n: q.n, w: at.w, h: at.h, matrix: [m.a * k, m.b * k, m.c * k, m.d * k, (m.a * at.x + m.c * at.y + m.e) * k, (m.b * at.x + m.d * at.y + m.f) * k] };
  }
  /** What is said by these, `present` or not to be seen, and on the pages of their scenes. */
  function drawSpeech(vm: Vm, seen: readonly VmSprite[], present: readonly VmSprite[], lookUpright: (s: VmSprite) => Pose, lookAtScreen: (s: VmSprite) => void): void {
    answers.length = 0;
    /** Whoever asks says nothing else. One that is hidden has no bubble, but the player has to be able to answer: it asks in the box. */
    const q = vm.question, asker = q && present.includes(q.who) ? q.who : null, where = q?.speech.way === "bubble" && !seen.includes(q.who) ? "box" : q?.speech.way;
    const asks = (): Said => ({ text: q!.text, thought: false, speech: q!.speech, name: hooks.nameOf(q!.who.id), waits: false });
    const bubble = (s: VmSprite, said: Said, asked?: Asked): Box => { const b = bounds(lookUpright(s), vm.mask(s)), w = size().width / eye.zoom, h = size().height / eye.zoom; return drawBubble(g, said, { left: b.left, right: b.right, top: -b.top }, { x: eye.x - w / 2, y: -eye.y - h / 2, w, h }, portrait, asked); };
    for (const s of seen) if (s !== asker && s.bubble !== null && s.speech.way === "bubble") answers.push({ sprite: s, eye, box: bubble(s, saidBy(vm, s)) });
    if (asker && where === "bubble") { lookUpright(asker); asking(q!, (asked) => { bubble(asker, asks(), asked); }); }
    /** The corner of the screen of the scene this one is in becomes 0, 0. */
    const enterScreen = (s: VmSprite): void => { lookAtScreen(s); g.translate(-size().width / 2, -size().height / 2); };
    const latest = (way: Way): VmSprite | undefined => present.filter((s) => s !== asker && s.bubble !== null && s.speech.way === way).reduce<VmSprite | undefined>((a, s) => (a && a.spoke > s.spoke ? a : s), undefined);
    const reader = asker && where === "page" ? undefined : latest("page"), speaker = asker && where === "box" ? undefined : latest("box");
    for (const s of present) if (s.kind === "scene") {
      const page = (asked?: Asked): void => drawPage(g, vm.pageOf(s), hooks.nameOf, !!reader && vm.waitsForPress(reader), size(), portrait, asked && { ...asked, speech: q!.speech });
      if (asker && where === "page" && (asker.parent ?? asker) === s) { enterScreen(s); asking(q!, page); } else if (vm.pageOf(s).length) { enterScreen(s); page(); }
    }
    if (asker && where === "box") { enterScreen(asker); asking(q!, (asked) => drawBox(g, asks(), size(), portrait, asked)); }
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

  /** On the stage, also when the pointer is past its edge. */
  const inside = ({ on: p }: Spot): Point => {
    const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));
    return { x: clamp(p.x, size().width / 2), y: clamp(p.y, size().height / 2) };
  };
  const world = (p: Point): Point => inWorld(editorEye(), p);
  const tellGame = (at: Spot): void => { Object.assign(hooks.vm().mouse, inside(at)); };

  /** What was under `a` is now under `b`. */
  function moveEye(a: Point, b: Point): void {
    const { x, y, zoom } = editorEye();
    eyes.set(hooks.scene(), { x: x + (a.x - b.x) / zoom, y: y + (a.y - b.y) / zoom, zoom });
    hooks.looked();
  }

  /** A place on the stage, as this one counts places: through its own camera in the game, and through the one eye otherwise. */
  const placeOf = (s: VmSprite, on: Point): Point => {
    if (hooks.can("playPointer")) return fromScreen(hooks.vm().cameraFor(s), on);
    return s.goesWith === "screen" ? toScreen(hooks.vm().cameraOf(s), world(on)) : world(on);
  };
  const hold = (s: VmSprite, { id, type, at }: Touch): void => { const p = placeOf(s, inside(at)); drag = { pointer: id, type, sprite: s, dx: s.x - p.x, dy: s.y - p.y, start: { x: s.x, y: s.y }, from: at, last: at, moved: false }; };
  /** The sprite in the hand goes where the hand is, there on the stage. */
  const bring = (d: { sprite: VmSprite; dx: number; dy: number }, to: Point): void => { const p = placeOf(d.sprite, to); hooks.vm().place(d.sprite, Math.round(p.x + d.dx), Math.round(p.y + d.dy)); };
  const far = (a: Spot, b: Spot): boolean => Math.hypot(a.page.x - b.page.x, a.page.y - b.page.y) >= TAP_SLOP;

  /** The pointer the project holds for its mouse button. What a press is, is settled when it begins. */
  let playing: number | null = null;
  let drag: { pointer: number; type: string; sprite: VmSprite; dx: number; dy: number; start: Point; from: Spot; last: Spot; moved: boolean } | null = null;
  /** The pointer, or the two fingers, that move the view, and where they were last. */
  const grips = new Map<number, Spot>();
  let gripType = "", panning = false;
  /** Where the pointer was last while things are put in place. */
  let hover: Point | null = null;

  /** The middle between the fingers, or where the one pointer is. */
  const grasp = (): Point => { const l = [...grips.values()]; return { x: l.reduce((n, q) => n + q.on.x, 0) / l.length, y: l.reduce((n, q) => n + q.on.y, 0) / l.length }; };

  function down(t: Touch): void {
    const { id, type, button, at } = t;
    const vm = hooks.vm(), mouse = type === "mouse";
    if (playing !== null) return;
    if (picks && !button && !drag && !grips.size) { // that is all this press is for
      const p = picks.to(inside(at)), i = picks.slots.findIndex((b) => within(b, p));
      if (i >= 0) { vm.reply(picks.n, i); return; }
    }
    if (hooks.can("playPointer")) {
      if (drag || grips.size) return;
      playing = id;
      tellGame(at);
      vm.mouseDown();
      const p = inside(at), over = [...answers].reverse().find(({ eye: e, box: q }) => { if (!q) return true; const x = e.x + p.x / e.zoom - q.x, y = -e.y - p.y / e.zoom - q.y; return x >= 0 && x <= q.w && y >= 0 && y <= q.h; });
      if (over && vm.clickBubble(over.sprite)) return;
      const s = vm.spriteUnderPointer();
      if (s?.kind === "sprite" && hooks.can("dragSprite")) hold(s, t); else if (s) vm.clickSprite(s);
      return;
    }
    if (drag || grips.size) { // a second finger: from now on the two of them move the view
      if (type !== "touch" || (drag?.type ?? gripType) !== "touch" || grips.size > 1 || !hooks.can("moveEye")) return;
      if (drag) { grips.set(drag.pointer, drag.last); gripType = "touch"; if (drag.moved) { bring(drag, inside(drag.last)); hooks.carried(null); hooks.moved(); } drag = null; }
      panning = true;
    }
    hover = inside(at);
    hooks.looked();
    const p = world(hover), s = grips.size || (mouse && button === 1) ? null : vm.spriteAt(p.x, p.y, hooks.present);
    if (s && hooks.can("dragSprite")) hold(s, t);
    else if (hooks.can("moveEye")) { grips.set(id, at); gripType = type; }
  }
  function move({ id, at }: Touch): void {
    if (hooks.can("playPointer")) { if (playing === null || playing === id) tellGame(at); }
    else if (drag ? drag.pointer === id : !grips.size || grips.has(id)) { hover = inside(at); hooks.looked(); }
    if (drag?.pointer === id) {
      drag.last = at;
      if (!drag.moved && !far(at, drag.from)) return;
      drag.moved = true;
      bring(drag, at.on); // also past the edge: only let go there does it stay on the stage
      hooks.carried(drag.sprite);
      return;
    }
    const last = grips.get(id);
    if (!last || (!panning && !far(at, last))) return;
    panning = true;
    const before = grasp();
    grips.set(id, at);
    moveEye(before, grasp());
  }
  /** `cut`: it was taken away, not let go. */
  function release({ id, overBox }: Touch, cut: boolean): void {
    const played = playing === id;
    if (played) { playing = null; hooks.vm().mouseUp(); }
    if (grips.delete(id)) { panning &&= grips.size > 0; return; }
    if (drag?.pointer !== id) return;
    const held = drag, { sprite, moved, start, last } = held;
    drag = null;
    if (moved) {
      hooks.carried(null);
      if (overBox && !sprite.clone && !cut) { hooks.vm().place(sprite, start.x, start.y); hooks.boxed(sprite, last.page); } else bring(held, inside(last)); // a clone has no place in the box
      hooks.moved();
    }
    if (cut) return;
    if (played && !moved) hooks.vm().clickSprite(sprite); else hooks.picked(sprite);
  }
  function touch(t: Touch): void {
    mouse = t.type === "mouse" && t.what !== "leave" ? inside(t.at) : null;
    switch (t.what) {
      case "down": down(t); return;
      case "move": move(t); return;
      case "up": case "cancel": release(t, t.what === "cancel"); return;
      case "leave": if (hover) { hover = null; hooks.looked(); } return;
      case "click": { // the other buttons of the mouse, in the game
        tellGame(t.at);
        const vm = hooks.vm(), s = vm.spriteUnderPointer();
        if (s) vm.clickSprite(s, t.button === 1 ? "middle" : "right");
      }
    }
  }
  /** The middle stays where it is. */
  function zoom(by: 1 | -1): void {
    const eye = editorEye(), n = screensOf(eye) + by;
    if (n < 1 || n > MOST_SCREENS) return;
    eyes.set(hooks.scene(), { ...eye, zoom: 1 / n });
    hooks.looked();
  }
  function find(s: VmSprite): void {
    const { x, y } = hooks.vm().inScene(s);
    eyes.set(hooks.scene(), { x, y, zoom: editorEye().zoom });
    found = { sprite: s, since: performance.now() };
    for (let i = 0; i <= BLINKS; i++) setTimeout(hooks.looked, i * BLINK + 5);
  }

  return { draw, drawOn, field: () => field, room, touch, find, zoom, eye: editorEye, follow: () => { eyes.delete(hooks.scene()); hooks.looked(); }, following: () => !eyes.has(hooks.scene()), where: () => (hover ? world(hover) : null) };
}
