// Where a block comes from, and everything that shows it: one line for each. Who draws asks for the line of a block and does what it says, without knowing which origin
// it is; nobody works it out from a colour or a type. What the marks look like is in control-looks.ts; which stand is of which origin, in shelves.ts.
// The page is ai-docs/golden/04-UI规范之积木.svg. No Blockly in here. created 2026-12-30 by Claude Code
import { type IconName, type Look, lookOf } from "./control-looks.ts";

/** A light one: `ink` is what is written on it in, where the others have white; `edge` its outline; `mark` what is of its colour and has white on it, its dummy variables, or stands on it as a picture. */
export interface Light { ink: string; edge: string; mark: string }
/** From the top down, or, `slant`, from the upper left corner to the lower right. */
export interface Sheen { stops: readonly string[]; slant?: true }
/** What its round button in the palette is like, where it is not as its blocks are. */
export interface Button extends Sheen { edge: string }
/** `stamp`: its names have the edge of a stamp. `ring`: a line of this colour inside the edge. `lock`: a padlock in front of its names. `pill`: round at both ends. `sheen`: its blocks go from one colour to the next, and `colour` is for what cannot be drawn so. `gold`: gold fingers at the right edge of its statements, as a card has them that is put into a slot. `note`: a piece of paper that is stuck on and no part of the work, with a dashed outline and one corner folded. `engine`: the picture in front of its blocks, of the engine they come with; the language itself has none. */
export interface Origin { colour: string; engine?: IconName; stamp?: true; ring?: string; lock?: true; pill?: true; light?: Light; sheen?: Sheen; button?: Button; note?: true; gold?: true }
const table = <K extends string>(t: Record<K, Origin>): Readonly<Record<K, Origin>> => t;

/** One of ours is one class: a name in the palette and a colour of its own. The first nine are Scratch's colours, but for `operator`; the next ones were
 * parts of one of those, and are a darker or a greyer one beside it. When scripts run is in two yellows that are close, as in Scratch: what begins them and what they wait for, and control. What comes from outside has one look for all of its classes. */
export const ORIGINS = table({
  // the engine in two dimensions, with its sound and its input: one in three dimensions will have an input of its own
  motion: { colour: "#4c97ff", engine: "flat" }, looks: { colour: "#9966ff", engine: "flat" }, sound: { colour: "#cf63cf", engine: "flat" },
  event: { colour: "#ffbf00" }, control: { colour: "#ffab19" }, sensing: { colour: "#5cb1d6", engine: "flat" },
  operator: { colour: "#1d8576" }, variable: { colour: "#ff8c1a" }, custom: { colour: "#ff6680" }, debug: { colour: "#fffdf0", light: { ink: "#4d4a3f", edge: "#9a9684", mark: "#4d4a3f" }, note: true },
  talk: { colour: "#7446d8", engine: "flat" }, camera: { colour: "#8d7fc4", engine: "flat" }, words: { colour: "#2fae93" },
  // a yellow pencil: lighter than the two yellows, and with dark letters, so that it is not taken for one of them. Its blocks are to end in a band and a pink rubber
  drawing: { colour: "#ffe95e", engine: "flat", light: { ink: "#5d4300", edge: "#c2a21a", mark: "#7a5a00" } },
  constant: { colour: "#ff8c1a", lock: true },
  shared: { colour: "#b8324a", stamp: true },
  science: { colour: "#66738c", ring: "#ffffff" },
  // the first picture of a shader: a block of it does much, and the sums around it are print in a formula
  graphics: { colour: "#7d2670", ring: "#ffdcb8", sheen: { stops: ["#15399e", "#9a1f6e", "#b0470f"], slant: true }, button: { stops: ["#eef1ff", "#fdeef6", "#fff0e2"], slant: true, edge: "#b5478f" } },
  // white paper with blue print, and a relation of learning and ai: all three are about machines
  information: { colour: "#fcfdff", ring: "#8db8ff", light: { ink: "#1c4fb4", edge: "#2f6fe0", mark: "#2f6fe0" } },
  // silver: much is built of it, so it is plain
  learning: { colour: "#e9edf5", ring: "#7f95e6", light: { ink: "#2c3c78", edge: "#8390b0", mark: "#3d5fd9" }, sheen: { stops: ["#f8fafd", "#d9e0ed"] } },
  // a sticker that shimmers: one block does much, and there are few of them
  ai: { colour: "#e6e6f6", ring: "#ffffff", light: { ink: "#4b3472", edge: "#a58cc4", mark: "#7a5bb0" }, sheen: { stops: ["#ffd1ec", "#cfe0ff", "#c9f7ec", "#fff3c4", "#ffd0dc"], slant: true } },
  // a circuit board, with a chip in front
  embedded: { colour: "#4a9a2f", ring: "#ffffff", engine: "chip", gold: true },
});
/** What is written on a block of it is of this colour. */
export const inkOf = (o: Origin | null | undefined): string => o?.light?.ink ?? "#ffffff";
/** What a page fills with to look like a block of it. */
export const paintOf = ({ colour, sheen }: Pick<Origin, "colour" | "sheen">): string => (sheen ? `linear-gradient(${sheen.slant ? "115deg" : "180deg"}, ${sheen.stops.join(", ")})` : colour);
/** The same for its round button, and the edge of that if it is a light one. */
export const buttonOf = (o: Origin): { paint: string; edge: string | undefined } => ({ paint: paintOf(o.button ? { colour: o.colour, sheen: o.button } : o), edge: o.button?.edge ?? o.light?.edge });
const LIGHT: ReadonlyMap<string, Light> = new Map(Object.values(ORIGINS as Readonly<Record<string, Origin>>).flatMap((o) => (o.light ? [[o.colour, o.light] as const] : [])));
/** A dummy variable on a block of this colour: darker, and on a light one of its mark, for what is on it is white. */
export function dummyOn(colour: string): Look {
  const mark = LIGHT.get(colour)?.mark;
  return mark ? { ...lookOf("dummy", mark), face: mark } : lookOf("dummy", colour);
}
/** The dummy variables that blocks of each origin give: whatever else the origin has, they are round and darker. */
export const DUMMIES = Object.fromEntries(Object.entries(ORIGINS).map(([name, o]) => [name, { colour: dummyOn(o.colour).face, pill: true }])) as Readonly<Record<keyof typeof ORIGINS, Origin>>;
