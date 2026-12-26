// Wires everything together. While a project is open the VM owns poses and variable values, the project owns
// scripts, names and costumes; snapshot() puts the two together for saving.
// created 2026-12-25 by Claude Code
import { KNOWN_BLOCKS, menus } from "./block-defs.ts";
import * as Blockly from "blockly/core";
import { answer, ask, askWith, bar, choose, el, toast } from "./dialogs.ts";
import { createEditor } from "./editor.ts";
import { type CostumeMask, isBlank } from "./geometry.ts";
import { type Picture, fromFile, load, turnedRound } from "./pictures.ts";
import { type BlockState, type Costume, type FramesPerSecond, type Project, type SpriteState, isNewerMinor, parseProject, sameName, walkBlocks, writeProject } from "./project.ts";
import { initPwaShell } from "./pwa-shell.ts";
import { addSpriteSheet, icon, spriteSheet } from "./sprite-sheet.ts";
import { createStage } from "./stage.ts";
import { STARTER_ART } from "./starter-art.ts";
import { STARTER_COSTUMES, blankCostume, freshSprite, newProject } from "./starter.ts";
import { fileName, onOtherTab, pickFile, readSlot, saveFile, writeSlot } from "./storage.ts";
import { T } from "./strings.ts";
import { APP_VERSION } from "./version.ts";
import { Vm, show } from "./vm.ts";

const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;

let project: Project;
let vm: Vm;
let images = new Map<string, HTMLImageElement>();
let masks = new Map<string, CostumeMask>(); // the VM reads this same map
let openSprite = "";
/** Why autosave is off right now, if it is. */
let paused: "bad-save" | "other-tab" | null = null;
let saveTimer = 0;
let repaint = true;

// ---- project <-> screen --------------------------------------------------------------------------------

async function loadArt(p: Project): Promise<Map<string, Picture>> {
  const art = new Map<string, Picture>();
  for (const c of p.costumes) art.set(c.id, await load(c));
  return art;
}

async function present(p: Project): Promise<void> {
  const art = await loadArt(p); // may throw: nothing on screen has changed yet
  const nextMasks = new Map([...art].map(([id, a]) => [id, a.mask]));
  const next = new Vm(p, nextMasks);
  project = p; vm = next; masks = nextMasks;
  images = new Map([...art].map(([id, a]) => [id, a.image]));
  openSprite = p.sprites[0]!.id;
  $("fps").textContent = T.fps(p.framesPerSecond);
  unstick();
  buildCards();
  openScripts(openSprite);
  repaint = true;
}

/** Projects from before 0.2.0 carry the old pictures, which look left. The person decides; nothing changes by itself. */
async function offerNewArt(p: Project): Promise<void> {
  if (!p.formatVersion.startsWith("1.0.")) return;
  const a = await choose(T.oldArtTitle, T.oldArtBody, [{ label: T.oldArtKeep, value: "keep" }, { label: T.oldArtSwap, value: "swap", kind: "main" }]);
  if (a !== "swap") return;
  await present({ ...snapshot(), costumes: project.costumes.map((c) => ({ ...(STARTER_COSTUMES.get(c.id) ?? c) })) });
  changed();
}

function snapshot(): Project {
  // names that no block uses any more are not written, as in Scratch; one is always left to choose
  const ids = new Set(project.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)].map((b) => b.fields?.MESSAGE)));
  const used = project.messages.filter((m) => ids.has(m.id));
  return {
    ...project,
    messages: used.length ? used : project.messages.slice(0, 1),
    sprites: project.sprites.map((s) => {
      const { x, y, direction, rotationStyle, size, visible, costumeId } = vm.sprite(s.id);
      return { ...s, x, y, direction, rotationStyle, size, visible, costumeId };
    }),
    ...vm.state(),
  };
}
const hasBlocks = (): boolean => project.sprites.some((s) => s.scripts.blocks.length > 0);

// ---- saving ----------------------------------------------------------------------------------------------

function saveNow(): void {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (paused) return;
  if (writeSlot(writeProject(snapshot()))) document.getElementById("bar-autosave")?.remove();
  else if (!document.getElementById("bar-autosave")) bar("autosave", T.autosaveFailed, [{ label: T.saveFirst, run: () => void saveToFile(), keep: true }]);
}
function changed(): void { if (!saveTimer) saveTimer = window.setTimeout(saveNow, 500); }
function flush(): void { if (saveTimer || vm.running) saveNow(); }

