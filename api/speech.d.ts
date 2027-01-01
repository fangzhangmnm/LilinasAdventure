import type { Pen } from "./canvas.ts";
import type { Size } from "./geometry.ts";
import type { Line, Question, Speech } from "./vm.ts";
export declare const FONT = "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
type G = Pen;
export interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}
/** Draws that costume into the square. */
export type Portrait = (costumeId: string, x: number, y: number, side: number) => void;
/** What is said, and how. `name`: of who says it; nothing: it is told. */
export interface Said {
    text: string;
    thought: boolean;
    speech: Speech;
    name: string;
    waits: boolean;
}
/** A question that is being drawn. `over`: the pointer is there, in the units and from the corner that everything is drawn in. What can be answered, and where, comes back in `slots`: where it is typed, or each thing to be
    picked, in their order. */
export interface Asked {
    of: Pick<Question, "items" | "draft">;
    over: (b: Box) => boolean;
    slots: Box[];
}
/** `at`: the frame of who says it; `within`: what is looked at. Returns where it is. */
export declare function drawBubble(g: G, { text, thought, speech }: Said, at: {
    left: number;
    right: number;
    top: number;
}, within: Box, portrait: Portrait, asked?: Asked): Box;
/** From here on 0, 0 is the corner of the screen. The box gets higher when more is said. */
export declare function drawBox(g: G, { text, thought, speech, name, waits }: Said, screen: Size, portrait: Portrait, asked?: Asked): void;
/** The latest lines, as many as there is room for; the ones before them have gone off at the top. `nameOf`: of who said a line. */
export declare function drawPage(g: G, page: readonly Line[], nameOf: (id: string) => string, waits: boolean, screen: Size, portrait: Portrait, asked?: Asked & {
    speech: Speech;
}): void;
export {};
