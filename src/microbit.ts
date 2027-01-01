// A micro:bit that runs the program Scratch gives for it, or ours (microbit/source/main.cpp), which does the same and has the microphone and the speaker too: what it says over Bluetooth, and what it can be told. The bytes, the angles and when it counts as tilted are those of Scratch's own extension
// (scratch-vm, scratch3_microbit), written down anew. Pure: who is connected to it is microbit-link.ts, what the blocks do with it vm.ts. What the owner chose: ai-docs/workorders/microbit.md.
// created 2026-12-31 by Claude Code
import { type Project, walkBlocks } from "./project.ts";

export const BUTTONS = ["A", "B", "any"] as const;
export const GESTURES = ["moved", "shaken", "jumped"] as const;
export const DIRECTIONS = ["front", "back", "left", "right"] as const;
export const PINS = ["0", "1", "2"] as const;
export const LOUDNESS = ["loud", "quiet"] as const;
/** The sounds it has of its own, in the order it knows them by. */
export const SOUNDS = ["giggle", "happy", "hello", "mysterious", "sad", "slide", "soaring", "spring", "twinkle", "yawn"] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** `on`: all that is so right now, each as what it is and which: "button:A", "gesture:moved", "tilt:left", "pin:0", "sound:loud"; "button:any" and "tilt:any" are of their own, as in Scratch: with A held, B does not make it so again. `tilt`: in degrees.
 *  `sound`: null when it cannot, for it has Scratch's program. `level`: how loud, 0 to 255, and 0 while the microphone is off. `played`: the number of the last sound that came to its end. */
export interface Microbit { on: ReadonlySet<string>; tilt: Readonly<Record<Direction, number>>; sound: { level: number; played: number } | null }

/** From so many degrees on it is tilted. */
const TILTED = 15;
/** Of what it says, about 10 bytes: two angles in tenths of a degree, the high byte first, then the buttons, the pins and the gestures. null: it is too short to be that. */
export function heardFrom(data: DataView): Microbit | null {
  if (data.byteLength < 10) return null;
  const x = data.getInt16(0), y = data.getInt16(2), gestures = data.getUint8(9), whole = (tenths: number): number => Math.round(tenths / 10) + 0; // never -0
  const tilt = { front: whole(-y), back: whole(y), left: whole(-x), right: whole(x) }, a = !!data.getUint8(4), b = !!data.getUint8(5);
  const is: [string, boolean][] = [
    ["button:A", a], ["button:B", b], ["button:any", a || b],
    ...PINS.map((p, i): [string, boolean] => [`pin:${p}`, !!data.getUint8(6 + i)]),
    ["gesture:shaken", !!(gestures & 1)], ["gesture:jumped", !!(gestures & 2)], ["gesture:moved", !!(gestures & 4)],
    ...DIRECTIONS.map((d): [string, boolean] => [`tilt:${d}`, tilt[d] >= TILTED]), ["tilt:any", Math.max(Math.abs(x), Math.abs(y)) >= TILTED * 10],
  ];
  const ours = data.byteLength >= 16 && data.getUint8(10) === 0x4c && data.getUint8(11) === 0x41, heard = ours ? data.getUint8(14) : 0; // "LA"
  is.push(["sound:loud", !!(heard & 1)], ["sound:quiet", !!(heard & 2)]);
  return { on: new Set(is.flatMap(([what, so]) => (so ? [what] : []))), tilt, sound: ours ? { level: data.getUint8(13), played: data.getUint8(15) } : null };
}
export const same = (a: Microbit | null, b: Microbit | null): boolean => a === b || !!a && !!b && a.on.size === b.on.size && [...a.on].every((q) => b.on.has(q)) && DIRECTIONS.every((d) => a.tilt[d] === b.tilt[d]) && a.sound?.level === b.sound?.level && a.sound?.played === b.sound?.played;

