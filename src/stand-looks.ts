// The picture of each stand of the palette, on its button (palette.ts). Drawn as the animals of dummy-looks.ts are: plump, all white, and what is inside it is cut out, so that
// the colour of the stand shows through. Things and no animals: an animal is a dummy. No Blockly in here. created 2026-12-30 by Claude Code
import { iconPath } from "./control-looks.ts";
import { ORIGINS, type Origin, inkOf } from "./origins.ts";
import type { Stand, Supplier } from "./shelves.ts";

/** `c` is what shows through. The middle is 0, 0, and it reaches about 10 each way. */
type Draw = (c: string) => string;
const cut = (c: string, width = 1.6): string => `stroke="${c}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
const INK = inkOf(ORIGINS.debug), BLUE = ORIGINS.learning.light!.mark, PLUM = ORIGINS.ai.light!.mark, CODE = ORIGINS.information.light!.mark, PENCIL = ORIGINS.drawing.light!.ink; // of those whose colour is a light one, on which white is not seen
const fat = (width: number): string => cut("#fff", width);

const svg = (inside: string): string => `<svg viewBox="-12 -12 24 24" aria-hidden="true">${inside}</svg>`;

const PICTURES: Record<Stand, Draw> = {
  // a kite up there, on its line: the one that stands on the blocks of the engine in two dimensions
  motion: () => `<g transform="scale(1.16) translate(-9.2 -9)"><path ${Object.entries(iconPath("flat")).map(([k, v]) => `${k}="${v}"`).join(" ")}/></g>`,
  // a bubble with three dots
  talk: (c) => `<path d="M-5 -8H5a5 5 0 0 1 5 5v2.4a5 5 0 0 1 -5 5H-.6L-5.6 8.8V4.3A5 5 0 0 1 -10 -.6V-3a5 5 0 0 1 5 -5Z" fill="#fff"/><circle cx="-4.6" cy="-1.8" r="1.4" fill="${c}"/><circle cy="-1.8" r="1.4" fill="${c}"/><circle cx="4.6" cy="-1.8" r="1.4" fill="${c}"/>`,
  // a shirt with a heart
  looks: (c) => `<path d="M-4 -8l-6 3.6 2.4 4.4 2.4 -1.2V8H5.2V-1.2L7.6 0 10 -4.4 4 -8q-4 3.6 -8 0Z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 5.2l-2.7 -2.8a1.6 1.6 0 0 1 2.7 -1.8a1.6 1.6 0 0 1 2.7 1.8Z" fill="${c}"/>`,
  // a plump pencil, and the line it is drawing: as the turtle of Logo does. In its own colours with a dark edge, for white is not seen on yellow
  drawing: () => `<g transform="translate(1.2 -3) rotate(38) scale(.84)" stroke="${PENCIL}" stroke-width="1.3" stroke-linejoin="round"><path d="M-4.6 -7.4a2.6 2.6 0 0 1 2.6 -2.6H2a2.6 2.6 0 0 1 2.6 2.6V-5.8H-4.6Z" fill="#f58ca4"/><path d="M-4.6 -5.8H4.6V3.4H-4.6Z" fill="#ffc928"/><path d="M-4.6 3.4H4.6L1.5 10.4Q0 12 -1.5 10.4Z" fill="#fff3da"/><path d="M-2 9.1H2L1.5 10.4Q0 12 -1.5 10.4Z" fill="${PENCIL}"/></g><path d="M-4.4 8.8q1.9 -2.6 3.8 0t3.8 0t3.8 -.8" ${cut(PENCIL, 2)}/>`,
  // a film camera with its two reels
  camera: (c) => `<circle cx="-5.2" cy="-5" r="3.8" fill="#fff"/><circle cx="2" cy="-5.6" r="3.2" fill="#fff"/><rect x="-9.4" y="-2.4" width="14" height="10.8" rx="2.6" fill="#fff"/><path d="M5.6 2.4L10 -.4V6.8L5.6 4Z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><circle cx="-5.2" cy="-5" r="1.2" fill="${c}"/><circle cx="2" cy="-5.6" r="1" fill="${c}"/><circle cx="-2.4" cy="3" r="2.5" ${cut(c, 1.5)}/>`,
  // a loudspeaker
  sound: () => `<path d="M-9 -2.8h3.4L.4 -7.6V7.6L-5.6 2.8H-9Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M4 -3.2q2.2 3.2 0 6.4M7 -6q4.2 6 0 12" ${fat(2)}/>`,
  // a finger that touches something, and a ripple
  sensing: () => `<path d="M-7.6 -2.2A7.6 7.6 0 1 1 7.6 -2.2" ${fat(1.9)}/><path d="M-.2 -3.6V4" ${fat(4)}/><path d="M-2.2 1.2H4.2a3.2 3.2 0 0 1 3.2 3.2V6a4.4 4.4 0 0 1 -4.4 4.4H.2q-2 0 -3.4 -1.6L-6.8 4.8q-.8 -1.4 .4 -2.2t2.8 .4L-2.2 4Z" fill="#fff"/>`,
  // a flow chart: where it begins, a question, on or back again. Not the same on both sides: that looked like a robot that walks
  control: () => `<rect x="-7.8" y="-11" width="8" height="4" rx="2" fill="#fff"/><path d="M-3.8 -5.4L1.2 -.8 -3.8 3.8 -8.8 -.8Z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><rect x="-7.8" y="6.4" width="8" height="4.8" rx="1.4" fill="#fff"/><path d="M-3.8 -7V-5M-3.8 3.6V7M1 -.8H8.4V-9H4.6" ${fat(1.8)}/><path d="M2 -9L5.6 -11.6V-6.4Z" fill="#fff" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>`,
  // a notebook, and a pencil that writes in it
  state: (c) => `<rect x="-8.8" y="-9.6" width="15.4" height="19.2" rx="2.4" fill="#fff"/><path d="M-10.2 -5.4H-6.8M-10.2 0H-6.8M-10.2 5.4H-6.8" ${cut(c, 3.4)}/><path d="M-10.4 -5.4H-7M-10.4 0H-7M-10.4 5.4H-7" ${fat(1.5)}/><path d="M-3.8 -4.8H3M-3.8 -.6H.4" ${cut(c, 1.7)}/><g transform="translate(4 4.4) rotate(45)"><path d="M-2 -8.4h4V1.4L0 5.4 -2 1.4Z" fill="#fff" stroke="${c}" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke"/><path d="M-2 -5.6H2" ${cut(c, 1.3)}/></g>`,
  // the four of them
  logic: () => `<path d="M-5.2 -8.4V-2M-8.4 -5.2H-2M2 -5.2H8.4M-7.6 2.8L-2.8 7.6M-2.8 2.8L-7.6 7.6M2 5.2H8.4" ${fat(2.6)}/><circle cx="5.2" cy="1.9" r="1.4" fill="#fff"/><circle cx="5.2" cy="8.5" r="1.4" fill="#fff"/>`,
  // two letters of two languages, as on "translate" and "lyrics-bubble" of the family's icons: outlines out of Droid Sans Fallback (Apache-2.0)
  words: () => `<g transform="translate(-12.2 -13.2)" fill="#fff" stroke="#fff" stroke-width=".8" stroke-linejoin="round"><path d="M7.78 13.25 7.41 12.22Q11.11 11.98 11.11 9.88Q11.11 8.28 9.09 7.77Q8.2 10.34 6.94 11.56Q5.67 12.78 4.59 12.78Q3.84 12.78 3.3 12.2Q2.77 11.61 2.77 10.72Q2.77 8.28 5.72 7.11L5.77 5.52H3.23V4.48L4.78 4.58L5.86 4.53L6 3.17L7.03 3.22L6.89 4.48L11.3 4.39L11.34 5.38L6.8 5.52L6.75 6.78L7.97 6.64L8.39 6.69L8.48 6.12L9.52 6.36L9.38 6.83Q12.23 7.53 12.23 9.92Q12.23 12.59 7.78 13.25ZM8.11 7.62 6.7 7.81V9.03L6.56 10.58Q7.5 9.45 8.11 7.62ZM5.86 11.23Q5.72 10.44 5.72 8.14Q3.75 9.12 3.75 10.67Q3.75 11.09 4.05 11.45Q4.36 11.8 4.69 11.8Q5.2 11.8 5.86 11.23Z"/><path d="M10.78 13.94H15.81L14.88 12.53L15.71 11.94Q16.45 12.82 16.98 13.94H21.72V14.87H19.81Q19.42 16.73 18.57 18.09Q17.71 19.46 17.13 19.8Q18.89 21.12 21.77 22.15L21.18 23.22Q18.45 22.29 16.25 20.54Q14.2 22.05 11.17 23.17L10.49 22.24Q13.42 21.22 15.42 19.8Q13.42 17.85 12.59 14.87H10.78ZM13.66 14.87Q14.49 17.51 16.3 19.12Q18.11 17.56 18.74 14.87Z"/></g>`,
  // a piece of a puzzle
  custom: () => `<path d="M-8 -4.4h4.4a3 3 0 1 1 5.2 0H6V.2a3 3 0 1 1 0 5.2V9H-8V5.2a2.6 2.6 0 1 0 0 -4.8Z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>`,
  // a magnifying glass, and something that beats under it
  debug: () => `<path d="M4.4 4.4L8.8 8.8" ${cut(INK, 4.2)}/><circle cx="-1.8" cy="-1.8" r="7.4" fill="#fff" stroke="${INK}" stroke-width="1.8"/><path d="M-7 -1.4H-4.6L-2.8 -5L-.6 2L1 -1.4H3.4" ${cut(INK, 1.7)}/>`, // in ink: its colour is a light one
  // an egg that opens
  lifecycle: (c) => `<path d="M0 -9.6C4.6 -9.6 7.6 -3 7.6 1.8A7.6 7.8 0 0 1 -7.6 1.8C-7.6 -3 -4.6 -9.6 0 -9.6Z" fill="#fff"/><path d="M-8.4 .2l3.6 2.4L-1.8 -1.2 1.4 2.4 4.4 -1 8.4 1.4" ${cut(c, 1.6)}/>`,
  // a letter
  message: (c) => `<rect x="-9.8" y="-6.8" width="19.6" height="13.8" rx="3" fill="#fff"/><path d="M-7.4 -4L0 1.8 7.4 -4" ${cut(c, 1.8)}/>`,
  // a pocket calculator
  arithmetic: (c) => `<rect x="-7.4" y="-9.4" width="14.8" height="18.8" rx="3" fill="#fff"/><rect x="-4.8" y="-6.8" width="9.6" height="4" rx="1" fill="${c}"/>${[-3.8, 0, 3.8].flatMap((x) => [.6, 4, 7].map((y) => `<circle cx="${x}" cy="${y - .4}" r="1.1" fill="${c}"/>`)).join("")}`,
  // a curve over its axes
  functions: (c) => `<rect x="-9" y="-9" width="18" height="18" rx="4" fill="#fff"/><path d="M-5.6 -6V5.6H6" ${cut(c, 1.4)}/><path d="M-3.4 3C-1 3 -.6 -4 1.4 -4S3.4 1 5.8 -1.6" ${cut(c, 1.8)}/>`,
  // an integral
  higher: () => `<path d="M5.4 -6.8Q4.6 -9 2.4 -8.6Q.4 -8.2 0 -4.6L0 4.6Q-.4 8.2 -2.4 8.6Q-4.6 9 -5.4 6.8" ${fat(3)}/><circle cx="5.4" cy="-6.4" r="1.9" fill="#fff"/><circle cx="-5.4" cy="6.4" r="1.9" fill="#fff"/>`,
  // a matrix of two by two, with the diagonal in it
  linear: () => `<path d="M-5.2 -8.8H-8.6V8.8H-5.2M5.2 -8.8H8.6V8.8H5.2" ${fat(2.4)}/><circle cx="-3" cy="-3.6" r="2.3" fill="#fff"/><circle cx="3" cy="3.6" r="2.3" fill="#fff"/><circle cx="3" cy="-3.6" r="1.1" fill="#fff"/><circle cx="-3" cy="3.6" r="1.1" fill="#fff"/>`,
  // a die
  probability: (c) => `<rect x="-8.2" y="-8.2" width="16.4" height="16.4" rx="4.4" fill="#fff" transform="rotate(-10)"/><g fill="${c}" transform="rotate(-10)"><circle cx="-4" cy="-4" r="1.6"/><circle cx="4" cy="-4" r="1.6"/><circle r="1.6"/><circle cx="-4" cy="4" r="1.6"/><circle cx="4" cy="4" r="1.6"/></g>`,
  // a flask that bubbles
  nature: (c) => `<path d="M-2.4 -7.6V-2.6L-7.4 5.4Q-8.6 8.8 -5 8.8H5Q8.6 8.8 7.4 5.4L2.4 -2.6V-7.6Z" fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><path d="M-3.8 -8.6H3.8" ${fat(2.4)}/><circle cx="-2.4" cy="4.8" r="1.7" fill="${c}"/><circle cx="2.4" cy="5.8" r="1.1" fill="${c}"/><circle cx="1" cy="1.4" r="1.2" fill="${c}"/>`,
  // a graphics card with its two fans, in the colours of its blocks
  graphics: () => {
    const stops = ["#2347c0", "#b0247e", "#d2560f"], card = 'fill="url(#la-card)"';
    return `<defs><linearGradient id="la-card" gradientUnits="userSpaceOnUse" x1="-11" y1="-6" x2="11" y2="6">${stops.map((q, i) => `<stop offset="${i / 2}" stop-color="${q}"/>`).join("")}</linearGradient></defs><path d="M-10.3 -8.3H-9.4a.9 .9 0 0 1 .9 .9V8.6a.9 .9 0 0 1 -1.8 0V-6.5H-11a.9 .9 0 0 1 0 -1.8Z" ${card}/><rect x="-7.6" y="-6.6" width="18.4" height="11.2" rx="1.8" ${card}/><path d="M-5.6 4H5V6.6H-5.6Z" ${card}/>${[-2.8, 6].map((x) => `<circle cx="${x}" cy="-1" r="3.9" fill="#fdf0f2"/>${[0, 120, 240].map((a) => `<path d="M0 0Q-.4 -3 2.2 -3Q2.6 -.8 0 0Z" fill="${stops[1]}" stroke="${stops[1]}" stroke-width=".5" stroke-linejoin="round" transform="translate(${x} -1) rotate(${a})"/>`).join("")}`).join("")}`;
  },
  // a nought and a one
  encoding: () => `<ellipse cx="-4.6" rx="3.5" ry="6.2" ${cut(CODE, 2.7)}/><path d="M3.2 -3.8L6.6 -6.2V6.2" ${cut(CODE, 2.9)}/>`,
  cryptography: () => `<circle cx="-5" r="4.2" ${cut(CODE, 2.8)}/><path d="M-.6 0H9.2M5 0V4M9.2 0V4.6" ${cut(CODE, 2.8)}/>`,
  // a die with a shoot growing out of it: the same seed, the same throws
  chance: (c) => `<rect x="-7" y="-3" width="14" height="12.4" rx="3.4" fill="${CODE}"/><g fill="${c}"><circle cx="-3.3" cy=".4" r="1.4"/><circle cy="3.2" r="1.4"/><circle cx="3.3" cy="6" r="1.4"/></g><path d="M0 -3V-6.4" ${cut(CODE, 1.8)}/><path d="M0 -6Q-.6 -10 -5.4 -9.8Q-4.8 -6 0 -6Q.4 -9.4 5 -9.4Q4.6 -6 0 -6Z" fill="${CODE}" stroke="${CODE}" stroke-width=".8" stroke-linejoin="round"/>`,
  // a weight on a spring
  dynamics: () => `<path d="M-7.6 -9.6H7.6M0 -9.6V-7.8L5 -6.2L-5 -3.6L5 -1L-5 1.6L0 3.2" ${fat(2)}/><rect x="-5" y="3.4" width="10" height="6.8" rx="2.2" fill="#fff"/>`,
  // a small network: two in, two between, one out
  learning: () => `<path d="M-7.6 -5.4H0L7.6 0 0 5.4H-7.6L0 -5.4M-7.6 -5.4L0 5.4" ${cut(BLUE, 1.5)}/>${[[-7.6, -5.4], [-7.6, 5.4], [0, -5.4], [0, 5.4], [7.6, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${BLUE}"/>`).join("")}`,
  // rough on the left, smooth on the right
  signals: () => `<path d="M-10.6 1L-8.8 -5.4L-7 3.6L-5.2 -6.6L-3.4 4.4L-1.6 -2C0 -8.6 2.8 -8.6 4.4 0S8.6 8.4 10.6 1" ${fat(2.5)}/>`,
  // somebody big, soft and clean, who waves: white all over with a thin line around, and two eyes on one line
  ai: () => {
    const legs = "M-3.3 6V9.2M3.3 6V9.2", arms = "M-6 -1Q-9.4 1 -8.8 4.8M6 0Q9.4 -1.4 9.4 -5.8", body = '<path d="M0 -4C5 -4 7.4 -1 7.4 2.8S4.8 8.8 0 8.8S-7.4 6.8 -7.4 2.8S-5 -4 0 -4Z"', head = '<ellipse cy="-6.6" rx="5.6" ry="4"';
    const limbs = (more: number, c: string): string => `<path d="${legs}" ${cut(c, 4.2 + more)}/><path d="${arms}" ${cut(c, 3.4 + more)}/>`;
    return `${limbs(1.8, PLUM)}${body} fill="${PLUM}" stroke="${PLUM}" stroke-width="1.8"/>${limbs(0, "#fff")}${body} fill="#fff"/>${head} fill="#fff" stroke="${PLUM}" stroke-width=".9"/><path d="M-2.6 -6.6H2.6" ${cut(PLUM, 0.9)}/><circle cx="-2.6" cy="-6.6" r="1.2" fill="${PLUM}"/><circle cx="2.6" cy="-6.6" r="1.2" fill="${PLUM}"/>`;
  },
  // a chip that looks at you
  microbit: (c) => `<path d="M-3.6 -9.4V9.4M0 -9.4V9.4M3.6 -9.4V9.4M-9.4 -3.6H9.4M-9.4 0H9.4M-9.4 3.6H9.4" ${fat(1.6)}/><rect x="-6.6" y="-6.6" width="13.2" height="13.2" rx="2.8" fill="#fff"/><circle cx="-2.6" cy="-1" r="1.2" fill="${c}"/><circle cx="2.6" cy="-1" r="1.2" fill="${c}"/><path d="M-1.8 2.4q1.8 1.4 3.6 0" ${cut(c, 1.2)}/>`,
};

/** Of one stand, as the text of an <svg>. */
export const pictureOf = (stand: Stand, colour: string): string => svg(PICTURES[stand](colour));

/** Of a supplier whose stands are folded up. */
export const SUPPLIER_LOOKS: Partial<Record<Supplier["key"], { origin: Origin; picture: string }>> = {
  science: { origin: ORIGINS.science, picture: svg(PICTURES.arithmetic(ORIGINS.science.colour)) },
  // a screen with a nought and a one
  information: { origin: ORIGINS.information, picture: svg(`<rect x="-9.6" y="-8.6" width="19.2" height="13.6" rx="3" fill="${CODE}"/><path d="M0 5V8M-4.4 8.6H4.4" ${cut(CODE, 2.6)}/><ellipse cx="-3.2" cy="-1.8" rx="1.9" ry="3" ${fat(1.6)}/><path d="M2.4 -3.8L4.2 -4.8V1.2" ${fat(1.8)}/>`) },
};
