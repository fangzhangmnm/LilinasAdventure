// What a formula looks like, in numbers and tables: how large its letters are, what is written small, where brackets go, the big signs. The one place that says so: formula-look.ts lays the
// blocks out by it, and so does the page ai-docs/golden/07-UI规范之公式.svg. No Blockly in here. created 2026-12-30 by Claude Code

/** Which sockets are written small, and with them all that is in there. */
export const SMALL: Readonly<Record<string, readonly string[]>> = { op_power: ["B"], op_root: ["B"], op_log: ["A"], op_expm: ["A"], op_realharmonic: ["A", "B"], op_complexharmonic: ["A", "B"], op_spinharmonic: ["A", "B", "C"], op_sum: ["FROM", "TO"], op_product: ["FROM", "TO"], op_integral: ["FROM", "TO"], op_derivative: ["AT"], op_filled: ["SIZE_"], op_tabulate: ["SIZE_"], op_randomtable: ["SIZE_"], op_reshape: ["SIZE_"] };
/** A name that ends in _ stands for all that begin like it. `fn`: what is picked on it, if its type says too little. */
export const isSmall = (type: string, input: string, fn?: unknown): boolean => fn === "besselj" && input === "A" || !!SMALL[type]?.some((q) => (q.endsWith("_") ? input.startsWith(q) : input === q));
/** How firmly a value holds together, from a comparison to something that is closed by its own signs. */
export const HOLDS: Readonly<Record<string, number>> = {
  op_and: 0, op_or: 0, op_not: 0, op_gt: 1, op_lt: 1, op_equals: 1, op_ge: 1, op_le: 1, op_ne: 1, op_approx: 1,
  op_add: 2, op_subtract: 2, op_negate: 2, op_sum: 3, op_product: 3, op_integral: 3, op_derivative: 3, op_multiply: 4, op_log: 4, op_divide: 5, op_power: 6, op_powereach: 5,
  op_matmul: 3.5, op_cross: 3.5, op_cross2: 3.5, op_dot: 9, op_kron: 3.5, op_outer: 3.5, op_linearsolve: 3.5, op_table: 9, // below a product element by element: next to one of those it has brackets
  op_transpose: 6, op_adjoint: 6, op_inverse: 6, op_expm: 6, op_det: 4, op_trace: 4, op_normalize: 9, op_norm: 9, op_modulus: 9, op_conj: 9, op_reshape: 9,
  op_eigenvalues: 9, op_eigenvectors: 9, op_singularvalues: 9, op_leftsingular: 9, op_rightsingular: 9, op_diagonal: 9, op_real: 9, op_imag: 9, op_angle: 9, op_fn2: 9, op_fn3: 9,
  op_realharmonic: 9, op_complexharmonic: 9, op_spinharmonic: 9, op_polyroots: 9, op_complexpolar: 3.5,
  op_sqrt: 9, op_root: 9, op_abs: 9, op_floor: 9, op_ceil: 9,
  op_with: 0, op_at: 9, op_filled: 9, op_tabulate: 9, op_randomtable: 9,
};
/** Functions with a name that goes in front of what it is of without brackets, as in a textbook: sin x, ln x. Every other one has them: Γ(x), erf(x), exp(x). */
export const WITHOUT: ReadonlySet<string> = new Set(["sin", "cos", "tan", "cot", "sec", "csc", "arcsin", "arccos", "arctan", "sind", "cosd", "tand", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "ln", "log"]);
/** Of those with several values: what they are called in a formula, if it is not the name in calc.ts. */
export const CALLED: Readonly<Record<string, string>> = { beta: "B" };
/** What a socket asks for: less than that is put in brackets. Those that are not here stand apart from everything, as what is over a line does. */
export const ASKS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  op_and: { A: 1, B: 1 }, op_or: { A: 1, B: 1 }, op_not: { A: 1 },
  ...Object.fromEntries(["op_gt", "op_lt", "op_equals", "op_ge", "op_le", "op_ne", "op_approx"].map((t) => [t, { A: 2, B: 2 }])),
  op_add: { A: 2, B: 2 }, op_subtract: { A: 2, B: 3 }, op_negate: { A: 3 }, op_multiply: { A: 4, B: 4 }, op_power: { A: 9 }, op_powereach: { A: 9, B: 9 }, op_log: { B: 5 },
  op_matmul: { A: 4.5, B: 4.5 }, op_cross: { A: 4.5, B: 4.5 }, op_cross2: { A: 4.5, B: 4.5 }, op_kron: { A: 4.5, B: 4.5 }, op_outer: { A: 4.5, B: 4.5 }, op_linearsolve: { A: 4.5, B: 4.5 },
  op_transpose: { A: 9 }, op_adjoint: { A: 9 }, op_inverse: { A: 9 }, op_det: { A: 5 }, op_trace: { A: 5 },
  op_at: { A: 9 }, op_with: { A: 9 }, op_complexpolar: { A: 5, B: 5 },
  op_sum: { EACH: 3 }, op_product: { EACH: 3 }, op_integral: { EACH: 3 }, op_derivative: { EACH: 3 },
};
/** Units of the workspace. Normal and small: the letters, the height of a line of them. */
/** What a keyword (keywords.ts) that is not as by default leaves on a block: one letter, lower. `set`: of one that is no choice. Written out it is in the drawer of the block (drawer.ts).
    F: the order of Fortran, as in NumPy. C: Condon and Shortley. R: Racah. T: transposed and no more. s: the standard deviation of a sample. D: fitted directly. ∞: the largest is 1, the norm of that name. */