async function saveToFile(): Promise<boolean> {
  const name = fileName();
  const r = await saveFile(name, writeProject(snapshot()));
  if (r === "saved") toast(T.saved(name));
  if (r === "failed") toast(T.saveFileFailed);
  return r === "saved";
}
/** Before the project on screen is swapped for another one. */
async function mayReplace(title: string): Promise<boolean> {
  if (!hasBlocks()) return true;
  const a = await choose<"file" | "go">(title, T.replaceBody, [
    { label: T.saveFirst, value: "file" }, { label: T.replaceNow, value: "go", kind: "danger" },
  ]);
  return a === "file" ? saveToFile() : a === "go";
}
async function openText(text: string): Promise<Project | null> {
  try {
    const p = parseProject(text, KNOWN_BLOCKS);
    await loadArt(p);
    return p;
  } catch (e) {
    await choose(T.openFailed, (e as Error).message, [{ label: T.ok, value: 1, kind: "main" }]);
    return null;
  }
}
/** A project the person chose replaces whatever autosave was waiting on. */
async function take(p: Project): Promise<void> {
  await present(p);
  if (isNewerMinor(p.formatVersion)) toast(T.newerMinor);
  changed();
  await offerNewArt(p);
}

// ---- parts -----------------------------------------------------------------------------------------------

const current = (): SpriteState => project.sprites.find((s) => s.id === openSprite)!;
const variableId = (b: BlockState): string | undefined => (b.fields?.VAR as { id?: string } | undefined)?.id;
/** The first sprite with a block like this. Things that blocks still point at are not deleted. */
const userOf = (match: (b: BlockState) => boolean, except = ""): SpriteState | undefined => project.sprites.find((s) => {
  if (s.id !== except) for (const b of walkBlocks(s.scripts.blocks)) if (match(b)) return true;
  return false;
});
/** Two variables that one sprite can see cannot have the same name. */
const nameTaken = (name: string, spriteId: string | null, except = ""): boolean =>
  [...vm.variables.values()].some((v) => v.id !== except && v.name === name && (spriteId === null || v.spriteId === null || v.spriteId === spriteId));
/** Whose the next new variable is; and whose the deleted ones were, in case a deletion is undone. */
let nextOwner: string | null = null;
const owners = new Map<string, string | null>();
/** Blocks pasted from another sprite that use that sprite's own variable: this sprite gets one of its own instead. */
const pasted = new Map<string, string>();

menus.sprites = () => project.sprites.map((s) => [s.name, s.id]);
menus.costumes = () => {
  const own = project.sprites.find((s) => s.id === openSprite)?.costumeIds ?? [];
  const rank = (id: string) => (own.includes(id) ? own.indexOf(id) : own.length);
  return [...project.costumes].sort((a, b) => rank(a.id) - rank(b.id)).map((c) => [c.name, c.id]);
};

menus.messages = () => project.messages.map((m) => [m.name, m.id]);
menus.newMessage = async () => {
  const name = (await ask(T.messageTitle, ""))?.trim();
  if (!name) return null;
  const there = project.messages.find((m) => sameName(m.name, name));
  if (there) return there.id;
  const id = crypto.randomUUID();
  project.messages.push({ id, name }); // the VM reads this same list
  return id;
};

Blockly.dialog.setAlert((message, done) => void choose("", message, [{ label: T.ok, value: 1, kind: "main" }]).then(() => done?.()));
Blockly.dialog.setConfirm((message, done) => void choose<boolean>("", message, [{ label: T.cancel, value: false }, { label: T.ok, value: true, kind: "main" }]).then((v) => done(v === true)));
Blockly.dialog.setPrompt((message, initial, done) => void ask(message, initial).then(done));

