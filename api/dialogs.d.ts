export declare function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K];
export interface Choice<V> {
    label: string;
    value: V;
    kind?: "main" | "danger";
}
export declare function sheet(title: string): {
    box: HTMLDialogElement;
    body: HTMLDivElement;
    row: HTMLDivElement;
};
/** Ask with a few buttons. Resolves to null when dismissed. */
export declare function choose<V>(title: string, text: string | HTMLElement[], choices: Choice<V>[]): Promise<V | null>;
/** One line of input. For numbers there is a keypad, so a tablet does not have to bring up its keyboard. */
export declare function ask(title: string, initial: string): Promise<string | null>;
/** One line of input, and one of a few options. The first one is picked to begin with. */
export declare function askWith<V>(title: string, initial: string, options: {
    label: string;
    value: V;
}[]): Promise<{
    text: string;
    value: V;
} | null>;
export declare function toast(text: string): void;
/** A bar that stays until answered. One per id; showing it again replaces it. */
export declare function bar(id: string, text: string, buttons: {
    label: string;
    run: () => void;
    keep?: boolean;
}[]): () => void;
/** A small answer next to a block. */
export declare function answer(text: string, at: DOMRect): void;
