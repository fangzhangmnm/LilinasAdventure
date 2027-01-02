// What stands on a block and is no block itself, by what one can do with it, and the marks that say where a block comes from. The one place that says how each looks; controls.ts draws it, and so does the page
// ai-docs/golden/04-UI规范之积木.svg. All colours come out of the colour they stand on. created 2026-12-29 by Claude Code
/** value: can be changed, white. piece: comes off when it is dragged, so it stands out: lighter, and with a rim under it. dummy: a piece that is a dummy variable, darker, for it lies on a block of its own colour. press: does something, and says so in words. sign: a + or a − alone, which adds a line or takes its own away; no ring round it, ⊕ is something else. absent: not there yet. */
export type Kind = "value" | "piece" | "dummy" | "press" | "sign" | "absent";
export interface Look { face: string; faceOpacity: number; edge: string; edgeOpacity: number; dash: string; rim: string | null }

/** How far the corner of a note is folded, and the triangle that shows it, from where the fold begins on the upper edge; and the dashes around it. */
export const FOLD = 14, FOLDED = `v ${FOLD} h ${FOLD} z`, DASHES = "5 4";
/** How far the rim shows under a piece, how high a button is drawn; it can be hit over the whole height of a line. */
export const RIM_HIGH = 2.5, PRESS_HIGH = 24;