project = newProject(); // menus need something to look at while Blockly starts
const editor = createEditor($("blockly"), {
  scripts(scripts) {
    const repoint = pasted.size > 0;
    if (repoint) for (const b of walkBlocks(scripts.blocks)) { const id = pasted.get(variableId(b) ?? ""); if (id) b.fields!.VAR = { id }; }
    pasted.clear();
    current().scripts = scripts;
    vm.setScripts(openSprite, scripts.blocks);
    if (repoint) setTimeout(() => openScripts(openSprite));
    showHint();
    changed();
  },
  async newVariable() {
    const a = await askWith<string | null>(T.variableTitle, "", [{ label: T.variableShared, value: null }, { label: T.variableOwn(current().name), value: openSprite }]);
    const name = a?.text.trim();
    if (!a || !name) return null;
    if (nameTaken(name, a.value)) { toast(T.variableTaken(name)); return null; }
    nextOwner = a.value;
    return name;
  },
  variables(list) {
    const names = new Map(list.map((v) => [v.id, v.name]));
    const seen = [...vm.variables.values()].filter((v) => v.spriteId === null || v.spriteId === openSprite);
    for (const v of seen) {
      const name = names.get(v.id);
      if (name !== undefined && name !== v.name && nameTaken(name, v.spriteId, v.id)) { toast(T.variableTaken(name)); return false; }
      const user = name === undefined ? userOf((b) => variableId(b) === v.id, openSprite) : undefined;
      if (user) { toast(T.variableKept(v.name, user.name)); return false; }
    }
    for (const v of seen) if (!names.has(v.id)) { owners.set(v.id, v.spriteId); vm.variables.delete(v.id); }
    for (const [id, name] of names) {
      const v = vm.variables.get(id);
      if (v && seen.includes(v)) v.name = name;
      else if (v) {
        if (pasted.has(id)) continue;
        pasted.set(id, crypto.randomUUID());
        vm.setVariable({ id: pasted.get(id)!, name, value: 0, shown: true, spriteId: openSprite });
      } else {
        vm.setVariable({ id, name, value: 0, shown: true, spriteId: owners.has(id) ? owners.get(id)! : nextOwner });
        nextOwner = null;
      }
    }
    repaint = true;
    changed();
    return true;
  },
  tapStack: (top) => { vm.toggleStack(openSprite, top); repaint = true; },
  tapPalette: (block) => { vm.runLoose(openSprite, block); },
  tapReporter: (block, at) => answer(show(vm.report(openSprite, block)), at),
});

function openScripts(spriteId: string): void {
  openSprite = spriteId;
  const seen = [...vm.variables.values()].filter((v) => v.spriteId === null || v.spriteId === spriteId);
  editor.open(spriteId, current().scripts, seen.map((v) => ({ id: v.id, name: v.name })));
  for (const c of $("sprites").children) c.classList.toggle("on", (c as HTMLElement).dataset.id === spriteId);
  showHint();
}
function showHint(): void {
  $("hint").textContent = current().scripts.blocks.length ? "" : T.hint;
}

const cards = new Map<string, { img: HTMLImageElement; pos: HTMLElement; costume: string; text: string }>();
function buildCards(): void {
  cards.clear();
  const add = el("button", "card add", `＋ ${T.addSprite}`);
  add.addEventListener("click", () => addSpriteSheet(STARTER_ART, { builtIn: (i) => void addBuiltIn(i), blank: () => void addSprite(T.blankSprite, [blankCostume(T.blankCostume)]), pictures: (files) => void addFromPictures(files) }));
  $("sprites").replaceChildren(add, ...project.sprites.map((s) => {
    const card = el("button", `card${s.id === openSprite ? " on" : ""}`), img = el("img"), pos = el("small");
    card.dataset.id = s.id;
    img.alt = "";
    card.append(img, el("span", "", s.name), pos, icon("pencil"));
    // the first tap opens its scripts, a tap on the open one opens its sheet
    card.addEventListener("click", () => { if (editor.busy()) return; if (s.id === openSprite) editSprite(s); else openScripts(s.id); });
    cards.set(s.id, { img, pos, costume: "", text: "" });
    return card;
  }));
  repaint = true;
}
function paintCards(): void {
  for (const s of vm.sprites) {
    if (s.clone) continue;
    const c = cards.get(s.id)!;
    if (c.costume !== s.costumeId) { c.costume = s.costumeId; c.img.src = images.get(s.costumeId)!.src; c.img.className = isBlank(vm.mask(s)) ? "blank" : ""; }
    const text = T.pos(String(Math.round(s.x)), String(Math.round(s.y)));
    if (c.text !== text) { c.text = text; c.pos.textContent = text; }
  }
}

