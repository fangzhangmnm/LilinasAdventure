import { type IconName, type Look } from "./control-looks.ts";
/** A light one: `ink` is what is written on it in, where the others have white; `edge` its outline; `mark` what is of its colour and has white on it, its dummy variables, or stands on it as a picture. */
export interface Light {
    ink: string;
    edge: string;
    mark: string;
}
/** From the top down, or, `slant`, from the upper left corner to the lower right. */
export interface Sheen {
    stops: readonly string[];
    slant?: true;
}
/** What its round button in the palette is like, where it is not as its blocks are. */
export interface Button extends Sheen {
    edge: string;
}
/** `stamp`: its names have the edge of a stamp. `ring`: a line of this colour inside the edge. `lock`: a padlock in front of its names. `pill`: round at both ends. `sheen`: its blocks go from one colour to the next, and `colour` is for what cannot be drawn so. `gold`: gold fingers at the right edge of its statements, as a card has them that is put into a slot. `note`: a piece of paper that is stuck on and no part of the work, with a dashed outline and one corner folded. `engine`: the picture in front of its blocks, of the engine they come with; the language itself has none. */
export interface Origin {
    colour: string;
    engine?: IconName;
    stamp?: true;
    ring?: string;
    lock?: true;
    pill?: true;
    light?: Light;
    sheen?: Sheen;
    button?: Button;
    note?: true;
    gold?: true;
}
/** One of ours is one class: a name in the palette and a colour of its own. The first nine are Scratch's colours, but for `operator`; the next ones were
 * parts of one of those, and are a darker or a greyer one beside it. When scripts run is in two yellows that are close, as in Scratch: what begins them and what they wait for, and control. What comes from outside has one look for all of its classes. */
export declare const ORIGINS: Readonly<Record<"drawing" | "sound" | "custom" | "talk" | "sensing" | "graphics" | "learning" | "science" | "information" | "embedded" | "control" | "constant" | "camera" | "motion" | "looks" | "event" | "operator" | "variable" | "debug" | "words" | "shared" | "ai", Origin>>;
/** What is written on a block of it is of this colour. */
export declare const inkOf: (o: Origin | null | undefined) => string;
/** What a page fills with to look like a block of it. */
export declare const paintOf: ({ colour, sheen }: Pick<Origin, "colour" | "sheen">) => string;
/** The same for its round button, and the edge of that if it is a light one. */
export declare const buttonOf: (o: Origin) => {
    paint: string;
    edge: string | undefined;
};
/** A dummy variable on a block of this colour: darker, and on a light one of its mark, for what is on it is white. */
export declare function dummyOn(colour: string): Look;
/** The dummy variables that blocks of each origin give: whatever else the origin has, they are round and darker. */
export declare const DUMMIES: Readonly<Record<keyof typeof ORIGINS, Origin>>;
