import type { StageView } from "./editor-state.ts";
import { type View } from "./view.ts";
export interface Looks {
    now: () => View;
    set: (some: Partial<View>) => void;
}
/** How scripts are drawn. */
export declare function createScriptsWindow(button: HTMLElement, { now, set }: Looks): void;
/** What can be looked at, or done, while things are put in place only. */
export interface StageLooks extends Looks {
    /** The stage looks where the camera of the scene looks. */
    following: () => boolean;
    follow: () => void;
    shapes: () => boolean;
    showShapes: (on: boolean) => void;
    view: () => StageView;
    turn: (to: StageView) => void;
}
/** What the stage shows. Large pictures for what is wanted often; the rest is folded up under them. Returns what paints it anew after something was changed elsewhere. */
export declare function createStageWindow(button: HTMLElement, beside: HTMLElement, { now, set, ...stage }: StageLooks): () => void;
