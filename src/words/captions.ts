// The small line over a block in the palette: what it is, for what is written on it as in a textbook does not say that to everybody. It is not on the block that one takes.
// One thing in a menu of it: the block, a colon, what is picked. For several side by side (BESIDE in shelves.ts) it is the line of the first one. Only the editor has these: see explains.ts. created 2026-12-31 by Claude Code
import type { Language } from "../view.ts";

type Captions = Readonly<Record<string, string | undefined>>;
export const CAPTIONS: Readonly<Record<Language, Captions>> = {
  zh: {
    "op_add+": "加减乘除", "op_abs": "绝对值", "op_fn1:sign": "取正负号", op_percent: "百分数", op_floor: "向下取整", op_ceil: "向上取整", "op_fn1:trunc": "去掉小数", "op_fn1:fract": "只留小数", 
    "op_fn2:gcd": "最大公约数", "op_fn2:lcm": "最小公倍数", op_dms: "度分秒", op_todms: "换成度分秒",
    op_sqrt: "平方根", op_root: "几次方根", op_power: "乘方", op_powereach: "每一格各算乘方", "op_fn1:exp": "e 的几次方", "op_fn1:ln": "自然对数", "op_fn1:log": "以 10 为底的对数", op_log: "对数，底数自己填", op_constant: "数学常数", math_quadratic: "一元二次方程", math_cubic: "一元三次方程", op_polyroots: "多项式的全部根",
    "op_fn1:sind+": "三角函数，用度", "op_fn1:sin+": "三角函数，用弧度", "op_fn1:arcsin+": "反三角函数，得弧度", "op_fn1:sinh+": "双曲函数", op_degrees: "度换成弧度", op_gradians: "百分度换成弧度", op_fromradians: "弧度换成别的", "op_fn2:atan2": "由 y、x 得方向", "op_fn2:hypot": "斜边长", "op_fn3:hypot": "三维的长度", math_topolar: "直角坐标换极坐标", math_frompolar: "极坐标换直角坐标", op_polar: "极坐标的 x 或 y",
    "la_number:i": "虚数单位", "op_real+": "实部、虚部", op_modulus: "模", op_angle: "辐角", op_conj: "共轭", op_complexpolar: "用长度和角度写复数",
    op_sum: "求和", op_product: "连乘", op_integral: "定积分", op_derivative: "某一点的导数", 
    "op_fn1:gamma": "伽马函数，阶乘的推广", "op_fn1:erf+": "误差函数", "op_fn2:beta": "贝塔函数", "op_fn2:besselj": "贝塞尔函数", op_realharmonic: "实球谐函数", op_complexharmonic: "复球谐函数", op_spinharmonic: "自旋加权球谐函数",
    "op_table:2": "矩阵", "op_table:1": "矢量", op_at: "取一格", op_with: "换掉一格", op_reshape: "重排成别的大小", op_filled: "每一格都一样", op_tabulate: "按下标算每一格", op_randomtable: "随机数矩阵", op_diagonal: "对角矩阵",
    op_matmul: "矩阵乘", op_dot: "点乘", op_cross: "叉乘", op_cross2: "二维叉乘", op_kron: "克罗内克积", op_outer: "外积", op_transpose: "转置", op_adjoint: "共轭转置", op_inverse: "逆矩阵", op_linearsolve: "解线性方程组", op_det: "行列式", op_trace: "迹", linear_unit: "长度和方向", op_norm: "范数，也就是长度", op_normalize: "归一化", op_expm: "矩阵指数", op_matrixfn: "整个矩阵的函数",
    op_eigenvalues: "特征值", op_eigenvectors: "特征向量", op_singularvalues: "奇异值", op_leftsingular: "奇异值分解的 U", op_rightsingular: "奇异值分解的 V",
    op_factorial: "阶乘", op_choosing: "排列和组合", math_summary: "平均、标准差、最值", op_normal: "正态分布的概率", op_physical: "物理常数", op_unit: "单位换算",
  },
  en: {
    "op_add+": "The four operations", "op_abs": "Absolute value", "op_fn1:sign": "Sign", op_percent: "Per cent", op_floor: "Round down", op_ceil: "Round up", "op_fn1:trunc": "Without the fraction", "op_fn1:fract": "Only the fraction", 
    "op_fn2:gcd": "Greatest common divisor", "op_fn2:lcm": "Least common multiple", op_dms: "Degrees, minutes, seconds", op_todms: "To degrees and minutes",
    op_sqrt: "Square root", op_root: "Any root", op_power: "Power", op_powereach: "Power of each number", "op_fn1:exp": "e to the power of", "op_fn1:ln": "Natural logarithm", "op_fn1:log": "Logarithm to base 10", op_log: "Logarithm to any base", op_constant: "Constants", math_quadratic: "Quadratic equation", math_cubic: "Cubic equation", op_polyroots: "All roots of a polynomial",
    "op_fn1:sind+": "Of degrees", "op_fn1:sin+": "Of radians", "op_fn1:arcsin+": "Inverse, in radians", "op_fn1:sinh+": "Hyperbolic", op_degrees: "Degrees to radians", op_gradians: "Gradians to radians", op_fromradians: "From radians", "op_fn2:atan2": "Direction of y and x", "op_fn2:hypot": "Hypotenuse", "op_fn3:hypot": "Length in space", math_topolar: "To polar coordinates", math_frompolar: "From polar coordinates", op_polar: "x or y of polar ones",
    "la_number:i": "Imaginary unit", "op_real+": "Real, imaginary part", op_modulus: "Modulus", op_angle: "Argument", op_conj: "Conjugate", op_complexpolar: "By length and angle",
    op_sum: "Sum", op_product: "Product", op_integral: "Definite integral", op_derivative: "Derivative at a point", 
    "op_fn1:gamma": "Gamma function", "op_fn1:erf+": "Error function", "op_fn2:beta": "Beta function", "op_fn2:besselj": "Bessel function", op_realharmonic: "Real spherical harmonic", op_complexharmonic: "Spherical harmonic", op_spinharmonic: "Spin-weighted harmonic",
    "op_table:2": "Matrix", "op_table:1": "Vector", op_at: "One place", op_with: "Another one place", op_reshape: "Another shape", op_filled: "The same everywhere", op_tabulate: "By row and column", op_randomtable: "Random matrix", op_diagonal: "Diagonal matrix",
    op_matmul: "Matrix product", op_dot: "Dot product", op_cross: "Cross product", op_cross2: "Cross product in a plane", op_kron: "Kronecker product", op_outer: "Outer product", op_transpose: "Transpose", op_adjoint: "Conjugate transpose", op_inverse: "Inverse", op_linearsolve: "Linear equations", op_det: "Determinant", op_trace: "Trace", linear_unit: "Length and direction", op_norm: "Norm, the length", op_normalize: "Normalize", op_expm: "Matrix exponential", op_matrixfn: "Of the whole matrix",
    op_eigenvalues: "Eigenvalues", op_eigenvectors: "Eigenvectors", op_singularvalues: "Singular values", op_leftsingular: "U of the decomposition", op_rightsingular: "V of the decomposition",
    op_factorial: "Factorial", op_choosing: "Orders and choices", math_summary: "Mean, deviation, extremes", op_normal: "Normal distribution", op_physical: "Physical constant", op_unit: "Units",
  },
};
