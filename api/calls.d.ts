/** A Worker, or that side of it that is inside. */
export interface Port {
    postMessage: (message: unknown, move: Transferable[]) => void;
    onmessage: ((e: MessageEvent) => unknown) | null;
}
export declare function caller<T extends object>(port: Port): T;
/** One that fails does not keep the others from being heard. */
export declare function answer<T extends object>(port: Port, run: T): void;
