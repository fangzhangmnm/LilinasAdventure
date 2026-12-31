import type { Shape } from "./tensor/index.ts";
import { type View } from "./tensor-view.ts";
export interface Bar {
    box: HTMLElement; /** It has become another one from outside. */
    show: (v: View) => void;
}
export declare function viewBar(shape: Shape, first: View, change: (v: View) => void): Bar;
/** What stands next to what was tapped, inside the page. */
export declare function setNear(box: HTMLElement, near: DOMRect): void;
export declare function closeBar(): void;
/** One in a window of its own, until something else is pressed. `below`: what else is in it. */
export declare function openBar(bar: Bar, near: DOMRect, ...below: HTMLElement[]): void;
