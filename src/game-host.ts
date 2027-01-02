// The game, on its side of game-talk.ts: the interpreter, the clock and the stage. It knows no page: what it plays, and what went wrong, it says.
// The same in the editor and in the player, so that it is the same game in both. created 2026-12-30 by Claude Code, out of runtime.ts
import type { AiCall, Asking } from "./ai-talk.ts";
import { type Port, answer, caller } from "./calls.ts";
import { type Pen, type Sheet, newSheet } from "./canvas.ts";
import { type Inputs, type News, type Now, type Orders, type Parts, type Read, type Showing, type StageTarget, received } from "./game-talk.ts";
import { type CostumeMask, type Size, STILL } from "./geometry.ts";
import type { Microbit } from "./microbit.ts";
import { Teller } from "./plot.ts";
import type { Variable } from "./project.ts";
import { type Stage, createStage } from "./stage.ts";
import { T } from "./strings.ts";
import { type Dots, pictured } from "./table-picture.ts";
import { type PictureValue, type Value, actions, actors, eachIn, glance, isPicture } from "./values.ts";
import { Vm, type VmSprite, type Voice } from "./vm.ts";
import { variableKind } from "./variable-cells.ts";

/** Clones have no limit, nor have rounds of a loop; a frame that takes this long (ms) stops the clock and asks, instead of going on as if nothing were. Without anybody to ask it is worked on until it is done, with a look at what the page says in between. */
const PATIENCE = 1000;
/** Pictures of a film on their way before new ones are left out: they are big, and whoever takes them may be busy. */
const MOST_PICTURES = 4;

interface Filming { big: Sheet; bigPen: Pen; small: Sheet; smallPen: Pen; long: number; cue: boolean; from: number | null; steps: number; away: number }

