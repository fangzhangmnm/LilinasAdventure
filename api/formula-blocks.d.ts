import { DummyInput } from "./dummies.ts";
/** The name on a line: there always is one. */
export declare class NameField extends DummyInput {
    protected colour(): string;
    protected unnamed(): void;
    /** Left empty, it keeps the one it had. */
    protected doClassValidation_(text?: unknown): string;
    initView(): void;
    /** Narrow, for several stand side by side; written as it is in the formula. */
    protected updateSize_(): void;
}
export declare function registerFormulaBlocks(): void;
