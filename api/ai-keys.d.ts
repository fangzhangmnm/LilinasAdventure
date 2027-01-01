/** Where they are kept. Without one they are gone with the page. */
export interface Shelf {
    read: () => string | null;
    write: (text: string) => boolean;
}
export interface Keys {
    get: (origin: string) => string | undefined;
    /** null: none any more. Returns whether it will be there the next time as well. */
    set: (origin: string, key: string | null) => boolean;
    /** Where there is one for. */
    origins: () => string[];
}
/** What goes into a header. Null: this is no key, there is a space or a strange letter in it. */
export declare const keyIn: (typed: string) => string | null;
export declare function createKeys(shelf?: Shelf): Keys;
