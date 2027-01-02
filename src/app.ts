// Wires everything together. While a project is open the game, in its own thread (runtime.ts), owns poses and variable values, and the project here is kept as it
// says; scripts, names, costumes and sounds are this side's own, and the game is told of them.
// created 2026-12-25 by Claude Code
import "./chosen-language.ts";
import { aiKeys, keysChanged } from "./ai-blocks.ts";
import { createKeys } from "./ai-keys.ts";
import { createWire } from "./ai-wire.ts";
import { usesMicrobit, usesMicrophone } from "./microbit.ts";
import { createMicrobitWindow } from "./microbit-sheet.ts";
import { createNet } from "./net.ts";
import { askKey } from "./net-sheet.ts";
import { createAnnouncer, inSight } from "./announcer.ts";
import { fromAudioFile, listenIn, play } from "./audio.ts";
import { KNOWN_BLOCKS, menus } from "./block-defs.ts";
import { CONSTANT, boards } from "./board-blocks.ts";
import { variableKind } from "./variable-cells.ts";
import * as Blockly from "blockly/core";
import { createTabStrip, openPopupMenu } from "@internal/workbench-elements";
import { within } from "./carry.ts";
import { categoryColour, collisionSheet } from "./collision-sheet.ts";
import { createDiagnostics } from "./diagnostics.ts";
import { ANIMALS } from "./dummy-looks.ts";
import { ask, bar, choose, el, sheet, toast } from "./dialogs.ts";
import { createEditor } from "./editor.ts";
import { type Page, type StageView, can, editorState, setPage, setScene, setScriptsSize, setStageSize, setStageView } from "./editor-state.ts";
import type { Now, Showing, StageTarget } from "./game-talk.ts";
import { createFullScreen, homeScreenHelps } from "./full-screen.ts";
import { type CollisionShape, type Point, type Size, isBlank, mirroredShapes, orientation, pixelSize, shapesFor } from "./geometry.ts";
import { loopSheet } from "./loop-sheet.ts";
import { askPictures, askSize } from "./picture-sheet.ts";
import { type Chosen, close as closePicture, aboutImage, costumeOf, imageOf, instead, open as openPicture, turnedRound } from "./pictures.ts";
import { learnDeclarations } from "./procedure-blocks.ts";
import { checkWires, syncDeclarations } from "./procedure-links.ts";
import { BOARD, type BlockState, CONSTANT_BOARD, type Costume, type FramesPerSecond, birthParams, IMPORT_BOARD, NAME_BLOCK, NOTHING, type Instance, type Project, type Sound, type SpriteState, type Variable, cellsOf, importsOf, isBoard, isNewerMinor, isSpawn, parseProject, sameName, nameOf, addInOrder, reorder, numberOf, numbersIn, hasLetter, variableOf, walkBlocks, writeProject } from "./project.ts";
import { initPwaShell } from "./pwa-shell.ts";
import { openExport, saveBeforeUpdate } from "./export-window.ts";
import { chooseGame, switchGame } from "./choose-game.ts";
import { games as originalGames } from "./draft.ts";
import { isSingleFile, keepOwnFiles, ownFile } from "./own-files.ts";
import { toGif } from "./gif.ts";
import { type Reel, createReel } from "./reel.ts";
import { type Film, type Recording, filmKind, filmSize, gifSize, record } from "./record.ts";
import { showPicture } from "./crisp-page.ts";
import { PLAIN, nextColour } from "./scene-colours.ts";
import { createCardDrag } from "./sprite-drag.ts";
import { type SpritePage, addSpriteSheet, icon, spritePage } from "./sprite-page.ts";
import { type Game, type Round, createRuntime, isTyping, load, loadSound, readCostume } from "./runtime.ts";
import { letSplitMove, placeSplit } from "./split.ts";
import { type StageSettings, projectSettings } from "./project-page.ts";
import { createSafety } from "./safety-sheet.ts";
import { openSettings } from "./settings-sheet.ts";
import { STARTER_ART } from "./starter-art.ts";
import { STARTER_SOUNDS } from "./starter-sounds.ts";
import { blankCostume, freshHolder, freshSound, freshSprite, newProject } from "./starter.ts";
import { fileName, fileSize, keyShelf, onOtherTab, original, pickFile, readNet, readSlot, readStopped, writeStopped, readView, saveFile, writeNet, writeSlot, writeView } from "./storage.ts";
import type { View } from "./view.ts";
import { type Looks, createScriptsWindow, createStageWindow } from "./view-window.ts";
import { writePage } from "./page-text.ts";
import { srcOf } from "./svg.ts";
import { LANGUAGE, T } from "./strings.ts";
import { scopes } from "./scope-blocks.ts";
import { nameOfBlock } from "./swap-field.ts";
import { PORT_TYPES, type Param } from "./procedures.ts";
import { births, messageArgs } from "./spawn-blocks.ts";
import { withoutLost } from "./output-blocks.ts";
import { freshCopy } from "./sum-blocks.ts";
import { tableState } from "./table-blocks.ts";
import { isSame } from "./tensor/index.ts";
import { answer, answerTable, hush as hushAnswer } from "./reply-bubble.ts";
import { type Shown, closePanel, lookAgain, showValue } from "./value-panel.ts";
import { isDict, type DictValue } from "./dictionary.ts";
import { pairText, type ListValue, type Many, type PictureValue, actors, glance, hasAxes, isAction, isActor, isList, isMany, isPicture, readFraction, readNumber, readTyped, textOf } from "./values.ts";
import { APP_VERSION } from "./version.ts";
import { MAX_ZOOM, MENU, MIN_ZOOM, type Voice } from "./vm.ts";

const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;
if (original) document.querySelector("title")?.removeAttribute("data-text"); // keep the game title for the next export
writePage();

// of the game that runtime.ts runs
let project: Project;
let variables: Game["variables"] = new Map(), images: Game["images"], masks: Game["masks"], buffers: Game["sounds"];
let openSprite = "";
/** The clone of the open sprite that was tapped on the stage, by its number: the boards show what that one has. null: the sprite itself. */
let watched: number | null = null;
let pickedClone: StageTarget | null = null;
/** How many projects there have been on this page. */
let games = 0;
/** Why autosave is off right now, if it is. */
let paused: "bad-save" | "other-tab" | null = null;
let saveTimer = 0;
/** Something here changed that is to be seen: with the next frame. */
let stale = true;
function repaint(): void { stale = true; showGame(); }

// ---- project <-> screen --------------------------------------------------------------------------------

let authorStopped = readStopped();
function setStopped(stopped: boolean): void {
  authorStopped = stopped;
  writeStopped(stopped);
}
function present(game: Game): void {
  games++;
  runtime.use(game);
  if (authorStopped) runtime.order.stopAll();
  forgetWrong();
  watched = null; pickedClone = null;
  ({ project, variables, images, masks, sounds: buffers } = game);
  const p = project;
  const opening = p.sprites.find((s) => s.kind === "scene")!.id;
  setScene(opening);
  onNow = scenesOn();
  openSprite = p.sprites.find(isIn(opening))?.id ?? opening;
  if (recording && (recording.stage.width !== p.stage.width || recording.stage.height !== p.stage.height)) recording.stop(); // the film keeps its size
  if (ready) aim();
  showMicrobit();
  unstick();
  buildCards();
  showFront();
  setPage("scripts");
  openScripts(openSprite);
  showStage("editor");
}

const spriteOf = (id: string): SpriteState => project.sprites.find((s) => s.id === id)!;
function snapshot(): Project {
  // names that no block uses any more are not written, as in Scratch; one is always left to choose
  const ids = new Set(project.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)].map((b) => b.fields?.MESSAGE)));
  const used = project.messages.filter((m) => m.params?.length || ids.has(m.id));
  return { ...project, messages: used.length ? used : project.messages.slice(0, 1), variables: [...variables.values()] };
}
/** A picture that is looked at, as it is once it is written: what was lost can be seen. */
/** So many of a list are shown one under the other. */
const MOST_SHOWN = 20;
function seeDict({ pairs }: DictValue, at: DOMRect): void {
  answer([T.dictText(pairs.length), ...pairs.slice(0, MOST_SHOWN).map((p) => pairText(p)), ...(pairs.length > MOST_SHOWN ? [T.listMore(pairs.length - MOST_SHOWN)] : [])].join("\n"), at);
}
function seeList({ items }: ListValue, at: DOMRect): void {
  answer([T.listText(items.length), ...items.slice(0, MOST_SHOWN).map((v, i) => T.listLine(i, glance(v))), ...(items.length > MOST_SHOWN ? [T.listMore(items.length - MOST_SHOWN)] : [])].join("\n"), at);
}
function seePicture(p: PictureValue, at: DOMRect): void { const src = imageOf(p), { kind, size } = aboutImage(src); answer(`${textOf(p)}\n${kind}, ${fileSize({ size })}`, at, { image: { src, pixelated: p.pixelated } }); }
{ let said = false; instead.say = (asked, got) => { if (!said) toast(T.otherKind(asked, got)); said = true; }; }
/** The project as a file. */
const written = (): string => writeProject(snapshot(), imageOf);
const hasBlocks = (): boolean => !!project.instances?.length || project.sprites.some((s) => s.scripts.blocks.length > 0);

// ---- saving ----------------------------------------------------------------------------------------------

/** Returns whether what is on screen is in the slot now. */
function saveNow(): boolean {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (paused) return false;
  if (writeSlot(written())) { document.getElementById("bar-autosave")?.remove(); return true; }
  if (!document.getElementById("bar-autosave")) bar("autosave", T.autosaveFailed, [{ label: T.saveFirst, run: () => void saveToFile(), keep: true }]);
  return false;
}
function saveSoon(): void { if (!saveTimer) saveTimer = window.setTimeout(saveNow, 500); }
/** Something in the project was changed here. The game goes on with it. */
function changed(): void { runtime.tellParts(); repaint(); saveSoon(); showMicrobit(); }
function flush(): void { if (saveTimer || runtime.now.running) saveNow(); }

// Blockly normally reports a field change one turn after blur.
function commitInput(): void {
  const field = document.activeElement;
  if (field instanceof HTMLElement && field.matches("input, textarea, [contenteditable=true]")) {
    const block = field.closest("#blockly, .blocklyWidgetDiv");
    field.blur();
    if (block) editor.commitFields();
  }
}
let savingFile = false;
async function saveToFile(): Promise<boolean> {
  if (savingFile) return false;
  savingFile = true;
  const name = fileName(T.fileStem);
  let result: Awaited<ReturnType<typeof saveFile>>;
  try {
    commitInput();
    result = await saveFile(name, written());
  }
  catch { result = "failed"; }
  finally { savingFile = false; }
  if (result === "failed") {
    bar("save", T.saveFileFailed, [
      { label: T.retrySave, run: () => void saveToFile() },
      { label: T.close, run: () => {} },
    ]);
  } else {
    const dismiss = bar("save", result === "saved" ? T.saveSent(name) : T.saveCancelled, []);
    window.setTimeout(dismiss, 3500);
  }
  return result === "saved";
}
/** The words are picked while the page loads. Not without asking when that would lose what is on screen. */
async function reloadWithWords(): Promise<void> {
  const a = saveNow() ? "go" : await choose<"file" | "go">(T.languageTitle, T.languageBody, [{ label: T.saveFirst, value: "file" }, { label: T.reload, value: "go", kind: "danger" }]);
  if (a === "file" ? await saveToFile() : a === "go") location.reload();
}
/** Before the project on screen is swapped for another one. */
async function mayReplace(title: string, unsaved = false): Promise<boolean> {
  if (!unsaved && !hasBlocks()) return true;
  const a = await choose<"file" | "go">(title, T.replaceBody, [
    { label: T.saveFirst, value: "file" }, { label: T.replaceNow, value: "go", kind: "danger" },
  ]);
  return a === "file" ? saveToFile() : a === "go";
}
async function openText(text: string): Promise<Game | null> {
  try { return await load(parseProject(text, KNOWN_BLOCKS)); }
  catch (e) {
    await choose(T.openFailed, (e as Error).message, [{ label: T.ok, value: 1, kind: "main" }]);
    return null;
  }
}
/** A project the person chose replaces whatever autosave was waiting on. */
function take(game: Game): void {
  openNet(false); microbit.leave(); // those were for the other one
  present(game);
  if (isNewerMinor(project.formatVersion)) toast(T.newerMinor);
  changed();
}

