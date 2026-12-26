export declare class FormulaError extends Error {
}
export declare const FUNCTIONS: readonly string[];
/** The values of the sockets, and of the letters under \sum and \prod that are going round. */
interface Now {
    slots: readonly number[];
    bound: number[];
    trouble: (t: Trouble) => void;
}
type Run = (now: Now) => number;
export type Trouble = "no-case" | "bounds";
export interface Formula {
    slots: string[];
    run: Run;
}
/** Throws a FormulaError that says what is wrong. */
export declare function readFormula(tex: string): Formula;
export declare function calculate(f: Formula, slots: readonly number[], trouble?: (t: Trouble) => void): number;
export {};
