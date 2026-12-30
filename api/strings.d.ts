import type { Language } from "./view.ts";
import { type Words } from "./words/zh.ts";
export declare const LANGUAGE: Language;
export declare const T: Words;
export declare const LANGUAGES: {
    value: Language;
    label: string;
}[];
/** What to call a block that has no words on it, or one thing in a menu of it; empty where the words are its own, as on a custom block. */
export declare const calledElse: (key: string) => string;
/** What else to find a block by, or one thing in a menu of it: "op_curve:relu". `shown` is there to be read: the other names in this language, and the English ones, for that is what code calls them. `all`: in every language. */
export declare function otherNames(type: string): {
    shown: string[];
    all: string[];
};
