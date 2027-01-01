/** The same for the pages that have rules about it in index.html and single-file.ts: any https, and whatever runs on this very device. */
export declare const NET_SOURCES = "https: http://localhost:* http://127.0.0.1:*";
/** Null: that is no address, or one it does not go to. */
export declare function placeOf(address: string): URL | null;
/** It was not open, or was shut before the answer had come. */
export declare class NetShut extends Error {
}
export interface Reply {
    status: number;
    ok: boolean;
    body: Blob;
}
export interface Net {
    readonly open: boolean;
    /** Where something was sent since it was opened, and how often, by origin. */
    readonly been: ReadonlyMap<string, number>;
    set: (open: boolean) => void;
    /** `headers` go to that place and nowhere else: where it sends one on to another one, this fails. Throws NetShut, or whatever fetch() does when nobody answers. */
    send: (to: URL, how: {
        method: "GET" | "POST";
        headers?: Record<string, string>;
        body?: string;
        signal: AbortSignal;
    }) => Promise<Reply>;
}
/** `changed`: it was opened, shut, or something was sent. */
export declare function createNet(changed?: () => void): Net;
