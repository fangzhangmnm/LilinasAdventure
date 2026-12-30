export type Parts = [re: number, im: number];
export declare const times: (a: number, b: number, c: number, d: number) => Parts;
/** By the larger part of what is divided by, so that nothing gets too large on the way (Smith). */
export declare function over(a: number, b: number, c: number, d: number): Parts;
export declare function exp(x: number, y: number): Parts;
export declare const log: (x: number, y: number) => Parts;
export declare function sqrt(x: number, y: number): Parts;
/** A small whole power by multiplying, so that i² is -1 and nothing beside it. */
export declare function pow(a: number, b: number, c: number, d: number): Parts;
export declare const sin: (x: number, y: number) => Parts;
export declare const cos: (x: number, y: number) => Parts;
export declare const sinh: (x: number, y: number) => Parts;
export declare const cosh: (x: number, y: number) => Parts;
export declare function tanh(x: number, y: number): Parts;
/** tan z = -i tanh(iz) */
export declare function tan(x: number, y: number): Parts;
