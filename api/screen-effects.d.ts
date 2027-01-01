import { type Pen, type Sheet } from "./canvas.ts";
import { type Look } from "./looks.ts";
/** Whether there is anything to do to the picture. */
export declare const isPlain: (look: Look) => boolean;
export interface ScreenEffects {
    /** A canvas as large as that, empty, to draw the picture on. There is one of each size that was used last. */
    layer: (width: number, height: number) => {
        sheet: Sheet;
        pen: Pen;
    };
    /** What is on it with this look, all but how see-through and how stretched it is. Good until the next one. `unit`: pixels for one unit of the stage. */
    apply: (layer: {
        sheet: Sheet;
        pen: Pen;
    }, look: Look, unit: number) => Sheet;
}
/** The card is only asked for when it is needed. `card`: false does without it. */
export declare function createScreenEffects(card?: boolean): ScreenEffects;
