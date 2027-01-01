import type { Keys } from "./ai-keys.ts";
import type { MicrobitWindow } from "./microbit-sheet.ts";
import type { Net } from "./net.ts";
/** What there is to open, in the order it is shown. */
type Thing = "net" | "microbit";
export interface SafetyHooks {
    net: Net;
    openNet: (open: boolean) => void;
    keys: Keys;
    keysChanged: () => void;
    microbit: MicrobitWindow;
}
export interface Safety {
    open: () => void;
    /** A script wanted this, and it was shut. `where`: the place it wanted to go to. */
    wants: (what: Thing, where?: string) => void;
    /** Nobody has wanted anything yet: everything starts anew, or this was opened. */
    forget: (what?: Thing) => void;
    /** Something was opened or shut. */
    paint: () => void;
}
export declare function createSafety(button: HTMLElement, { net, openNet, keys, keysChanged, microbit }: SafetyHooks): Safety;
export {};
