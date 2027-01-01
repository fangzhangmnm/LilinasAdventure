import { type Project } from "./project.ts";
export declare const BUTTONS: readonly ["A", "B", "any"];
export declare const GESTURES: readonly ["moved", "shaken", "jumped"];
export declare const DIRECTIONS: readonly ["front", "back", "left", "right"];
export declare const PINS: readonly ["0", "1", "2"];
export declare const LOUDNESS: readonly ["loud", "quiet"];
/** The sounds it has of its own, in the order it knows them by. */
export declare const SOUNDS: readonly ["giggle", "happy", "hello", "mysterious", "sad", "slide", "soaring", "spring", "twinkle", "yawn"];
export type Direction = (typeof DIRECTIONS)[number];
/** `on`: all that is so right now, each as what it is and which: "button:A", "gesture:moved", "tilt:left", "pin:0", "sound:loud"; "button:any" and "tilt:any" are of their own, as in Scratch: with A held, B does not make it so again. `tilt`: in degrees.
 *  `sound`: null when it cannot, for it has Scratch's program. `level`: how loud, 0 to 255, and 0 while the microphone is off. `played`: the number of the last sound that came to its end. */
export interface Microbit {
    on: ReadonlySet<string>;
    tilt: Readonly<Record<Direction, number>>;
    sound: {
        level: number;
        played: number;
    } | null;
}
/** Of what it says, about 10 bytes: two angles in tenths of a degree, the high byte first, then the buttons, the pins and the gestures. null: it is too short to be that. */
export declare function heardFrom(data: DataView): Microbit | null;
export declare const same: (a: Microbit | null, b: Microbit | null) => boolean;
/** What a block of these asks for, as it is in Microbit.on. */
export declare const ASKED: Readonly<Record<string, readonly [what: string, field: string]>>;
export declare const MICROBIT_HATS: readonly ["microbit_whenbutton", "microbit_whengesture", "microbit_whentilted", "microbit_whenpin", "microbit_whensound"];
export declare const usesMicrobit: (p: Pick<Project, "sprites">) => boolean;
/** Its microphone is only on for these: a light beside it says so. */
export declare const usesMicrophone: (p: Pick<Project, "sprites">) => boolean;
/** 5 x 5 lights from the upper left, row by row, 1 for on. */
export declare const NO_LEDS: string, HEART = "0101010101100010101000100";
/** null: it is no picture of that size. */
export declare function ledsIn(text: string): string | null;
/** Its first byte says what a message is about. Of what it has no time for, the last about each of these arrives. */
export declare const about: (bytes: Uint8Array) => "microphone" | "sound" | "lights";
export declare const microphoneMessage: (on: boolean) => Uint8Array;
/** `as`: the number, 1 to 255, that it says when this has been played to its end. */
export declare const soundMessage: (as: number, which: string) => Uint8Array;
/** It plays tones as long as this (s) at most. */
export declare const LONGEST_TONE = 60;
/** `note` as in MIDI, 69 being 440 Hz. It ends a moment early, or two of the same would be one. */
export declare function toneMessage(as: number, note: number, seconds: number): Uint8Array;
export declare const HUSH: Uint8Array<ArrayBuffer>;
/** A byte for each row, the light on the left being the lowest bit. */
export declare const ledsMessage: (leds: string) => Uint8Array;
/** It takes no more at once, and has only these letters. */
export declare const MOST_LETTERS = 19;
/** `cut`: there was more. `odd`: there were letters it does not have, each of which is a question mark now. `seconds`: how long they take to go by, 6 columns for each and 6 more, 0.12 s a column. */
export declare function textMessage(text: string): {
    bytes: Uint8Array | null;
    cut: boolean;
    odd: boolean;
    seconds: number;
};
