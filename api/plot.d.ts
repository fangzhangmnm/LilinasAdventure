import type { BlockState } from "./project.ts";
/** The buttons, as blocks. The first has the sockets of the scope itself, by the same names. */
export declare const PLOT_STEP = "plot_step", PLOT_CLEAR = "plot_clear";
export declare const isButton: (type: string) => boolean;
/** What is read for a row, in this order: what goes to the right, then the channels. */
export declare const PLOTTED: readonly string[];
/** The id of the scope that this is, or that this is a button of. */
export declare const plotOf: (b: BlockState) => string | undefined;
/** What is wrong with a button, if anything is. That its scope is not there is not wrong: it can come back. */
export declare function wrongButton(b: BlockState): string | null;
/** By PLOTTED. NaN: there was nothing, and there is a hole in the line. */
export type Row = readonly number[];
/** Since it was last cleared; then there is a new one of these. */
export declare class Plot {
    /** All that came, of which only the last are kept. */
    count: number;
    private rows;
    /** Another one whenever there is something else in it, and in no other of these. */
    stamp: number;
    private readonly held;
    add(...rows: readonly Row[]): void;
    /** The last `n` of them, as far as they are kept. */
    last(n?: number): readonly Row[];
    /** Of a channel, "1" and so on. */
    values(channel: string, rows?: readonly Row[]): number[];
    /** Whether there is anything of that channel. */
    has(channel: string): boolean;
    /** The copy hears what is new. */
    hear({ count, rows }: PlotNews): void;
}
/** `anew`: this is all there is, what came before is not a part of it. `cleared`: that is because somebody cleared it just now. */
export interface PlotNews {
    plot: string;
    anew: boolean;
    cleared: boolean;
    count: number;
    rows: readonly Row[];
}
/** Knows what somebody who looks has been told, and says what they do not know yet. */
export declare class Teller {
    private readonly told;
    forget(): void;
    /** `who`: whose they are. */
    news(who: object, ids: readonly string[], of: (id: string) => Plot | undefined): PlotNews[];
}
