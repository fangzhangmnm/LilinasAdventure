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
/** How far the rim shows under a piece, how high a button is drawn; it can be hit over the whole height of a line. */
export declare const RIM_HIGH = 2.5, PRESS_HIGH = 24;
/** The edge of what comes from elsewhere, a stamp's: three holes, over a height `h`, on the right side going down or on the left going up. */
export declare function teeth(h: number, down: boolean): string;
export declare const stamp: (x: number, y: number, w: number, h: number) => string;
/** The white line inside a block of another supplier: from where to where it goes, counted from the edge. */
export declare const RING: {
    from: number;
    to: number;
};
declare const ICONS: {
    readonly lock: {
        readonly wide: 14;
        readonly d: "M 3 8 h 8 a 2 2 0 0 1 2 2 v 5 a 2 2 0 0 1 -2 2 h -8 a 2 2 0 0 1 -2 -2 v -5 a 2 2 0 0 1 2 -2 z M 2.4 8.5 v -3 a 4.6 4.6 0 0 1 9.2 0 v 3 h -2.2 v -3 a 2.4 2.4 0 0 0 -4.8 0 v 3 z";
        readonly solid: true;
    };
    readonly number: {
        readonly wide: 13;
        readonly d: "M 5 3 L 3.4 15 M 10 3 L 8.4 15 M 1.4 6.8 H 12 M 0.8 11.4 H 11.4";
    };
    readonly text: {
        readonly wide: 16;
        readonly d: "M 8 1.8 V 4.6 M 1.4 5.4 H 14.6 M 11.6 5.6 Q 9.4 12.4 1.8 15.8 M 4.4 5.6 Q 6.6 12.4 14.2 15.8";
    };
    readonly boolean: {
        readonly wide: 13;
        readonly d: "M 1.2 9.8 L 5 13.8 L 11.8 4.6";
    };
    readonly flat: {
        readonly wide: 15;
        readonly d: "M 2.6 3 H 12.4 A 1.4 1.4 0 0 1 13.8 4.4 V 13.6 A 1.4 1.4 0 0 1 12.4 15 H 2.6 A 1.4 1.4 0 0 1 1.2 13.6 V 4.4 A 1.4 1.4 0 0 1 2.6 3 Z";
    };
};
export type IconName = keyof typeof ICONS;
/** Between a picture and the words after it. */
export declare const AFTER_ICON = 4;
/** How much further the words begin with this in front of them. */
export declare const roomOf: (icon: IconName | undefined) => number;
/** The path that draws it, from its upper left corner. */
export declare function iconPath(icon: IconName): Readonly<Record<string, string>>;
/** Three dots one above the other, about their middle: taken hold of there, a thing changes its place and does not come off. What comes off stands out instead. */
export declare const GRIP: string;
/** What an empty socket for a question has in it, about its middle. */
export declare const TICK = "m -6 0 l 4.2 4.6 l 7.8 -9.6";
/** `share` of `into` in `colour`, both #rrggbb. */
export declare function mix(colour: string, into: string, share: number): string;
export declare function lookOf(kind: Kind, colour: string): Look;
export {};
