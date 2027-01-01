import type { Holders } from "./holders.ts";
import type { Variable } from "./project.ts";
import type { ListWalk, ValueHolds } from "./value-holds.ts";
import { type ItemValue, type ListValue, type Value } from "./values.ts";
export declare const variableKind: (v: Variable) => "shared" | "constant" | "own";
interface Instance {
    id: string;
    actor: string;
    own: Map<string, Value>;
}
/** Stable for the life of the cell. Neither this view nor the cell is a saved project value. */
export interface CellReader {
    readonly read: () => Value | undefined;
    readonly constant: boolean;
}
/** VM only. The value stays in the existing storage, including when a clone is made. */
export declare class Cell {
    readonly declaration: Variable;
    readonly owner?: Instance;
    constructor(declaration: Variable, owner?: Instance);
    get value(): Value;
}
export declare class VariableCells {
    readonly declarations: Map<string, Variable>;
    private readonly locations;
    private readonly readers;
    private readonly walks;
    private readonly instances;
    private readonly holds;
    constructor(instances: Pick<Holders<Instance>, "get" | "all">, holds: ValueHolds);
    declare(v: Variable): void;
    drop(id: string): void;
    /** No instance is needed for a board edit of a shared value. A missing private owner never means the original. */
    at(id: string, s?: Instance): Cell | undefined;
    /** Readouts and saves use the original even while a clone is selected. */
    original(v: Variable): Value;
    assign(cell: Cell, value: Value): void;
    private store;
    /** A copy made by splice continues the same registrations in this cell alone. */
    splice(cell: Cell, list: ListValue, at: number, many: 0 | 1, put: readonly ItemValue[]): void;
    /** Borrow the location, never the value or its actors. A deleted or reassigned cell is no longer a target. */
    walk(cell: Cell, length: number): ListWalk;
    /** Repeated captures share one read-only view. Borrow the location while it exists, never rebind by id. */
    capture(id: string, s: Instance): CellReader | undefined;
}
export {};
