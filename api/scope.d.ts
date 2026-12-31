/** The sockets of the block. Each has its number and its colour for good: when one is emptied the others stay what they are. */
export declare const CHANNELS: readonly ["1", "2", "3", "4", "5", "6"];
export declare const CHANNEL = "CH_";
/** And one for how far it is: what goes to the right when it is drawn by steps, a round of training, a turn of a game. */
export declare const STEP = "STEP";
/** The longest a screen can be, in seconds, and the shortest. */
export declare const MOST_SECONDS = 60, LEAST_SECONDS = 0.1;
/** How many frames are kept: two of the longest screens at 60 a second, so that there is something to look for a trigger in. */
export declare const KEPT: number;
export type Trigger = "none" | "rise" | "fall";
export interface Stretch {
    from: number; /** One past the last. */
    to: number; /** Where it was set off; null: it was not. */
    at: number | null;
}
export interface Setting {
    frames: number;
    trigger: Trigger;
    level: number;
}
/** What there was at each step. The same step again: it is the last that counts. A smaller one: it begins anew. All of it is kept, but when it is too much, only every other step. */
export declare class Steps {
    readonly at: number[];
    private readonly rows;
    clear(): void;
    push(step: number, values: ReadonlyMap<string, number>): void;
    values(channel: string): readonly number[];
}
export declare class Trace {
    readonly steps: Steps;
    private readonly rows;
    /** Frames since it was cleared. */
    count: number;
    held: boolean;
    /** Holds by itself as soon as there is one whole screen, or one that was set off. */
    private once;
    clear(): void;
    hold(): void;
    /** What was held is let go: there would be a hole in it. */
    run(once?: boolean): void;
    get waiting(): boolean;
    /** One frame. What is not among the values has none in this one. */
    push(values: ReadonlyMap<string, number>, setting: Setting, first: string, step?: number | null): void;
    /** NaN: there was none, or it is not kept any more. */
    at(channel: string, frame: number): number;
    /** What is on the screen: the last whole stretch that `first` set off by going through the level; as long as nothing does, simply the last one. */
    stretch({ frames, trigger, level }: Setting, first: string): Stretch;
    values(channel: string, { from, to }: Stretch): number[];
}
export interface Readings {
    now: number;
    min: number;
    max: number;
    mean: number;
    span: number;
    hz: number;
}
/** NaN for what cannot be said. The frequency is counted from where it goes up through the middle; it has to come well below that in between, so that a little noise does not count. */
export declare function readingsOf(values: readonly number[], rate: number): Readings;
/** How strong each frequency is in it, from 0 to half the rate, evenly spaced: a sine that goes from -3 to 3 reads about 3. What does not change is left out. Hann window, radix 2. */
export declare function spectrumOf(values: readonly number[], rate: number): {
    step: number;
    size: number[];
};
/** Round numbers from one that is not above `low` to one that is not below `high`, about `many` apart, for the lines on the screen. */
export declare function marks(low: number, high: number, many: number, outward?: boolean): number[];
/** The range that holds all of these, with ends on round numbers. */
export declare function rangeOf(values: Iterable<number>): [number, number];
/** An outline through these points; one that is not a number is a hole. Where many are above one another only the outermost of each step of `x` are drawn, so that no peak is lost. */
export declare function outline(xs: (i: number) => number, ys: (i: number) => number, n: number, thin?: boolean): string;
