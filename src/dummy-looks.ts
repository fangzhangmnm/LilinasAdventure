// What a dummy variable has in front of its name, or instead of one: an animal when it has no name, a dot when it has. An animal goes by a number, which is what is saved; which animal
// that is, is said here and nowhere else. The page ai-docs/golden/04-UI规范之积木.svg draws them from here. No Blockly in here. created 2026-12-30 by Claude Code

/** Everything is white, and about 20 units high; `c` is what shows through, the colour it stands on. (x, m) is the middle. */
type Draw = (x: number, m: number, c: string) => string;
/** `animal`: a number from 1. `spot`: how many around it have the same name, from 0. */
export type Mark = { animal: number } | { spot: number };

const eyes: Draw = (x, m, c) => `<circle cx="${x-2.6}" cy="${m+.6}" r="1.1" fill="${c}"/><circle cx="${x+2.6}" cy="${m+.6}" r="1.1" fill="${c}"/><circle cx="${x}" cy="${m+3}" r="1" fill="${c}"/>`;
/** In the order of T.animals. */
export const ANIMALS: readonly Draw[] = [
  (x, m, c) => `<circle cx="${x-5.4}" cy="${m-5}" r="3.2" fill="#fff"/><circle cx="${x+5.4}" cy="${m-5}" r="3.2" fill="#fff"/><circle cx="${x}" cy="${m+1}" r="7.4" fill="#fff"/>`+eyes(x,m,c), // bear
  (x, m, c) => `<path d="M${x-7.4} ${m-9}l6 3h2.8l6 -3v10a7.4 6.6 0 0 1 -14.8 0Z" fill="#fff"/>`+eyes(x,m,c), // cat
  (x, m, c) => `<ellipse cx="${x-3.2}" cy="${m-6.4}" rx="2.2" ry="5" fill="#fff"/><ellipse cx="${x+3.2}" cy="${m-6.4}" rx="2.2" ry="5" fill="#fff"/><circle cx="${x}" cy="${m+2.6}" r="6.6" fill="#fff"/>`+eyes(x,m+1.6,c), // bunny
  (x, m, c) => `<circle cx="${x-1}" cy="${m}" r="7" fill="#fff"/><path d="M${x+5} ${m-1}l6 2.5 -6 2.5Z" fill="#fff"/><circle cx="${x+1}" cy="${m-1.6}" r="1.2" fill="${c}"/>`, // duck
  (x, m, c) => `<circle cx="${x-4.4}" cy="${m-4.6}" r="3.4" fill="#fff"/><circle cx="${x+4.4}" cy="${m-4.6}" r="3.4" fill="#fff"/><ellipse cx="${x}" cy="${m+2}" rx="8.4" ry="6" fill="#fff"/><circle cx="${x-4.4}" cy="${m-4.6}" r="1.3" fill="${c}"/><circle cx="${x+4.4}" cy="${m-4.6}" r="1.3" fill="${c}"/><path d="M${x-3.6} ${m+3}q3.6 2.6 7.2 0" stroke="${c}" stroke-width="1.2" fill="none"/>`, // frog
  (x, m, c) => `<ellipse cx="${x-1.6}" cy="${m}" rx="7.4" ry="5.6" fill="#fff"/><path d="M${x+3.6} ${m}l6.4 -5.4v10.8Z" fill="#fff"/><circle cx="${x-5}" cy="${m-1}" r="1.2" fill="${c}"/>`, // fish
  (x, m, c) => `<path d="M${x-9.5} ${m+7.5}H${x+5}q4 0 4 -4V${m-3}" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x+8} ${m-4}l-2 -4.5M${x+9.6} ${m-4}l1.6 -4.5" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="${x-2}" cy="${m-.6}" r="6.6" fill="#fff"/><path d="M${x-2} ${m-.6}a1.6 1.6 0 0 1 2.4 1.6a3 3 0 0 1 -5.6 .2a4 4 0 0 1 4 -5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`, // snail
  (x, m, c) => `<ellipse cx="${x-6.6}" cy="${m-2}" rx="4.8" ry="6" fill="#fff"/><ellipse cx="${x+6.6}" cy="${m-2}" rx="4.8" ry="6" fill="#fff"/><path d="M${x-5} ${m-4}a5 5 0 0 1 10 0q0 4.4 -2.4 5.6V${m+7}q0 1.4 1.8 1.2v2.6q-5.6 .6 -5.6 -3.4V${m+1.6}q-3.8 -1.2 -3.8 -5.6Z" fill="#fff" stroke="${c}" stroke-width="1.3"/><circle cx="${x-2.3}" cy="${m-3.4}" r="1.1" fill="${c}"/><circle cx="${x+2.3}" cy="${m-3.4}" r="1.1" fill="${c}"/>`, // elephant
  (x, m, c) => `<path d="M${x-8.4} ${m-8.6}l6.6 1.6 -4.8 5ZM${x+8.4} ${m-8.6}l-6.6 1.6 4.8 5Z" fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="${x}" cy="${m+1}" rx="8.2" ry="7.4" fill="#fff"/><ellipse cx="${x}" cy="${m+3.4}" rx="4.2" ry="2.9" fill="none" stroke="${c}" stroke-width="1.3"/><circle cx="${x-1.5}" cy="${m+3.4}" r=".9" fill="${c}"/><circle cx="${x+1.5}" cy="${m+3.4}" r=".9" fill="${c}"/><circle cx="${x-3.6}" cy="${m-1.8}" r="1.1" fill="${c}"/><circle cx="${x+3.6}" cy="${m-1.8}" r="1.1" fill="${c}"/>`, // pig
  (x, m, c) => `<path d="M${x-9} ${m+3}a7.4 8 0 0 1 14.8 0Z" fill="#fff"/><path d="M${x-6.6} ${m+4}v1.8M${x+2.6} ${m+4}v1.8" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M${x+4} ${m+2.4}h3" stroke="#fff" stroke-width="3"/><circle cx="${x+8.4}" cy="${m}" r="3" fill="#fff"/><circle cx="${x+9.2}" cy="${m-.6}" r=".9" fill="${c}"/><path d="M${x-5.4} ${m+2.6}l2 -4h3.6l2 4M${x-3.4} ${m-1.4}l-1 -2M${x+.2} ${m-1.4}l1 -2" stroke="${c}" stroke-width="1.1" fill="none"/>`, // turtle
  (x, m, c) => `<path d="M${x-9.5} ${m+1.5}a6.6 6.2 0 0 1 12.4 -1.4q1.4 2.6 3.6 1.4v-3l-2.6 -2.6q2.6 -.6 3.8 1q1.2 -1.6 3.6 -1l-2.4 2.8v3.6q-.6 6 -8 6h-4q-6.4 0 -6.4 -6.8Z" fill="#fff"/><circle cx="${x-5.6}" cy="${m+1.4}" r="1.1" fill="${c}"/><path d="M${x-3.6} ${m-6}v-2.4M${x-3.6} ${m-8.2}q-.4 -2.4 -2.8 -1.8M${x-3.6} ${m-8.2}q.4 -2.4 2.8 -1.8" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`, // whale
  (x, m, c) => `<ellipse cx="${x}" cy="${m+2.6}" rx="6.6" ry="4.6" fill="#fff"/><path d="M${x-5.6} ${m+.6}l-3 -3M${x+5.6} ${m+.6}l3 -3M${x-5.6} ${m+5}l-3.2 2.4M${x+5.6} ${m+5}l3.2 2.4M${x-3.4} ${m+6.6}l-1.8 2.6M${x+3.4} ${m+6.6}l1.8 2.6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><path d="M${x-8.4} ${m-5}m-3 -1.6a3.3 3.3 0 1 0 4.6 -1.6l-1.4 2.6ZM${x+8.4} ${m-5}m3 -1.6a3.3 3.3 0 1 1 -4.6 -1.6l1.4 2.6Z" fill="#fff"/><circle cx="${x-2.4}" cy="${m+1.6}" r="1.1" fill="${c}"/><circle cx="${x+2.4}" cy="${m+1.6}" r="1.1" fill="${c}"/>`, // crab
];
const spot = (ringed: boolean, full: boolean): Draw => (x, m) => {
  const core = ringed ? 3 : 4.8;
  return (full ? `<circle cx="${x}" cy="${m}" r="${core}" fill="#fff"/>` : `<circle cx="${x}" cy="${m}" r="${core - 0.4}" fill="none" stroke="#fff" stroke-width="${ringed ? 1.6 : 2.2}"/>`)
    + (ringed ? `<circle cx="${x}" cy="${m}" r="7" fill="none" stroke="#fff" stroke-width="1.6"/>` : "");
};
/** From the outside in; what is further in than that has the last one. */
export const SPOTS: readonly Draw[] = [spot(false, true), spot(false, false), spot(true, true), spot(true, false)];

/** Which of the animals a number is. After the last one it begins again. */
export const animalOf = (n: number): number => (n - 1) % ANIMALS.length;
export const drawingOf = (mark: Mark): Draw => ("animal" in mark ? ANIMALS[animalOf(mark.animal)]! : SPOTS[Math.min(mark.spot, SPOTS.length - 1)]!);
/** The number for a new one: the least that none of the others has. */
export function freeNumber(taken: ReadonlySet<number>): number { let n = 1; while (taken.has(n)) n++; return n; }
