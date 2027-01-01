/** What the page does with them: app.ts. */
export declare const aiKeys: {
    has: (_origin: string) => boolean;
    /** null: the block does not say where, as it is worked out, or is no address yet. */
    edit: (_origin: string | null) => void;
};
/** There is a key more, or one less. */
export declare function keysChanged(): void;
export declare function registerAiBlocks(): void;
