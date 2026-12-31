// How the editor stands right now, and the one table of what may be done in which state. Everyone asks can(); the `play`,
// `editing` and `scripts` classes on <body> are made here for styles.css, and nobody else in src/ reads or writes them
// (test/editor-state.test.mjs). Whether scripts of the project are running is not in here: that is vm.running's own fact.
// created 2026-12-27 by Claude Fable 5.2 · Claude Code
/** The stage as the place where things are put, or as what the player sees. */
export type StageView = "editor" | "game";
/** Beside the scripts, or enlarged over them. */
export type StageSize = "small" | "large";
export interface EditorState {
  readonly stageView: StageView;
  /** Only the game is ever enlarged. */
  readonly stageSize: StageSize;
  /** Large: the scripts have the whole page, and the stage and the cards are not to be seen. */
  readonly scriptsSize: StageSize;
  /** The scene whose box is open, and which the editor's stage shows. The scripts are its own or of someone in it, or the director's, who is in none; or of another scene, after the game went on to this one. Not saved. */
  readonly scene: string;
}
export type EditorAction =
  /** The project gets the pointer on the stage: where it is, that it is down, which sprite was clicked. */
  | "playPointer"
  /** Drag a sprite on the stage to put it somewhere. */
  | "dragSprite"
  /** Let go of a sprite on the stage, and the scripts shown become its own. */
  | "pickSprite"
  /** Move and zoom what the stage shows, without touching the project's camera. */
  | "moveEye"
  /** Tab opens the window that finds a block by its name. */
  | "findBlocks"
  /** The keys of the scripts: copy, cut, paste, duplicate, delete, select all, group. */
  | "blockKeys"
  /** Esc makes the stage small again. */
  | "leaveLargeStage";

type Standing = "editor" | "game" | "large";
const MAY: Readonly<Record<EditorAction, Readonly<Record<Standing, boolean>>>> = {
  playPointer: { editor: false, game: true, large: true },
  dragSprite: { editor: true, game: false, large: false },
  pickSprite: { editor: true, game: false, large: false },
  moveEye: { editor: true, game: false, large: false },
  findBlocks: { editor: true, game: true, large: false },
  blockKeys: { editor: true, game: true, large: false },
  leaveLargeStage: { editor: false, game: false, large: true },
};

let standing: Standing = "editor", scene = "", scriptsLarge = false;
function stand(next: Standing): void {
  standing = next;
  document.body.classList.toggle("play", next === "large");
  document.body.classList.toggle("editing", next === "editor");
}

export const editorState = (): EditorState => ({ stageView: standing === "editor" ? "editor" : "game", stageSize: standing === "large" ? "large" : "small", scriptsSize: scriptsLarge ? "large" : "small", scene });
export const can = (action: EditorAction): boolean => MAY[action][standing];
export function setScene(next: string): void { scene = next; }
export function setScriptsSize(size: StageSize): void { scriptsLarge = size === "large"; document.body.classList.toggle("scripts", scriptsLarge); }
/** The game keeps its size; the editor is always small. */
export function setStageView(view: StageView): void { stand(view === "editor" ? "editor" : standing === "large" ? "large" : "game"); }
/** Enlarged it is the game, and it still is once it is small again. */
export function setStageSize(size: StageSize): void { stand(size === "large" ? "large" : standing === "large" ? "game" : standing); }
