// What stands on a block and is no block itself, by what one can do with it. The one place that says how each looks; controls.ts draws it, and so does the page
// ai-docs/golden/04-UI规范之积木.svg. All colours come out of the colour they stand on. created 2026-12-29 by Claude Code
/** value: can be changed, white. piece: comes off when it is dragged, so it stands out: lighter, and with a rim under it. press: does something, and says so in words. sign: a + or a − alone, which adds a line or takes its own away; no ring round it, ⊕ is something else. absent: not there yet. */
export type Kind = "value" | "piece" | "press" | "sign" | "absent";
export interface Look { face: string; faceOpacity: number; edge: string; edgeOpacity: number; dash: string; rim: string | null }

/** How far the rim shows under a piece, how high a button is drawn; it can be hit over the whole height of a line. */
export const RIM_HIGH = 2.5, PRESS_HIGH = 24;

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
    case "press": return { ...look, face: "#ffffff", faceOpacity: 0, edge: "#ffffff", edgeOpacity: 0.75 };
    case "sign": return { ...look, face: "#ffffff", faceOpacity: 0, edge: "#ffffff", edgeOpacity: 0 };
    case "absent": return { ...look, face: "#ffffff", faceOpacity: 0.14, edge: "#ffffff", edgeOpacity: 0.7, dash: "5 4" };
  }
}
