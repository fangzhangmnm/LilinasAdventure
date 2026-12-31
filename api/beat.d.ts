/** Beats in a minute: as in a MIDI file that does not say, and how few and how many there can be, as in Scratch. */
export declare const USUAL_TEMPO = 120, TEMPI: {
    readonly least: 20;
    readonly most: 500;
};
export declare const isTempo: (n: number) => boolean;
export declare class Beat {
    tempo: number;
    /** Since the beginning, in beats; it was `before` a frame ago, null in the first frame. A change of tempo makes no jump in it, for it is added up. */
    private at;
    private before;
    private begun;
    private fresh;
    constructor(tempo: number);
    /** It stands still until something first runs; the frame that does is at 0. */
    begin(): void;
    /** Once in every frame. */
    step(framesPerSecond: number): void;
    get now(): number;
    /** Whether it has come so far. */
    past(beat: number): boolean;
    /** With a line at every so many beats from the beginning on: the last one there was, from 0. */
    line(every: number): number;
    /** Whether one came with this frame. */
    onLine(every: number): boolean;
}