/** The edge of what comes from elsewhere, a stamp's: three holes, over a height `h`, on the right side going down or on the left going up. */
export function teeth(h: number, down: boolean): string {
  const k = (down ? h : -h) / 32, r = Math.abs(k) * 2.6;
  return `v ${5.15 * k} ` + [3.05, 3.05, 5.15].map((v) => `a ${r} ${r} 0 0 0 0 ${5.2 * k} v ${v * k} `).join("");
}
export const stamp = (x: number, y: number, w: number, h: number): string => `M ${x} ${y} h ${w} ${teeth(h, true)} h ${-w} ${teeth(h, false)} z`;
/** The line inside a block of another supplier: from where to where it goes, counted from the edge. */
export const RING = { from: 1.4, to: 2.8 };
/** The gold fingers at the right edge of a statement: how much wider it is for them, how wide and from where to where each of the four is in a line of `h`, and their two colours. */
export const GOLD = { room: 10, wide: 9, face: "#f2c14e", edge: "#a87c1a" };
export const fingers = (right: number, h: number): string => [0, 1, 2, 3].map((k) => { const each = (h - 14) / 4; return `M ${right - GOLD.wide} ${7 + k * each + 1.5} h ${GOLD.wide} v ${each - 3} h ${-GOLD.wide} z`; }).join(" ");
/** A padlock: see ICONS. */
const LOCK = "M 3 8 h 8 a 2 2 0 0 1 2 2 v 5 a 2 2 0 0 1 -2 2 h -8 a 2 2 0 0 1 -2 -2 v -5 a 2 2 0 0 1 2 -2 z M 2.4 8.5 v -3 a 4.6 4.6 0 0 1 9.2 0 v 3 h -2.2 v -3 a 2.4 2.4 0 0 0 -4.8 0 v 3 z";
/** A chip that looks at you, as on the button of its stand: three legs on each side, and eyes and mouth that go round the other way, so that they are holes. */
const LEGS = [5.2, 9, 12.8].map((v) => `M ${v - 0.7} .8 h 1.4 v 2.6 h -1.4 z M ${v - 0.7} 14.6 h 1.4 v 2.6 h -1.4 z M .8 ${v - 0.7} h 2.6 v 1.4 h -2.6 z M 14.6 ${v - 0.7} h 2.6 v 1.4 h -2.6 z`).join(" ");
const CHIP = `${LEGS} M 5.4 3.4 h 7.2 a 2 2 0 0 1 2 2 v 7.2 a 2 2 0 0 1 -2 2 h -7.2 a 2 2 0 0 1 -2 -2 v -7.2 a 2 2 0 0 1 2 -2 z M 5.7 8 a 1.1 1.1 0 1 0 2.2 0 a 1.1 1.1 0 1 0 -2.2 0 z M 10.1 8 a 1.1 1.1 0 1 0 2.2 0 a 1.1 1.1 0 1 0 -2.2 0 z M 6.5 10.6 q 2.5 3.6 5 0 q -2.5 1.4 -5 0 z`;
/** The small white pictures in front of words, 18 high and `wide`. lock: this cannot be changed. number, text, boolean, actor, list, dict: declared types. dots: many numbers as a picture. grid: as numbers. clock: time goes by here. chip: it is about a thing outside, a board with a chip. flat: it comes with the engine in two dimensions, a kite, the one on the button of motion (stand-looks.ts). `line`: how thick it is drawn, 1.9 if it does not say. */
interface Icon { wide: number; d: string; solid?: true; line?: number }
const ICONS = {
  lock: { wide: 14, d: LOCK, solid: true, line: 0 },
  number: { wide: 13, d: "M 5 3 L 3.4 15 M 10 3 L 8.4 15 M 1.4 6.8 H 12 M 0.8 11.4 H 11.4" },
  // あ + 文 from the family translate icon (Droid Sans Fallback, Apache-2.0). Shared with the Words stand.
  text: { wide: 18, solid: true, line: 0.64, d: "M5.464 9.04 5.168 8.216Q8.128 8.024 8.128 6.344Q8.128 5.064 6.512 4.656Q5.8 6.712 4.792 7.688Q3.776 8.664 2.912 8.664Q2.312 8.664 1.88 8.2Q1.456 7.728 1.456 7.016Q1.456 5.064 3.816 4.128L3.856 2.856H1.824V2.024L3.064 2.104L3.928 2.064L4.04 0.976L4.864 1.016L4.752 2.024L8.28 1.952L8.312 2.744L4.68 2.856L4.64 3.864L5.616 3.752L5.952 3.792L6.024 3.336L6.856 3.528L6.744 3.904Q9.024 4.464 9.024 6.376Q9.024 8.512 5.464 9.04ZM5.728 4.536 4.6 4.688V5.664L4.488 6.904Q5.24 6 5.728 4.536ZM3.928 7.424Q3.816 6.792 3.816 4.952Q2.24 5.736 2.24 6.976Q2.24 7.312 2.48 7.6Q2.728 7.88 2.992 7.88Q3.4 7.88 3.928 7.424ZM7.864 9.592H11.888L11.144 8.464L11.808 7.992Q12.4 8.696 12.824 9.592H16.616V10.336H15.088Q14.776 11.824 14.096 12.912Q13.408 14.008 12.944 14.28Q14.352 15.336 16.656 16.16L16.184 17.016Q14 16.272 12.24 14.872Q10.6 16.08 8.176 16.976L7.632 16.232Q9.976 15.416 11.576 14.28Q9.976 12.72 9.312 10.336H7.864ZM10.168 10.336Q10.832 12.448 12.28 13.736Q13.728 12.488 14.232 10.336Z" },
  dots: { wide: 14, d: "M 1 2 h 4 v 4 h -4 z M 9 2 h 4 v 4 h -4 z M 5 6 h 4 v 4 h -4 z M 1 10 h 4 v 4 h -4 z M 9 10 h 4 v 4 h -4 z", solid: true, line: 0 },
  grid: { wide: 14, d: "M 1 2.5 h 12 v 12 h -12 z M 1 6.5 h 12 M 1 10.5 h 12 M 5 2.5 v 12 M 9 2.5 v 12", line: 1.2 },
  boolean: { wide: 13, d: "M 1.2 9.8 L 5 13.8 L 11.8 4.6" },
  actor: { wide: 17, d: "M 12 5.1 A 3.5 3.5 0 1 1 5 5.1 A 3.5 3.5 0 1 1 12 5.1 Z M 1.5 16 C 1.5 8.6 15.5 8.6 15.5 16" },
  list: { wide: 18, d: "M 2 3.5 h .5 M 2 9 h .5 M 2 14.5 h .5 M 6.5 3.5 H 17 M 6.5 9 H 13 M 6.5 14.5 H 15", line: 2.2 },
  dict: { wide: 18, d: "M 6 1.8 C 1 1.8 6 9 1 9 C 6 9 1 16.2 6 16.2 M 12 1.8 C 17 1.8 12 9 17 9 C 12 9 17 16.2 12 16.2 M 9 6.5 v .2 M 9 11.3 v .2" },
  clock: { wide: 16, d: "M 14.9 9 A 6.9 6.9 0 1 1 1.1 9 A 6.9 6.9 0 1 1 14.9 9 Z M 8 5 V 9.3 L 11 11", line: 1.8 },
  chip: { wide: 18, d: CHIP, solid: true, line: 0 },
  flat: { wide: 18, d: "M 12.97 5.73 L 17.47 8.11 L 15.26 1.42 Z M 12.16 7.27 L 16.76 9.72 L 8.89 13.41 Z M 10.61 6.45 L 6 4 L 7.35 12.59 Z M 11.43 4.91 L 6.94 2.52 L 13.72 .6 Z M 7.74 12.93 Q 8.16 15.99 5.38 15.5 Q 1.8 14.87 .51 17.36 L 1.2 17.72 Q 2.23 15.74 5.25 16.27 Q 9.07 16.94 8.51 12.83 Z", solid: true, line: 0.6 },
} as const satisfies Record<string, Icon>;
export type IconName = keyof typeof ICONS;
/** Between a picture and the words after it. */
export const AFTER_ICON = 4;
/** How much further the words begin with this in front of them. */
export const roomOf = (icon: IconName | undefined): number => (icon ? ICONS[icon].wide + AFTER_ICON : 0);
/** The path that draws it, from its upper left corner. */
export function iconPath(icon: IconName, ink = "#fff"): Readonly<Record<string, string>> {
  const { d, solid, line = 1.9 }: Icon = ICONS[icon];
  return { d, fill: solid ? ink : "none", stroke: line ? ink : "none", "stroke-width": String(line), "stroke-linecap": "round", "stroke-linejoin": "round" };
}
/** Three dots one above the other, about their middle: taken hold of there, a thing changes its place and does not come off. What comes off stands out instead. */
export const GRIP = [-5.5, 0, 5.5].map((y) => `M -1.5 ${y} a 1.5 1.5 0 1 0 3 0 a 1.5 1.5 0 1 0 -3 0 z`).join(" ");
/** What an empty socket for a question has in it, about its middle. */
export const TICK = "m -6 0 l 4.2 4.6 l 7.8 -9.6";

