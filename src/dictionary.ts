// GPT-6 (minor version and variant unknown) · Codex · 2027-01-01 ET
// A dictionary travels as pairs. The per-thread index uses numbers, literal text and instance ids in separate domains.
import type { Actor, ItemValue, Value } from "./values.ts";

export type Key = string | number | Actor;
export type Pair = readonly [Key, ItemValue];
export interface DictValue { readonly pairs: readonly Pair[] }
export const isDict = (v: Value): v is DictValue => typeof v === "object" && v !== null && "pairs" in v;
export const isKey = (v: Value): v is Key => typeof v === "string" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "object" && v !== null && "actor" in v);

type Index = { plain: Map<string | number, number>; actors: Map<string, number> };
const indices = new WeakMap<DictValue, Index>();
function enter(index: Index, key: Key, at: number): void {
  if (typeof key === "object") index.actors.set(key.actor, at);
  else index.plain.set(key, at);
}
function indexOf(dict: DictValue): Index {
  let index = indices.get(dict);
  if (!index) {
    index = { plain: new Map(), actors: new Map() };
    for (const [at, [key]] of dict.pairs.entries()) enter(index, key, at);
    indices.set(dict, index);
  }
  return index;
}
export function position(dict: DictValue, key: Key): number | undefined {
  const index = indexOf(dict);
  return typeof key === "object" ? index.actors.get(key.actor) : index.plain.get(key);
}
export function atKey(dict: DictValue, key: Key): ItemValue | undefined {
  const at = position(dict, key);
  return at === undefined ? undefined : dict.pairs[at]![1];
}
/** The caller owns this copy exclusively and holds the new pair before releasing the old one. */
export function editPair(dict: DictValue, at: number | undefined, put: Pair | undefined): void {
  const pairs = dict.pairs as Pair[];
  if (put) {
    if (at === undefined) {
      const index = indices.get(dict);
      if (index) enter(index, put[0], pairs.length);
      pairs.push(put);
    } else pairs[at] = put;
  } else if (at !== undefined) {
    pairs.splice(at, 1);
    indices.delete(dict);
  }
}
