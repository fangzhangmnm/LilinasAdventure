export type Sheet = HTMLCanvasElement | OffscreenCanvas;
export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** Without a pen: a canvas has one kind of context for good. */
export declare const bareSheet: (width: number, height: number) => Sheet;
export declare function newSheet(width: number, height: number, how?: CanvasRenderingContext2DSettings): {
    sheet: Sheet;
    pen: Pen;
};