let short = true;
/** Without the bars of Scratch (setLook in block-look.ts) the ends of values are short, and there is less room around what is written. */
export const compact = (): boolean => short;
export function setCompact(yes: boolean): void { short = yes; }
let vendors = true;
/** Whether the picture of its vendor stands in front of a block. */
export const vendorsShown = (): boolean => vendors;
export function showVendors(yes: boolean): void { vendors = yes; }

/** `share` of `into` in `colour`, both #rrggbb. */
export function mix(colour: string, into: string, share: number): string {
  const part = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(colour, i) * (1 - share) + part(into, i) * share).toString(16).padStart(2, "0")).join("")}`;
}
/** `ink`: what words on this block are written in. */
export function lookOf(kind: Kind, colour: string, ink = "#ffffff"): Look {
  const dark = mix(colour, "#000000", 0.32), look = { faceOpacity: 1, edgeOpacity: 1, dash: "", rim: null };
  switch (kind) {
    case "value": return { ...look, face: "#ffffff", edge: dark };
    case "piece": return { ...look, face: mix(colour, "#ffffff", 0.16), edge: dark, rim: dark };
    case "dummy": return { ...look, face: mix(colour, "#000000", 0.18), edge: dark, rim: dark };
    case "press": return { ...look, face: ink, faceOpacity: 0, edge: ink, edgeOpacity: 0.75 };
    case "sign": return { ...look, face: ink, faceOpacity: 0, edge: ink, edgeOpacity: 0 };
    case "absent": return { ...look, face: ink, faceOpacity: 0.14, edge: ink, edgeOpacity: 0.7, dash: "5 4" };
  }
}
