import { type Procedure } from "./procedures.ts";
export declare const newProcedure: () => Procedure;
/** Resolves to null when nothing is to change. Parameters that stay keep their ids. `local`: it is about a "do", which may have nothing written on it. */
export declare function editProcedure(title: string, was: Procedure, local?: boolean): Promise<Procedure | null>;