// ---- parts -----------------------------------------------------------------------------------------------

const current = (): SpriteState => spriteOf(openSprite);
/** The first sprite with a block like this. Things that blocks still point at are not deleted. */
const userOf = (match: (b: BlockState) => boolean, except = ""): SpriteState | undefined => project.sprites.find((s) => {
  if (s.id !== except) for (const b of walkBlocks(s.scripts.blocks)) if (match(b)) return true;
  return false;
});
/** Two variables or constants that one sprite can see cannot have the same name. The one that has it. */
const nameTaken = (name: string, spriteId: string | null, except = ""): Variable | undefined =>
  [...variables.values()].find((v) => v.id !== except && v.name === name && (spriteId === null || v.spriteId === null || v.spriteId === spriteId));
/** Whose the next new variable is; and what the deleted ones were, in case a deletion is undone. */
let nextOwner: string | null = null;
const owners = new Map<string, Pick<Variable, "spriteId"> & Partial<Variable>>();
const sayTaken = (by: Variable): void => toast(by.constant ? T.constantTaken(by.name) : T.variableTaken(by.name));
/** The one that this sprite has of the same name and kind. */
const ownNamed = (like: Variable, spriteId: string): Variable | undefined => [...variables.values()].find((q) => q.spriteId === spriteId && q.name === like.name && q.constant === like.constant);
/** One like it for this sprite. A constant comes with its number; the name has a number after it when the sprite has something else of that name. */
function makeOwn(like: Variable, spriteId: string): Variable {
  let { name } = like;
  for (let n = 2; nameTaken(name, spriteId); n++) name = `${like.name}${n}`;
  const v: Variable = { id: crypto.randomUUID(), name, spriteId, ...(like.constant ? { value: like.value, shown: false, constant: true } : { value: 0, shown: true }), ...(like.holds ? { holds: like.holds } : {}) };
  variables.set(v.id, v);
  return v;
}
/** A variable that came to a sprite with blocks from another one comes with its board: it goes on one of the same title in these scripts, or on a new one above them.
    `like`: the variable it came from. */
function putOnBoard(id: string, like: string, scripts: BlockState[]): void {
  const type = variables.get(id)?.constant ? CONSTANT_BOARD : BOARD, title = String(project.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)]).find((b) => cellsOf(b).includes(like))?.fields?.TITLE ?? "");
  putThere(scripts, scripts.find((b) => b.type === type && String(b.fields?.TITLE ?? "") === title), type, title, [id]);
}
/** On this board, or on a new one above these scripts. */
function putThere(scripts: BlockState[], board: BlockState | undefined, type: string, title: string, cells: string[]): void {
  if (board) { board.extraState = { ...(board.extraState as object | undefined), cells: [...cellsOf(board), ...cells] }; return; }
  const least = (of: (b: BlockState) => number | undefined): number => Math.min(...scripts.map((b) => of(b) ?? 0));
  scripts.push({ type, id: crypto.randomUUID(), x: scripts.length ? least((b) => b.x) : 40, y: scripts.length ? least((b) => b.y) - 220 : 40, fields: { TITLE: title }, extraState: { cells } });
}
/** The sprite's own variable of the same name as this one of another sprite. It gets one when it has none. */
function ownLike(v: Variable, spriteId: string, scripts: BlockState[]): Variable {
  const own = ownNamed(v, spriteId);
  if (own) return own;
  const made = makeOwn(v, spriteId);
  putOnBoard(made.id, v.id, scripts);
  return made;
}
/** Blocks pasted from another sprite that use that sprite's own variable: this sprite gets one of its own instead. */
const pasted = new Map<string, string>();

// ---- the boards: what the one that is looked at has ---------------------------------------------------------

/** What the open sprite has for it, or the clone of it that was tapped. */
const valueOf = (v: Variable): Variable["value"] => (watched === null ? undefined : runtime.now.own?.get(v.id)) ?? v.value;
/** A tap on a card is the sprite itself; a tap on the stage is whichever was under it. */
function watch(born: number | null, who: StageTarget | null = null): void {
  watched = born;
  pickedClone = born === null ? null : who;
  repaint();
}
const brief = (text: string): string => (text.length > 24 ? `${text.slice(0, 24)}…` : text);
scopes.press = (plot, what) => { runtime.order.pressPlot(plot, what, watched); };
boards.all = () => new Map([...variables.values()].filter((v) => v.spriteId === null || v.spriteId === openSprite).map((v) => [v.id, { name: v.name, value: (v.initial === undefined ? "" : "↺ ") + brief(glance(valueOf(v))), kind: variableKind(v) }]));
actors.nameOf = (id) => { const s = project.sprites.find((q) => q.id === id); return s && nameOf(s); };
boards.shared = (id) => variables.get(id)?.spriteId === null;
boards.holds = (id) => variables.get(id)?.holds;
const resetsWithScene = (v: Variable) => v.spriteId !== null && spriteOf(v.spriteId).kind !== "app";
boards.lifetime = id => {
  const v = variables.get(id);
  return v?.initial === undefined ? T.keepValue : T.resetValue(resetsWithScene(v),brief(glance(v.initial)));
};
boards.changeLifetime = id => void (async () => {
  const v = variables.get(id);
  if (!v || v.constant) return;
  const held = valueOf(v);
  const picked = await choose<"keep"|"edit"|"copy">(v.name,[el("p","",T.resetValue(resetsWithScene(v),brief(glance(v.initial ?? held)))),el("p","",T.initialHint)],[
    { label:T.keepValue, value:"keep" }, {label:T.useCurrent,value:"copy"}, {label:T.editInitial,value:"edit",kind:"main"}
  ]);
  if (!picked || variables.get(id)!==v) return;
  const previous = v.initial;
  let next = picked==="copy" ? held : undefined;
  if (picked==="edit") {
    const raw = await ask(T.editInitial, textOf(previous ?? held));
    if (raw===null || variables.get(id)!==v) return;
    next = readTyped(raw);
  }
  const apply = (forward:boolean) => {
    const initial = forward ? next : previous;
    if (initial === undefined) delete v.initial; else v.initial=initial;
    changed();
  };
  apply(true); editor.placed(apply);
})();
boards.setHolds = (id, holds) => {
  const v = variables.get(id);
  if (!v || v.holds === holds) return;
  if (holds) v.holds = holds; else delete v.holds;
  changed();
};
/** Whose scripts import it. What the open one imports is asked of the editor: the project hears of changes there a moment later. */
const importers = (id: string): SpriteState[] => project.sprites.filter((s) => (s.id === openSprite ? editor.imports() : importsOf(s.scripts.blocks)).has(id));
boards.importers = (id) => importers(id).map(nameOf);
const mayImport = async (names: string[], s: SpriteState): Promise<boolean> =>
  (await choose<boolean>(T.mayImportTitle, T.mayImport(names, nameOf(s)), [{ label: T.cancel, value: false }, { label: T.importAndKeep, value: true, kind: "main" }])) === true;
boards.mayImport = (names) => mayImport(names, current());
boards.whose = () => {
  const s = project.sprites.find((q) => q.id === openSprite);
  return !s ? "" : s.kind !== "sprite" ? nameOf(s) : watched !== null ? T.boardClone(watched) : "";
};
boards.name = async (kind) => {
  const name = (await ask({ own: T.variableTitle, constant: T.constantTitle, shared: T.sharedTitle }[kind], ""))?.trim(), owner = kind === "shared" ? null : openSprite;
  if (!name) return null;
  const by = nameTaken(name, owner);
  if (by) { sayTaken(by); return null; }
  nextOwner = owner;
  return name;
};
boards.rename = async (id) => {
  const v = variables.get(id), name = v && (await ask(T.constantRenameTitle(v.name), v.name))?.trim();
  if (!name || name === v.name) return null;
  const by = nameTaken(name, v.spriteId, id);
  if (by) { sayTaken(by); return null; }
  return name;
};
/** Still the same, to the last digit. */
const isHeld = (now: Variable["value"], then: Many): boolean => isMany(now) && isSame(now, then);
const takeValues: Shown["take"] = ({ shape, cells, fill }) => editor.put(tableState(shape, cells, fill));
/** What is typed goes to the one that was looked at when the value was tapped, as "set" would put it there, and to nobody else: not when that one is gone by then. */
boards.edit = (id) => void (async () => {
  const v = variables.get(id), one = watched, here = variables;
  if (!v) return;
  const put = (value: Variable["value"]): void => { if (one === null || variableKind(v) !== "own") v.value = value; runtime.order.setValue(id, value, one); repaint(); saveSoon(); };
  if (v.constant) { // one for all of them: whichever is looked at, and whether that one is still there, does not matter
    const text = await ask(T.constantValueTitle(v.name), String(v.value)), n = text === null ? null : readFraction(text)?.value ?? readNumber(text.trim());
    if (text === null || here !== variables || variables.get(id) !== v) return;
    if (n === null || !Number.isFinite(n)) { toast(T.constantNumber(v.name)); return; }
    put(n);
    return;
  }
  const held = valueOf(v);
  if (isMany(held) && hasAxes(held)) { // looked at, and not typed; over the stage, clear of the scripts
    const { left, top } = $("stage").getBoundingClientRect(), over = new DOMRect(left, top, 0, 0);
    showValue({ value: held, says: (time) => T.resultHeld(v.name, time), still: () => variables.get(id) === v && isHeld(valueOf(v), held), source: (q) => editor.showWritten({ variable: id }, q), take: takeValues }, over);
    return;
  }
  if (isPicture(held)) { seePicture(held, $("stage").getBoundingClientRect()); return; } // looked at, and not typed
  if (isDict(held)) { seeDict(held, $("stage").getBoundingClientRect()); return; }
  if (isList(held)) { seeList(held, $("stage").getBoundingClientRect()); return; }
  const text = await ask(T.boardValueTitle(v.name), textOf(held));
  if (text === null || ((isActor(held) || isAction(held)) && text === textOf(held))) return; // the name of a sprite or of an action, left as it was, is not words
  if (here !== variables || (v.spriteId !== null && watched !== one) || variables.get(id) !== v) { toast(T.boardGone(v.name)); return; }
  put(readTyped(text));
})();

const app = (): SpriteState => project.sprites.find((s) => s.kind === "app")!;
const scenes = (): SpriteState[] => project.sprites.filter((s) => s.kind === "scene");
/** The scene this is, or is in; null: it is the app. */
const sceneOf = (s: SpriteState): string | null => (s.kind === "scene" ? s.id : s.parentId);
/** That of the open one. While Blockly starts none is open yet. */
const openScene = (): string | null => { const s = project.sprites.find((q) => q.id === openSprite); return s ? sceneOf(s) : null; };
const isIn = (scene: string) => (s: SpriteState): boolean => s.kind === "sprite" && s.parentId === scene;
/** Its name, and the scene it is in where that is another one than the open one. */
const longName = (s: SpriteState): string => {
  const scene = s.parentId === null || s.parentId === openScene() ? undefined : project.sprites.find((q) => q.id === s.parentId);
  return scene ? T.inScene(scene.name, nameOf(s)) : nameOf(s);
};
/** What a block brought from elsewhere points at stays in its menu. */
const withHeld = (list: SpriteState[], held: string): [string, string][] => {
  const other = list.some((s) => s.id === held) ? undefined : project.sprites.find((s) => s.id === held);
  return [...list, ...(other ? [other] : [])].map((s) => [longName(s), s.id]);
};
menus.descendants = () => project.sprites.some((s) => s.id === openSprite && s.kind !== "sprite") ? [[T.menu.stopFamily, "tree"]] : [];
menus.sprites = () => project.sprites.filter((s) => s.kind === "sprite").map((s) => [longName(s), s.id]);
births.canDeclare = () => project.sprites.some((s) => s.id === openSprite && s.kind === "sprite");
births.of = (target) => birthParams(project.sprites.find((s) => s.id === (target === MENU.self ? openSprite : target))?.scripts.blocks ?? []);
births.isSelf = (target) => target === MENU.self || target === openSprite;
menus.stagers = (held) => withHeld([...project.sprites.filter((s) => s.kind === "sprite" && s.parentId === openScene()), ...scenes()], held);
menus.scenes = (held) => [...withHeld(scenes(), held), ...(held === NOTHING ? [[NOTHING, NOTHING] as [string, string]] : [])];
menus.costumes = () => {
  const own = project.sprites.find((s) => s.id === openSprite)?.costumeIds ?? [];
  const rank = (id: string) => (own.includes(id) ? own.indexOf(id) : own.length);
  const none = new Set(project.sprites.flatMap((s) => (s.kind === "sprite" ? [] : s.costumeIds)));
  return project.costumes.filter((c) => !none.has(c.id)).sort((a, b) => rank(a.id) - rank(b.id)).map((c) => [c.name, c.id]);
};

