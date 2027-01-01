// Runtime ownership of values in one VM. The page and a saved file own no part of it.
// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31
import type { Holders } from "./holders.ts";
import { classify, eachIn, type ListValue, type Value } from "./values.ts";

type Actors = Pick<Holders<unknown>, "get" | "hold" | "letGo">;

/** Each owner of a list counts once. The list itself owns its items once, even when many have the list. */
export class ValueHolds {
  private readonly lists = new Map<ListValue, number>();
  private readonly actors: Actors;
  constructor(actors: Actors) { this.actors = actors; }

  /** Take a copy of an outside list before changing it here. An actor that has gone cannot be brought back. */
  known(v: Value): Value {
    const { kind, value } = classify(v);
    if (kind === "list" && !this.lists.has(value)) return eachIn(value, (x) => this.known(x));
    if (kind === "actor" && !value.lost && !this.actors.get(value.actor)) return { ...value, lost: true };
    return v;
  }
  /** True only if there will be something to release. */
  hold(v: Value): boolean {
    const { kind, value } = classify(v);
    if (kind === "actor") return !value.lost && this.actors.hold(value.actor);
    if (kind !== "list") return false;
    const n = this.lists.get(value) ?? 0;
    this.lists.set(value, n + 1);
    if (!n) for (const x of value.items) this.hold(x);
    return true;
  }
  release(v: Value): void {
    const { kind, value } = classify(v);
    if (kind === "actor" && !value.lost) this.actors.letGo(value.actor);
    if (kind !== "list") return;
    const n = this.lists.get(value);
    if (!n) return;
    if (n > 1) { this.lists.set(value, n - 1); return; }
    this.lists.delete(value);
    for (const x of value.items) this.release(x);
  }
  /** A shared list stays as it was. Its replacement takes ownership when assigned to the variable. */
  splice(list: ListValue, at: number, many: number, put: readonly Value[]): ListValue {
    if (this.lists.get(list) !== 1) {
      const items = list.items.slice();
      items.splice(at, many, ...put);
      return { items };
    }
    for (const x of put) this.hold(x); // a replacement can be the very item being removed
    for (const x of (list.items as Value[]).splice(at, many, ...put)) this.release(x);
    return list;
  }
}

type Names = ReadonlyMap<string, Value>;
const empty: Names = new Map();

/** One call. A scope owns its additions, never the names it inherited. Pending values can expire
    independently of the scope, e.g. once an output has taken over the selected value. */
export class CallValues {
  private readonly holds: ValueHolds;
  private names: Names | undefined = empty;
  private readonly held: Value[] = [];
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
    return child;
  }
  private keep(v: Value, into = this.held): void {
    if (this.holds.hold(v)) into.push(v);
  }
  /** Enter a stack of blocks. Restore its surroundings on the way out, also on a generator return. */
  scope(): () => void {
    const outside = this.names, depth = this.held.length;
    return () => { if (this.names) this.names = outside; this.releaseFrom(depth); };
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
  each(list: ListValue, id: string): (round: number) => boolean {
    this.keep(list);
    const at = this.names = new Map(this.names);
    return (i) => {
      if (i >= list.items.length) return false;
      at.set(id, list.items[i]!);
      return true;
    };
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
  private releaseFrom(depth: number): void {
    while (this.held.length > depth) this.holds.release(this.held.pop()!);
  }
  /** A stopped script may still be running its generator. No generator cleanup is needed to release its values. */
  close(): void {
    this.names = undefined; // a later finally must not restore a closed call's names
    if (this.pending) for (const batch of this.pending) this.releaseBatch(batch);
    this.releaseFrom(0);
  }
}
