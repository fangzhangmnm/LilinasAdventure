export interface Edge {
    /** The hand has closed on it. What it answers is told each place the hand goes to from there; null: not now. */
    hold: (e: PointerEvent) => ((at: PointerEvent) => void) | null;
    /** Let go of, after it was moved. */
    done: () => void;
    /** Pressed twice: where it usually is. */
    usual: () => void;
}
export declare function letEdgeMove(grip: HTMLElement, { hold, done, usual }: Edge): void;