/** `next`: calls back with the time (ms) when the next picture can be shown. */
export function createHost(port: Port, next: (run: (now: number) => void) => void): void {
  const say = caller<News>(port);
  // of the project
  let vm!: Vm, stage!: Stage;
  const pictures = new Map<string, ImageBitmap>(), masks = new Map<string, CostumeMask>();
  /** The VM reads these same lists. */
  const lists = { messages: [] as Parts["messages"], costumes: [] as Parts["costumes"], sounds: [] as Parts["sounds"] };
  let names = new Map<string, Parts["sprites"][number]>();
  // of the page
  let canvas: Sheet, asks = false, room: [number, number] = [0, 1], showing: Showing;
  /** The clone that is looked at. By itself: another one can have its number once everything has stopped. */
  let looked: VmSprite | null = null;
  const said = new Set<string>();
  // the clock
  let last = 0, owed = 0, wanted = true, glowing = false, moved = false, patience = PATIENCE, stuck = false, resting = false, going = false;
  let film: Filming | null = null;
  let carried: VmSprite | null = null;
  let rows: Read[] = [];
  const teller = new Teller();

  // ---- sounds: the page plays them ----
  const voices = new Map<number, { done: boolean }>();
  let spoken = 0;
  function play(sound: string, tone: Parameters<Voice["set"]>[0], loop = false): Voice | null {
    if (!lists.sounds.find((s) => s.id === sound)?.plays) return null;
    const n = ++spoken, v = { done: false };
    voices.set(n, v);
    say.play(n, sound, tone, loop);
    return { get done() { return v.done; }, set: (t) => { if (!v.done) say.tune(n, t); }, stop: () => { if (v.done) return; v.done = true; voices.delete(n); say.hush(n); } };
  }

  // ---- big models: the page asks them ----
  const asking = new Map<number, { answer: Asking["answer"] }>();
  let questions = 0;
  function ask(call: AiCall): Asking {
    const n = ++questions, one: { answer: Asking["answer"] } = { answer: undefined };
    asking.set(n, one);
    say.ask(n, call);
    return { get answer() { return one.answer; }, stop: () => { if (asking.delete(n)) say.unask(n); } };
  }

  // ---- who is looked at ----
  const original = (id: string): VmSprite | undefined => vm.sprites.find((s) => s.id === id && !s.clone);
  /** A clone can belong to a different scene from its original. Its display number can be reused after stop. */
  const target = ({ actor, id, scene }: StageTarget): VmSprite | undefined =>
    vm.sprites.find((s) => s.actor === actor && s.id === id && s.onStage && s.parent?.id === scene);
  const one = (): VmSprite | undefined => (looked && vm.has(looked) ? looked : original(showing.open));
  /** On the stage of the editor: who is out of the box in front, whether that scene is played or not. Nothing of another scene, whose places are not in it. */
  const present = (s: VmSprite): boolean => (showing.scene === null ? vm.inPlay(s) : s.kind === "sprite" && s.onStage && s.parent!.id === showing.scene);

  actions.nameOf = (id) => vm.titleOf(id);
  actors.nameOf = (id) => (names.has(id) ? nameOf(id) : undefined);
  const nameOf = (id: string): string => { const s = names.get(id); return s?.kind === "app" ? T.app : s?.name ?? ""; };
  const newStage = (): Stage => {
    const s = createStage(canvas, {
      vm: () => vm,
      image: (id) => pictures.get(id)!,
      pixelated: (id) => masks.get(id)!.pixelated,
      label: (v) => (v.spriteId === null ? v.name : T.variableLabel(nameOf(v.spriteId), v.name)),
      nameOf: (id) => (names.get(id)?.kind === "sprite" ? nameOf(id) : ""),
      readouts: (of) => showing.readouts[of],
      can: (action) => showing.may[action],
      framed(before, after) {
        wanted = true;
        say.framed(showing.scene!, before, after);
        say.moved();
      },
      camera: () => vm.sprite(showing.scene!).camera!,
      present,
      marks() {
        if (showing.scene === null) return null;
        const { shapes } = showing, s = one();
        return { sprite: s && present(s) ? s : null, shapeColour: shapes && ((id) => shapes[id]!) };
      },
      picked: (s) => say.picked({ id: s.id, actor: s.actor, scene: s.parent!.id }, s.clone ? s.born! : null),
      carried: (s) => { carried = s; wanted = true; },
      placed: (s,before) => say.centred({ id:s.id, actor:s.actor, scene:s.parent!.id },before,{x:s.x,y:s.y}),
      moved: () => { wanted = true; say.moved(); },
      boxed: (s, at) => say.boxed(s.id, at, s.persistent ? {actor:s.actor,x:s.x,y:s.y} : undefined),
      looked: () => { wanted = true; },
    });
    s.room(...room);
    return s;
  };

  // ---- what is said after a frame ----
  const now = ({ id, onStage, x, y, direction, rotationStyle, size, visible, costumeId, volume, goesWith, camera }: VmSprite): Now => ({ id, onStage, x, y, direction, rotationStyle, size, visible, costumeId, volume, goesWith, ...(camera ? { camera: { ...camera } } : {}) });
  /** The pictures the page has already: those in the variables as it was told last. They are big and never change, so of these it is only told which one it is. */
  let sent = new Set<string>();
  const light = (v: PictureValue): PictureValue => ({ picture: v.picture, pixelated: v.pixelated, unitsPerPixel: v.unitsPerPixel, dots: null });
  function tell(ran: boolean): void {
    const there = new Set<string>();
    const once = (value: Value): Value => eachIn(value, (v) => {
      if (!isPicture(v)) return v;
      there.add(v.picture);
      return sent.has(v.picture) ? light(v) : v;
    });
    if (looked && !vm.has(looked)) looked = null;
    if (carried && !vm.has(carried)) stage.cancel();
    const own: VmSprite[] = [], cloneCounts = new Map<string, number>();
    for (const s of vm.sprites) {
      if (s.clone) cloneCounts.set(s.id, (cloneCounts.get(s.id) ?? 0) + 1);
      else own.push(s);
    }
    say.frame({
      running: vm.running,
      sprites: own.map(now), instances: vm.instances(once),
      variables: [...vm.variables.values()].map((v) => ({ id: v.id, value: once(vm.valueOf(v)), shown: v.shown })),
      messagesShown: vm.messagesShown,
      clones: vm.sprites.length - own.length, cloneCounts,
      tops: vm.runningTops(showing.open),
      own: looked && new Map([...looked.own].map(([id, v]) => [id, once(v)])),
      carried: carried && { ...now(carried), ...vm.inScene(carried), clone: carried.clone, persistent: carried.persistent },
      eye: showing.scene === null ? STILL : { ...vm.sprite(showing.scene).camera! },
      where: showing.scene === null ? null : stage.where(),
    }, { list: showing.reads.list, rows }, ran);
    rows = []; sent = there;
  }
  function read(): void {
    const { of, plots } = showing.reads, who = of.length || plots.length ? one() : undefined;
    if (!who) return;
    const drawn = teller.news(who, plots, (plot) => vm.plotIn(who, plot));
    if (of.length || drawn.length) rows.push({ drawn, values: of.map(([block, input]) => { const v = vm.readSocket(who, block, input); return v === null ? v : eachIn(v, (x) => (isPicture(x) ? light(x) : x)); }) }); // a picture is no number, and nobody looks at it there
  }

  let fieldSaid = "null";
  function tellField(): void { const at = stage.field(), said = JSON.stringify(at); if (said !== fieldSaid) { fieldSaid = said; say.field(at); } }

  // ---- the clock ----
  function frame(time: number): void {
    if (resting) { going = false; return; }
    next(frame);
    const step = 1000 / vm.framesPerSecond, began = performance.now();
    owed += Math.min(100, Math.max(0, time - last));
    last = time;
    let ran = false, stepped = false;
    if (stuck) owed = 0; else if (vm.isHalfway) owed = step; // first the rest of that frame, whatever the time is
    while (owed >= step - 2) { ran = vm.tick() || ran; owed -= step; if (vm.isHalfway || performance.now() - began > patience) owed = 0; stepped ||= !vm.isHalfway; }
    const lit = vm.messagesShown && vm.sentMessages().some((m) => m.lit), wentOut = glowing && !lit; // nothing may be running any more by then
    glowing = lit;
    const { moving } = vm, drawn = ran || wanted || wentOut || moving || moved; // moved: once more when it is over
    moved = moving;
    wanted = false;
    if (drawn) { stage.draw(); tellField(); }
    if (stepped) shoot(ran);
    if (drawn || rows.length) tell(ran);
    const took = performance.now() - began;
    if (asks && vm.running && !stuck && took > patience) { stuck = true; say.slow(took, vm.sprites.filter((s) => s.clone).length); }
  }
  function go(): void {
    if (going || resting || !vm) return;
    going = true;
    next((time) => { last = time; frame(time); });
  }
  const goOn = (more = PATIENCE): void => { stuck = false; vm.patience = patience = more; };

  // ---- a film of it ----
  /** After a step: scripts have put everything in its place, so the first picture is the game's own. Also when nothing moves: the film runs on. */
  function shoot(ran: boolean): void {
    if (!film) return;
    if (film.from === null) { if (!ran && !film.cue) return; film.from = performance.now(); }
    const { big, bigPen, small, smallPen } = film, turn = film.steps++ % (vm.framesPerSecond / 30) === 0; // 30 a second can be halved and thirded
    if (film.away >= MOST_PICTURES) return;
    film.away++;
    stage.drawOn(big, bigPen);
    const too = turn && performance.now() - film.from < film.long;
    if (too) stage.drawOn(small, smallPen);
    say.picture((big as OffscreenCanvas).transferToImageBitmap(), too ? smallPen.getImageData(0, 0, small.width, small.height).data.buffer as ArrayBuffer : null);
  }

  // ---- what the page says ----
  const known = (all: readonly Variable[]): Variable[] => all.map((v) => ({ ...v, ...(v.initial !== undefined ? {initial:received(v.initial)} : {}), value: received(v.value) }));
  function know(p: Parts): void {
    names = new Map(p.sprites.map((s) => [s.id, s]));
    for (const k of ["messages", "costumes", "sounds"] as const) (lists[k] as unknown[]).splice(0, Infinity, ...p[k]);
  }
  const wear = (s: VmSprite, id: string): void => vm.wear(s, id);
  /** The costumes as pictures by themselves, once somebody asked. */
  const asPictures = new WeakMap<ImageBitmap, PictureValue>();
  function pictureOf(id: string): PictureValue | null {
    const pic = pictures.get(id);
    if (!pic) return null;
    let it = asPictures.get(pic);
    if (!it) {
      const { w: width, h: height, pixelated, unitsPerPixel } = masks.get(id)!, { pen } = newSheet(width, height, { willReadFrequently: true });
      pen.imageSmoothingQuality = "high";
      pen.drawImage(pic, 0, 0, width, height); // of an SVG the bitmap is finer
      const dots: Dots = { width, height, data: pen.getImageData(0, 0, width, height).data as Dots["data"] };
      asPictures.set(pic, it = pictured(dots, pixelated, unitsPerPixel));
    }
    return it;
  }
  /** Whatever project is here. */
  let microbit: Microbit | null = null;
  const heard: Orders & Inputs = {
    begin(sheet, ask) { canvas = sheet; asks = ask; },
    turn(n) { say.heard(n); wanted = true; },
    use(project, p, images, shapes) {
      vm?.stopAll();
      know(p);
      for (const [to, from] of [[pictures, images], [masks, shapes]] as [Map<string, unknown>, Map<string, unknown>][]) { to.clear(); for (const [id, what] of from) to.set(id, what); }
      const instances = project.instances?.map(q => ({ ...q, own: Object.fromEntries(Object.entries(q.own).map(([id,v])=>[id,received(v)])) }));
      vm = new Vm({ ...project, instances, variables: known(p.variables), ...lists }, masks, Math.random, { play, rumble: say.rumble });
      vm.onTick = read;
      vm.ask = ask;
      vm.tellMicrobit = say.microbit; vm.microbit = microbit;
      vm.pictureOf = pictureOf; sent = new Set();
      vm.onDiagnostic = (d) => { const key = [d.who, d.where, d.why].join("\n"); if (!said.has(key)) { said.add(key); say.wrong(d); } };
      said.clear();
      looked = carried = null; rows = []; teller.forget();
      stage = newStage();
      vm.onSceneSwitch = stage.cancel;
      goOn();
      go();
    },
    show(to) {
      if (showing && (to.scene !== showing.scene || to.may.dragSprite !== showing.may.dragSprite || to.box !== showing.box)) stage.cancel();
      if (to.reads.list !== showing?.reads.list) { rows = []; teller.forget(); }
      if (to.open !== showing?.open || to.born !== showing.born) looked = to.born === null ? null : vm.sprites.find((s) => s.id === to.open && s.born === to.born) ?? null;
      showing = to;
    },
    parts(p) {
      vm.checkMessages(p.messages);
      know(p);
      const there = new Map(known(p.variables).map((v) => [v.id, v])), costumes = new Set(p.costumes.map((c) => c.id));
      for (const [id, v] of [...vm.variables]) {
        const to = there.get(id);
        if (!to) { vm.dropVariable(id); continue; }
        v.name = to.name;
        if (to.initial === undefined) delete v.initial; else v.initial = to.initial;
        if (to.holds) v.holds = to.holds; else delete v.holds;
      }
      for (const [id, v] of there) if (!vm.variables.has(id)) vm.setVariable(v);
      for (const s of vm.sprites) {
        const to = names.get(s.id);
        if (!to) continue;
        s.costumeIds = to.costumeIds; s.soundIds = to.soundIds;
        if (!costumes.has(s.costumeId)) wear(s, s.costumeIds[0]!); // what it wore is gone
      }
      for (const id of [...pictures.keys()]) if (!costumes.has(id)) { pictures.get(id)!.close(); pictures.delete(id); masks.delete(id); }
    },
    settings(to) { Object.assign(vm, to); },
    scripts: (id, blocks) => vm.setScripts(id, blocks),
    costume(id, picture, mask) { pictures.get(id)?.close(); pictures.set(id, picture); masks.set(id, mask); },
    shapes(id, to) { masks.set(id, { ...masks.get(id)!, shapes: to }); },
    instance(actor, state) {
      if (state) for (const [key,v] of Object.entries(state.own)) state.own[key] = received(v);
      vm.editInstance(actor, state);
    },
    addSprite: (s) => vm.addSprite(s),
    removeSprite(id) { if (id === showing.scene || id === carried?.id) stage.cancel(); const s = vm.sprite(id); if (s.kind === "scene") vm.goOff(id); vm.removeSprite(id); }, // with a scene go the clones that were made in it
    sort: (ids) => vm.sort(ids),
    moveTo: (id, scene) => vm.moveTo(id, scene),
    comeOn: (id) => vm.comeOn(id),
    goOff: (id) => vm.goOff(id),
    place: (id, x, y) => vm.place(vm.sprite(id), x, y),
    wear: (id, costume) => wear(vm.sprite(id), costume),
    setValue(id, given, born) {
      const v = vm.variables.get(id);
      if (!v) return;
      const s = variableKind(v) !== "own" ? undefined : born === null ? original(showing.open)
        : looked && looked.born === born && vm.has(looked) ? looked : undefined;
      vm.setValueIn(s, v, received(given));
    },
    pressPlot(plot, what, born) { const s = born === null ? original(showing.open) : looked?.born === born ? one() : undefined; if (s) vm.pressPlot(s, plot, what); },
    greenFlag(scene) { stage.cancel(); vm.greenFlag(scene); if (film) film.cue = true; },
    playInput() { vm.playInput(); },
    stopAll() { stage.cancel(); vm.redStop(); },
    toggleStack: (id, top) => vm.toggleStack(id, top),
    runLoose: (id, block) => vm.runLoose(id, block),
    forgetWrong: () => said.clear(),
    frameCamera(scene, change) {
      const c = original(scene)?.camera;
      if (!c) return;
      Object.assign(c, change);
      say.moved();
    },
    find(who) {
      const s = target(who);
      if (s && showing.may.moveEye && showing.scene === who.scene) stage.find(s);
    },
    centre(who) {
      const s = target(who);
      if (!s) return;
      const { x, y } = vm.cameraFor(s), before = { x: s.x, y: s.y };
      if (x !== before.x || y !== before.y) {
        vm.place(s, x, y);
        say.centred(who, before, { x, y });
        say.moved();
      }
    },
    putBack(who, at) {
      const s = target(who);
      if (!s) return;
      vm.place(s, at.x, at.y);
      say.moved();
    },
    zoom: (by) => stage.zoom(by),
    room(width, dpr) { room = [width, dpr]; stage?.room(width, dpr); },
    touch: (t) => stage.touch(t),
    keyDown: (key) => vm.keyDown(key),
    keyUp: (key) => vm.keyUp(key),
    releaseKeys() { vm.releaseKeys(); stage.cancel(); },
    drafted(n, text) { vm.draft(n, text); wanted = true; },
    replied: (n, text) => vm.reply(n, text),
    pads: (to) => vm.padIs(to),
    microbit(to) { microbit = to; vm?.microbitIs(to); },
    ended(n) { const v = voices.get(n); if (v) v.done = true; voices.delete(n); },
    answered(n, answer) { const q = asking.get(n); if (q) q.answer = answer; asking.delete(n); },
    rest(on) { resting = on; go(); },
    goOn,
    report(n, block) { const s = one(); say.reported(n, s ? vm.preview(s, block) : ""); },
    painted(n, id) { const s = looked?.id === id ? one() : original(id); say.painted(n, s?.painted ?? null); },
    film(size, small, long) {
      const sheet = (of: Size, how: CanvasRenderingContext2DSettings): { sheet: Sheet; pen: Pen } => newSheet(of.width, of.height, how);
      const a = sheet(size, { alpha: false }), b = sheet(small, { alpha: false, willReadFrequently: true });
      film = { big: a.sheet, bigPen: a.pen, small: b.sheet, smallPen: b.pen, long, cue: false, from: null, steps: 0, away: 0 };
    },
    taken() { if (film) film.away--; },
    filmEnd() { film = null; },
  };
  answer(port, heard);
}
