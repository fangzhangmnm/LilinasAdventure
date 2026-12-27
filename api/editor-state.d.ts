export type StageSize = "small" | "large";
export interface EditorState {
    /** The stage beside the scripts, or enlarged over them. */
    readonly stageSize: StageSize;
}
export type EditorAction = 
/** Drag a sprite on the stage to put it somewhere. */
"dragSprite"
/** Let go of a sprite on the stage, and the scripts shown become its own. */
 | "pickSprite"
/** Tab opens the window that finds a block by its name. */
 | "findBlocks"
/** The keys of the scripts: copy, cut, paste, delete, select all, group. */
 | "blockKeys"
/** Esc makes the stage small again. */
 | "leaveLargeStage";
export declare const editorState: () => EditorState;
export declare const can: (action: EditorAction) => boolean;
export declare function setStageSize(stageSize: StageSize): void;
