export interface Drawing {
    width: number;
    height: number;
    svg: SVGGElement;
}
/** `size`: the height of the letters' em, in the units of the drawing. The same drawing may be put up many times: clone it. */
export declare function typeset(tex: string, size: number): Promise<Drawing>;
