/** `stamp`: its names have the edge of a stamp. `ring`: a white line inside the edge. `lock`: a padlock in front of its names. */
export interface Origin {
    colour: string;
    stamp?: true;
    ring?: true;
    lock?: true;
}
/** The first nine are Scratch's colours, but for `operator`. */
export declare const ORIGINS: Readonly<Record<"sound" | "constant" | "motion" | "looks" | "event" | "control" | "sensing" | "operator" | "variable" | "custom" | "shared" | "science" | "embedded", Origin>>;