export const KEYWORD_LETTERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  ANGLE: { radians: "r", degrees: "°" }, RANGE: { radians: "r", radians0: "+", degrees: "°", degrees0: "d" }, NORM: { one: "1", fourPi: "π", racah: "R" }, PHASE: { signed: "C", plain: "P" }, EDTH: { minus: "−", plus: "+" },
  ORDER: { ascending: "↑", descending: "↓", magnitude: "M" }, SORT: { descending: "↓", ascending: "↑" }, SCALE: { unit: "1", largest: "∞" }, COLOURS: { phase: "P", gray: "G" }, GRAIN: { pixelated: "P", smooth: "S" }, COEFFICIENTS: { falling: "f", rising: "r" }, FILL: { rows: "C", columns: "F" },
  ROOTS: { real: "ℝ", complex: "ℂ" }, DIVISOR: { n: "n", less: "s" }, WAY: { logs: "L", direct: "D" },
  LEFT: { conjugate: "*", plain: "T" }, RIGHT: { plain: "T", conjugate: "*" },
  MOST: { set: "m" }, DECADES: { set: "L" }, QUALITY: { set: "Q" }, PICTURE: { set: "P" }, AT: { set: "x" }, LAYERS: { set: "n" }, HURST: { set: "H" },
};
export const LETTER = [22, 15] as const, LINE = [28, 20] as const;
export const FAMILY = '"STIX Two Text", "Times New Roman", Times, serif';
/** On both sides of a number or a name, of a word, of a sign between two values. */
export const PAD = 2, WORD = 4, SIGN = 5;
/** Around a value that has others in it: so much of its layer is seen. */
export const EDGE = 2;
/** Around what stands by itself on the ground or in an ordinary block: there is a line inside its edge, and a finger takes hold of it there. `high`: at least as high as any other value. */
export const SHEET = { side: 9, top: 5, high: 40 } as const;
/** What is no layer to the eye: where its parts stand says enough. */
export const FLAT: ReadonlySet<string> = new Set(["op_power", "op_transpose", "op_adjoint", "op_inverse"]);
/** From the axis at their left end. */
export const SUM = "m 24 -10 v -6 h -24 l 13 16 l -13 16 h 24 v -6", PRODUCT = "m 0 -16 h 26 m -22 0 v 32 m 18 0 v -32";
export const INTEGRAL = "m 20 -20 c -1 -8 -8 -8 -10 1 l -4 38 c -2 9 -7 9 -8 1";
