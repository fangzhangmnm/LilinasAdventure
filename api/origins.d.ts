/** `stamp`: its names have the edge of a stamp. `ring`: a white line inside the edge. `lock`: a padlock in front of its names. `pill`: round at both ends. */
export interface Origin {
    colour: string;
    stamp?: true;
    ring?: true;
    lock?: true;
    pill?: true;
}
/** The first nine are Scratch's colours, but for `operator`. */
export declare const ORIGINS: Readonly<Record<"sound" | "constant" | "motion" | "looks" | "event" | "control" | "sensing" | "operator" | "variable" | "custom" | "shared" | "science" | "embedded", Origin>>;
/** The dummy variables that blocks of each origin give: whatever else the origin has, they are round and darker. */
export declare const DUMMIES: Readonly<Record<keyof typeof ORIGINS, Origin>>;