const sound = (id: string): Sound => project.sounds.find((q) => q.id === id)!;
// only its own, as in Scratch; a block pasted from another sprite goes on saying, and playing, what it did
menus.sounds = (held) => {
  const own = project.sprites.find((s) => s.id === openSprite)?.soundIds ?? [], list = own.map((id): [string, string] => [sound(id).name, id]);
  if (held === NOTHING) list.push([NOTHING, NOTHING]);
  const other = own.includes(held) ? undefined : project.sprites.find((s) => s.soundIds.includes(held));
  if (other) list.push([T.soundOf(nameOf(other), sound(held).name), held]);
  return list;
};

/** As in Scratch there is no deleting: a message that no block uses is gone. The block that asks goes on saying its own. */
const messagesInUse = () => new Set(project.sprites.flatMap((s) => [...walkBlocks(s.scripts.blocks)].map((b) => b.fields?.MESSAGE)));
messageArgs.of = id => project.messages.find(m=>m.id===id)?.params ?? [];
messageArgs.edit = id => {
  const m = project.messages.find(m=>m.id===id);
  if (!m) return;
  const before = m.params, params: Param[] = structuredClone(before ?? []);
  const {box,body,row} = sheet(T.editMessage + " · " + m.name);
  const button = (text:string, run:()=>void, kind="") => {
    const q=el("button","btn "+kind,text);
    q.onclick=run;
    return q;
  };
  const ok=button(T.ok,()=>{
    const apply=(forward:boolean)=>{
      const next=forward?params:before;
      if (next?.length) m.params=next; else delete m.params;
      editor.messagesChanged();
      changed();
    };
    box.close();
    apply(true);
    editor.placed(apply);
  },"main");
  const validate=()=>{ ok.disabled=params.some(q=>!q.name) || new Set(params.map(q=>q.name.toLowerCase())).size!==params.length; };
  function draw(): void {
    body.replaceChildren();
    params.forEach((q,i)=>{
      const line=el("div","copy-line"), name=el("input","field"), kind=el("select","field");
      name.value=q.name;
      name.oninput=()=>{ q.name=name.value.trim(); validate(); };
      for (const k of ["value",...PORT_TYPES] as const) kind.add(new Option(T.portKinds[k],k,false,k===q.kind));
      kind.onchange=()=>{ q.kind=kind.value as Param["kind"]; };
      line.append(name,kind);
      if (i) line.append(button("↑",()=>{ params.splice(i-1,0,...params.splice(i,1)); draw(); }));
      if (i+1<params.length) line.append(button("↓",()=>{ params.splice(i+1,0,...params.splice(i,1)); draw(); }));
      line.append(button("−",()=>{ params.splice(i,1); draw(); }));
      body.append(line);
    });
    validate();
  }
  row.append(button("＋",()=>{ params.push({param:crypto.randomUUID(),name:"",kind:"number"}); draw(); body.querySelectorAll("input")[params.length-1]?.focus(); }),button(T.cancel,()=>box.close()),ok);
  draw();
  box.showModal();
};
menus.messageInUse = (id) => messagesInUse().has(id);
menus.messages = (held) => {
  const used = messagesInUse();
  const list = project.messages.filter((m) => m.params?.length || used.has(m.id) || m.id === held);
  return (list.length ? list : project.messages.slice(0, 1)).map((m) => [m.name, m.id]);
};
menus.newMessage = async (called = "") => {
  const name = (await ask(T.messageTitle, called))?.trim();
  if (!name) return null;
  const there = project.messages.find((m) => sameName(m.name, name));
  if (there) return there.id;
  const id = crypto.randomUUID();
  project.messages.push({ id, name });
  runtime.tellParts();
  return id;
};

menus.categories = () => project.collisionCategories.map((q) => [q.name, q.id]);
const categoryNamed = (name: string) => project.collisionCategories.find((q) => sameName(q.name, name));
menus.newCategory = async () => {
  const name = (await ask(T.categoryTitle, ""))?.trim();
  if (!name) return null;
  const there = categoryNamed(name);
  if (there) return there.id;
  const id = crypto.randomUUID();
  project.collisionCategories.push({ id, name });
  changed();
  return id;
};

Blockly.dialog.setAlert((message, done) => void choose("", message, [{ label: T.ok, value: 1, kind: "main" }]).then(() => done?.()));
Blockly.dialog.setConfirm((message, done) => void choose<boolean>("", message, [{ label: T.cancel, value: false }, { label: T.ok, value: true, kind: "main" }]).then((v) => done(v === true)));
Blockly.dialog.setPrompt((message, initial, done) => void ask(message, initial, { complex: true }).then(done));

project = newProject(); // menus need something to look at while Blockly starts
/** Then editor.setView: the place of the scripts on the page changes and their size does not, so nothing else tells Blockly. */
function placeStage(view: View): void { document.body.classList.toggle("stage-left", view.stage === "left"); placeSplit(document.querySelector("main")!, view); }
// Only the self-contained example built by experiments/stage-lab.mjs supplies this project.
const stageTrial = document.getElementById("stage-trial")?.textContent;
let look = readView(), lookTimer = 0;
if (stageTrial) look.variables = "shown";
placeStage(look);
const editor = createEditor($("blockly"), {
  view: look,
  palette(width) { look = { ...look, palette: width }; writeView(look); },
  unfolded(keys) { look = { ...look, unfolded: keys }; writeView(look); },
  shelf(at) { look = { ...look, shelf: at }; clearTimeout(lookTimer); lookTimer = window.setTimeout(() => writeView(look), 300); },
  scripts(scripts) {
    const repoint = pasted.size > 0;
    if (repoint) for (const b of walkBlocks(scripts.blocks)) { const id = pasted.get(variableOf(b) ?? ""); if (id) b.fields!.VAR = { id }; }
    for (const [from, id] of pasted) putOnBoard(id, from, scripts.blocks);
    pasted.clear();
    const previous = current().scripts.blocks;
    current().scripts = scripts;
    syncDeclarations(current(), project.sprites, (s) => runtime.order.scripts(s.id, s.scripts.blocks), previous);
    lookAgain();
    runtime.order.scripts(openSprite, scripts.blocks);
    forgetWrong();
    reportPorts();
    suggestName(scripts.blocks);
    if (repoint) setTimeout(() => openScripts(openSprite));
    showHint();
    changed();
  },
  variables(list) {
    const names = new Map(list.map((v) => [v.id, v.name])), constants = new Set(list.filter((v) => v.type === CONSTANT).map((v) => v.id));
    const seen = [...variables.values()].filter((v) => v.spriteId === null || v.spriteId === openSprite);
    for (const v of seen) {
      const name = names.get(v.id);
      const by = name !== undefined && name !== v.name ? nameTaken(name, v.spriteId, v.id) : undefined;
      if (by) { sayTaken(by); return false; }
      const who = name === undefined && v.spriteId === null ? importers(v.id) : [];
      if (who.length) { toast(T.sharedKept(who.map(nameOf), v.name)); return false; }
      const user = name === undefined ? userOf((b) => variableOf(b) === v.id, openSprite) : undefined;
      if (user) { toast(T.variableKept(v.name, nameOf(user))); return false; }
    }
    for (const v of seen) if (!names.has(v.id)) { owners.set(v.id, { spriteId: v.spriteId, ...(v.holds ? { holds: v.holds } : {}), ...(v.constant ? { constant: true, shown: false, value: v.value } : {}) }); variables.delete(v.id); }
    for (const [id, name] of names) {
      const v = variables.get(id);
      if (v && seen.includes(v)) v.name = name;
      else if (v) {
        if (pasted.has(id)) continue;
        pasted.set(id, makeOwn(v, openSprite).id);
      } else if (constants.has(id) && !owners.has(id)) {
        if (nextOwner === null) pasted.set(id, id); // not from the plus on a board: pasted from another project, and it needs a board
        variables.set(id, { id, name, value: 0, shown: false, spriteId: openSprite, constant: true });
        nextOwner = null;
      } else {
        variables.set(id, { id, name, value: 0, shown: true, ...(owners.get(id) ?? { spriteId: nextOwner }) });
        nextOwner = null;
      }
    }
    repaint();
    changed();
    return true;
  },
  /** Another sprite gets a copy. Shared variables in it have to be imported there: when they are not, it is asked. Variables of this sprite's own become its own ones of the same name, as in Scratch. A board goes with what is on it:
      the other sprite gets variables of the same names on it, but for those it has already. */
  async give(to, block) {
    const s = project.sprites.find((q) => q.id === to);
    if (!s) return;
    const [copy] = freshCopy([block], numbersIn(s.scripts.blocks)), had = importsOf(s.scripts.blocks);
    withoutLost([copy!]);
    const need = [...new Set([...walkBlocks([copy!])].flatMap((b) => (b.type === NAME_BLOCK ? [variableOf(b)!] : [])))].filter((id) => boards.shared(id) && !had.has(id));
    if (need.length) {
      const names = need.map((id) => variables.get(id)!.name);
      if (!(await mayImport(names, s)) || !project.sprites.includes(s)) return;
      putThere(s.scripts.blocks, s.scripts.blocks.find((b) => b.type === IMPORT_BOARD), IMPORT_BOARD, "", need);
    }
    if (block.type === IMPORT_BOARD) { // the board itself says what is imported: the other one imports the same
      const cells = cellsOf(block).filter((id) => !had.has(id));
      if (cells.length) copy!.extraState = { ...(copy!.extraState as object | undefined), cells };
    } else if (isBoard(block.type)) {
      const cells = cellsOf(block).flatMap((id) => { const v = variables.get(id); return v && !ownNamed(v, to) ? [makeOwn(v, to).id] : []; });
      if (cells.length) copy!.extraState = { ...(copy!.extraState as object | undefined), cells };
    }
    for (const b of walkBlocks([copy!])) {
      b.id = crypto.randomUUID();
      const v = variables.get(variableOf(b) ?? "");
      if (!v || v.spriteId !== openSprite) continue;
      b.fields!.VAR = { id: ownLike(v, to, s.scripts.blocks).id };
    }
    for (const b of walkBlocks([copy!])) if (isSpawn(b.type) && b.extraState) { const { more: _, ...kept } = b.extraState as { more?: string[] }; if (Object.keys(kept).length) b.extraState = kept; else delete b.extraState; } // follows from what is in it
    while (s.scripts.blocks.some((b) => Math.abs((b.x ?? 0) - (copy!.x ?? 0)) < 20 && Math.abs((b.y ?? 0) - (copy!.y ?? 0)) < 20)) { copy!.x = (copy!.x ?? 0) + 40; copy!.y = (copy!.y ?? 0) + 40; }
    s.scripts = { ...s.scripts, blocks: [...s.scripts.blocks, copy!] };
    runtime.order.scripts(to, s.scripts.blocks);
    toast(T.given(nameOf(s)));
    repaint();
    changed();
  },
  runStack: (top) => { forgetWrong(); runtime.order.toggleStack(openSprite, top); },
  runPalette: (block) => { forgetWrong(); runtime.order.runLoose(openSprite, block); },
  runReporter: (block, at) => { forgetWrong(); const who = openSprite;
    void runtime.report(block).then((value) => {
      if (value === null) return;
      if (isPicture(value)) { seePicture(value, at); return; }
      if (isDict(value)) { seeDict(value, at); return; }
      if (isList(value)) { seeList(value, at); return; }
      if (!hasAxes(value)) { answer(textOf(value), at); return; }
      if (who !== openSprite) return;
      const id = block.id ?? "", as = JSON.stringify(editor.written(id)), then = new Date();
      answerTable(value, at, () => showValue({ value, then, says: (time) => T.resultOf(nameOfBlock(block), time), still: () => JSON.stringify(editor.written(id)) === as, source: (q) => editor.showWritten({ block: id }, q), take: takeValues }, at));
    }); }, // as the boards: of the one that is looked at
});

