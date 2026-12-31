import { type Value } from "./values.ts";
/** In the order they are offered. Each is the name of its picture in control-looks.ts as well, and of its words in T.holds. */
export declare const HOLDS: readonly ["number", "text", "boolean"];
export type Holds = (typeof HOLDS)[number];
export declare const isHolds: (v: unknown) => v is Holds;
export declare function belongs(v: Value, holds: Holds): boolean;
