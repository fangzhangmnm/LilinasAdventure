import { type Procedure } from "./procedures.ts";
export declare const newProcedure: () => Procedure;
/** Resolves to null when nothing is to change. Parameters that stay keep their ids. */
export declare function editProcedure(title: string, was: Procedure, mode?: "local" | "command" | "procedure"): Promise<Procedure | null>;
