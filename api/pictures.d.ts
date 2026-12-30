import { type CostumeMask, type Size } from "./geometry.ts";
import type { Costume } from "./project.ts";
export interface Picture {
    image: HTMLImageElement;
    mask: CostumeMask;
}
export declare function load(c: Costume): Promise<Picture>;
/** The same picture looking the other way. */
export declare function turnedRound(png: string): Promise<string>;
/** `shrunk`: it had more pixels than the stage has units, and was scaled down to fit. */
export declare function fromFile(file: File, stage: Size): Promise<{
    costume: Costume;
    shrunk: boolean;
}>;