/** What is wrong in the scripts since things last started; they go on all the same. The block says it, or the director where it is out of sight. */
const diagnostics = createDiagnostics((all) => { editor.setWarned(new Set(all.filter((d) => d.severity !== "hint").map((d) => d.where))); announcer.hear(all); });
function reportPorts(): void {
  checkWires(current().scripts.blocks, variables, (b, why, text) => {
    if (b.id) diagnostics.add({ severity: "error", who: openSprite, where: b.id, why, text });
  }, project.sprites);
}
function forgetWrong(): void { diagnostics.clear(); safety.forget(); runtime.order.forgetWrong(); }
/** With more nameless ones than there are animals two of them look the same. Said once for each that comes after that. */
const suggested = new Set<string>();
function suggestName(blocks: BlockState[]): void {
  const nameless = [...walkBlocks(blocks)].filter((b) => hasLetter(b.type) && numberOf(b) !== undefined), last = nameless.sort((a, b) => numberOf(b)! - numberOf(a)!)[0];
  if (nameless.length <= ANIMALS.length || !last?.id || suggested.has(last.id)) return;
  suggested.add(last.id);
  diagnostics.add({ severity: "hint", who: openSprite, where: last.id, why: "nameless", text: T.nameIt });
}
const wrongBlock = (d: { who: string; where: string }): BlockState | undefined => [...walkBlocks(project.sprites.find((s) => s.id === d.who)?.scripts.blocks ?? [])].find((b) => b.id === d.where); // none: it was tapped in the palette
const announcer = createAnnouncer({
  block(d) { const root = d.who === openSprite ? editor.drawn(d.where) : null; return root && inSight(root, root.querySelector(":scope > .blocklyPath") ?? root); },
  director() { const c = $("scenes").querySelector(".director"); return c && inSight(c); },
  told(d) { const b = wrongBlock(d); return T.warn(longName(project.sprites.find((s) => s.id === d.who)!), b ? nameOfBlock(b) : "", d.text); },
  show: (d) => (wrongBlock(d) ? () => { enlarge(false); turnPage("scripts"); if (openSprite !== d.who) openScripts(d.who); editor.reveal(d.where); } : null),
  scripts: $("code"),
  busy: () => editor.busy(),
});

/** One tap on a card does this, whoever it is. The box and the editor's stage go along to the scene of the sprite; the director is in none, and leaves them. */
function openScripts(spriteId: string): void {
  if (openSprite !== spriteId) { watched = null; pickedClone = null; closePanel(); hushAnswer(); }
  openSprite = spriteId;
  const home = sceneOf(current());
  if (home !== null && home !== editorState().scene) turnTo(home);
  const seen = [...variables.values()].filter((v) => v.spriteId === null || v.spriteId === spriteId);
  learnDeclarations(project.sprites, spriteId);
  editor.open(spriteId, current().scripts, seen.map((v) => ({ id: v.id, name: v.name, type: v.constant ? CONSTANT : "" })), current().kind === "app");
  reportPorts();
  setPlaces();
  for (const c of $("cast").querySelectorAll<HTMLElement>("[data-id]")) c.classList.toggle("on", c.dataset.id === spriteId);
  showWhose();
  showPage();
  repaint(); // its frame on the stage
  showHint();
}
/** What there is beside the scripts, over them: spritePage(). null: the scripts are there. */
let pageNow: (SpritePage & { of: string; page: Page }) | null = null;
function showPage(): void {
  const { page } = editorState(), s = current(), box = $("page"), down = pageNow?.of === s.id && pageNow.page === page ? box.scrollTop : 0;
  if (pageNow && (pageNow.of !== s.id || pageNow.page !== page)) hush();
  pages.update((["scripts", "looks", "sounds"] as const).map((id) => ({ id, label: T.pages[id === "looks" && s.kind === "app" ? "project" : id] })), page);
  pageNow = page === "scripts" ? null : { ...pageOf(s, page), of: s.id, page };
  box.hidden = page === "scripts"; $("blockly").inert = page !== "scripts"; for (const id of ["view", "undo", "redo", "undo-here", "redo-here"]) $<HTMLButtonElement>(id).disabled = page !== "scripts"; // those are about the scripts
  box.replaceChildren(...(pageNow ? [pageNow.box] : []));
  box.scrollTop = down;
}
function turnPage(page: Page): void {
  if (editorState().page === page) return;
  closePanel(); Blockly.hideChaff();
  setPage(page); showPage(); showHint();
}
const pages = createTabStrip<Page>({ tabs: [], current: "scripts", more: { title: T.pagesMore }, onPick(page) { if (editor.busy()) pages.set(editorState().page); else turnPage(page); } });
$("pages").append(pages.el);
/** Everybody whose card is in sight and gets a copy, and the scenes whose boxes are shut. */
function setPlaces(): void {
  const all = (which: string): HTMLElement[] => [...$("cast").querySelectorAll<HTMLElement>(which)];
  editor.setPlaces({
    holders: all("#sprites [data-id], .tab.front, .director").filter((c) => c.dataset.id !== openSprite).map((element) => ({ id: element.dataset.id!, element })),
    tabs: all("[data-tab]:not(.front)").map((element) => ({ element, turn: () => peek(element.dataset.tab!) })),
  });
}
function showHint(): void {
  $("hint").textContent = editorState().page !== "scripts" || current().scripts.blocks.length ? "" : matchMedia("(hover: hover)").matches ? `${T.hint}\n${T.hintFind}` : T.hint;
}

/** What changes on the cards while scripts run, by sprite and scene; `said`: what is on them now. */
const cards = new Map<string, { card: HTMLElement; img: HTMLImageElement; state: HTMLElement; pos: HTMLElement; badge: HTMLElement; count: number; costume: string; said: string }>();
/** The same on the cards of the scenes. */
let played: { scene: string; state: HTMLElement; lit: boolean | null }[] = [];
const colourOf = (scene: SpriteState): string => scene.colour ?? PLAIN;
function unusedName(name: string): string {
  let unique = name;
  for (let i = 2; project.sprites.some((s) => s.name === unique); i++) unique = `${name} ${i}`;
  return unique;
}
async function addScene(): Promise<void> {
  const c = blankCostume(T.blankCostume), s = freshHolder("scene", unusedName(T.newScene), c, nextColour(scenes().map(colourOf)));
  s.onStage = false; // another one is played already
  await setPicture(c);
  project.costumes.push(c);
  addInOrder(project.sprites, s);
  runtime.order.addSprite(s);
  changed();
  openScripts(s.id);
}
/** Opens the box of a scene, with the editor's stage. What is played stays. */
function turnTo(scene: string): void {
  setScene(scene);
  buildCards();
  $("sprites").scrollTop = 0;
  showFront();
}
function showFront(): void { $("scenes").querySelector(".front")!.scrollIntoView({ block: "nearest", inline: "nearest" }); }
/** While blocks are in the hand: another box, until they are let go. */
let peeking = false;
function peek(scene: string): void {
  const home = editorState().scene;
  turnTo(scene);
  if (peeking) return;
  peeking = true;
  const over = new AbortController(), back = (): void => { over.abort(); setTimeout(() => { peeking = false; if (editorState().scene !== home) turnTo(home); }); };
  for (const e of ["pointerup", "pointercancel"]) window.addEventListener(e, back, { capture: true, signal: over.signal });
}
/** The scenes that are played, as of the last frame; and the one the box still has to go to. */
let onNow: ReadonlySet<string> = new Set(), jumpedTo: string | null = null;
const scenesOn = (): Set<string> => new Set(scenes().filter((s) => s.onStage).map((s) => s.id));
/** The game went from one scene to another: the box, and the editor's stage, go along. The scripts stay whose they are. A scene that only joins those that are played is no such
    jump. What a hand is at on the page is not taken from under it: until it lets go the box waits. */
