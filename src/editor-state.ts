// How the editor stands right now, and the one table of what may be done in which state. Everyone asks can(); the `play`
// class on <body> is made here for styles.css, and nobody else in src/ reads or writes it (test/editor-state.test.mjs).
// Whether scripts of the project are running is not in here: that is vm.running's own fact.
// created 2026-12-27 by Claude Fable 5.2 · Claude Code
export type StageSize = "small" | "large";
export interface EditorState {
  /** The stage beside the scripts, or enlarged over them. */
  readonly stageSize: StageSize;
}
export type EditorAction =
  /** Drag a sprite on the stage to put it somewhere. */
  | "dragSprite"
  /** Let go of a sprite on the stage, and the scripts shown become its own. */
  | "pickSprite"
  /** Tab opens the window that finds a block by its name. */
  | "findBlocks"
  /** The keys of the scripts: copy, cut, paste, delete, select all, group. */
  | "blockKeys"
  /** Esc makes the stage small again. */
  | "leaveLargeStage";

const MAY: Readonly<Record<EditorAction, Readonly<Record<StageSize, boolean>>>> = {
  dragSprite: { small: true, large: false },
  pickSprite: { small: true, large: false },
  findBlocks: { small: true, large: false },
  blockKeys: { small: true, large: false },
  leaveLargeStage: { small: false, large: true },
};

let state: EditorState = { stageSize: "small" };

export const editorState = (): EditorState => state;
export const can = (action: EditorAction): boolean => MAY[action][state.stageSize];
export function setStageSize(stageSize: StageSize): void {
  state = { ...state, stageSize };
  document.body.classList.toggle("play", stageSize === "large");
}
