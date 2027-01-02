import { type DictValue, type Key, type Pair } from "./dictionary.ts";
import type { Dots } from "./table-picture.ts";
import { type Complex, type Scalar, type Tensor } from "./tensor/index.ts";
/** A complex number, or numbers along axes: a vector, a matrix. Plain numbers are never one of these. */
export type Many = Tensor | Complex;
/** One certain sprite, scene, clone or the app, whatever it is called and wherever it is. This is not that one, and has nothing of it: only the interpreter finds it (vm.ts), and holding this holds nothing by itself.
    So it can go to the page and into a file. `actor`: the id of that one alone; a sprite that is no clone has the one it has in the project. `of`: the sprite it is or was cloned from, for what it is called.
    `lost`: that one is not there: it was a clone, and clones are not in the file. Two that are lost are still told apart. */
export interface Actor {
    readonly actor: string;
    readonly of: string;
    readonly lost?: true;
}
/** The definition is looked up when called. The instance was chosen when the action was handed over. */
export interface Action {
    readonly action: string;
    readonly receiver: Actor;
}
/** A picture: to be looked at, worn and handed on. It is not reckoned with: that is what a table of its pixels is for, and nothing goes from one to the other by itself. It never changes.
    `picture`: which one it is, a GUID. Pixelated, and how many units of the stage a pixel is, as of a costume. `dots`: to the last pixel. Null only while it is on its way: just read from a
    file and not decoded (runtime.load), or told to a page that has it already (game-talk.ts).
    `as`: what somebody wants it written as, in a file or to be sent, `quality` from 0 to 100; without it that goes by what it is (pictures.ts).
    `image`: as it stands in the file it came from. It is written like that again, so that it loses something once and not each time. */
export interface PictureValue {
    readonly picture: string;
    readonly pixelated: boolean;
    readonly unitsPerPixel: number;
    readonly dots: Dots | null;
    readonly as?: Kind;
    readonly image?: string;
}
export type Kind = {
    readonly format: "png";
} | {
    readonly format: "webp" | "jpeg";
    readonly quality: number;
};
/** A value that can stand alone or be one item. Pictures and tensors are each one item. */
export type ItemValue = number | string | boolean | Many | Actor | Action | PictureValue;
/** Things one after the other, each of them whatever it is: numbers in there are numbers and no vector. No list is in a list. It is a value: two variables never have a part in the same one, and whoever
    changes what is in one of them (vm.ts) changes nothing for the other. The sprites in it are not copied with it, they are only pointed at. */
export interface ListValue {
    readonly items: readonly ItemValue[];
}
export type Value = ItemValue | ListValue | DictValue;
export declare const isCollection: (v: Value) => v is ListValue | DictValue;
/** Also works before the tensor prototypes in a message have been restored. */
export declare const isList: (v: Value) => v is ListValue;
/** Runtime values only. A tensor that just crossed a thread is plain data until revived().
    A complex table has axes too, even when every imaginary part is zero. */
