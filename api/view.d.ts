export type Language = "zh" | "en";
export interface View {
    /** Of everything the app says, the blocks as well. Nothing in a project changes with it. Holds from the next loading of the page on. */
    language: Language;
    /** Loops and ifs closed with a bar, as in Scratch, or only their inside moved in, as in Python. */
    blocks: "scratch" | "python";
    /** How far that inside is moved in without the bar, in characters. */
    indent: number;
    /** On which side the stage is while the screen is wider than high; otherwise it is on top. */
    stage: "left" | "right";
    /** The readouts of variables on the stage: none at all, or those the project shows. The project itself is not changed. */
    variables: "hidden" | "shown";
    /** The same for the messages that were sent. */
    messages: "hidden" | "shown";
    /** How wide the palette is, in CSS pixels; null: as usual. Set at its edge and not in the window. */
    palette: number | null;
    /** How much of the page the stage and the cards have beside the scripts, 0 to 1: of its width, and of its height on an upright screen. null: as usual. Set at
        the edge between them (split.ts) and not in the window. */
    beside: number | null;
    above: number | null;
}
export declare const INDENTS: readonly number[];
export declare const USUAL_VIEW: Readonly<Omit<View, "language">>;
/** What is not there, or is none of the choices, is as usual. */
export declare function parseView(text: string | null): View;
