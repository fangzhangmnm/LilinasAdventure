import { type Port } from "./calls.ts";
/** `next`: calls back with the time (ms) when the next picture can be shown. */
export declare function createHost(port: Port, next: (run: (now: number) => void) => void): void;
