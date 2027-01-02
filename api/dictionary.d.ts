import type { Actor, ItemValue, Value } from "./values.ts";
export type Key = string | number | Actor;
export type Pair = readonly [Key, ItemValue];
export interface DictValue {
    readonly pairs: readonly Pair[];
}
export declare const isDict: (v: Value) => v is DictValue;
export declare const isKey: (v: Value) => v is Key;
export declare function position(dict: DictValue, key: Key): number | undefined;
export declare function atKey(dict: DictValue, key: Key): ItemValue | undefined;
/** The caller owns this copy exclusively and holds the new pair before releasing the old one. */
export declare function editPair(dict: DictValue, at: number | undefined, put: Pair | undefined): void;
