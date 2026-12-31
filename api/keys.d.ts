type Key = Pick<KeyboardEvent, "key" | "code">;
/** What scripts call that key; null: they have no name for it. */
export declare function keyName(e: Key): string | null;
/** A page that is left to itself moves with this one. */
export declare const scrolls: (e: Key) => boolean;
export {};