// ---- sprites and costumes ----------------------------------------------------------------------------------

async function setPicture(c: Costume): Promise<void> {
  const a = await load(c);
  images.set(c.id, a.image);
  masks.set(c.id, a.mask);
}
async function addSprite(name: string, costumes: Costume[]): Promise<void> {
  for (const c of costumes) { await setPicture(c); project.costumes.push(c); }
  let unique = name;
  for (let i = 2; project.sprites.some((s) => s.name === unique); i++) unique = `${name} ${i}`;
  const s = freshSprite(unique, costumes.map((c) => c.id), { x: Math.round(vm.camera.x), y: Math.round(vm.camera.y) });
  project.sprites.push(s);
  vm.addSprite(s);
  buildCards();
  openScripts(s.id);
  cards.get(s.id)!.img.closest(".card")!.scrollIntoView({ block: "nearest" });
  changed();
}
async function addBuiltIn(i: number): Promise<void> {
  const a = STARTER_ART[i]!;
  await addSprite(a.name, a.costumes.map((c) => ({ ...c, id: crypto.randomUUID() })));
}
/** The pictures that can be read; the others are named. */
async function readPictures(files: File[]): Promise<Costume[]> {
  const out: Costume[] = [];
  for (const f of files) {
    try {
      const { costume, shrunk } = await fromFile(f);
      out.push(costume);
      if (shrunk) { const a = await load(costume); toast(T.pictureShrunk(f.name, a.mask.w, a.mask.h)); }
    } catch { toast(T.pictureFailed(f.name)); }
  }
  return out;
}
async function addFromPictures(files: File[]): Promise<void> { for (const c of await readPictures(files)) await addSprite(c.name, [c]); }

function dropCostume(id: string): void {
  project.costumes = project.costumes.filter((c) => c.id !== id);
  images.delete(id);
  masks.delete(id);
}
function editSprite(s: SpriteState): void {
  const costume = (id: string): Costume => project.costumes.find((c) => c.id === id)!;
  const redraw = (): void => { buildCards(); changed(); };
  spriteSheet({
    name: s.name,
    rename: (name) => { s.name = name; buildCards(); openScripts(openSprite); changed(); }, // menus on the blocks show the name
    costumes: () => s.costumeIds.map((id) => {
      const c = costume(id), m = masks.get(id)!;
      return { costume: c, current: vm.sprite(s.id).costumeId === id, blank: isBlank(m), width: m.w * c.unitsPerPixel, height: m.h * c.unitsPerPixel };
    }),
    use: (id) => { vm.sprite(s.id).costumeId = id; redraw(); },
    turnRound: async (id) => { const c = costume(id); c.png = await turnedRound(c.png); await setPicture(c); redraw(); },
    setUnits: async (id, units) => { const c = costume(id); c.unitsPerPixel = units; await setPicture(c); redraw(); },
    removeCostume(id) {
      const user = userOf((b) => b.fields?.COSTUME === id);
      if (user) { toast(T.costumeKept(costume(id).name, user.name)); return; }
      if (s.costumeIds.length === 1) { toast(T.lastCostume); return; }
      s.costumeIds.splice(s.costumeIds.indexOf(id), 1); // the VM and the clones hold this same list
      for (const q of vm.sprites) if (q.costumeId === id) q.costumeId = s.costumeIds[0]!;
      dropCostume(id);
      redraw();
    },
    addCostumes: async (files) => {
      for (const c of await readPictures(files)) { await setPicture(c); project.costumes.push(c); s.costumeIds.push(c.id); vm.sprite(s.id).costumeId = c.id; } // the new one is put on, as in Scratch
      redraw();
    },
    async removeSprite() {
      const user = userOf((b) => b.fields?.TARGET === s.id, s.id);
      if (user) { toast(T.spriteKept(s.name, user.name)); return false; }
      if (project.sprites.length === 1) { toast(T.lastSprite); return false; }
      const sure = await choose(T.deleteSpriteTitle(s.name), T.deleteSpriteBody, [{ label: T.cancel, value: false }, { label: T.deleteSprite, value: true, kind: "danger" }]);
      if (!sure) return false;
      vm.removeSprite(s.id);
      project.sprites.splice(project.sprites.indexOf(s), 1);
      for (const id of s.costumeIds) dropCostume(id);
      openSprite = project.sprites[0]!.id;
      buildCards();
      openScripts(openSprite);
      changed();
      return true;
    },
  });
}

