// The picture of each stand of the palette, on its button (palette.ts). Drawn as the animals of dummy-looks.ts are: plump, all white, and what is inside it is cut out, so that
// the colour of the stand shows through. Things and no animals: an animal is a dummy. No Blockly in here. created 2026-12-30 by Claude Code
import type { Stand } from "./shelves.ts";

/** `c` is what shows through. The middle is 0, 0, and it reaches about 10 each way. */
type Draw = (c: string) => string;
const cut = (c: string, width = 1.6): string => `stroke="${c}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
const fat = (width: number): string => cut("#fff", width);

const PICTURES: Record<Stand, Draw> = {
  // a kite
  motion: (c) => `<g transform="translate(2.2 -2.2) rotate(38)"><path d="M0 -8.2L6.4 -1.6 0 8 -6.4 -1.6Z" fill="#fff" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 -9V8.6M-7 -1.6H7" ${cut(c, 1.4)}/></g><path d="M-3.2 4.8Q-4 9 -6.4 7.8T-10 9.6" ${fat(1.6)}/><path d="M-6.6 8l-3.4 -2.4 .4 3.4ZM-6.6 8l2.6 2.8 .8 -3Z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>`,
  // a bubble with three dots
  talk: (c) => `<path d="M-5 -8H5a5 5 0 0 1 5 5v2.4a5 5 0 0 1 -5 5H-.6L-5.6 8.8V4.3A5 5 0 0 1 -10 -.6V-3a5 5 0 0 1 5 -5Z" fill="#fff"/><circle cx="-4.6" cy="-1.8" r="1.4" fill="${c}"/><circle cy="-1.8" r="1.4" fill="${c}"/><circle cx="4.6" cy="-1.8" r="1.4" fill="${c}"/>`,
  // a shirt with a heart
  looks: (c) => `<path d="M-4 -8l-6 3.6 2.4 4.4 2.4 -1.2V8H5.2V-1.2L7.6 0 10 -4.4 4 -8q-4 3.6 -8 0Z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 5.2l-2.7 -2.8a1.6 1.6 0 0 1 2.7 -1.8a1.6 1.6 0 0 1 2.7 1.8Z" fill="${c}"/>`,
  // a film camera with its two reels
  camera: (c) => `<circle cx="-5.2" cy="-5" r="3.8" fill="#fff"/><circle cx="2" cy="-5.6" r="3.2" fill="#fff"/><rect x="-9.4" y="-2.4" width="14" height="10.8" rx="2.6" fill="#fff"/><path d="M5.6 2.4L10 -.4V6.8L5.6 4Z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><circle cx="-5.2" cy="-5" r="1.2" fill="${c}"/><circle cx="2" cy="-5.6" r="1" fill="${c}"/><circle cx="-2.4" cy="3" r="2.5" ${cut(c, 1.5)}/>`,
  // a loudspeaker
  sound: () => `<path d="M-9 -2.8h3.4L.4 -7.6V7.6L-5.6 2.8H-9Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M4 -3.2q2.2 3.2 0 6.4M7 -6q4.2 6 0 12" ${fat(2)}/>`,
  // a hand that points
  sensing: (c) => `<path d="M-2.6 -8.2V3" ${fat(4)}/><path d="M-4.6 0H4.6a3.4 3.4 0 0 1 3.4 3.4V5a5 5 0 0 1 -5 5H-.6q-2.4 0 -4 -2L-8.4 3.4q-.8 -1.6 .6 -2.4t3.2 .6Z" fill="#fff"/><path d="M1.2 -.6V2.8M4.6 0V3" ${cut(c, 1.2)}/>`,
  // round and round
  control: () => `<path d="M6.4 -3.6A7.2 7.2 0 1 0 7 2.6" ${fat(3.4)}/><path d="M8.4 -8.4V-1.6H1.6Z" fill="#fff" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>`,
  // a jar, and there is an x in it
  state: (c) => `<rect x="-6.4" y="-9.4" width="12.8" height="3.8" rx="1.6" fill="#fff"/><path d="M-5.4 -4.6H5.4Q8.6 -3 8.6 0V5.6a3.6 3.6 0 0 1 -3.6 3.6H-5A3.6 3.6 0 0 1 -8.6 5.6V0Q-8.6 -3 -5.4 -4.6Z" fill="#fff"/><path d="M-2.6 -.4L2.6 5M2.6 -.4L-2.6 5" ${cut(c, 2)}/>`,
  // the four of them
  logic: () => `<path d="M-5.2 -8.4V-2M-8.4 -5.2H-2M2 -5.2H8.4M-7.6 2.8L-2.8 7.6M-2.8 2.8L-7.6 7.6M2 5.2H8.4" ${fat(2.6)}/><circle cx="5.2" cy="1.9" r="1.4" fill="#fff"/><circle cx="5.2" cy="8.5" r="1.4" fill="#fff"/>`,
  // a tile with a letter
  words: (c) => `<rect x="-8.8" y="-8.8" width="17.6" height="17.6" rx="4" fill="#fff"/><path d="M-4.4 5L0 -5.2L4.4 5M-2.8 1.8H2.8" ${cut(c, 2.2)}/>`,
  // a piece of a puzzle
  custom: () => `<path d="M-8 -4.4h4.4a3 3 0 1 1 5.2 0H6V.2a3 3 0 1 1 0 5.2V9H-8V5.2a2.6 2.6 0 1 0 0 -4.8Z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>`,
  // an egg that opens
  life: (c) => `<path d="M0 -9.6C4.6 -9.6 7.6 -3 7.6 1.8A7.6 7.8 0 0 1 -7.6 1.8C-7.6 -3 -4.6 -9.6 0 -9.6Z" fill="#fff"/><path d="M-8.4 .2l3.6 2.4L-1.8 -1.2 1.4 2.4 4.4 -1 8.4 1.4" ${cut(c, 1.6)}/>`,
  // a letter
  message: (c) => `<rect x="-9.8" y="-6.8" width="19.6" height="13.8" rx="3" fill="#fff"/><path d="M-7.4 -4L0 1.8 7.4 -4" ${cut(c, 1.8)}/>`,
  // a pocket calculator
  arithmetic: (c) => `<rect x="-7.4" y="-9.4" width="14.8" height="18.8" rx="3" fill="#fff"/><rect x="-4.8" y="-6.8" width="9.6" height="4" rx="1" fill="${c}"/>${[-3.8, 0, 3.8].flatMap((x) => [.6, 4, 7].map((y) => `<circle cx="${x}" cy="${y - .4}" r="1.1" fill="${c}"/>`)).join("")}`,
  // a curve over its axes
  functions: (c) => `<rect x="-9" y="-9" width="18" height="18" rx="4" fill="#fff"/><path d="M-5.6 -6V5.6H6" ${cut(c, 1.4)}/><path d="M-3.4 3C-1 3 -.6 -4 1.4 -4S3.4 1 5.8 -1.6" ${cut(c, 1.8)}/>`,
  // an integral
  higher: () => `<path d="M5.4 -6.8Q4.6 -9 2.4 -8.6Q.4 -8.2 0 -4.6L0 4.6Q-.4 8.2 -2.4 8.6Q-4.6 9 -5.4 6.8" ${fat(3)}/><circle cx="5.4" cy="-6.4" r="1.9" fill="#fff"/><circle cx="-5.4" cy="6.4" r="1.9" fill="#fff"/>`,
  // a die
  probability: (c) => `<rect x="-8.2" y="-8.2" width="16.4" height="16.4" rx="4.4" fill="#fff" transform="rotate(-10)"/><g fill="${c}" transform="rotate(-10)"><circle cx="-4" cy="-4" r="1.6"/><circle cx="4" cy="-4" r="1.6"/><circle r="1.6"/><circle cx="-4" cy="4" r="1.6"/><circle cx="4" cy="4" r="1.6"/></g>`,
  // a flask that bubbles
  nature: (c) => `<path d="M-2.4 -7.6V-2.6L-7.4 5.4Q-8.6 8.8 -5 8.8H5Q8.6 8.8 7.4 5.4L2.4 -2.6V-7.6Z" fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><path d="M-3.8 -8.6H3.8" ${fat(2.4)}/><circle cx="-2.4" cy="4.8" r="1.7" fill="${c}"/><circle cx="2.4" cy="5.8" r="1.1" fill="${c}"/><circle cx="1" cy="1.4" r="1.2" fill="${c}"/>`,
  // the teapot
  graphics: (c) => `<path d="M-6.4 -2.4Q-11 -3 -10 .8Q-9.2 3.8 -5 4.4" ${fat(1.9)}/><path d="M4.6 2.8Q7.6 2 8 -1.4Q8.2 -3.4 10.2 -3.8" ${fat(3)}/><path d="M-6 -3.6H5.6Q7.6 1.2 5.2 5.4Q4.4 7.4 2 7.4H-2.6Q-5 7.4 -5.8 5.4Q-8 1.2 -6 -3.6Z" fill="#fff"/><path d="M-5.2 -4.8Q-.2 -8.2 4.8 -4.8Z" fill="#fff" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/><circle cx="-.2" cy="-8" r="1.6" fill="#fff"/><path d="M-5.4 -4H5" ${cut(c, 1)}/>`,
  // a screen with a nought and a one
  information: (c) => `<rect x="-9.6" y="-8.6" width="19.2" height="13.6" rx="3" fill="#fff"/><path d="M0 5V8M-4.4 8.6H4.4" ${fat(2.6)}/><ellipse cx="-3.2" cy="-1.8" rx="1.9" ry="3" ${cut(c, 1.6)}/><path d="M2.4 -3.8L4.2 -4.8V1.2" ${cut(c, 1.8)}/>`,
  // a chip that looks at you
  embedded: (c) => `<path d="M-3.6 -9.4V9.4M0 -9.4V9.4M3.6 -9.4V9.4M-9.4 -3.6H9.4M-9.4 0H9.4M-9.4 3.6H9.4" ${fat(1.6)}/><rect x="-6.6" y="-6.6" width="13.2" height="13.2" rx="2.8" fill="#fff"/><circle cx="-2.6" cy="-1" r="1.2" fill="${c}"/><circle cx="2.6" cy="-1" r="1.2" fill="${c}"/><path d="M-1.8 2.4q1.8 1.4 3.6 0" ${cut(c, 1.2)}/>`,
};

/** Of one stand, as the text of an <svg>. */
export const pictureOf = (stand: Stand, colour: string): string => `<svg viewBox="-12 -12 24 24" aria-hidden="true">${PICTURES[stand](colour)}</svg>`;
