// What stands on a block and is no block itself, by what one can do with it, and the marks that say where a block comes from. The one place that says how each looks; controls.ts draws it, and so does the page
// ai-docs/golden/04-UI规范之积木.svg. All colours come out of the colour they stand on. created 2026-12-29 by Claude Code
/** value: can be changed, white. piece: comes off when it is dragged, so it stands out: lighter, and with a rim under it. dummy: a piece that is a dummy variable, darker, for it lies on a block of its own colour. press: does something, and says so in words. sign: a + or a − alone, which adds a line or takes its own away; no ring round it, ⊕ is something else. absent: not there yet. */
export type Kind = "value" | "piece" | "dummy" | "press" | "sign" | "absent";
export interface Look { face: string; faceOpacity: number; edge: string; edgeOpacity: number; dash: string; rim: string | null }

/** How far the rim shows under a piece, how high a button is drawn; it can be hit over the whole height of a line. */
export const RIM_HIGH = 2.5, PRESS_HIGH = 24;

/** The edge of what comes from elsewhere, a stamp's: three holes, over a height `h`, on the right side going down or on the left going up. */
export function teeth(h: number, down: boolean): string {
  const k = (down ? h : -h) / 32, r = Math.abs(k) * 2.6;
  return `v ${5.15 * k} ` + [3.05, 3.05, 5.15].map((v) => `a ${r} ${r} 0 0 0 0 ${5.2 * k} v ${v * k} `).join("");
}
export const stamp = (x: number, y: number, w: number, h: number): string => `M ${x} ${y} h ${w} ${teeth(h, true)} h ${-w} ${teeth(h, false)} z`;
/** The white line inside a block of another supplier: from where to where it goes, counted from the edge. */
export const RING = { from: 1.4, to: 2.8 };
/** A padlock: see ICONS. */
const LOCK = "M 3 8 h 8 a 2 2 0 0 1 2 2 v 5 a 2 2 0 0 1 -2 2 h -8 a 2 2 0 0 1 -2 -2 v -5 a 2 2 0 0 1 2 -2 z M 2.4 8.5 v -3 a 4.6 4.6 0 0 1 9.2 0 v 3 h -2.2 v -3 a 2.4 2.4 0 0 0 -4.8 0 v 3 z";
/** The small white pictures in front of words, 18 high and `wide`. lock: this cannot be changed. number, text, boolean: what it was said to hold (holds.ts). flat: it comes with the engine in two dimensions, a kite, the one on the button of motion (stand-looks.ts). `line`: how thick it is drawn, 1.9 if it does not say. */
interface Icon { wide: number; d: string; solid?: true; line?: number }
const ICONS = {
  lock: { wide: 14, d: LOCK, solid: true, line: 0 },
  number: { wide: 13, d: "M 5 3 L 3.4 15 M 10 3 L 8.4 15 M 1.4 6.8 H 12 M 0.8 11.4 H 11.4" },
  text: { wide: 16, d: "M 8 1.8 V 4.6 M 1.4 5.4 H 14.6 M 11.6 5.6 Q 9.4 12.4 1.8 15.8 M 4.4 5.6 Q 6.6 12.4 14.2 15.8" },
  boolean: { wide: 13, d: "M 1.2 9.8 L 5 13.8 L 11.8 4.6" },
  flat: { wide: 18, d: "M 13.91 4.58 L 17.25 6.36 L 15.62 1.38 Z M 13.09 6.12 L 16.55 7.96 L 10.64 10.73 Z M 11.55 5.3 L 8.09 3.46 L 9.1 9.91 Z M 12.37 3.76 L 9.03 1.98 L 14.07 .56 Z M 9.66 10.16 Q 10.52 14.48 6.79 13.97 Q 2.21 13.35 .94 17.14 L 1.68 17.39 Q 2.74 14.2 6.69 14.74 Q 11.5 15.4 10.42 10.01 Z", solid: true, line: 0.6 },
} as const satisfies Record<string, Icon>;
export type IconName = keyof typeof ICONS;
/** Between a picture and the words after it. */
export const AFTER_ICON = 4;
/** How much further the words begin with this in front of them. */
export const roomOf = (icon: IconName | undefined): number => (icon ? ICONS[icon].wide + AFTER_ICON : 0);
/** The path that draws it, from its upper left corner. */
export function iconPath(icon: IconName): Readonly<Record<string, string>> {
  const { d, solid, line = 1.9 }: Icon = ICONS[icon];
  return { d, fill: solid ? "#fff" : "none", stroke: line ? "#fff" : "none", "stroke-width": String(line), "stroke-linecap": "round", "stroke-linejoin": "round" };
}
/** Three dots one above the other, about their middle: taken hold of there, a thing changes its place and does not come off. What comes off stands out instead. */
export const GRIP = [-5.5, 0, 5.5].map((y) => `M -1.5 ${y} a 1.5 1.5 0 1 0 3 0 a 1.5 1.5 0 1 0 -3 0 z`).join(" ");
/** What an empty socket for a question has in it, about its middle. */
export const TICK = "m -6 0 l 4.2 4.6 l 7.8 -9.6";

/** `share` of `into` in `colour`, both #rrggbb. */
export function mix(colour: string, into: string, share: number): string {
  const part = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(colour, i) * (1 - share) + part(into, i) * share).toString(16).padStart(2, "0")).join("")}`;
}
export function lookOf(kind: Kind, colour: string): Look {
  const dark = mix(colour, "#000000", 0.32), look = { faceOpacity: 1, edgeOpacity: 1, dash: "", rim: null };
  switch (kind) {
    case "value": return { ...look, face: "#ffffff", edge: dark };
    case "piece": return { ...look, face: mix(colour, "#ffffff", 0.16), edge: dark, rim: dark };
    case "dummy": return { ...look, face: mix(colour, "#000000", 0.18), edge: dark, rim: dark };
    case "press": return { ...look, face: "#ffffff", faceOpacity: 0, edge: "#ffffff", edgeOpacity: 0.75 };
    case "sign": return { ...look, face: "#ffffff", faceOpacity: 0, edge: "#ffffff", edgeOpacity: 0 };
    case "absent": return { ...look, face: "#ffffff", faceOpacity: 0.14, edge: "#ffffff", edgeOpacity: 0.7, dash: "5 4" };
  }
}
