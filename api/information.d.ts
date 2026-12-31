export declare const encode64: (s: string) => string;
export declare const decode64: (s: string) => string;
export declare class GameRandom {
    state: number | null;
    private readonly source;
    constructor(source: () => number);
    next: () => number;
}
export declare const hashes: string[];
export declare const purposes: string[];
export type Answer = {
    value: string | boolean;
    key?: CryptoKey;
};
export type Failure = "unavailable" | "private" | "length" | "invalid";
/** What Web Crypto does: a statement each, that waits for it. */
export declare const ciphers: string[];
export declare function compute(keys: ReadonlyMap<string, CryptoKey>, type: string, fn: string, input: string, key: string, signature: string): Promise<Answer | Failure>;
