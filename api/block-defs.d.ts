import * as Blockly from "blockly/core";
/** Menus that depend on the project; app.ts fills these in. `held` is what the block says now. */
export declare const menus: {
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
type Json = Record<string, unknown>;
/** Other names to find a block by when typing (block-finder.ts), separated by commas: for blocks with nothing but signs on them,
    and the names the mathematics has in code. */
export declare const ALSO_KNOWN: Readonly<Record<string, string>>;
/** Parameters that can start a new line of their block (param-lines.ts): the words in front of each of them are taken hold of.
    Not the signs of arithmetic, and not the words inside one phrase ("a 除以 b 的余数"). */
export declare const NAMED: Readonly<Record<string, readonly string[] | "all">>;
export declare const KNOWN_BLOCKS: ReadonlySet<string>;
export declare function makeTheme(): Blockly.Theme;
export declare const VARIABLE_CATEGORY = "LA_VARIABLES";
export declare const NEW_VARIABLE = "LA_NEW_VARIABLE";
export declare const TOOLBOX: {
    kind: string;
    contents: Json[];
};
/** The director is in no scene: only what works without a place, looks and clones. */
export declare const DIRECTOR_TOOLBOX: {
    contents: Json[];
    kind: string;
};
export declare function variableCategory(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutDefinition;
export declare function defineBlocks(): void;
export {};
