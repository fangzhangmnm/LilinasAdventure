import { type Microbit } from "./microbit.ts";
export interface MicrobitButton {
    readonly connected: boolean;
    send: (bytes: Uint8Array) => void;
    /** The project has blocks of it, and of its microphone. One that is connected is there all the same: how else would one take it off. */
    wanted: (yes: boolean, microphone: boolean) => void;
    open: () => void;
}
/** `heard`: how it is now; null: it is not there. */
export declare function createMicrobitButton(button: HTMLButtonElement, heard: (now: Microbit | null) => void, changed?: () => void): MicrobitButton;
