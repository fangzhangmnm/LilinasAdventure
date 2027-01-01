interface Expression {
    type: string;
    inputs: Record<string, string>;
    fields: Record<string, unknown>;
}
/** The caller binds a weight to its actual location. Node ids describe the expression only. */
export declare function gradients<Key>(nodes: Pick<ReadonlyMap<string, Expression>, "get">, root: string | undefined, read: (id: string) => number, weight: (id: string) => {
    key: Key;
    value: number;
} | undefined): {
    loss: number;
    by: Map<Key, number>;
} | undefined;
export {};
