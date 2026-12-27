// The three functions src/gif.ts uses. Both that take `rgba` read the whole of rgba.buffer. created 2026-12-27 by Claude Code
export type Palette = number[][];
export function quantize(rgba: Uint8Array | Uint8ClampedArray, maxColors: number): Palette;
export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, palette: Palette): Uint8Array;
export function GIFEncoder(): {
  writeFrame(index: Uint8Array, width: number, height: number, opts: { palette?: Palette; delay: number; transparent?: boolean; transparentIndex?: number; dispose?: number }): void;
  finish(): void;
  bytes(): Uint8Array<ArrayBuffer>;
};