const stage = createStage($<HTMLCanvasElement>("stage"), {
  vm: () => vm,
  image: (id) => images.get(id)!,
  draggable: () => !document.body.classList.contains("play"),
  label: (v) => (v.spriteId === null ? v.name : T.variableLabel(project.sprites.find((s) => s.id === v.spriteId)!.name, v.name)),
  moved: (done) => { repaint = true; if (done) changed(); },
});

// ---- time ------------------------------------------------------------------------------------------------

let last = 0, owed = 0, unsaved = false;
/** Clones have no limit; a frame that takes this long (ms) stops the clock and asks instead of freezing the page. */
const PATIENCE = 1000;
let patience = PATIENCE, stuck = false;
function unstick(more = PATIENCE): void { stuck = false; patience = more; document.getElementById("bar-slow")?.remove(); }
function frame(now: number): void {
  requestAnimationFrame(frame);
  const step = 1000 / vm.framesPerSecond, began = performance.now();
  owed += Math.min(100, now - last);
  last = now;
  let ran = false;
  if (stuck) owed = 0;
  while (owed >= step - 2) { ran = vm.tick() || ran; owed -= step; if (performance.now() - began > patience) owed = 0; }
  if (ran || repaint) {
    repaint = false;
    stage.draw();
    paintCards();
    editor.setRunning(vm.runningTops(openSprite));
  }
  const took = performance.now() - began;
  if (vm.running && !stuck && took > patience) {
    stuck = true;
    bar("slow", T.slow((took / 1000).toFixed(1), vm.sprites.length - project.sprites.length), [
      { label: T.slowStop, run: () => { vm.stopAll(); unstick(); repaint = true; } }, { label: T.slowGo, run: () => unstick(took * 3) },
    ]);
  }
  // scripts move things about; that is saved once they have come to rest
  unsaved ||= ran;
  if (unsaved && !vm.running) { unsaved = false; changed(); }
}

// ---- keys and buttons --------------------------------------------------------------------------------------

const ARROWS: Record<string, string> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "space" };
function keyName(e: KeyboardEvent): string | null {
  const named = ARROWS[e.key] ?? (e.code === "Space" ? "space" : undefined);
  if (named) return named;
  const k = e.key.toLowerCase();
  if (/^[a-z0-9]$/.test(k)) return k;
  return /^(?:Key([A-Z])|Digit(\d))$/.exec(e.code)?.slice(1).find(Boolean)?.toLowerCase() ?? null; // an input method swallowed the letter
}
const typing = (e: Event): boolean => !!document.querySelector("dialog[open]") || (e.target instanceof Element && !!e.target.closest("input, textarea, [contenteditable=true]"));
window.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Escape" && document.body.classList.contains("play")) { enlarge(false); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
  const key = keyName(e);
  if (!key) return;
  if (key === "space" && e.target instanceof HTMLButtonElement) return; // a focused button is pressed with the space bar
  if (ARROWS[e.key]) e.preventDefault();
  vm.keyDown(key);
}, { capture: true });
window.addEventListener("keyup", (e: KeyboardEvent) => { const key = keyName(e); if (key) vm.keyUp(key); }, { capture: true });
window.addEventListener("blur", () => vm.releaseKeys());
// after a click the space bar belongs to the game again
document.addEventListener("click", (e) => { if (e.detail > 0 && e.target instanceof Element) (e.target.closest("button") as HTMLButtonElement | null)?.blur(); });

for (const b of document.querySelectorAll<HTMLButtonElement>("#pad button")) {
  const key = b.dataset.key!;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("down"); vm.keyDown(key); });
  const up = (): void => { b.classList.remove("down"); vm.keyUp(key); };
  b.addEventListener("pointerup", up);
  b.addEventListener("pointercancel", up);
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}