let handOn = false;
function followGame(): void {
  const now = scenesOn(), came = [...now].filter((id) => !onNow.has(id));
  if (came.length && ![...onNow].some((id) => now.has(id))) jumpedTo = came.at(-1)!;
  onNow = now;
  if (jumpedTo === null || handOn || peeking || editor.busy()) return;
  const to = jumpedTo;
  jumpedTo = null;
  if (now.has(to) && to !== editorState().scene) turnTo(to);
}
document.addEventListener("pointerdown", (e) => { handOn = !(editorState().stageView === "game" && e.target instanceof Element && e.target.closest("#stage, #pad")); }, true); // those play the game
for (const e of ["pointerup", "pointercancel"]) window.addEventListener(e, () => setTimeout(() => { handOn = false; }), true); // after the click
/** A green flag: that scene is played, or (null) the game from the start. */
function playFrom(scene: string | null): void { setStopped(false); showStage("game"); unstick(); forgetWrong(); runtime.order.greenFlag(scene); editor.playScopes(true); }
/** Two taps this close (ms) on one card go to where it is on the stage. */
const TWICE = 400;
let tapped = { id: "", at: 0 };
function tapCard(s: SpriteState): void {
  if (editor.busy()) return;
  const now = performance.now(), twice = tapped.id === s.id && now - tapped.at < TWICE;
  tapped = { id: twice ? "" : s.id, at: now };
  if (s.id !== openSprite) openScripts(s.id);
  watch(null);
  if (s.kind !== "sprite" || !s.onStage) return;
  if (!twice) return;
  findSprite(originalTarget(s));
}
const originalTarget = (s: SpriteState): StageTarget => ({ id: s.id, actor: s.id, scene: s.parentId! });
function findSprite(who: StageTarget): void {
  if (editorState().scene !== who.scene) turnTo(who.scene);
  showStage("editor");
  if (can("moveEye")) runtime.order.find(who);
}
async function locate(s: SpriteState): Promise<void> {
  if (editor.busy() || s !== current() || s.kind !== "sprite") return;
  const clone = watched, who = clone === null ? originalTarget(s) : pickedClone;
  if (!who || (clone === null && !s.onStage)) return;
  const title = [spriteOf(who.scene).name, s.name, clone === null ? T.originalSprite : T.boardClone(clone)].join(" · ");
  const action = await choose<"find" | "centre" | null>(title, T.locateHelp, [
    { label: T.cancel, value: null },
    { label: T.findSprite, value: "find", kind: "main" },
    { label: T.centreSprite, value: "centre" },
  ]);
  if (!action || current() !== s || watched !== clone || (clone !== null && pickedClone !== who)) return;
  if (action === "find") findSprite(who);
  else {
    if (editorState().scene !== who.scene) turnTo(who.scene);
    runtime.order.centre(who);
  }
}
/** The director's own picture and colour: it is in no scene, and its costume is see-through. */
const DIRECTOR = { picture: ownFile("./assets/director.png"), colour: "#4a78b8" };
function face(src: string, pixelated = true): HTMLImageElement { const i = el("img"); if (src) showPicture(i, src, pixelated); i.alt = ""; i.draggable = false; return i; }
function card(s: SpriteState, cls: string): HTMLButtonElement {
  const b = el("button", `card${cls}${s.id === openSprite ? " on" : ""}`);
  b.dataset.id = s.id;
  b.addEventListener("click", () => tapCard(s));
  return b;
}
function directorCard(): HTMLElement {
  const s = app(), b = card(s, " director");
  b.style.setProperty("--c", DIRECTOR.colour);
  b.append(face(DIRECTOR.picture), el("span", "", nameOf(s)));
  return b;
}
function sceneCard(s: SpriteState, i: number): HTMLElement {
  const b = card(s, ` tab${s.id === editorState().scene ? " front" : ""}`), state = el("i");
  b.dataset.tab = s.id; b.dataset.sort = "";
  b.style.setProperty("--c", colourOf(s));
  if (!i) { b.append(icon("play-from-start")); b.title = T.isOpening; }
  b.append(el("span", "", s.name), state);
  played.push({ scene: s.id, state, lit: null });
  return b;
}
function spriteCard(s: SpriteState): HTMLElement {
  const b = card(s, ""), img = face(""), state = el("i"), pos = el("small"), badge = el("b", "clone-count");
  b.dataset.sort = "";
  b.append(img, el("span", "", s.name), state, pos, badge);
  cards.set(s.id, { card: b, img, state, pos, badge, count: 0, costume: "", said: "" });
  return b;
}
function addCard(label: string, run: () => void): HTMLElement {
  const b = el("button", "card add");
  b.append(el("b", "", "＋"), label);
  b.addEventListener("click", () => { if (!editor.busy()) run(); });
  return b;
}
/** The director and the scenes, and the box of the one that is open. */
function buildCards(): void {
  cards.clear();
  played = [];
  const open = scenes().find((s) => s.id === editorState().scene)!;
  $("scenes").replaceChildren(directorCard(), ...scenes().map(sceneCard), addCard(T.addScene, () => void addScene()));
  $("folder").style.setProperty("--c", colourOf(open));
  $("box-name").textContent = open.name;
  $("flag-scene").title = T.flagScene(open.name);
  $("sprites").replaceChildren(...project.sprites.filter(isIn(open.id)).map(spriteCard),
    addCard(T.addSprite, () => addSpriteSheet(STARTER_ART, { builtIn: (i) => void addBuiltIn(i), blank: () => void addSprite(T.blankSprite, [blankCostume(T.blankCostume)]), pictures: (files) => void addFromPictures(files) })));
  setPlaces();
  showWhose();
  repaint();
}
// Placements are edits, not executions of a spawn block. Undo identifies the same actor.
function changeCopy(before: Instance | null, after: Instance | null): void {
  const actor = (after ?? before)!.actor;
  const apply = (forward: boolean) => {
    const q = forward ? after : before;
    const all = project.instances ??= [], i = all.findIndex(a => a.actor === actor);
    if (q) all.splice(i < 0 ? all.length : i, i < 0 ? 0 : 1, q);
    else if (i >= 0) all.splice(i,1);
    runtime.order.instance(actor,q);
    saveSoon();
    repaint();
  };
  apply(true);
  editor.placed(apply);
}
function placeCopies(): void {
  const scene = editorState().scene;
  const { box,body,row } = sheet(T.instances + " · " + spriteOf(scene).name);
  const close = el("button","btn",T.cancel);
  close.onclick = () => box.close(); row.append(close);
  body.append(el("p","",T.sharedCode));
  const button = (label: string, run: () => void, kind = "") => {
    const q = el("button","btn "+kind,label);
    q.onclick = () => { box.close(); run(); };
    return q;
  };
  const copies = project.instances ?? [];
  const models = project.sprites.filter(s => s.kind === "sprite");
  const source = el("select","field");
  for (const s of models) source.add(new Option(longName(s),s.id,false,s.id===openSprite));
  const add = el("div","copy-line");
  add.append(source,button(T.copyHere,()=>{
    const s = spriteOf(source.value), k = copies.filter(c=>c.parentId===scene).length;
    if (s.id !== openSprite) openScripts(s.id);
    if (editorState().scene !== scene) turnTo(scene);
    showStage("editor");
    const {id, costumeId, visible, volume, direction, rotationStyle, size, goesWith} = s;
    const own = Object.fromEntries([...variables.values()].filter(v=>v.spriteId===id&&!v.constant).map(v=>[v.id,v.value]));
    changeCopy(null,{ actor:crypto.randomUUID(),id,parentId:scene,onStage:true,x:camera().x + (k%5-2)*72,
      y:camera().y + (Math.floor(k/5)%3-1)*72, costumeId,visible,volume,direction,rotationStyle,size,goesWith,own });
  },"main"));
  body.append(add);
  for (const q of copies.filter(a=>a.parentId===scene)) {
    const s = spriteOf(q.id), line = el("div","copy-line");
    const who = el("b","",s.name+" · "+T.boardClone(q.born ?? 0));
    const costume = el("select","field");
    for (const id of s.costumeIds) costume.add(new Option(project.costumes.find(c=>c.id===id)!.name,id,false,q.costumeId===id));
    costume.onchange = () => {
      const live = project.instances?.find(a=>a.actor===q.actor);
      if (live) changeCopy(live,{...live,costumeId:costume.value});
      box.close();
    };
    line.append(who,el("small","",q.onStage ? T.pos(String(Math.round(q.x)),String(Math.round(q.y))) : T.inBox),costume,
      button(T.selectOne,()=>{
        if (s.id!==openSprite) openScripts(s.id);
        if (editorState().scene!==scene) turnTo(scene);
        turnPage("scripts");
        watch(q.born ?? null,{id:q.id,actor:q.actor,scene});
        showGame();
        showStage("editor");
      }),
      button(q.onStage?T.boxOne:T.placeOne,()=>changeCopy(q,{...q,onStage:!q.onStage})),
      button(T.removeOne,()=>changeCopy(q,null),"danger"));
    body.append(line);
  }
  box.classList.add("place-copies");
  box.showModal();
}
$("instances").addEventListener("click",placeCopies);
$("locate").addEventListener("click", () => void locate(current()));
$("flag-scene").querySelector("span")!.textContent = T.flagSceneShort;
$("flag-scene").addEventListener("click", () => { if (!editor.busy()) playFrom(editorState().scene); });
/** A mouse wheel slides the row of scenes; a finger does by itself. */
$("scenes").addEventListener("wheel", (e) => { if (e.deltaX || e.ctrlKey) return; e.preventDefault(); $("scenes").scrollLeft += e.deltaY; }, { passive: false });
/** The cards are in the order of the project: of the sprites whoever comes later is drawn over the others, of the scenes the first is the opening. */
function sortCards(order: string[]): void {
  reorder(project.sprites, order);
  runtime.order.sort(project.sprites.map((s) => s.id));
  buildCards();
  changed();
}
/** A sprite's picture as it will stand on the stage, held in the middle. */
function pictureAt(s: Now & { tilt?: number }, at: Point, fromCard = false): HTMLElement {
  const screen = fromCard && s.goesWith === "screen";
  const m = masks.get(s.costumeId)!, k = pixelSize(s, m) * runtime.unit(screen), { mirror, angle } = orientation({ ...s, tilt: (s.tilt ?? 0) - (screen ? 0 : runtime.now.eye.angle) }), i = el("img", isBlank(m) ? "standing blank" : "standing");
  showPicture(i, images.get(s.costumeId)!.src, m.pixelated); i.alt = "";
  const w = isBlank(m) ? 24 : m.w * k, h = isBlank(m) ? 24 : m.h * k;
  Object.assign(i.style, { width: `${w}px`, height: `${h}px`, left: `${at.x - w / 2}px`, top: `${at.y - h / 2}px`, transform: `rotate(${angle}rad) scaleX(${mirror ? -1 : 1})` });
  return i;
}
/** What sticks out of the stage of the one that is dragged on it: the stage itself draws only what is on it. */
let sticksOut: HTMLElement | null = null;
function showOutside(s: Now | null): void {
  sticksOut?.remove();
  sticksOut = null;
  if (!s) return;
  const r = $("stage").getBoundingClientRect();
  sticksOut = el("div", "outside");
  sticksOut.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${r.left} ${r.top}H${r.right}V${r.bottom}H${r.left}Z")`;
  sticksOut.append(pictureAt(s, runtime.onPage(s)));
  document.body.append(sticksOut);
}
const overBin = (at: Point): boolean => within($("bin").getBoundingClientRect(), at);
const throwAway = (id: string): void => void removeSprite(project.sprites.find((s) => s.id === id)!);
$("bin").addEventListener("click", () => toast(T.binHow));
createCardDrag($("scenes"), $("scenes"), { busy: () => editor.busy(), sorted: sortCards });
createCardDrag($("sprites"), $("scenes"), {
  busy: () => editor.busy(),
  sorted: sortCards,
  tabOf: (id) => project.sprites.find((s) => s.id === id)?.parentId ?? undefined,
  moveTo(id, scene) {
    const s = project.sprites.find((q) => q.id === id);
    if (!s) return;
    s.parentId = scene;
    runtime.order.moveTo(id, scene);
    buildCards();
    openScripts(openSprite); // the menus go by the scene it is in
    toast(T.moved(s.name, scenes().find((q) => q.id === scene)!.name));
    changed();
  },
  preview: (id, at) => (can("dragSprite") && runtime.at(at) ? pictureAt(spriteOf(id), at, true) : null),
  bin: { element: $("bin"), drop: throwAway },
  drop(id, at) {
    if (!within($("stage").getBoundingClientRect(), at)) return;
    const where = can("dragSprite") ? runtime.at(at, spriteOf(id).goesWith === "screen") : null;
    if (!where) { toast(T.putInEditor); return; }
    unstick();
    runtime.order.place(id, Math.round(where.x), Math.round(where.y));
    if (!spriteOf(id).onStage) { forgetWrong(); runtime.order.comeOn(id); } // only that starts anything
    settled = false;
  },
});
let lastTotal = 0;
function paintCards(): void {
  // Keep the number in sight even when the sprite's card is scrolled away or in a different box.
  if (lastTotal !== runtime.now.clones) {
    lastTotal = runtime.now.clones;
    $("clone-total").textContent = lastTotal ? T.cloneCount(lastTotal, true) : "";
  }
  for (const p of played) {
    const lit = spriteOf(p.scene).onStage;
    if (p.lit !== lit) { p.lit = lit; p.state.textContent = lit ? T.played : T.notPlayed; }
  }
  const button = $<HTMLButtonElement>("locate"), selected = current();
  const target = watched !== null ? pickedClone : selected.kind === "sprite" && selected.onStage ? originalTarget(selected) : null;
  const available = target?.scene === editorState().scene;
  button.disabled = !available;
  const label = !available ? "" : watched === null ? selected.name : T.boardClone(watched);
  if ($("locate-who").textContent !== label) $("locate-who").textContent = label;
  const worn = $("whose").querySelector<HTMLImageElement>("img.worn");
  if (worn) showPicture(worn, images.get(current().costumeId)!.src, masks.get(current().costumeId)!.pixelated);
  for (const [id, c] of cards) {
    const s = spriteOf(id), state = !s.onStage ? T.inBox : s.visible ? T.onStage : T.onStageHidden, pos = T.pos(String(Math.round(s.x)), String(Math.round(s.y)));
    if (c.costume !== s.costumeId) { if (id === openSprite) pageNow?.wears(s.costumeId); c.costume = s.costumeId; showPicture(c.img, images.get(s.costumeId)!.src, masks.get(s.costumeId)!.pixelated); c.img.className = isBlank(masks.get(s.costumeId)!) ? "blank" : ""; }
    const count = runtime.now.cloneCounts.get(id) ?? 0;
    if (count !== c.count) {
      c.count = count;
      c.badge.textContent = count ? T.cloneBadge(count) : "";
      if (count) c.card.title = T.cloneCount(count); else c.card.removeAttribute("title");
    }
    if (c.said === state + pos) continue;
    c.said = state + pos;
    c.card.classList.toggle("out", s.onStage);
    c.state.textContent = state; c.pos.textContent = pos;
  }
}
/** Of the scene that is put together. */
const camera = (): Point => spriteOf(editorState().scene).camera!;
/** The game is told how it is looked at, and what is to be read for the scopes. */
let reads: Showing["reads"] = { list: 0, of: [], plots: [] }, readKey = "";
function showGame(): void {
  const what = editor.scopeReads(), key = JSON.stringify([openSprite, watched, what]);
  if (key !== readKey) { readKey = key; reads = { list: reads.list + 1, ...what }; }
  runtime.show({
    may: { playPointer: can("playPointer"), dragSprite: can("dragSprite"), moveEye: can("moveEye") },
    scene: editorState().stageView === "game" ? null : editorState().scene, box: editorState().scene,
    shapes: shapesShown ? Object.fromEntries(project.collisionCategories.map((q) => [q.id, categoryColour(project.collisionCategories, q.id)])) : null,
    readouts: { variables: look.variables === "shown", messages: look.messages === "shown" },
    open: openSprite, born: watched, reads,
  });
}
/** Over the scripts: whose they are, in the colour of the scene. */
function showWhose(): void {
  const s = current(), scene = scenes().find((q) => q.id === sceneOf(s)), pic = s.kind === "app" ? face(DIRECTOR.picture) : s.kind === "sprite" ? face(images.get(s.costumeId)!.src, masks.get(s.costumeId)!.pixelated) : null;
  if (pic) pic.className = s.kind === "sprite" ? "worn" : "wide";
  $("strip").style.setProperty("--c", scene ? colourOf(scene) : DIRECTOR.colour);
  const pencil = el("button");
  pencil.append(icon("pencil")); pencil.title = T.rename; pencil.setAttribute("aria-label", T.rename);
  pencil.addEventListener("click", () => { if (!editor.busy()) void askName(s); });
  $("whose").replaceChildren(...(pic ? [pic] : []), el("b", "", nameOf(s)), ...(s.kind === "sprite" ? [el("span", "", scene!.name)] : []), ...(s.kind === "app" ? [] : [pencil])); // the director keeps the name
}