export declare function classify(v: Value): {
    readonly kind: "number";
    readonly value: number;
} | {
    readonly kind: "text";
    readonly value: string;
} | {
    readonly kind: "boolean";
    readonly value: boolean;
} | {
    readonly kind: "dict";
    readonly value: DictValue;
} | {
    readonly kind: "list";
    readonly value: ListValue;
} | {
    readonly kind: "tensor";
    readonly value: Tensor;
} | {
    readonly kind: "complex";
    readonly value: Complex<number>;
} | {
    readonly kind: "tensor";
    readonly value: Complex<Tensor>;
} | {
    readonly kind: "actor";
    readonly value: Actor;
} | {
    readonly kind: "action";
    readonly value: Action;
} | {
    readonly kind: "picture";
    readonly value: PictureValue;
} | {
    readonly kind: "unknown";
    readonly value: never;
};
export declare const isActor: (v: Value) => v is Actor;
export declare const isAction: (v: Value) => v is Action;
/** The one actor reference carried by a single value, including a bound action. */
export declare function actorIn(item: ItemValue): Actor | undefined;
export declare const isPicture: (v: Value) => v is PictureValue;
export declare function isMany(v: Value): v is Many;
/** It has axes, so it does not go where one number is asked for. */
export declare const hasAxes: (v: Value) => v is Tensor | Complex<Tensor>;
/** Visit each occurrence in order, without copying the collection or its items. */
export declare function visitIn(v: Value, visit: (one: ItemValue) => void): void;
export declare function mapIn<T, P, L, D>(v: Value, run: (one: ItemValue) => T, entry: (key: T, value: T) => P, list: (items: T[]) => L, dict: (pairs: P[]) => D): T | L | D;
export declare function eachIn(v: Value, run: (one: ItemValue) => ItemValue): Value;
/** Start all the work together and keep the original order, whatever finishes first. */
export declare function eachInAsync(v: Value, run: (one: ItemValue) => ItemValue | Promise<ItemValue>): Promise<Value>;
/** What is written on that custom block right now; undefined: there is none any more. Whoever has the definitions says so. */
export declare const actions: {
    nameOf: (_action: string) => string | undefined;
};
/** What that sprite is called right now; undefined: it is not in the project any more. Whoever has the project says so. */
export declare const actors: {
    nameOf: (of: string) => string | undefined;
};
/** One of many as it stands in its place: that all of them are complex is said elsewhere. */
export declare const elementText: (x: Scalar) => string;
/** Where there is little room for it. */
export declare const shortElement: (x: Scalar) => string;
/** As it can be typed again, to the last digit. */
export declare const typedElement: (x: Scalar) => string;
/** All its digits, to be read. */
export declare const exactElement: (x: Scalar) => string;
export declare const sizeText: (shape: readonly number[]) => string;
/** Where there is room for a few letters only. */
export declare function glance(v: Value): string;
/** What it says when it is said, or put into text. */
export declare const keyText: (key: Key) => string;
export declare const pairText: ([key, value]: Pair, show?: typeof glance) => string;
export declare const textOf: (v: Value) => string;
/** Where in a text another one begins, in letters (code points), the first being 1; 0: nowhere. Capitals matter, and nothing at all is at the very beginning: as in Python. */
export declare const findText: (text: string, what: string) => number;
export declare const countText: (text: string, what: string) => number;
export declare const replaceText: (text: string, what: string, by: string) => string;
/** The number this stands for, or null when it is no number at all but words, or more than one real number. NaN is what a calculation came to, and stays that. */
export declare function readNumber(v: Value): number | null;
/** A number may be typed as a fraction, 7/7 or -1/10: it stays on the block as typed. Null when this is not one. */
export declare function readFraction(typed: string): {
    text: string;
    value: number;
} | null;
/** A complex number as it is typed: i, -i, 2i, 1+2i. Null when this is not one; without an i it is an ordinary number. */
export declare function readComplex(typed: string): {
    text: string;
    value: Complex<number>;
} | null;
/** What somebody typed where only a number goes, as the block keeps it: a fraction and a complex number stay as they were typed. Null when it is none. */
export declare const typedNumber: (typed: string) => number | string | null;
/** What a block with a number typed into it is worth. */
export declare const writtenNumber: (kept: unknown) => Scalar;
/** What somebody typed where numbers and words both go: 50 and 7/7 are numbers, 007 and the rest are words. What a block hands over is what it is, and does
    not come through here. */
export declare const readTyped: (typed: string) => Value;
/** What the player typed: a number when it is one, as of readTyped(), so that it can be compared with one. 1/2 stays as it is, it may be a day, and so does a whole number with more digits than are kept. */
export declare const readAnswer: (typed: string) => Value;
/** Sprites are equal when they are the same one, actions too, pictures when they look the same, lists when they are as long and have equal things in the same places, and to nothing else.
    As == in Julia: words are never a number, capitals count, true is 1 and false is 0, NaN is not even itself. Of many numbers the
    shape has to be the same as well, and nothing is stretched for it. */
export declare function isEqual(a: Value, b: Value): boolean;
/** As < and > in Julia: below 0 when a goes first, above 0 when b does. Words go letter by letter by code point, so capitals come before small letters and
    "10" before "9". NaN when one of them is NaN: then none goes first. Null when the two cannot be put in order. */
export declare const order: (a: Value, b: Value) => number | null;
export type Comparison = "approx" | ((order: number) => boolean);
/** The result, or why the comparison counts as false. Only the two values already read can affect the answer. */
export declare function compare(a: Value, b: Value, test: Comparison): boolean | string;
/** Rows of numbers as a spreadsheet, a program or this app writes them. Null where one of them is none, and which. */
export declare function readRows(text: string): {
    rows: (number | string)[][];
} | {
    odd: string;
};
