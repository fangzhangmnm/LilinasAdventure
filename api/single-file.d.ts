/** Path -> what is in it, with its type. */
export type Files = ReadonlyMap<string, Blob>;
interface InlineData {
    id: string;
    json: string;
    options?: string;
    name?: string;
}
export interface Page {
    title: string;
    /** Who wrote this and what it is, for someone who opens the file in a text editor. */
    about: string;
    files: Files;
    /** The path of the HTML the browser is to show. */
    entry: string;
    /** Where it may go, as the rules of a page have it; nowhere without this. */
    net?: string;
    /** Goes in as it is, not packed: a person without the program can take it out. */
    data?: InlineData;
    more?: readonly InlineData[];
    /** Only unpack these files at first. The next page needs all of them. */
    later?: {
        entry: string;
        first: readonly string[];
    };
}
export interface Unpacked {
    files: Files;
    next?: () => Promise<void>;
    /** An address the browser takes; undefined when there is no such file. */
    url: (path: string) => string | undefined;
}
export declare function singleFile({ title, about, files, entry, data, more, net, later }: Page): Promise<string>;
/** The files of the page this runs in; null when it is not such a page. */
export declare const unpacked: () => Unpacked | null;
export {};
