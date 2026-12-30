/** The menu that says which one it is. */
export declare const WAY: Readonly<Record<string, string>>;
export declare const keyOf: (type: string, field: (name: string) => unknown) => string;
export declare const typeOf: (key: string) => string;
export declare const wayOf: (key: string) => string | undefined;
/** Those it can be changed into, itself among them; none when it stands alone. */
export declare const groupOf: (key: string) => readonly string[] | undefined;
/** Every one of a type that is in a group. */
export declare const keysOf: (type: string) => string[];
export declare const grouped: (type: string) => boolean;
export declare const meaningOf: (key: string, input: string) => string;
/** From the inputs of one to those of another: name to name. When each has a single value and they are called differently, it is that. */
export declare function carryOver(from: string, has: readonly string[], to: string, takes: readonly string[], value: (type: string, input: string) => boolean): Map<string, string>;
