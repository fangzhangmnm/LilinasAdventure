import { type Project } from "./project.ts";
import { type Supplier } from "./shelves.ts";
import type { Files } from "./single-file.ts";
import type { Language } from "./view.ts";
export type Pack = Supplier["key"];
export type Packs = Record<Language, Supplier[]>;
export declare const packScript: (packs: Packs) => string;
export declare const optionalPacks: ("science" | "stage" | "graphics" | "learning" | "basic" | "information" | "embedded" | "ai")[];
/** Include nested values and shadows, also in scripts that never run. */
export declare function requiredPacks(project: Project): Set<Pack>;
/** Only rewrite our own data file. No edits to the program, to a project, or to the currently running editor. */
export declare function withoutPacks(files: Files, omit: ReadonlySet<Pack>): Promise<Files>;
