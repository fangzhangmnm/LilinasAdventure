interface Expression {
    type: string;
    inputs: Record<string, string>;
    fields: Record<string, unknown>;
}
export declare function gradients(nodes: ReadonlyMap<string, Expression>, root: string | undefined, read: (id: string) => number, variable: (cell: string) => string | undefined): Map<string, number> | undefined;
export {};
