export interface View {
    /** Loops and ifs closed with a bar, as in Scratch, or only their inside moved in, as in Python. */
    blocks: "scratch" | "python";
    /** How far that inside is moved in without the bar, in characters. */
    indent: number;
    /** Nested mathematics as formulas, or as the blocks it is made of. */
    math: "formulas" | "blocks";
    /** On which side the stage is while the screen is wider than high; otherwise it is on top. */
    stage: "left" | "right";
    /** The readouts of variables on the stage: none at all, or those the project shows. The project itself is not changed. */
    variables: "hidden" | "shown";
    /** The same for the messages that were sent. */
    messages: "hidden" | "shown";
}
export declare const INDENTS: readonly number[];
export declare const USUAL_VIEW: Readonly<View>;
/** What is not there, or is none of the choices, is as usual. */
export declare function parseView(text: string | null): View;
