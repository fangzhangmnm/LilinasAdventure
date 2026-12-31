// What a dummy variable has in front of its name, or instead of one: an animal when it has no name, a dot when it has. An animal goes by a number, which is what is saved: the first,
// the second, and no more than that. Which animal that is now, animals.ts says. The page ai-docs/golden/04-UI规范之积木.svg draws them from here. No Blockly in here. created 2026-12-30 by Claude Code
import { type Animal, PICTURES } from "./animals.ts";

/** Everything is white, and about 20 units high; `c` is what shows through, the colour it stands on. (x, m) is the middle. */
type Draw = (x: number, m: number, c: string) => string;
/** `animal`: a number from 1. `spot`: how many around it have the same name, from 0. */
export type Mark = { animal: number } | { spot: number };

const NAMES = Object.keys(PICTURES) as Animal[];
/** In the order they are dealt out. */
export const ANIMALS: readonly Draw[] = NAMES.map((name) => (x, m, c) => `<g transform="translate(${x} ${m})">${PICTURES[name](c)}</g>`);
const spot = (ringed: boolean, full: boolean): Draw => (x, m) => {
  const core = ringed ? 3 : 4.8;
  return (full ? `<circle cx="${x}" cy="${m}" r="${core}" fill="#fff"/>` : `<circle cx="${x}" cy="${m}" r="${core - 0.4}" fill="none" stroke="#fff" stroke-width="${ringed ? 1.6 : 2.2}"/>`)
    + (ringed ? `<circle cx="${x}" cy="${m}" r="7" fill="none" stroke="#fff" stroke-width="1.6"/>` : "");
};
/** From the outside in; what is further in than that has the last one. */
export const SPOTS: readonly Draw[] = [spot(false, true), spot(false, false), spot(true, true), spot(true, false)];

const placeOf = (n: number): number => (n - 1) % ANIMALS.length;
/** Which animal the nth is. After the last one it begins again. */
export const animalOf = (n: number): Animal => NAMES[placeOf(n)]!;
export const drawingOf = (mark: Mark): Draw => ("animal" in mark ? ANIMALS[placeOf(mark.animal)]! : SPOTS[Math.min(mark.spot, SPOTS.length - 1)]!);
/** The number for a new one: the least that none of the others has. */
export function freeNumber(taken: ReadonlySet<number>): number { let n = 1; while (taken.has(n)) n++; return n; }
