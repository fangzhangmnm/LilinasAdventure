/** An error is worse than a warning, and a hint is about nothing that is wrong. What else follows from one is up to the one that adds it. */
export type Severity = "error" | "warning" | "hint";
/** `who` and `where`: ids. `why`: a word for the reason, the same every time. `text`: for people, and may differ from one time to the next. */
export interface Diagnostic {
    severity: Severity;
    who: string;
    where: string;
    why: string;
    text: string;
}
export interface Diagnostics {
    add: (d: Diagnostic) => void;
    /** Things start afresh. What is still wrong is added again when it happens again. */
    clear: () => void;
}
/** `changed` gets everything that is kept, in the order it came. One that stays is the same object every time. */
export declare function createDiagnostics(changed: (all: readonly Diagnostic[]) => void): Diagnostics;
