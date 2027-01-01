// How the editor stands right now, and the one table of what may be done in which state. Everyone asks can(); the `play`,
// `editing` and `scripts` classes on <body> are made here for styles.css, and nobody else in src/ reads or writes them
// (test/editor-state.test.mjs). Whether scripts of the project are running is not in here: that is vm.running's own fact.
// created 2026-12-27 by Claude Fable 5.2 · Claude Code
/** The stage as the place where things are put, or as what the player sees. */
export type StageView = "editor" | "game";
/** Beside the scripts, or enlarged over them. */
export type StageSize = "small" | "large";
/** apart: putting things in place and playing are two views of the stage. together: as in Scratch there is one, and a sprite can be dragged while the game runs. */
export type StageMode = "apart" | "together";
/** What of the one who is open is over there: the scripts, how it looks (of the director: the project), or its sounds. */
export type Page = "scripts" | "looks" | "sounds";
export interface EditorState {
  readonly stageView: StageView;
  /** Only the game is ever enlarged. */
  readonly stageSize: StageSize;
  /** Large: the scripts have the whole page, and the stage and the cards are not to be seen. */
  readonly scriptsSize: StageSize;
  readonly page: Page;
  /** The scene whose box is open, and which the editor's stage shows. The scripts are its own or of someone in it, or the director's, who is in none; or of another scene, after the game went on to this one. Not saved. */
  readonly scene: string;
}
export type EditorAction =
  /** The project gets the pointer on the stage: where it is, that it is down, which sprite was clicked. */
  | "playPointer"
  /** Drag a sprite on the stage to put it somewhere. */
  | "dragSprite"
  /** Let go of a sprite on the stage, and the scripts shown become its own. Where the pointer is the game's as well, only one that was dragged. */
  | "pickSprite"
  /** Move and zoom what the stage shows, without touching the project's camera. */
  | "moveEye"
  /** Tab opens the window that finds a block by its name. */
  | "findBlocks"
  /** The keys of the scripts: copy, cut, paste, duplicate, delete, select all, group. */
  | "blockKeys"
  /** Esc makes the stage small again. */
  | "leaveLargeStage";

type Standing = "editor" | "game" | "both" | "large";
const MAY: Readonly<Record<EditorAction, Readonly<Record<Standing, boolean>>>> = {
  playPointer: { editor: false, game: true, both: true, large: true },
  dragSprite: { editor: true, game: false, both: true, large: false },
  pickSprite: { editor: true, game: false, both: true, large: false },
  moveEye: { editor: true, game: false, both: false, large: false },
  findBlocks: { editor: true, game: true, both: true, large: false },
  blockKeys: { editor: true, game: true, both: true, large: false },
  leaveLargeStage: { editor: false, game: false, both: false, large: true },
};
/** These are about the scripts, and only while they are there to be seen. */
const ON_SCRIPTS: readonly EditorAction[] = ["findBlocks", "blockKeys"];

let view: StageView = "editor", large = false, mode: StageMode = "apart", played = false, scene = "", scriptsLarge = false, page: Page = "scripts";
/** together: what the player sees, as long as the scene whose box is open is played; one that is not is put together meanwhile. */
const standing = (): Standing => (large ? "large" : mode === "apart" ? view : played ? "both" : "editor");
function stand(): void {
  document.body.classList.toggle("play", standing() === "large");
  document.body.classList.toggle("editing", standing() === "editor");
}

export const editorState = (): EditorState => ({ stageView: standing() === "editor" ? "editor" : "game", stageSize: large ? "large" : "small", scriptsSize: scriptsLarge ? "large" : "small", page, scene });
export const can = (action: EditorAction): boolean => MAY[action][standing()] && (page === "scripts" || !ON_SCRIPTS.includes(action));
export function setScene(next: string): void { scene = next; }
export function setPage(next: Page): void { page = next; }
export function setScriptsSize(size: StageSize): void { scriptsLarge = size === "large"; document.body.classList.toggle("scripts", scriptsLarge); }
/** The game keeps its size; the editor is always small. */
export function setStageView(next: StageView): void { view = next; if (next === "editor") large = false; stand(); }
/** Enlarged it is the game, and it still is once it is small again. */
export function setStageSize(size: StageSize): void { large = size === "large"; if (large) view = "game"; stand(); }
/** With two views again it is where things are put in place. */
export function setStageMode(next: StageMode): void { if (next !== mode) view = "editor"; mode = next; stand(); }
/** Whether the scene whose box is open is played. Returns whether the stage is another one by that. */
export function setPlayed(on: boolean): boolean { const was = standing(); played = on; stand(); return standing() !== was; }
