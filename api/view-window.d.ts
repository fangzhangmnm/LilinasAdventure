import { type View } from "./view.ts";
/** `button` opens and closes it. `change` gets the whole record each time. */
export declare function createViewWindow(button: HTMLElement, start: View, change: (view: View) => void): void;
