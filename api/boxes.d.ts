import * as Blockly from "blockly/core";
export type Info = Blockly.blockRendering.RenderInfo;
export type Input = Blockly.blockRendering.InlineInput;
export type Word = Blockly.blockRendering.Field;
/** What is drawn on a block besides its words and sockets. */
export interface Signs {
    lines: string;
    letters: {
        text: string;
        x: number;
        y: number;
        small: boolean;
        slanted?: boolean;
    }[];
    /** Words that are not shown, because the signs say it. */
    silent: Set<Blockly.Field>;
    /** The word that opens the list of what can stand here instead: the sign does it, so wide and high about the axis. */
    arrow: {
        field: Blockly.Field;
        w: number;
        up: number;
        down: number;
        front: boolean;
    } | null;
}
/** From its axis up and down; `put` says where its left end and its axis are. */
export interface Box {
    w: number;
    up: number;
    down: number;
    put: (x: number, axis: number) => void;
}
export declare const row: (...all: Box[]) => Box;
export declare function boxOf(e: Input | Word): Box;
/** Its height is this now, and its first line has its axis there. */
export declare function finish(info: Info, height: number, axis: number): void;
