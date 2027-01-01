import type { BlockState } from "./project.ts";
/** `as`: what it goes by in T.keywords and KEYWORD_LETTERS, if that is not the name of the input. */
export type Keyword = {
    readonly as?: string;
} & (
/** One of these words, the first by default. A text that is one of them does as well. */
{
    readonly picks: readonly string[];
} | {
    readonly number: number;
}
/** Nothing is in there by default, and that means something. */
 | {
    readonly none: true;
});
export declare const KEYWORDS: Readonly<Record<string, Readonly<Record<string, Keyword>>>>;
export declare const keywordsOf: (type: string) => readonly [string, Keyword][];
export declare const keywordOf: (type: string, name: string) => Keyword | undefined;
export declare const wordFor: (name: string, k: Keyword) => string;
export declare const PICK = "PICK";
export declare const keyType: (name: string) => string;
/** Every choice there is, by name, in the order of its menu. */
export declare const CHOICES: ReadonlyMap<string, readonly string[]>;
export declare const isKey: (type: string) => boolean;
/** What is there by default, as the file has it. */
export declare function usual(name: string, k: Keyword): BlockState | null;
/** What is wrong with what is picked in one of those menus. */
export declare function wrongPick(b: BlockState): string | null;
