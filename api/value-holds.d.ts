import { type DictValue, type Key } from "./dictionary.ts";
import type { Holders } from "./holders.ts";
import { type ItemValue, type ListValue, type Value } from "./values.ts";
type Actors = Pick<Holders<unknown>, "get" | "hold" | "letGo">;
/** Each collection holds its own items once, including the keys. A copy shares it until a write. */
export declare class ValueHolds {
    private readonly collections;
    private readonly actors;
    constructor(actors: Actors);
    /** Take a copy of an outside collection before changing it here. An actor that has gone cannot be brought back. */
    known(v: Value): Value;
    private knownItem;
    private holdItem;
    private releaseItem;
    /** True only if there will be something to release. */
    hold(v: Value): boolean;
    release(v: Value): void;
    /** Undefined deletes. Do not release a departing actor between two uses of the same key. */
    change(dict: DictValue, key: Key, value?: ItemValue): DictValue;
    /** A shared list stays as it was. Its replacement takes ownership when assigned to the variable. */
    splice(list: ListValue, at: number, many: number, put: readonly ItemValue[]): ListValue;
}
type Names = ReadonlyMap<string, Value>;
export interface ListWalk {
    remove(round: number): void;
    close(): void;
}
/** One call. A scope owns its additions, never the names it inherited. Pending values can expire
    independently of the scope, e.g. once an output has taken over the selected value. */
export declare class CallValues {
    private readonly holds;
    private names;
    private readonly held;
    private readonly iterations;
    private outer?;
    private pending?;
    constructor(holds: ValueHolds, args?: Names);
    get(id: string): Value | undefined;
    /** An interruptible mouth can read the suspended caller's names. Only the caller owns those. */
    mouth(): CallValues;
    private keep;
    /** Enter a stack of blocks. Restore its surroundings on the way out, also on a generator return. */
    scope(): () => void;
    /** Locals and outputs become visible together. */
    bind(entries: Iterable<readonly [string, Value]>): void;
    /** Only numeric indices can change without a hold. */
    indices(): {
        set(id: string, n: number): void;
        delete(id: string): void;
    };
    /** Each round borrows its item from the snapshot held for the whole loop. */
    each(list: ListValue, id: string, walk?: ListWalk): (round: number) => boolean;
    /** Only the loop's own piece designates an entry. Passing its value to a call cannot do so. */
    removeCurrent(id: string): "outside" | "readonly" | undefined;
    /** While suspended. The result may be bound before the returned release function runs. */
    temporary(values: Iterable<Value>): () => void;
    private releaseBatch;
    private releaseFrom;
    /** A stopped script may still be running its generator. No generator cleanup is needed to release its values. */
    close(): void;
}
export {};
