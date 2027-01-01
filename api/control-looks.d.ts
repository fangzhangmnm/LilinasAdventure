/** value: can be changed, white. piece: comes off when it is dragged, so it stands out: lighter, and with a rim under it. dummy: a piece that is a dummy variable, darker, for it lies on a block of its own colour. press: does something, and says so in words. sign: a + or a − alone, which adds a line or takes its own away; no ring round it, ⊕ is something else. absent: not there yet. */
export type Kind = "value" | "piece" | "dummy" | "press" | "sign" | "absent";
export interface Look {
    face: string;
    faceOpacity: number;
    edge: string;
    edgeOpacity: number;
    dash: string;
    rim: string | null;
}
/** How far the corner of a note is folded, and the triangle that shows it, from where the fold begins on the upper edge; and the dashes around it. */
export declare const FOLD = 14, FOLDED = "v 14 h 14 z", DASHES = "5 4";
/** How far the rim shows under a piece, how high a button is drawn; it can be hit over the whole height of a line. */
export declare const RIM_HIGH = 2.5, PRESS_HIGH = 24;
/** The edge of what comes from elsewhere, a stamp's: three holes, over a height `h`, on the right side going down or on the left going up. */
export declare function teeth(h: number, down: boolean): string;
export declare const stamp: (x: number, y: number, w: number, h: number) => string;
/** The line inside a block of another supplier: from where to where it goes, counted from the edge. */
export declare const RING: {
    from: number;
    to: number;
};
/** The gold fingers at the right edge of a statement: how much wider it is for them, how wide and from where to where each of the four is in a line of `h`, and their two colours. */
export declare const GOLD: {
    room: number;
    wide: number;
    face: string;
    edge: string;
};
export declare const fingers: (right: number, h: number) => string;
declare const ICONS: {
    readonly lock: {
        readonly wide: 14;
        readonly d: "M 3 8 h 8 a 2 2 0 0 1 2 2 v 5 a 2 2 0 0 1 -2 2 h -8 a 2 2 0 0 1 -2 -2 v -5 a 2 2 0 0 1 2 -2 z M 2.4 8.5 v -3 a 4.6 4.6 0 0 1 9.2 0 v 3 h -2.2 v -3 a 2.4 2.4 0 0 0 -4.8 0 v 3 z";
        readonly solid: true;
        readonly line: 0;
    };
    readonly number: {
        readonly wide: 13;
        readonly d: "M 5 3 L 3.4 15 M 10 3 L 8.4 15 M 1.4 6.8 H 12 M 0.8 11.4 H 11.4";
    };
    readonly text: {
        readonly wide: 16;
        readonly d: "M 8 1.8 V 4.6 M 1.4 5.4 H 14.6 M 11.6 5.6 Q 9.4 12.4 1.8 15.8 M 4.4 5.6 Q 6.6 12.4 14.2 15.8";
    };
    readonly dots: {
        readonly wide: 14;
        readonly d: "M 1 2 h 4 v 4 h -4 z M 9 2 h 4 v 4 h -4 z M 5 6 h 4 v 4 h -4 z M 1 10 h 4 v 4 h -4 z M 9 10 h 4 v 4 h -4 z";
        readonly solid: true;
        readonly line: 0;
    };
    readonly grid: {
        readonly wide: 14;
        readonly d: "M 1 2.5 h 12 v 12 h -12 z M 1 6.5 h 12 M 1 10.5 h 12 M 5 2.5 v 12 M 9 2.5 v 12";
        readonly line: 1.2;
    };
    readonly boolean: {
        readonly wide: 13;
        readonly d: "M 1.2 9.8 L 5 13.8 L 11.8 4.6";
    };
    readonly clock: {
        readonly wide: 16;
        readonly d: "M 14.9 9 A 6.9 6.9 0 1 1 1.1 9 A 6.9 6.9 0 1 1 14.9 9 Z M 8 5 V 9.3 L 11 11";
        readonly line: 1.8;
    };
    readonly chip: {
        readonly wide: 18;
        readonly d: string;
        readonly solid: true;
        readonly line: 0;
    };
    readonly flat: {
        readonly wide: 18;
        readonly d: "M 12.97 5.73 L 17.47 8.11 L 15.26 1.42 Z M 12.16 7.27 L 16.76 9.72 L 8.89 13.41 Z M 10.61 6.45 L 6 4 L 7.35 12.59 Z M 11.43 4.91 L 6.94 2.52 L 13.72 .6 Z M 7.74 12.93 Q 8.16 15.99 5.38 15.5 Q 1.8 14.87 .51 17.36 L 1.2 17.72 Q 2.23 15.74 5.25 16.27 Q 9.07 16.94 8.51 12.83 Z";
        readonly solid: true;
        readonly line: 0.6;
    };
};
export type IconName = keyof typeof ICONS;
/** Between a picture and the words after it. */
export declare const AFTER_ICON = 4;
/** How much further the words begin with this in front of them. */
export declare const roomOf: (icon: IconName | undefined) => number;
/** The path that draws it, from its upper left corner. */
export declare function iconPath(icon: IconName, ink?: string): Readonly<Record<string, string>>;
/** Three dots one above the other, about their middle: taken hold of there, a thing changes its place and does not come off. What comes off stands out instead. */
export declare const GRIP: string;
/** What an empty socket for a question has in it, about its middle. */
export declare const TICK = "m -6 0 l 4.2 4.6 l 7.8 -9.6";
/** Without the bars of Scratch (setLook in block-look.ts) the ends of values are short, and there is less room around what is written. */
export declare const compact: () => boolean;
export declare function setCompact(yes: boolean): void;
/** Whether the picture of its vendor stands in front of a block. */
export declare const vendorsShown: () => boolean;
export declare function showVendors(yes: boolean): void;
/** `share` of `into` in `colour`, both #rrggbb. */
export declare function mix(colour: string, into: string, share: number): string;
/** `ink`: what words on this block are written in. */
export declare function lookOf(kind: Kind, colour: string, ink?: string): Look;
export {};
