import { type IconName } from "./control-looks.ts";
/** `stamp`: its names have the edge of a stamp. `ring`: a white line inside the edge. `lock`: a padlock in front of its names. `pill`: round at both ends. `ink`: its blocks are light, and what is white on the others, words, pictures, buttons, is of this dark colour; the edge is a thick frame, for so light a block would not stand out from the paper. `engine`: the picture in front of its blocks, of the engine they come with; the language itself has none. */
export interface Origin {
    colour: string;
    engine?: IconName;
    stamp?: true;
    ring?: true;
    lock?: true;
    pill?: true;
    ink?: string;
}
/** One of ours is one class: a name in the palette and a colour of its own. The first nine are Scratch's colours, but for `operator`; the next four were
 * parts of one of those, and are a darker or a greyer one beside it. What comes from outside has one colour for all of its classes. */
export declare const ORIGINS: Readonly<Record<"shared" | "sound" | "custom" | "lifecycle" | "talk" | "sensing" | "embedded" | "science" | "control" | "constant" | "camera" | "motion" | "looks" | "event" | "operator" | "variable" | "debug" | "words" | "ai", Origin>>;
/** What is written on a block of it is of this colour. */
export declare const inkOf: (o: Origin | null | undefined) => string;
/** The dummy variables that blocks of each origin give: whatever else the origin has, they are round and darker. */
export declare const DUMMIES: Readonly<Record<keyof typeof ORIGINS, Origin>>;
