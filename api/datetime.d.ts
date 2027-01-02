/** A reading of the wall clock in a named zone. Keep the instant in Unix seconds. */
export declare const DATE_PARTS: readonly ["year", "month", "day", "hour", "minute", "second"];
type Part = typeof DATE_PARTS[number];
type Reading = Record<Part, number>;
/** Range of the host Date, in seconds. */
export declare const validInstant: (seconds: number) => boolean;
export declare function inZone(seconds: number, zone: string): Reading | null;
export declare function dateText({ year, month, day, hour, minute, second }: Reading): string;
export {};
