import { type Microbit } from "./microbit.ts";
export interface MicrobitWindow {
    readonly connected: boolean;
    /** What the browser calls it. */
    readonly name: string;
    send: (bytes: Uint8Array) => void;
    /** The project has blocks of it, and of its microphone. One that is connected is there all the same: how else would one take it off. */
    wanted: (yes: boolean, microphone: boolean) => void;
    open: () => void;
    leave: () => void;
}
/** `heard`: how it is now; null: it is not there. */
export declare function createMicrobitWindow(button: HTMLButtonElement | null, heard: (now: Microbit | null) => void, changed?: () => void): MicrobitWindow;
