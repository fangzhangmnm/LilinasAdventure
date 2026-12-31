export declare const PAD_BUTTONS: readonly ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "back", "start", "ls", "rs", "up", "down", "left", "right"];
export declare const PAD_AXES: readonly ["leftx", "lefty", "rightx", "righty"];
/** `sticks`: from -1 to 1, right and up being more, as on the stage; as the device says it, which at rest may be a little off 0. */
export interface PadState {
    held: Set<string>;
    sticks: Record<string, number>;
}
export declare function readPads(): PadState;
/** All that can. Not every browser has this, nor every gamepad. */
export declare function rumblePads(strength: number, seconds: number): void;
