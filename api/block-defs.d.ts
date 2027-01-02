import * as Blockly from "blockly/core";
/** Menus that depend on what is picked in them, or on the project; app.ts fills the latter in. `held` is what the block says now. */
export declare const menus: {
    zones: (held: string) => [string, string][];
    fn1: (held: string) => [string, string][];
    fn2: (held: string) => [string, string][];
    fn3: (held: string) => [string, string][];
    curves: (held: string) => [string, string][];
    timed: (held: string) => [string, string][];
    descendants: () => [string, string][];
    nothing: () => [string, string][];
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
export declare const OWN_CATEGORY = "LA_OWN";
/** The blocks a person made are not a list that stays. */
export declare const TOOLBOX: {
    kind: string;
    contents: object[];
};
/** The director is in no scene: only what works without a place, looks and clones. A stand with nothing left on it but what is planned is not there. */
export declare const DIRECTOR_TOOLBOX: {
    kind: string;
    contents: object[];
};
export declare function defineBlocks(): void;
