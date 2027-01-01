import { createWire } from "./ai-wire.ts";
import type { Diagnostic } from "./diagnostics.ts";
import type { Project } from "./project.ts";
export declare function createPlayerNet(button: HTMLButtonElement, project: Project): {
    ask: ReturnType<typeof createWire>;
    wrong: (d: Diagnostic) => void;
    again: () => void;
};
