/** `who` and `where`: ids. `why`: a word for the reason, the same every time. `text`: for people, and may differ from one time to the next. */
export interface Warning {
    who: string;
    where: string;
    why: string;
    text: string;
}
export interface Warnings {
    add: (w: Warning) => void;
    /** Things start afresh. What is still wrong is added again when it happens again. */
    clear: () => void;
}
/** `changed` gets everything that is kept, in the order it came. */
export declare function createWarnings(changed: (all: readonly Warning[]) => void): Warnings;
