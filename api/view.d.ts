export type Language = "zh" | "en";
/** Where the palette is scrolled to: the key of a stand (shelves.ts), which may be gone by now, and how far under its beginning, in the palette's own units. */
export interface PalettePlace {
    stand: string;
    down: number;
}
export interface View {
    /** Of everything the app says, the blocks as well. Nothing in a project changes with it. Holds from the next loading of the page on. */
    language: Language;
    /** Loops and ifs closed with a bar, as in Scratch, or only their inside moved in, as in Python. */
    blocks: "scratch" | "python";
    /** How far that inside is moved in without the bar, in characters. */
    indent: number;
    /** The picture of its vendor in front of a block: `engine` in origins.ts. */
    vendors: "hidden" | "shown";
    /** The blocks of the sciences and what is in them, among the scripts and in the palette: as a textbook has them, or in words. */
    science: "textbook" | "words";
    /** On which side the stage is while the screen is wider than high; otherwise it is on top. */
    stage: "left" | "right";
    /** The readouts of variables on the stage: none at all, or those the project shows. The project itself is not changed. */
    variables: "hidden" | "shown";
    /** The same for the messages that were sent. */
    messages: "hidden" | "shown";
    /** How playing and putting things in place go together: StageMode in editor-state.ts. */
    mode: "apart" | "together";
    /** How wide the palette is, in CSS pixels; null: as usual. Set at its edge and not in the window. */
    palette: number | null;
    /** The same place whosever scripts are open. null: at the top. Set by scrolling it and not in the window. */
    shelf: PalettePlace | null;
    /** The suppliers whose stands are unfolded in the list beside the palette, by their keys. Set there and not in the window. */
    unfolded: readonly string[];
    /** How much of the page the stage and the cards have beside the scripts, 0 to 1: of its width, and of its height on an upright screen. null: as usual. Set at
        the edge between them (split.ts) and not in the window. */
    beside: number | null;
    above: number | null;
}
export declare const INDENTS: readonly number[];
export declare const USUAL_VIEW: Readonly<Omit<View, "language">>;
/** Until somebody chooses: that of the browser. Without a page (the tests) it is Chinese. */
export declare const usualLanguage: () => Language;
/** What is not there, or is none of the choices, is as usual. */
export declare function parseView(text: string | null): View;
