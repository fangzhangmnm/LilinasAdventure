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
        readonly wide: 18;
        readonly solid: true;
        readonly line: 0.64;
        readonly d: "M5.464 9.04 5.168 8.216Q8.128 8.024 8.128 6.344Q8.128 5.064 6.512 4.656Q5.8 6.712 4.792 7.688Q3.776 8.664 2.912 8.664Q2.312 8.664 1.88 8.2Q1.456 7.728 1.456 7.016Q1.456 5.064 3.816 4.128L3.856 2.856H1.824V2.024L3.064 2.104L3.928 2.064L4.04 0.976L4.864 1.016L4.752 2.024L8.28 1.952L8.312 2.744L4.68 2.856L4.64 3.864L5.616 3.752L5.952 3.792L6.024 3.336L6.856 3.528L6.744 3.904Q9.024 4.464 9.024 6.376Q9.024 8.512 5.464 9.04ZM5.728 4.536 4.6 4.688V5.664L4.488 6.904Q5.24 6 5.728 4.536ZM3.928 7.424Q3.816 6.792 3.816 4.952Q2.24 5.736 2.24 6.976Q2.24 7.312 2.48 7.6Q2.728 7.88 2.992 7.88Q3.4 7.88 3.928 7.424ZM7.864 9.592H11.888L11.144 8.464L11.808 7.992Q12.4 8.696 12.824 9.592H16.616V10.336H15.088Q14.776 11.824 14.096 12.912Q13.408 14.008 12.944 14.28Q14.352 15.336 16.656 16.16L16.184 17.016Q14 16.272 12.24 14.872Q10.6 16.08 8.176 16.976L7.632 16.232Q9.976 15.416 11.576 14.28Q9.976 12.72 9.312 10.336H7.864ZM10.168 10.336Q10.832 12.448 12.28 13.736Q13.728 12.488 14.232 10.336Z";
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
    readonly actor: {
        readonly wide: 17;
        readonly d: "M 12 5.1 A 3.5 3.5 0 1 1 5 5.1 A 3.5 3.5 0 1 1 12 5.1 Z M 1.5 16 C 1.5 8.6 15.5 8.6 15.5 16";
    };
    readonly list: {
        readonly wide: 18;
        readonly d: "M 2 3.5 h .5 M 2 9 h .5 M 2 14.5 h .5 M 6.5 3.5 H 17 M 6.5 9 H 13 M 6.5 14.5 H 15";
        readonly line: 2.2;
    };
    readonly dict: {
        readonly wide: 18;
        readonly d: "M 6 1.8 C 1 1.8 6 9 1 9 C 6 9 1 16.2 6 16.2 M 12 1.8 C 17 1.8 12 9 17 9 C 12 9 17 16.2 12 16.2 M 9 6.5 v .2 M 9 11.3 v .2";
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
