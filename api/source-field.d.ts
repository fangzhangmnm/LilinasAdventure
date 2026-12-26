export type SourceKind = "template" | "formula";
export declare const slotsOf: (kind: SourceKind, source: string) => string[];
/** Filled in by the editor: lets the person change the text. Resolves to null when it stays as it is. */
export declare const sheet: {
    open: (_kind: SourceKind, _source: string) => Promise<string | null>;
};
export declare function registerSourceBlocks(): void;
