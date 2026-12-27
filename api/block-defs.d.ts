import * as Blockly from "blockly/core";
/** Menus that depend on the project; app.ts fills these in. `held` is what the block says now. */
export declare const menus: {
    sprites: () => [string, string][];
    costumes: () => [string, string][];
    messages: (_held: string) => [string, string][];
    categories: () => [string, string][];
    sounds: (_held: string) => [string, string][];
    /** "New message" was picked. Resolves to the id of the message to use, or null. */
    newMessage: () => Promise<string | null>;
    /** The same for a collision category. */
    newCategory: () => Promise<string | null>;
};
type Json = Record<string, unknown>;
/** Other names to find a block by when typing (block-finder.ts), separated by spaces: for blocks with nothing but signs on them,
    and the names the mathematics has in code. */
export declare const ALSO_KNOWN: Readonly<Record<string, string>>;
export declare const KNOWN_BLOCKS: ReadonlySet<string>;
export declare function makeTheme(): Blockly.Theme;
export declare const VARIABLE_CATEGORY = "LA_VARIABLES";
export declare const NEW_VARIABLE = "LA_NEW_VARIABLE";
export declare const TOOLBOX: {
    kind: string;
    contents: Json[];
};
export declare function variableCategory(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutDefinition;
export declare function defineBlocks(): void;
export {};