// ---- sprites and costumes ----------------------------------------------------------------------------------

async function setPicture(c: Costume): Promise<void> {
  const { image, mask, picture } = await readCostume(c);
  images.set(c.id, image);
  masks.set(c.id, mask);
  runtime.order.costume(c.id, picture, mask);
}
async function addSprite(name: string, costumes: Costume[]): Promise<void> {
  for (const c of costumes) { await setPicture(c); project.costumes.push(c); }
  const unique = unusedName(name);
  const pop = freshSound();
  buffers.set(pop.id, await loadSound(pop));
  project.sounds.push(pop);
  const s = freshSprite(unique, editorState().scene, costumes.map((c) => c.id), [pop.id], { x: Math.round(camera().x), y: Math.round(camera().y) });
  addInOrder(project.sprites, s);
  runtime.order.addSprite(s);
  buildCards();
  openScripts(s.id);
  cards.get(s.id)!.card.scrollIntoView({ block: "nearest" });
  changed();
}
async function addBuiltIn(i: number): Promise<void> {
  const a = STARTER_ART[i]!;
  await addSprite(a.name, a.costumes.map((c) => ({ ...c, id: crypto.randomUUID() })));
}
/** The pictures that can be read, the way the person wants them; the others are named. */
async function readPictures(files: File[]): Promise<Costume[]> {
  const all: Chosen[] = [], out: Costume[] = [];
  for (const f of files) try { all.push(await openPicture(f)); } catch { toast(T.pictureFailed(f.name)); }
  try {
    const wanted = all.length ? await askPictures(all) : null;
    for (const [i, { picture, wide, pixelated }] of (wanted ?? []).entries()) out.push(await costumeOf(all[i]!.name, picture, wide, pixelated));
  } finally { all.forEach(closePicture); }
  return out;
}
async function addFromPictures(files: File[]): Promise<void> { for (const c of await readPictures(files)) await addSprite(c.name, [c]); }

function setShapes(c: Costume, shapes: CollisionShape[]): void {
  c.shapes = shapes;
  masks.set(c.id, { ...masks.get(c.id)!, shapes });
  runtime.order.shapes(c.id, shapes);
}
/** The list of them is the director's; everybody else only chooses from it. */
async function renameCategory(id: string): Promise<void> {
  const q = project.collisionCategories.find((r) => r.id === id)!, name = (await ask(T.categoryTitle, q.name))?.trim();
  if (!name || name === q.name) return;
  const there = categoryNamed(name);
  if (there && there !== q) { toast(T.categoryTaken(there.name)); return; }
  q.name = name;
  openScripts(openSprite); // menus on the blocks show the name
  changed();
}
function removeCategory(id: string): void {
  const q = project.collisionCategories.find((r) => r.id === id)!;
  const worn = project.costumes.find((r) => r.shapes.some((t) => t.category === id)), block = userOf((b) => b.fields?.MINE === id || b.fields?.THEIRS === id);
  if (worn) { toast(T.categoryKept(q.name, T.categoryUserShape(project.sprites.find((r) => r.costumeIds.includes(worn.id))!.name, worn.name))); return; }
  if (block) { toast(T.categoryKept(q.name, T.categoryUserBlock(nameOf(block)))); return; }
  if (project.collisionCategories.length === 1) { toast(T.lastCategory); return; }
  project.collisionCategories = project.collisionCategories.filter((r) => r !== q);
  editor.refreshPalette();
  changed();
}
function editCollision(s: SpriteState, c: Costume, done: () => void): void {
  const m = masks.get(c.id)!, others = s.costumeIds.filter((id) => id !== c.id).map((id) => project.costumes.find((q) => q.id === id)!);
  collisionSheet({
    costumeName: c.name, image: srcOf(c.image), pixelated: c.pixelated, width: m.w, height: m.h, unitsPerPixel: c.unitsPerPixel, box: isBlank(m) ? null : m.box,
    shapes: () => c.shapes,
    set: (shapes) => { setShapes(c, [...shapes]); changed(); done(); },
    categories: () => project.collisionCategories,
    newCategory: menus.newCategory,
    useForAll: others.length ? async () => {
      const had = others.filter((q) => q.shapes.length);
      if (had.length && !(await choose(T.useForAllTitle, T.useForAllBody(had.map((q) => q.name)), [{ label: T.cancel, value: false }, { label: T.useForAllGo, value: true, kind: "danger" }]))) return;
      for (const q of others) setShapes(q, shapesFor(masks.get(c.id)!, masks.get(q.id)!));
      toast(T.usedForAll(others.length));
      changed(); done();
    } : null,
  });
}

function dropCostume(id: string): void {
  project.costumes.splice(project.costumes.findIndex((c) => c.id === id), 1);
  for (const s of project.sprites) if (s.costumeId === id) s.costumeId = s.costumeIds[0]!; // it wore this one
  images.delete(id);
  masks.delete(id);
}
// ---- sounds ------------------------------------------------------------------------------------------------

const soundNameTaken = (s: SpriteState, name: string): boolean => s.soundIds.some((id) => sound(id).name === name);
function addSound(s: SpriteState, made: Sound, buffer: AudioBuffer | null): void {
  const name = made.name;
  for (let i = 2; soundNameTaken(s, made.name); i++) made.name = `${name} ${i}`;
  buffers.set(made.id, buffer);
  project.sounds.push(made);
  s.soundIds.push(made.id);
  editor.refreshPalette();
  changed();
}
function dropSound(id: string): void {
  project.sounds.splice(project.sounds.findIndex((q) => q.id === id), 1);
  buffers.delete(id);
}
/** Listening to a sound outside a game: one at a time. */
let trial: { id: string; voice: Voice | null } | null = null;
function hush(): void { trial?.voice?.stop(); trial = null; }
async function hear(s: Sound): Promise<void> {
  const again = trial?.id === s.id && trial.voice?.done === false;
  hush();
  if (again) return;
  const mine: typeof trial = { id: s.id, voice: null };
  trial = mine;
  const b = buffers.get(s.id) ?? await loadSound(s);
  if (b && trial === mine) mine.voice = play(b, { volume: 100, pitch: 0, pan: 0 });
}

/** Seconds that are heard before it goes back. */
const LEAD = 2;
function editLoop(s: Sound, done: () => void): void {
  const b = buffers.get(s.id);
  if (!b) return;
  hush();
  loopSheet({
    name: s.name, buffer: b, loop: () => s.loop ?? null,
    set(loop) { if (loop) s.loop = loop; else delete s.loop; changed(); },
    hear({ from, to }) { hush(); trial = { id: s.id, voice: play(b, { volume: 100, pitch: 0, pan: 0 }, { from, to }, undefined, Math.max(from, to - LEAD)) }; },
    hush, done,
  });
}

