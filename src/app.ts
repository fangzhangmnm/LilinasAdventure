// Wires everything together. While a project is open the VM owns poses and variable values, the project owns
// scripts, names and costumes; snapshot() puts the two together for saving.
// created 2026-12-25 by Claude Code
import { KNOWN_BLOCKS, menus } from "./block-defs.ts";
import * as Blockly from "blockly/core";
import { answer, ask, bar, choose, el, toast } from "./dialogs.ts";
import { createEditor } from "./editor.ts";
import { type CostumeMask, makeMask } from "./geometry.ts";
import { type Project, isNewerMinor, parseProject, walkBlocks, writeProject } from "./project.ts";
import { initPwaShell } from "./pwa-shell.ts";
import { createStage } from "./stage.ts";
import { newProject } from "./starter.ts";
import { fileName, onOtherTab, pickFile, readSlot, saveFile, writeSlot } from "./storage.ts";
import { T } from "./strings.ts";
import { APP_VERSION } from "./version.ts";
import { TICKS_PER_SECOND, Vm, show } from "./vm.ts";

const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;

let project: Project;
let vm: Vm;
let images = new Map<string, HTMLImageElement>();
let openSprite = "";
/** Why autosave is off right now, if it is. */
let paused: "bad-save" | "other-tab" | null = null;
let saveTimer = 0;
let repaint = true;

// ---- project <-> screen --------------------------------------------------------------------------------

async function loadArt(p: Project): Promise<{ images: Map<string, HTMLImageElement>; masks: Map<string, CostumeMask> }> {
  const pics = new Map<string, HTMLImageElement>(), masks = new Map<string, CostumeMask>();
  for (const c of p.costumes) {
    const img = new Image();
    img.src = c.png;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const g = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, w, h).data;
    const opaque = new Uint8Array(w * h);
    for (let i = 0; i < opaque.length; i++) opaque[i] = px[i * 4 + 3]! >= 128 ? 1 : 0;
    pics.set(c.id, img);
    masks.set(c.id, makeMask(w, h, opaque, c.faces));
  }
  return { images: pics, masks };
}

async function present(p: Project): Promise<void> {
  const art = await loadArt(p); // may throw: nothing on screen has changed yet
  const next = new Vm(p.sprites, p.variables, art.masks);
  project = p; vm = next; images = art.images;
  openSprite = p.sprites[0]!.id;
  buildCards();
  openScripts(openSprite);
  repaint = true;
}

function snapshot(): Project {
  return {
    ...project,
    sprites: project.sprites.map((s) => {
      const { x, y, direction, rotationStyle, size, visible, costumeId } = vm.sprite(s.id);
      return { ...s, x, y, direction, rotationStyle, size, visible, costumeId };
    }),
    variables: [...vm.variables.values()].map((v) => ({ ...v })),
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
}

// ---- parts -----------------------------------------------------------------------------------------------

const usesVariable = (spriteId: string, id: string): boolean => {
  const s = project.sprites.find((q) => q.id === spriteId)!;
  for (const b of walkBlocks(s.scripts.blocks)) if ((b.fields?.VAR as { id?: string } | undefined)?.id === id) return true;
  return false;
};

menus.sprites = () => project.sprites.map((s) => [s.name, s.id]);
menus.costumes = () => {
  const own = project.sprites.find((s) => s.id === openSprite)?.costumeIds ?? [];
  const rank = (id: string) => (own.includes(id) ? own.indexOf(id) : own.length);
  return [...project.costumes].sort((a, b) => rank(a.id) - rank(b.id)).map((c) => [c.name, c.id]);
};

Blockly.dialog.setAlert((message, done) => void choose("", message, [{ label: T.ok, value: 1, kind: "main" }]).then(() => done?.()));
Blockly.dialog.setConfirm((message, done) => void choose<boolean>("", message, [{ label: T.cancel, value: false }, { label: T.ok, value: true, kind: "main" }]).then((v) => done(v === true)));
Blockly.dialog.setPrompt((message, initial, done) => void ask(message, initial).then(done));

project = newProject(); // menus need something to look at while Blockly starts
const editor = createEditor($("blockly"), {
  scripts(scripts) {
    const s = project.sprites.find((q) => q.id === openSprite)!;
    s.scripts = scripts;
    vm.setScripts(openSprite, scripts.blocks);
    showHint();
    changed();
  },
  variables(list) {
    const names = new Map(list.map((v) => [v.id, v.name]));
    for (const v of vm.variables.values()) {
      if (names.has(v.id)) continue;
      const user = project.sprites.find((s) => s.id !== openSprite && usesVariable(s.id, v.id));
      if (user) { toast(T.variableKept(v.name, user.name)); return false; }
    }
    for (const id of [...vm.variables.keys()]) if (!names.has(id)) vm.variables.delete(id);
    for (const [id, name] of names) {
      const v = vm.variables.get(id);
      if (v) v.name = name; else vm.variables.set(id, { id, name, value: 0, shown: true });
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
  const s = project.sprites.find((q) => q.id === spriteId)!;
  editor.open(spriteId, s.scripts, [...vm.variables.values()].map((v) => ({ id: v.id, name: v.name })));
  for (const c of $("sprites").children) c.classList.toggle("on", (c as HTMLElement).dataset.id === spriteId);
  showHint();
}
function showHint(): void {
  const s = project.sprites.find((q) => q.id === openSprite)!;
  $("hint").textContent = s.scripts.blocks.length ? "" : T.hint;
}

const cards = new Map<string, { img: HTMLImageElement; pos: HTMLElement; costume: string; text: string }>();
function buildCards(): void {
  cards.clear();
  $("sprites").replaceChildren(...project.sprites.map((s) => {
    const card = el("button", "card"), img = el("img"), pos = el("small");
    card.dataset.id = s.id;
    img.alt = "";
    card.append(img, el("span", "", s.name), pos);
    card.addEventListener("click", () => { if (s.id !== openSprite && !editor.busy()) openScripts(s.id); });
    cards.set(s.id, { img, pos, costume: "", text: "" });
    return card;
  }));
}
function paintCards(): void {
  for (const s of vm.sprites) {
    const c = cards.get(s.id)!;
    if (c.costume !== s.costumeId) { c.costume = s.costumeId; c.img.src = images.get(s.costumeId)!.src; }
    const text = T.pos(String(Math.round(s.x)), String(Math.round(s.y)));
    if (c.text !== text) { c.text = text; c.pos.textContent = text; }
  }
}

const stage = createStage($<HTMLCanvasElement>("stage"), {
  vm: () => vm,
  image: (id) => images.get(id)!,
  draggable: () => !document.body.classList.contains("play"),
  moved: (_id, done) => { repaint = true; if (done) changed(); },
});

// ---- time ------------------------------------------------------------------------------------------------

const STEP = 1000 / TICKS_PER_SECOND;
let last = 0, owed = 0, unsaved = false;
function frame(now: number): void {
  requestAnimationFrame(frame);
  owed += Math.min(100, now - last);
  last = now;
  let ran = false;
  while (owed >= STEP - 2) { ran = vm.tick() || ran; owed -= STEP; }
  if (ran || repaint) {
    repaint = false;
    stage.draw();
    paintCards();
    editor.setRunning(vm.runningTops(openSprite));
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
$("flag").addEventListener("click", () => { vm.greenFlag(); repaint = true; });
$("stop").addEventListener("click", () => { vm.stopAll(); repaint = true; });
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
