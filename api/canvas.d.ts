export type Sheet = HTMLCanvasElement | OffscreenCanvas;
export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export declare function newSheet(width: number, height: number, how?: CanvasRenderingContext2DSettings): {
    sheet: Sheet;
    pen: Pen;
};