function rename(s: SpriteState, name: string): void { s.name = name; buildCards(); openScripts(openSprite); changed(); } // menus on the blocks show the name
async function askName(s: SpriteState): Promise<void> {
  const name = (await ask(T.renameThis(s.name), s.name))?.trim();
  if (name && name !== s.name) rename(s, name);
}
/** Asked first: nothing brings it back. false: it is still here. */
async function removeSprite(s: SpriteState): Promise<boolean> {
  const scene = s.kind === "scene";
  if (scene && project.sprites.some(isIn(s.id))) { toast(T.sceneNotEmpty(s.name)); return false; }
  const user = userOf((b) => b.fields?.TARGET === s.id || s.costumeIds.includes(String(b.fields?.COSTUME)) || s.soundIds.includes(String(b.fields?.SOUND)), s.id);
  if (user) { toast(T.spriteKept(s.name, nameOf(user))); return false; }
  if (!scene && project.sprites.filter((q) => q.kind === "sprite").length === 1) { toast(T.lastSprite); return false; }
  const affected = project.instances?.filter(q=>q.id===s.id || q.parentId===s.id).length ?? 0;
  const sure = await choose(T.deleteSpriteTitle(s.name), (scene ? T.deleteSceneBody : T.deleteSpriteBody) + (affected ? " " + T.alsoRemove(affected) : ""), [{ label: T.cancel, value: false }, { label: scene ? T.deleteScene : T.deleteSprite, value: true, kind: "danger" }]);
  if (!sure) return false;
  const backup = affected ? written() : null;
  project.instances = (project.instances ?? []).filter(q => q.id !== s.id && q.parentId !== s.id);
  runtime.order.removeSprite(s.id);
  for (const [id, v] of variables) if (v.spriteId === s.id) variables.delete(id);
  forgetWrong(); // its own are gone; what still holds of others comes again
  project.sprites.splice(project.sprites.indexOf(s), 1);
  for (const id of s.costumeIds) dropCostume(id);
  for (const id of s.soundIds) dropSound(id);
  if (openSprite === s.id) { openSprite = s.parentId ?? scenes()[0]!.id; setScene(openSprite); } // the scene it was in
  buildCards();
  openScripts(openSprite);
  changed();
  if (backup) {
    const deleted = written();
    const restore = (forward: boolean) => {
      const n = games;
      void load(parseProject(forward ? deleted : backup, KNOWN_BLOCKS)).then(game => {
        if (n !== games) return;
        present(game); saveSoon();
        editor.placed(restore, !forward);
      });
    };
    editor.placed(restore);
  }
  return true;
}
function pageOf(s: SpriteState, page: "looks" | "sounds"): SpritePage {
  const costume = (id: string): Costume => project.costumes.find((c) => c.id === id)!;
  const copy = () => project.instances?.find(q => q.id === s.id && q.actor === pickedClone?.actor);
  const redraw = (): void => { buildCards(); changed(); }, putOn = (id: string): void => {
    const q = copy();
    if (q) changeCopy(q,{...q,costumeId:id});
    else { s.costumeId = id; runtime.order.wear(s.id, id); }
  };
  return spritePage({
    kind: s.kind,
    collision: (id, done) => editCollision(s, costume(id), done),
    ...(s.kind === "app" ? { project: () => projectSettings(project, setProject), categories: {
      list: () => project.collisionCategories.map((q) => ({ ...q, colour: categoryColour(project.collisionCategories, q.id) })),
      add: async () => { const had = project.collisionCategories.length, id = await menus.newCategory(); if (id !== null && project.collisionCategories.length === had) toast(T.categoryTaken(project.collisionCategories.find((q) => q.id === id)!.name)); },
      rename: renameCategory, remove: removeCategory,
    } } : {}),
    costumes: () => s.costumeIds.map((id) => {
      const c = costume(id), m = masks.get(id)!;
      return { costume: c, current: (copy() ?? s).costumeId === id, blank: isBlank(m), width: m.w * c.unitsPerPixel, height: m.h * c.unitsPerPixel, shapes: c.shapes.length };
    }),
    use: (id) => { putOn(id); redraw(); },
    turnRound: async (id) => { const c = costume(id); c.image = await turnedRound(c); c.shapes = mirroredShapes(c.shapes, masks.get(id)!.w); await setPicture(c); redraw(); },
    resize: async (id) => {
      const c = costume(id), m = masks.get(id)!, now = await askSize({ name: c.name, src: srcOf(c.image), width: m.w, height: m.h }, c);
      if (!now) return;
      Object.assign(c, now); await setPicture(c); redraw();
    },
    removeCostume(id) {
      const user = userOf((b) => b.fields?.COSTUME === id);
      if (user) { toast(T.costumeKept(costume(id).name, nameOf(user))); return; }
      if (s.costumeIds.length === 1) { toast(T.lastCostume); return; }
      s.costumeIds.splice(s.costumeIds.indexOf(id), 1);
      for (const q of project.instances ?? []) if (q.costumeId === id) q.costumeId = s.costumeIds[0]!;
      dropCostume(id);
      redraw();
    },
    addCostumes: async (files) => {
      for (const c of await readPictures(files)) { await setPicture(c); project.costumes.push(c); s.costumeIds.push(c.id); putOn(c.id); } // the new one is put on, as in Scratch
      redraw();
    },
    painted: () => runtime.painted(s.id),
    keepPainted: async (p) => {
      const taken = new Set(s.costumeIds.map((id) => costume(id).name));
      let n = 1;
      while (taken.has(T.tableCostume(n))) n++;
      const c: Costume = { id: crypto.randomUUID(), name: T.tableCostume(n), image: imageOf(p), pixelated: p.pixelated, unitsPerPixel: p.unitsPerPixel, shapes: [] };
      await setPicture(c); project.costumes.push(c); s.costumeIds.push(c.id); putOn(c.id);
      redraw();
      toast(T.tableKept(c.name));
    },
    sounds: () => s.soundIds.map((id) => ({ sound: sound(id), seconds: buffers.get(id)?.duration ?? null })),
    builtInSounds: STARTER_SOUNDS.map((q, i) => ({ id: `built-in ${i}`, ...q })),
    hear: (q) => void hear(q),
    hush,
    renameSound(id, name) {
      if (soundNameTaken(s, name)) { toast(T.soundTaken(name)); return; }
      sound(id).name = name;
      openScripts(openSprite); // menus on the blocks show the name
      changed();
    },
    loop: (id, done) => editLoop(sound(id), done),
    removeSound(id) {
      const user = userOf((b) => b.fields?.SOUND === id);
      if (user) { toast(T.soundKept(sound(id).name, nameOf(user))); return; }
      hush();
      s.soundIds.splice(s.soundIds.indexOf(id), 1);
      dropSound(id);
      editor.refreshPalette();
      changed();
    },
    addBuiltInSound: async (i) => { const q = freshSound(i); addSound(s, q, await loadSound(q)); },
    addSounds: async (files) => {
      for (const f of files) {
        try { const { sound: q, buffer } = await fromAudioFile(f); addSound(s, q, buffer); }
        catch { toast(T.soundFailed(f.name)); }
      }
    },
    ...(s.kind === "scene" ? { colour: { now: colourOf(s), set: (c) => { s.colour = c; redraw(); } } } : {}),
    ...(s.kind === "scene" && scenes().length === 1 ? { stays: T.lastScene } : {}),
    removeSprite: () => void removeSprite(s),
  }, page);
}
function setProject(to: StageSettings): void {
  const other = to.stage.width !== project.stage.width || to.stage.height !== project.stage.height;
  if (other) recording?.stop(); // the film keeps its size
  Object.assign(project, to); runtime.order.settings(to);
  if (ready) aim();
  stageChanged();
  changed();
}

// ---- safety and privacy ------------------------------------------------------------------------------------

const net = createNet(() => safety.paint()), keys = createKeys(keyShelf);
/** For the project that is here now, until another one is. */
function openNet(open: boolean): void { net.set(open); writeNet(open); }
const microbit = createMicrobitWindow(null, (now) => runtime.microbit(now), () => safety.paint());
const safety = createSafety($("guard"), { net, openNet, keys, keysChanged, microbit });
aiKeys.has = (origin) => keys.get(origin) !== undefined;
aiKeys.edit = (origin) => askKey(keys, origin, keysChanged);
const askAi = createWire(net, keys, (to) => safety.wants("net", to.origin));
function showMicrobit(): void { microbit.wanted(usesMicrobit(project), usesMicrophone(project)); }

const runtime = createRuntime($<HTMLCanvasElement>("stage"), {
  buttons: document.querySelectorAll<HTMLElement>("#pad button"),
  away: () => windowOpen(),
  after: afterFrame,
  wrong(d) {
    diagnostics.add(d.why === "ai shut" ? { ...d, text: `${d.text}${T.gap}${T.safetyWay}` } : d);
    if (d.why === "microbit") safety.wants("microbit");
  },
  microbit: microbit.send,
  ask: askAi,
  slow(ms, clones) {
    bar("slow", T.slow((ms / 1000).toFixed(1), clones), [
      { label: T.slowStop, run: () => { runtime.order.stopAll(); unstick(); } }, { label: T.slowGo, run: () => unstick(ms * 3) },
    ]);
  },
  picked(who, born) {
    if (!can("pickSprite") || editor.busy() || !spriteOf(who.id)) return;
    if (who.id !== openSprite) openScripts(who.id);
    if (who.scene !== editorState().scene) turnTo(who.scene);
    watch(born, who);
  },
  framed(scene, before, after) {
    editor.placed((forward) => runtime.order.frameCamera(scene, forward ? after : before));
  },
  centred(who, before, after) {
    if (openSprite === who.id) editor.placed((forward) => runtime.order.putBack(who, forward ? after : before));
  },
  moved: saveSoon,
  overBox: (at) => within($("folder").getBoundingClientRect(), at),
  boxed(id, at) { if (overBin(at)) { throwAway(id); return; } unstick(); forgetWrong(); runtime.order.goOff(id); },
  picture: takePicture,
});
/** Where the pointer was last. */
let hand: Point = { x: 0, y: 0 };
for (const e of ["pointerdown", "pointermove", "pointerup"] as const) window.addEventListener(e, (q) => { hand = { x: q.clientX, y: q.clientY }; }, true);
/** What a hand has on the stage may be let go over the box, or the bin in it. */
function showCarried(): void {
  const s = runtime.now.carried, over = !!s && !s.clone && within($("folder").getBoundingClientRect(), hand), binned = over && overBin(hand); // clones have no place in it
  $("folder").classList.toggle("into", over && !binned);
  $("bin").classList.toggle("into", binned);
  showOutside(s);
}

// ---- time ------------------------------------------------------------------------------------------------

/** A sprite's page looks now and then whether scripts painted it a table. */
const LOOK_EVERY = 1000;
let lookedAt = 0;
/** What scripts and hands have moved is saved. */
let settled = true;
function unstick(more?: number): void { runtime.input.goOn(more); document.getElementById("bar-slow")?.remove(); }
function afterFrame({ told, ran, rows }: Round): void {
  const { now } = runtime;
  if (told) {
    if (watched !== null && !now.own) { watched = null; pickedClone = null; stale = true; toast(T.boardLeft(nameOf(current()))); } // said, and nothing typed for it goes to another
    showCarried();
  }
  followGame();
  showGame(); // a scope may have been given something else to read
  if (rows.length) { editor.feedScopes(`${games} ${openSprite} ${watched}`, project.framesPerSecond, reads.of, rows); editor.paintScopes(); }
  if (told || stale) {
    stale = false;
    paintCards();
    editor.paintBoards();
    lookAgain();
    const { where: at, eye: { zoom } } = now;
    $("where").textContent = at ? T.pos(String(Math.round(at.x)), String(Math.round(at.y))) : "";
    paintSight();
    $("zoom-now").textContent = `${Number(zoom.toFixed(2))}%`;
    $<HTMLButtonElement>("zoom-out").disabled = zoom <= MIN_ZOOM;
    $<HTMLButtonElement>("zoom-in").disabled = zoom >= MAX_ZOOM;
    editor.setRunning(now.tops);
  }
  announcer.look();
  if (pageNow && (now.running || lookedAt) && performance.now() - lookedAt > LOOK_EVERY) { lookedAt = now.running ? performance.now() : 0; pageNow.look(); } // once more when it is over
  // scripts move things about; that is saved once they have come to rest
  if (ran) settled = false;
  if (!settled && told && !now.running) { settled = true; saveSoon(); }
}

// ---- a film of the stage -----------------------------------------------------------------------------------

let recording: Recording | null = null, left = false;
/** Seconds. Up to LONG a GIF has its full rate; past it, slower, so that it stays under the 3 MB that itch takes; past MOST the rest is left out. */
const LONG = 61, MOST = 91, RATE = 15, SLOW_RATE = 10;
/** Bytes of memory for the pictures of one GIF. */
const REEL = 100e6;
/** The same stage a second time, for a GIF, as big as the GIF. */
let small: Size = { width: 1, height: 1 }, reel: Reel | null = null;
/** From the next frame on in which something runs, or from the green flag, there are pictures. */
function aim(): void { small = gifSize(project.stage); runtime.input.film(filmSize(project.stage), small, MOST * 1000); }
function takePicture(picture: ImageBitmap, little: ArrayBuffer | null): void {
  runtime.input.taken();
  if (ready) void roll(ready, picture); // the first
  else recording?.canvas.getContext("2d")!.drawImage(picture, 0, 0);
  picture.close();
  if (recording) keepPicture(little);
}
function keepPicture(little: ArrayBuffer | null): void {
  const at = performance.now() - recording!.from;
  const time = `${Math.floor(at / 60000)}:${String(Math.floor(at / 1000) % 60).padStart(2, "0")}`;
  const clock = $("film").querySelector("small")!;
  if (clock.textContent !== time) clock.textContent = time;
  $("film").classList.toggle("late", at >= 60000);
  if (little) reel?.add(new Uint8Array(little), at);
}
/** Ready to record: the film begins with the first frame in which something runs, or with the green flag. */
let ready: { kind: string; sound: Awaited<ReturnType<typeof listenIn>> } | null = null, preparing = false;
function showFilm(pressed: "false" | "mixed" | "true", title: string): void {
  $("film").setAttribute("aria-pressed", pressed);
  $("film").title = title; $("film").setAttribute("aria-label", title);
  if (pressed !== "true") { $("film").querySelector("small")!.textContent = T.recordShort; $("film").classList.remove("late"); }
}
async function film(): Promise<void> {
  if (recording) { recording.stop(); return; }
  if (ready) { ready.sound?.close(); ready = null; runtime.input.filmEnd(); showFilm("false", T.record); return; }
  if (preparing) return;
  const kind = filmKind();
  if (!kind) { toast(T.recordNone); return; }
  preparing = true;
  const sound = await listenIn(); // here and not later: it takes a press
  preparing = false;
  ready = { kind, sound };
  aim();
  showFilm("mixed", T.recordCancel);
  const say = [...(runtime.now.running ? [] : [T.recordReady]), ...(sound ? [] : [T.recordNoSound])];
  if (say.length) toast(say.join(T.gap));
}
async function roll({ kind, sound }: NonNullable<typeof ready>, first: ImageBitmap): Promise<void> {
  ready = null; left = false;
  let got: Film;
  try {
    recording = record(kind, sound?.stream ?? null, project.stage, (c) => c.getContext("2d")!.drawImage(first, 0, 0));
    reel = createReel(small.width, small.height, REEL);
    showFilm("true", T.recordStop);
    got = await recording.done;
  } catch { reel = null; toast(T.recordFailed); return; }
  finally {
    recording = null; sound?.close(); runtime.input.filmEnd(); showFilm("false", T.record);
  }
  offerFilm(got, reel, left);
  reel = null;
}
/** Stays until answered: nothing else holds the film. The buttons are needed, an iPad shares only right after a press. */
function offerFilm(f: Film, pictures: Reel | null, cut: boolean): void {
  const { width, height } = small;
  const { box, body, row } = sheet(T.filmTitle);
  body.append(el("p", "", T.filmSize(f.seconds.toFixed(1), fileSize(f.blob), f.ending.toUpperCase())));
  const about = el("p", "", T.gifNone);
  body.append(about);
  if (cut) body.append(el("p", "", T.filmLeft));
  body.append(el("p", "", T.filmBody));
  const drop = el("button", "btn danger", T.filmDrop), asGif = el("button", "btn", T.gifSave), save = el("button", "btn main", T.filmSave);
  const giveUp = new AbortController();
  box.addEventListener("close", () => giveUp.abort());
  drop.addEventListener("click", () => box.close());
  const saves = (button: HTMLButtonElement, blob: () => Blob, name: string): void => button.addEventListener("click", () => void (async () => {
    button.disabled = true;
    const r = await saveFile(name, blob());
    button.disabled = false;
    if (r === "saved") { toast(T.saved(name)); drop.textContent = T.filmDone; drop.classList.remove("danger"); }
    if (r === "failed") toast(T.filmFailed);
  })());
  saves(save, () => f.blob, fileName(T.fileStem, f.ending));
  let gif: Blob;
  saves(asGif, () => gif, fileName(T.fileStem, "gif"));
  asGif.disabled = true;
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") e.preventDefault(); });
  box.addEventListener("cancel", (e) => e.preventDefault());
  row.append(drop, asGif, save);
  box.showModal();
  if (pictures) void (async () => { // made right away: its size is worth knowing before it is saved
    try {
      about.textContent = T.gifMaking(0);
      await pictures.end();
      const whole = f.seconds * 1000, length = Math.min(whole, MOST * 1000, pictures.stoppedAt ?? Infinity), fps = whole < LONG * 1000 ? RATE : SLOW_RATE;
      const bytes = await toGif(pictures.read, { width, height, fps, length, signal: giveUp.signal, progress: (p) => { about.textContent = T.gifMaking(Math.round(p * 100)); } });
      gif = new Blob([bytes], { type: "image/gif" });
      about.textContent = [T.gifSize(fileSize(gif), width, height, fps), ...(length < whole ? [T.gifCut(Math.floor(length / 1000))] : [])].join(T.gap);
      asGif.disabled = false;
    } catch (e) { if (!giveUp.signal.aborted) { console.warn("gif", e); about.textContent = T.gifFailed; } }
  })();
}

