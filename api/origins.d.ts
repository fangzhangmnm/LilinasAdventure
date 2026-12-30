/** `stamp`: its names have the edge of a stamp. `ring`: a white line inside the edge. `lock`: a padlock in front of its names. `pill`: round at both ends. */
export interface Origin {
    colour: string;
    stamp?: true;
    ring?: true;
    lock?: true;
    pill?: true;
}
/** One of ours is one class: a name in the palette and a colour of its own. The first nine are Scratch's colours, but for `operator`; the next four were
 * parts of one of those, and are a darker or a greyer one beside it. What comes from outside has one colour for all of its classes. */
export declare const ORIGINS: Readonly<Record<"sound" | "camera" | "constant" | "motion" | "looks" | "event" | "control" | "sensing" | "operator" | "variable" | "custom" | "talk" | "words" | "life" | "shared" | "science" | "embedded", Origin>>;
/** The dummy variables that blocks of each origin give: whatever else the origin has, they are round and darker. */
export declare const DUMMIES: Readonly<Record<keyof typeof ORIGINS, Origin>>;
