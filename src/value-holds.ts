// Runtime ownership of values in one VM. The page and a saved file own no part of it.
// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31
import { type DictValue, type Key, type Pair, editPair, position } from "./dictionary.ts";
import type { Holders } from "./holders.ts";
import { actorIn, eachIn, isAction, isCollection, visitIn, type ItemValue, type ListValue, type Value } from "./values.ts";

type Actors = Pick<Holders<unknown>, "get" | "hold" | "letGo">;

/** Each collection holds its own items once, including the keys. A copy shares it until a write. */
export class ValueHolds {
  private readonly collections = new Map<ListValue | DictValue, number>();
  private readonly actors: Actors;
  constructor(actors: Actors) { this.actors = actors; }

  /** Take a copy of an outside collection before changing it here. An actor that has gone cannot be brought back. */
  known(v: Value): Value {
    if (isCollection(v) && this.collections.has(v)) return v;
    return eachIn(v, this.knownItem);
  }
  private knownItem = (v: ItemValue): ItemValue => {
    const who = actorIn(v);
    if (!who || who.lost || this.actors.get(who.actor)) return v;
    const lost = { ...who, lost: true } as const;
    return isAction(v) ? { ...v, receiver: lost } : lost;
  };
  private holdItem = (v: ItemValue): boolean => {
    const who = actorIn(v);
    return !!who && !who.lost && this.actors.hold(who.actor);
  };
  private releaseItem = (v: ItemValue): void => {
    const who = actorIn(v);
    if (who && !who.lost) this.actors.letGo(who.actor);
  };
  /** True only if there will be something to release. */
  hold(v: Value): boolean {
    if (!isCollection(v)) return this.holdItem(v);
    const n = this.collections.get(v) ?? 0;
    this.collections.set(v, n + 1);
    if (!n) visitIn(v, this.holdItem);
    return true;
  }
  release(v: Value): void {
    if (!isCollection(v)) return this.releaseItem(v);
    const n = this.collections.get(v);
    if (!n) return;
    if (n > 1) { this.collections.set(v, n - 1); return; }
    this.collections.delete(v);
    visitIn(v, this.releaseItem);
  }
  /** Undefined deletes. Do not release a departing actor between two uses of the same key. */
  change(dict: DictValue, key: Key, value?: ItemValue): DictValue {
    const at = position(dict, key);
    if (at === undefined && value === undefined) return dict;
    const put: Pair | undefined = value === undefined ? undefined : [key, value];
    if (this.collections.get(dict) !== 1) {
      const copy = { pairs: dict.pairs.slice() };
      editPair(copy, at, put);
      return copy;
    }
    const old = at === undefined ? undefined : dict.pairs[at];
    if (put) { this.holdItem(put[0]); this.holdItem(put[1]); }
    editPair(dict, at, put);
    if (old) { this.releaseItem(old[0]); this.releaseItem(old[1]); }
    return dict;
  }
  /** A shared list stays as it was. Its replacement takes ownership when assigned to the variable. */
  splice(list: ListValue, at: number, many: number, put: readonly ItemValue[]): ListValue {
    if (this.collections.get(list) !== 1) {
      const items = list.items.slice();
      items.splice(at, many, ...put);
      return { items };
    }
    for (const x of put) this.holdItem(x); // a replacement can be the very item being removed
    for (const x of (list.items as ItemValue[]).splice(at, many, ...put)) this.releaseItem(x);
    return list;
  }
}

type Names = ReadonlyMap<string, Value>;
const empty: Names = new Map();
export interface ListWalk { remove(round: number): void; close(): void }
interface Iteration { id: string; round: number; walk?: ListWalk }

/** One call. A scope owns its additions, never the names it inherited. Pending values can expire
    independently of the scope, e.g. once an output has taken over the selected value. */
export class CallValues {
  private readonly holds: ValueHolds;
  private names: Names | undefined = empty;
  private readonly held: Value[] = [];
  private readonly iterations: Iteration[] = [];
  private outer?: CallValues;
  private pending?: Set<Value[]>;
  constructor(holds: ValueHolds, args?: Names) {
    this.holds = holds;
    if (args) { this.names = args; for (const v of args.values()) this.keep(v); }
  }
  get(id: string): Value | undefined { return this.names?.get(id); }
  /** An interruptible mouth can read the suspended caller's names. Only the caller owns those. */
  mouth(): CallValues {
    const child = new CallValues(this.holds);
    child.names = this.names;
    child.outer = this;
    return child;
  }
  private keep(v: Value, into = this.held): void {
    if (this.holds.hold(v)) into.push(v);
  }
  /** Enter a stack of blocks. Restore its surroundings on the way out, also on a generator return. */
  scope(): () => void {
    const outside = this.names, depth = this.held.length, loops = this.iterations.length;
    return () => { if (this.names) this.names = outside; this.releaseFrom(depth, loops); };
  }
  /** Locals and outputs become visible together. */
  bind(entries: Iterable<readonly [string, Value]>): void {
    const names = new Map(this.names);
    for (const [id, v] of entries) {
      this.keep(v);
      names.set(id, v);
    }
    this.names = names;
  }
  /** Only numeric indices can change without a hold. */
  indices(): { set(id: string, n: number): void; delete(id: string): void } {
    return this.names = new Map(this.names);
  }
  /** Each round borrows its item from the snapshot held for the whole loop. */
  each(list: ListValue, id: string, walk?: ListWalk): (round: number) => boolean {
    this.keep(list);
    const here = { id, round: 0, walk };
    this.iterations.push(here);
    const at = this.names = new Map(this.names);
    return (i) => {
      if (i >= list.items.length) return false;
      here.round = i;
      at.set(id, list.items[i]!);
      return true;
    };
  }
  /** Only the loop's own piece designates an entry. Passing its value to a call cannot do so. */
  removeCurrent(id: string): "outside" | "readonly" | undefined {
    for (let i = this.iterations.length - 1; i >= 0; i--) {
      const here = this.iterations[i]!;
      if (here.id !== id) continue;
      if (!here.walk) return "readonly";
      here.walk.remove(here.round);
      return;
    }
    return this.outer ? this.outer.removeCurrent(id) : "outside";
  }
  /** While suspended. The result may be bound before the returned release function runs. */
  temporary(values: Iterable<Value>): () => void {
    const batch: Value[] = [];
    for (const v of values) this.keep(v, batch);
    if (batch.length) (this.pending ??= new Set()).add(batch);
    return () => this.releaseBatch(batch);
  }
  private releaseBatch(batch: Value[]): void {
    if (this.pending?.delete(batch)) for (const v of batch) this.holds.release(v);
  }
  private releaseFrom(depth: number, loops: number): void {
    while (this.iterations.length > loops) this.iterations.pop()!.walk?.close();
    while (this.held.length > depth) this.holds.release(this.held.pop()!);
  }
  /** A stopped script may still be running its generator. No generator cleanup is needed to release its values. */
  close(): void {
    this.names = undefined; // a later finally must not restore a closed call's names
    this.outer = undefined;
    if (this.pending) for (const batch of this.pending) this.releaseBatch(batch);
    this.releaseFrom(0, 0);
  }
}
