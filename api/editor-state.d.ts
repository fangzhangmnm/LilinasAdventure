/** The stage as the place where things are put, or as what the player sees. */
export type StageView = "editor" | "game";
/** Beside the scripts, or enlarged over them. */
export type StageSize = "small" | "large";
export interface EditorState {
    readonly stageView: StageView;
    /** Only the game is ever enlarged. */
    readonly stageSize: StageSize;
    /** The tab in front: whose box is shown, and which scene the editor's stage shows. null: the director's. Not saved, and it says nothing of what is being played, or whose scripts are open. */
    readonly tab: string | null;
}
export type EditorAction = 
/** The project gets the pointer on the stage: where it is, that it is down, which sprite was clicked. */
"playPointer"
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
export declare const editorState: () => EditorState;
export declare const can: (action: EditorAction) => boolean;
/** The id of a scene, or null for the director. */
export declare function setTab(scene: string | null): void;
/** The game keeps its size; the editor is always small. */
export declare function setStageView(view: StageView): void;
/** Enlarged it is the game, and it still is once it is small again. */
export declare function setStageSize(size: StageSize): void;
