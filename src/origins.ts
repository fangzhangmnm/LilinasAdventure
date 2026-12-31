// Where a block comes from, and everything that shows it: one line for each. Who draws asks for the line of a block and does what it says, without knowing which origin
// it is; nobody works it out from a colour or a type. What the marks look like is in control-looks.ts; which stand is of which origin, in shelves.ts.
// The page is ai-docs/golden/04-UI规范之积木.svg. No Blockly in here. created 2026-12-30 by Claude Code
import { type IconName, lookOf } from "./control-looks.ts";

/** `stamp`: its names have the edge of a stamp. `ring`: a white line inside the edge. `lock`: a padlock in front of its names. `pill`: round at both ends. `ink`: its blocks are light, and what is white on the others, words, pictures, buttons, is of this dark colour; the edge is a thick frame, for so light a block would not stand out from the paper. `engine`: the picture in front of its blocks, of the engine they come with; the language itself has none. */
export interface Origin { colour: string; engine?: IconName; stamp?: true; ring?: true; lock?: true; pill?: true; ink?: string }
const table = <K extends string>(t: Record<K, Origin>): Readonly<Record<K, Origin>> => t;

/** One of ours is one class: a name in the palette and a colour of its own. The first nine are Scratch's colours, but for `operator`; the next four were
 * parts of one of those, and are a darker or a greyer one beside it. What comes from outside has one colour for all of its classes. */
export const ORIGINS = table({
  // the engine in two dimensions, with its sound and its input: one in three dimensions will have an input of its own
  motion: { colour: "#4c97ff", engine: "flat" }, looks: { colour: "#9966ff", engine: "flat" }, sound: { colour: "#cf63cf", engine: "flat" },
  event: { colour: "#ffbf00" }, control: { colour: "#ffab19" }, sensing: { colour: "#5cb1d6", engine: "flat" },
  operator: { colour: "#2fae93" }, variable: { colour: "#ff8c1a" }, custom: { colour: "#ff6680" }, debug: { colour: "#eff1f4", ink: "#38435a" },
  talk: { colour: "#7446d8", engine: "flat" }, camera: { colour: "#8d7fc4", engine: "flat" }, words: { colour: "#1d8576" }, lifecycle: { colour: "#bf860b" },
  constant: { colour: "#ff8c1a", lock: true },
  shared: { colour: "#b8324a", stamp: true },
  science: { colour: "#66738c", ring: true },
  learning: { colour: "#e8512f", ring: true },
  ai: { colour: "#3d5fd9", ring: true },
  embedded: { colour: "#4a9a2f", ring: true },
});
/** What is written on a block of it is of this colour. */
export const inkOf = (o: Origin | null | undefined): string => o?.ink ?? "#ffffff";
/** The dummy variables that blocks of each origin give: whatever else the origin has, they are round and darker. */
export const DUMMIES = Object.fromEntries(Object.entries(ORIGINS).map(([name, o]) => [name, { colour: lookOf("dummy", o.colour).face, pill: true }])) as Readonly<Record<keyof typeof ORIGINS, Origin>>;
