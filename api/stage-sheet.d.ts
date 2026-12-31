import type { Project } from "./project.ts";
export type StageSettings = Pick<Project, "stage" | "framesPerSecond" | "beatsPerMinute">;
/** null: nothing is to change. */
export declare function askStage(now: StageSettings): Promise<StageSettings | null>;