// ---- keys and buttons --------------------------------------------------------------------------------------

// those of the game: runtime.ts
const dialogs = document.getElementsByTagName("dialog");
const windowOpen = (): boolean => Array.from(dialogs).some((box) => box.open);
window.addEventListener("keydown", (e: KeyboardEvent) => {
  if ($("app").inert) return;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "s") {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat && !e.isComposing && !windowOpen() && !editor.busy()) void saveToFile();
    return;
  }
  if (e.key === "Escape" && can("leaveLargeStage")) { enlarge(false); return; }
  if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || windowOpen() || isTyping(e) || !can("findBlocks")) return;
  e.preventDefault();
  if (!e.repeat) editor.find();
}, { capture: true });

/** After the state of the stage changed: styles.css has laid it out anew. */
function stageChanged(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>("#tabs button")) b.setAttribute("aria-pressed", String(editorState().stageView === b.dataset.value));
  paintSight();
  runtime.resize();
  repaint();
}
const fullScreen = createFullScreen($("full"));
let toldHome = false; // once is enough until the page is opened again
function enlarge(on: boolean): void {
  if (!on) fullScreen.leave(); // its button is only on the enlarged stage
  setStageSize(on ? "large" : "small");
  stageChanged();
  if (on && !toldHome && homeScreenHelps()) { toldHome = true; toast(T.fullHome); }
}
function showStage(view: StageView): void { setStageView(view); stageChanged(); }
const looks: Looks = { now: () => look, set: setLook };
let shapesShown = false;
const paintSight = createStageWindow($("sight"), $("stagebox"), {
  ...looks,
  shapes: () => shapesShown, showShapes(on) { shapesShown = on; repaint(); },
  view: () => editorState().stageView,
});
$("zoom-out").addEventListener("click", () => runtime.order.zoom(-1));
$("zoom-in").addEventListener("click", () => runtime.order.zoom(1));
$("flag").addEventListener("click", () => playFrom(null));
$("stop").addEventListener("click", () => {
  recording?.stop(); unstick(); setStopped(true); runtime.order.stopAll(); editor.playScopes(false, watched !== null);
  if (can("leaveLargeStage")) enlarge(false);
  showStage("editor");
});
$("film").addEventListener("click", () => void film());
$("big").addEventListener("click", () => enlarge(editorState().stageSize === "small"));
/** The scripts over the whole page, or beside the stage again. */
function showWhole(on: boolean): void {
  setScriptsSize(on ? "large" : "small");
  const b = $("whole"), title = on ? T.scriptsSmall : T.scriptsLarge;
  b.setAttribute("aria-pressed", String(on)); b.title = title; b.setAttribute("aria-label", title);
}
showWhole(false);
$("whole").addEventListener("click", () => showWhole(editorState().scriptsSize === "small"));
$("split").title = T.splitEdge;
letSplitMove(document.querySelector("main")!, $("side"), $("split"), () => look, (split) => { look = { ...look, ...split }; writeView(look); });
$("view").textContent = T.view;
createScriptsWindow($("view"), looks);
function setLook(some: Partial<View>): void {
  const words = some.language !== undefined && some.language !== LANGUAGE; // chosen just now, and not what the page says already
  look = { ...look, ...some }; writeView(look); placeStage(look); editor.setView(look);
  repaint();
  if (words) void reloadWithWords();
}
for (const view of ["editor", "game"] as const) $("tabs").querySelector(`[data-value="${view}"]`)!.addEventListener("click", () => { if (view === "game") { setStopped(false); runtime.order.playInput(); } showStage(view); });
if (stageTrial) {
  const keys = el("div");
  keys.id = "trial-keys";
  for (const [key, label] of Object.entries(T.trialKeys)) {
    const b = el("button");
    b.append(el("span", "", label), el("kbd", "", key === "space" ? T.menu.space : key.toUpperCase()));
    b.addEventListener("click", () => { runtime.input.keyDown(key); runtime.input.keyUp(key); });
    keys.append(b);
  }
  $("stagebox").append(keys);
}
for (const id of ["save", "save-here"]) {
  const button = $(id);
  button.title += /Mac|iPhone|iPad/.test(navigator.platform) ? " (⌘S)" : " (Ctrl+S)";
  button.addEventListener("pointerdown", commitInput);
  button.addEventListener("click", () => { if (!editor.busy()) void saveToFile(); });
}
for (const id of ["undo", "undo-here"]) $(id).addEventListener("click", () => editor.undo());
for (const id of ["redo", "redo-here"]) $(id).addEventListener("click", () => editor.redo());
/** What there is to do with a project, and with the app. */
const MENU_ROWS = {
  new: async () => { if (await mayReplace(T.newTitle)) take(await load(newProject())); },
  async open() {
    const file = await pickFile();
    const game = file && (await openText(await file.text()));
    if (game && (await mayReplace(T.openTitle))) take(game);
  },
  async games() {
    const next = await chooseGame();
    if (next === null) return;
    // A switch starts the other player from the same file. Keep a way out if this draft cannot be stored.
    if (saveNow() || await mayReplace(T.switchGame, true)) switchGame(next);
  },
  async restore() {
    if (!original || !(await mayReplace(T.restoreGame,true))) return;
    const game = await openText(original);
    if (game) { take(game); saveNow(); }
  },
  save: saveToFile,
  "take-away": () => openExport(written()),
  backup: () => openExport(),
  /** On the page of the director, where it is found without this menu as well. */
  project() { setPage("looks"); openScripts(app().id); },
  settings: () => openSettings(looks, safety.open),
  about,
} satisfies Record<string, () => unknown>;
$("main-menu").addEventListener("click", () => openPopupMenu<keyof typeof MENU_ROWS>({
  anchor: $("main-menu"), align: "left", ariaLabel: T.menuButton,
  items: () => [
    { id: "new", label: T.newProject, icon: "file" }, { id: "open", label: T.open, icon: "folder-open" }, { id: "save", label: T.saveFile, icon: "save-as" }, { id: "take-away", label: T.exportTitle, icon: "export" },
    ...(originalGames.length > 1 ? [{ id: "games", label: T.switchGame, icon: "folder-open" } as const] : []),
    ...(original ? [{ id: "restore", label: T.restoreGame, icon: "file" } as const] : []),
    { id: "project", label: T.projectSettings, icon: "sliders", separatorBefore: true }, { id: "settings", label: T.settings, icon: "settings" }, { id: "backup", label: T.backupEditor, icon: "save-as" }, { id: "about", label: T.about, icon: "info", separatorBefore: true },
  ],
  onPick: (id) => { if (!editor.busy()) void MENU_ROWS[id](); },
}));

const offerUpdate = (): void => void bar("update", T.updateReady, [
  { label: T.saveBeforeUpdate, run: () => void saveBeforeUpdate(written()), keep: true },
  { label: T.later, run: () => {} },
  { label: T.reload, run: () => void pwa.reload() },
]);
const pwa = initPwaShell({
  onUpdateAvailable: offerUpdate,
  onBeforeReload: flush,
});
$("version").textContent = APP_VERSION.split("-")[0]!;
async function about(): Promise<void> {
  const link = el("a", "", T.source);
  link.href = "https://github.com/fangzhangmnm/LilinasAdventure";
  link.target = "_blank"; link.rel = "noopener";
  const src = el("p");
  src.append(link);
  const a = await choose<"update" | "reset">(`${T.appName} ${APP_VERSION}`, [el("p", "", T.aboutBody), el("p", "", T.credits), src], isSingleFile ? [] : [
    { label: T.checkUpdate, value: "update" }, { label: T.resetShell, value: "reset" },
  ]);
  if (a === "reset") await pwa.forceReset();
  if (a === "update") {
    toast(T.checking);
    const r = await pwa.checkForUpdate();
    if (r === "found") offerUpdate();
    toast(r === "found" ? T.updateReady : r === "latest" ? T.latest : T.unavailable);
  }
}

// ---- start -----------------------------------------------------------------------------------------------

async function start(): Promise<void> {
  const saved = readSlot() ?? stageTrial ?? null;
  if (saved !== null) {
    try { present(await load(parseProject(saved, KNOWN_BLOCKS))); net.set(readNet()); }
    catch (e) {
      paused = "bad-save";
      present(await load(newProject()));
      bar("slot", T.badSave((e as Error).message), [
        { label: T.badSaveExport, run: () => void saveFile(fileName(T.fileStem), saved), keep: true },
        { label: T.badSaveDrop, run: () => { paused = null; saveNow(); } },
      ]);
    }
  } else present(await load(project));
  // until here there is no VM: #app starts out inert in index.html, and nobody listens to the keyboard
  $("app").inert = false;
  runtime.start();
  if (isNewerMinor(project.formatVersion)) toast(T.newerMinor);

  onOtherTab((text) => {
    paused = "other-tab";
    bar("slot", T.otherTab, [
      { label: T.otherTabTheirs, run: () => void (async () => { const game = await openText(text); if (game) { paused = null; microbit.leave(); net.set(readNet()); present(game); } })() },
      { label: T.otherTabMine, run: () => { paused = null; writeNet(net.open); saveNow(); } },
    ]);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { if (recording) { left = true; recording.stop(); } flush(); } });
  window.addEventListener("pagehide", flush);

  new ResizeObserver(() => editor.resize()).observe($("code"));
  new ResizeObserver(() => runtime.resize()).observe($("stagebox"));
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) { toast(T.resetDone(APP_VERSION)); url.searchParams.delete("reset"); history.replaceState(null, "", url); }
  setTimeout(() => void keepOwnFiles().catch(() => {}), 10_000); // out of the way of the start; when it does not work out, saving the editor says so
}
void start();
