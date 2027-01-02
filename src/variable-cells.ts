// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
// A declaration names a variable. Binding it in a running game identifies the storage used by this read or write.
import type { Holders } from "./holders.ts";
import type { Variable } from "./project.ts";
import type { ListWalk, ValueHolds } from "./value-holds.ts";
import { isList, type ItemValue, type ListValue, type Value } from "./values.ts";

export const variableKind = (v: Variable) => v.spriteId === null ? "shared" : v.constant ? "constant" : "own";

interface Instance { id: string; actor: string; own: Map<string, Value> }

/** Stable for the life of the cell. Neither this view nor the cell is a saved project value. */
export interface CellReader {
  readonly read: () => Value | undefined;
  readonly constant: boolean;
}

/** VM only. The value stays in the existing storage, including when a clone is made. */
export class Cell {
  readonly declaration: Variable;
  readonly owner?: Instance;
  constructor(declaration: Variable, owner?: Instance) {
    this.declaration = declaration;
    this.owner = owner;
  }
  get value(): Value {
    return this.owner ? this.owner.own.get(this.declaration.id)! : this.declaration.value;
  }
}

/** One walk's snapshot ordinals in live order. Appends are beyond the tracked prefix.
    New registrations (insertions and replacements) have no ordinal in this snapshot. */
class Entries {
  private readonly length: number;
  private order?: number[];
  private first = 0;
  constructor(length: number) { this.length = length; }
  edit(at: number, removed: 0 | 1, added: number): void {
    if (at >= (this.order?.length ?? this.length)) return;
    const order = this.order ??= Array.from({ length: this.length }, (_, i) => i);
    order.splice(at, removed, ...Array<number>(added).fill(-1));
    if (at < this.first) this.first += added - removed;
  }
  /** Requests within one walk are in nondecreasing round order, even after a wait. */
  position(round: number): number {
    if (!this.order) return round;
    while (this.first < this.order.length && this.order[this.first]! < round) this.first++;
    return this.order[this.first] === round ? this.first : -1;
  }
}

export class VariableCells {
  readonly declarations = new Map<string, Variable>();
  private readonly locations = new WeakMap<Variable, Cell | WeakMap<Instance, Cell>>();
  private readonly readers = new WeakMap<Cell, CellReader>();
  private readonly walks = new WeakMap<Cell, Set<Entries>>();
  private readonly instances: Pick<Holders<Instance>, "get" | "all">;
  private readonly holds: ValueHolds;

  constructor(instances: Pick<Holders<Instance>, "get" | "all">, holds: ValueHolds) {
    this.instances = instances;
    this.holds = holds;
  }

  declare(v: Variable): void {
    v.value = this.holds.known(v.value);
    // A replacement can itself be the last reference keeping its initial value alive.
    const replacing = this.declarations.has(v.id);
    if (replacing) { this.holds.hold(v.value); this.drop(v.id); }
    this.declarations.set(v.id, v);
    if (variableKind(v) !== "own") {
      this.locations.set(v, new Cell(v));
      if (!replacing) this.holds.hold(v.value);
      return;
    }
    this.locations.set(v, new WeakMap());
    for (const s of this.instances.all()) if (s.id === v.spriteId) {
      this.holds.hold(v.value);
      s.own.set(v.id, v.value);
    }
    if (replacing) this.holds.release(v.value);
  }

  drop(id: string): void {
    const v = this.declarations.get(id);
    if (!v) return;
    this.declarations.delete(id);
    this.locations.delete(v);
    if (variableKind(v) !== "own") { this.holds.release(v.value); return; }
    // Releasing one value can end another instance. Detach all the values before releasing any.
    const removed: Value[] = [];
    for (const s of this.instances.all()) {
      const was = s.own.get(id);
      if (s.own.delete(id)) removed.push(was!);
    }
    for (const value of removed) this.holds.release(value);
  }

  /** No instance is needed for a board edit of a shared value. A missing private owner never means the original. */
  at(id: string, s?: Instance): Cell | undefined {
    const v = this.declarations.get(id);
    if (!v || (s && (this.instances.get(s.actor) !== s || (v.spriteId !== null && v.spriteId !== s.id)))) return;
    const places = this.locations.get(v)!;
    if (places instanceof Cell) return places;
    if (!s || !s.own.has(id)) return;
    let cell = places.get(s);
    if (!cell) { cell = new Cell(v, s); places.set(s, cell); }
    return cell;
  }

  /** Readouts and saves use the original even while a clone is selected. */
  original(v: Variable): Value {
    return this.at(v.id, v.spriteId === null ? undefined : this.instances.get(v.spriteId))!.value;
  }

  assign(cell: Cell, value: Value): void {
    this.walks.delete(cell); // whole-list assignment, even from another cell sharing the same value
    this.store(cell, value);
  }

  private store(cell: Cell, value: Value): void {
    const { declaration, owner } = cell, was = cell.value;
    this.holds.hold(value); // before letting go: it can be the same value
    if (owner) owner.own.set(declaration.id, value); else declaration.value = value;
    this.holds.release(was);
  }

  /** A copy made by splice continues the same registrations in this cell alone. */
  splice(cell: Cell, list: ListValue, at: number, many: 0 | 1, put: readonly ItemValue[]): void {
    const walks = this.walks.get(cell);
    if (walks) for (const entries of walks) entries.edit(at, many, put.length);
    const changed = this.holds.splice(list, at, many, put);
    if (changed !== list) this.store(cell, changed);
  }

  /** Borrow the location, never the value or its actors. A deleted or reassigned cell is no longer a target. */
  walk(cell: Cell, length: number): ListWalk {
    const entries = new Entries(length), walks = this.walks.get(cell) ?? new Set<Entries>();
    walks.add(entries);
    this.walks.set(cell, walks);
    return {
      remove: (round) => {
        if (!this.walks.get(cell)?.has(entries) || this.at(cell.declaration.id, cell.owner) !== cell) return;
        const at = entries.position(round), list = cell.value;
        if (at >= 0 && isList(list)) this.splice(cell, list, at, 1, []);
      },
      close: () => {
        if (walks.delete(entries) && !walks.size && this.walks.get(cell) === walks) this.walks.delete(cell);
      },
    };
  }

  /** Repeated captures share one read-only view. Borrow the location while it exists, never rebind by id. */
  capture(id: string, s: Instance): CellReader | undefined {
    const cell = this.at(id, s);
    if (!cell) return;
    let reader = this.readers.get(cell);
    if (!reader) {
      reader = Object.freeze({
        read: () => this.at(id, cell.owner) === cell ? cell.value : undefined,
        constant: !!cell.declaration.constant,
      });
      this.readers.set(cell, reader);
    }
    return reader;
  }
}
