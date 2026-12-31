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
"playPointer"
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
export declare const editorState: () => EditorState;
export declare const can: (action: EditorAction) => boolean;
export declare function setScene(next: string): void;
export declare function setScriptsSize(size: StageSize): void;
/** The game keeps its size; the editor is always small. */
export declare function setStageView(view: StageView): void;
/** Enlarged it is the game, and it still is once it is small again. */
export declare function setStageSize(size: StageSize): void;