/** What a block of these asks for, as it is in Microbit.on. */
export const ASKED: Readonly<Record<string, readonly [what: string, field: string]>> = {
  microbit_whenbutton: ["button", "BUTTON"], microbit_button: ["button", "BUTTON"], microbit_whengesture: ["gesture", "GESTURE"],
  microbit_whentilted: ["tilt", "DIRECTION"], microbit_tilted: ["tilt", "DIRECTION"], microbit_whenpin: ["pin", "PIN"], microbit_whensound: ["sound", "LOUDNESS"],
};
export const MICROBIT_HATS = ["microbit_whenbutton", "microbit_whengesture", "microbit_whentilted", "microbit_whenpin", "microbit_whensound"] as const;
const has = (p: Pick<Project, "sprites">, which: (type: string) => boolean): boolean => p.sprites.some((s) => [...walkBlocks(s.scripts.blocks)].some((b) => which(b.type)));
export const usesMicrobit = (p: Pick<Project, "sprites">): boolean => has(p, (t) => t.startsWith("microbit_"));
/** Its microphone is only on for these: a light beside it says so. */
export const usesMicrophone = (p: Pick<Project, "sprites">): boolean => has(p, (t) => t === "microbit_whensound" || t === "microbit_loudness");

// ---- what it can be told ----
/** 5 x 5 lights from the upper left, row by row, 1 for on. */
export const NO_LEDS = "0".repeat(25), HEART = "0101010101100010101000100";
/** null: it is no picture of that size. */
export function ledsIn(text: string): string | null { const t = text.replace(/\s/g, ""); return /^[01]{25}$/.test(t) ? t : null; }
/** Its first byte says what a message is about. Of what it has no time for, the last about each of these arrives. */
export const about = (bytes: Uint8Array): "microphone" | "sound" | "lights" => (bytes[0]! === 0x90 ? "microphone" : bytes[0]! > 0x90 ? "sound" : "lights");
export const microphoneMessage = (on: boolean): Uint8Array => Uint8Array.of(0x90, on ? 1 : 0);
/** `as`: the number, 1 to 255, that it says when this has been played to its end. */
export const soundMessage = (as: number, which: string): Uint8Array => Uint8Array.of(0x91, as, Math.max(0, (SOUNDS as readonly string[]).indexOf(which)));
/** It plays tones as long as this (s) at most. */
export const LONGEST_TONE = 60;
/** `note` as in MIDI, 69 being 440 Hz. It ends a moment early, or two of the same would be one. */
export function toneMessage(as: number, note: number, seconds: number): Uint8Array {
  const hertz = Math.round(440 * 2 ** ((note - 69) / 12)), ms = Math.round(seconds * 1000), long = ms > 60 ? ms - 20 : ms;
  return Uint8Array.of(0x92, as, hertz >> 8, hertz & 255, long >> 8, long & 255);
}
export const HUSH = Uint8Array.of(0x93);
/** A byte for each row, the light on the left being the lowest bit. */
export const ledsMessage = (leds: string): Uint8Array => Uint8Array.of(0x82, ...[0, 1, 2, 3, 4].map((r) => [...leds.slice(r * 5, r * 5 + 5)].reduce((sum, c, i) => sum + (c === "1" ? 1 << i : 0), 0)));
/** It takes no more at once, and has only these letters. */
export const MOST_LETTERS = 19;
const LETTER = /^[ -~]$/;
/** `cut`: there was more. `odd`: there were letters it does not have, each of which is a question mark now. `seconds`: how long they take to go by, 6 columns for each and 6 more, 0.12 s a column. */
export function textMessage(text: string): { bytes: Uint8Array | null; cut: boolean; odd: boolean; seconds: number } {
  const all = [...text], some = all.slice(0, MOST_LETTERS), odd = some.some((c) => !LETTER.test(c)), sent = some.map((c) => (LETTER.test(c) ? c : "?").charCodeAt(0));
  return { bytes: sent.length ? Uint8Array.of(0x81, ...sent) : null, cut: all.length > some.length, odd, seconds: sent.length ? 0.12 * (6 * sent.length + 6) : 0 };
}