function enlarge(on: boolean): void {
  document.body.classList.toggle("play", on);
  stage.resize();
}
$("flag").addEventListener("click", () => { unstick(); vm.greenFlag(); repaint = true; });
$("stop").addEventListener("click", () => { unstick(); vm.stopAll(); repaint = true; });
$("fps").addEventListener("click", () => void (async () => {
  const kind = (n: FramesPerSecond) => (project.framesPerSecond === n ? "main" as const : undefined);
  const n = await choose<FramesPerSecond>(T.fpsTitle, T.fpsBody, ([30, 60] as const).map((v) => ({ label: T.fps(v), value: v, ...(kind(v) ? { kind: kind(v)! } : {}) })));
  if (n === null || n === project.framesPerSecond) return;
  project.framesPerSecond = vm.framesPerSecond = n;
  $("fps").textContent = T.fps(n);
  changed();
})());
$("big").addEventListener("click", () => enlarge(!document.body.classList.contains("play")));
$("undo").addEventListener("click", () => editor.undo());
$("redo").addEventListener("click", () => editor.redo());
$("save").addEventListener("click", () => void saveToFile());
$("new").addEventListener("click", () => void (async () => { if (await mayReplace(T.newTitle)) await take(newProject()); })());
$("open").addEventListener("click", () => void (async () => {
  const file = await pickFile();
  const p = file && (await openText(await file.text()));
  if (p && (await mayReplace(T.openTitle))) await take(p);
})());

const pwa = initPwaShell({
  onUpdateAvailable: () => bar("update", T.updateReady, [{ label: T.reload, run: () => void pwa.reload() }]),
  onBeforeReload: flush,
});
$("version").textContent = APP_VERSION.split("-")[0]!;
$("about").addEventListener("click", () => void (async () => {
  const link = el("a", "", T.source);
  link.href = "https://github.com/fangzhangmnm/LilinasAdventure";
  link.target = "_blank"; link.rel = "noopener";
  const src = el("p");
  src.append(link);
  const a = await choose<"update" | "reset">(`Lilina's Adventure ${APP_VERSION}`, [el("p", "", T.aboutBody), el("p", "", T.credits), src], [
    { label: T.checkUpdate, value: "update" }, { label: T.resetShell, value: "reset" },
  ]);
  if (a === "reset") await pwa.forceReset();
  if (a === "update") {
    toast(T.checking);
    const r = await pwa.checkForUpdate();
    if (r === "found") bar("update", T.updateReady, [{ label: T.reload, run: () => void pwa.reload() }]);
    toast(r === "found" ? T.updateReady : r === "latest" ? T.latest : T.unavailable);
  }
})());

// ---- start -----------------------------------------------------------------------------------------------

async function start(): Promise<void> {
  const saved = readSlot();
  let first = project;
  if (saved !== null) {
    try { first = parseProject(saved, KNOWN_BLOCKS); await present(first); }
    catch (e) {
      paused = "bad-save";
      first = newProject();
      await present(first);
      bar("slot", `${T.badSave}（${(e as Error).message}）`, [
        { label: T.badSaveExport, run: () => void saveFile(fileName(), saved), keep: true },
        { label: T.badSaveDrop, run: () => { paused = null; saveNow(); } },
      ]);
    }
  } else await present(first);
  if (isNewerMinor(first.formatVersion)) toast(T.newerMinor);
  void offerNewArt(first);

  onOtherTab((text) => {
    paused = "other-tab";
    bar("slot", T.otherTab, [
      { label: T.otherTabTheirs, run: () => void (async () => { const p = await openText(text); if (p) { paused = null; await present(p); } })() },
      { label: T.otherTabMine, run: () => { paused = null; saveNow(); } },
    ]);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { vm.releaseKeys(); flush(); } });
  window.addEventListener("pagehide", flush);

  new ResizeObserver(() => editor.resize()).observe($("code"));
  new ResizeObserver(() => stage.resize()).observe($("stagebox"));
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) { toast(T.resetDone(APP_VERSION)); url.searchParams.delete("reset"); history.replaceState(null, "", url); }
  requestAnimationFrame((t) => { last = t; frame(t); });
}
void start();
