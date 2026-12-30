import * as Blockly from "blockly/core";
/** Menus that depend on what is picked in them, or on the project; app.ts fills the latter in. `held` is what the block says now. */
export declare const menus: {
    fn1: (held: string) => [string, string][];
    fn2: (held: string) => [string, string][];
    fn3: (held: string) => [string, string][];
    curves: (held: string) => [string, string][];
    sprites: () => [string, string][];
    /** Who can be told to come on stage or leave it, by name: those in the same scene, and every scene. */
    stagers: (_held: string) => [string, string][];
    scenes: (_held: string) => [string, string][];
    costumes: () => [string, string][];
    messages: (_held: string) => [string, string][];
    categories: () => [string, string][];
    sounds: (_held: string) => [string, string][];
    /** "New message" was picked. Resolves to the id of the message to use, or null. */
    newMessage: (_name?: string) => Promise<string | null>;
    /** Whether any block of any sprite has this message. */
    messageInUse: (_id: string) => boolean;
    /** The same for a collision category. */
    newCategory: () => Promise<string | null>;
};
/** Parameters that can start a new line of their block (param-lines.ts): the words in front of each of them are taken hold of.
    Not the signs of arithmetic, and not the words inside one phrase ("a 除以 b 的余数"). */
export declare const NAMED: Readonly<Record<string, readonly string[] | "all">>;
export declare const KNOWN_BLOCKS: ReadonlySet<string>;
export declare function makeTheme(): Blockly.Theme;
export declare const CALL_CATEGORY = "LA_CALLS";
/** The calls are not a list that stays: the blocks a person made are among them. */
export declare const TOOLBOX: {
    kind: string;
    contents: ({
        custom: string;
        kind: string;
        name: string;
        categorystyle: string;
    } | {
        contents: import("./shelves.ts").Item[];
        kind: string;
        name: string;
        categorystyle: string;
    })[];
};
/** The director is in no scene: only what works without a place, looks and clones. */
export declare const DIRECTOR_TOOLBOX: {
    contents: ({
        custom: string;
        kind: string;
        name: string;
        categorystyle: string;
    } | {
        contents: import("./shelves.ts").Item[];
        kind: string;
        name: string;
        categorystyle: string;
    })[];
    kind: string;
};
export declare function defineBlocks(): void;
