import type { Project } from "./project.ts";
export type StageSettings = Pick<Project, "stage" | "framesPerSecond" | "beatsPerMinute">;
/** `set` gets all of them each time. */
export declare function projectSettings(now: StageSettings, set: (to: StageSettings) => void): HTMLElement[];
