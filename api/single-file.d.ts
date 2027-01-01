/** Path -> what is in it, with its type. */
export type Files = ReadonlyMap<string, Blob>;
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
    data?: {
        id: string;
        json: string;
    };
}
export interface Unpacked {
    files: Files;
    /** An address the browser takes; undefined when there is no such file. */
    url: (path: string) => string | undefined;
}
export declare function singleFile({ title, about, files, entry, data, net }: Page): Promise<string>;
/** The files of the page this runs in; null when it is not such a page. */
export declare const unpacked: () => Unpacked | null;
