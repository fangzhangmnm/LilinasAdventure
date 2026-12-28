// How the editor stands right now, and the one table of what may be done in which state. Everyone asks can(); the `play`
// and `editing` classes on <body> are made here for styles.css, and nobody else in src/ reads or writes them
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
  /** The card in front among the scenes: whose box is shown. null: the director's, who has none. Not saved, and it says nothing of what is being played, or whose scripts are open. */
  readonly tab: string | null;
  /** The scene the editor's stage shows: the one in front, or while the director is there the one that was before. */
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
  /** The keys of the scripts: copy, cut, paste, delete, select all, group. */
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

let standing: Standing = "editor", tab: string | null = null, scene = "";
function stand(next: Standing): void {
  standing = next;
  document.body.classList.toggle("play", next === "large");
  document.body.classList.toggle("editing", next === "editor");
}

export const editorState = (): EditorState => ({ stageView: standing === "editor" ? "editor" : "game", stageSize: standing === "large" ? "large" : "small", tab, scene });
export const can = (action: EditorAction): boolean => MAY[action][standing];
/** The id of a scene, or null for the director. */
export function setTab(next: string | null): void { tab = next; scene = next ?? scene; }
/** The game keeps its size; the editor is always small. */
export function setStageView(view: StageView): void { stand(view === "editor" ? "editor" : standing === "large" ? "large" : "game"); }
/** Enlarged it is the game, and it still is once it is small again. */
export function setStageSize(size: StageSize): void { stand(size === "large" ? "large" : standing === "large" ? "game" : standing); }
