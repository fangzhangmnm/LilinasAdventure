export interface Pick {
    group: HTMLElement;
    paint: () => void;
}
/** `now`: which one it is; null: none of them. `idle`: there is nothing to choose just now. */
export declare function pick<V>(name: string, choices: readonly {
    label: string;
    value: V;
}[], now: () => V | null, take: (v: V) => void, idle?: () => boolean): Pick;
