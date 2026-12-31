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
/** The small white pictures in front of words, 18 high and `wide`. lock: this cannot be changed. number, text, boolean: what it was said to hold (holds.ts). flat: it comes with the engine in two dimensions. */
interface Icon { wide: number; d: string; solid?: true }
const ICONS = {
  lock: { wide: 14, d: LOCK, solid: true },
  number: { wide: 13, d: "M 5 3 L 3.4 15 M 10 3 L 8.4 15 M 1.4 6.8 H 12 M 0.8 11.4 H 11.4" },
  text: { wide: 16, d: "M 8 1.8 V 4.6 M 1.4 5.4 H 14.6 M 11.6 5.6 Q 9.4 12.4 1.8 15.8 M 4.4 5.6 Q 6.6 12.4 14.2 15.8" },
  boolean: { wide: 13, d: "M 1.2 9.8 L 5 13.8 L 11.8 4.6" },
  flat: { wide: 15, d: "M 2.6 3 H 12.4 A 1.4 1.4 0 0 1 13.8 4.4 V 13.6 A 1.4 1.4 0 0 1 12.4 15 H 2.6 A 1.4 1.4 0 0 1 1.2 13.6 V 4.4 A 1.4 1.4 0 0 1 2.6 3 Z" },
} as const satisfies Record<string, Icon>;
export type IconName = keyof typeof ICONS;
/** Between a picture and the words after it. */
export const AFTER_ICON = 4;
/** How much further the words begin with this in front of them. */
export const roomOf = (icon: IconName | undefined): number => (icon ? ICONS[icon].wide + AFTER_ICON : 0);
/** The path that draws it, from its upper left corner. */
export function iconPath(icon: IconName): Readonly<Record<string, string>> {
  const { d, solid }: Icon = ICONS[icon];
  return { d, ...(solid ? { fill: "#fff", stroke: "none" } : { fill: "none", stroke: "#fff" }), "stroke-width": "1.9", "stroke-linecap": "round", "stroke-linejoin": "round" };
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
