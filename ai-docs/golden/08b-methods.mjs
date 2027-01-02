// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Module or named table / entries / implemented method / provenance / evidence IDs in 08 and 08b.
// A grouped row reports comparisons only for the indicated cases, never for the entire family.
import assert from 'node:assert/strict';
import * as M from '../../src/exact-math/exact.ts';
import * as Num from '../../src/numeric.ts';
import * as Calc from '../../src/calc.ts';
import * as Timed from '../../src/timed.ts';
import * as Linear from '../../src/tensor/linalg.ts';
import * as Matfun from '../../src/tensor/matfun.ts';
import * as Spectrum from '../../src/tensor/spectrum.ts';
import * as Pairs from '../../src/tensor/doubled.ts';
import * as Complex from '../../src/tensor/complex.ts';
import * as Elem from '../../src/tensor/elementwise.ts';
import * as Contract from '../../src/tensor/contract.ts';
import * as Learn from '../../src/learning.ts';
import * as Qty from '../../src/quantities.ts';
import * as Text from '../../src/number-text.ts';

import * as Calculus from '../../src/calculus.ts';
import * as Poly from '../../src/polynomials.ts';
import * as Stat from '../../src/statistics.ts';
import * as Scope from '../../src/scope.ts';
import * as Graphics from '../../src/graphics.ts';
import {mixed} from './08b-sources.mjs';
const tables={Calculus,Poly,Stat,Scope,Graphics,M,Num,Calc,Timed,Linear,Matfun,Pairs,Spectrum,Complex,Elem,Contract,Learn,Qty,Text,
  Curve:Calc.CURVES,Time:Timed.TIMED,System:Timed.SYSTEMS,Fn1:Calc.FN1,Fn2:Calc.FN2,Fn3:Calc.FN3,Blocks:Calc.CALCS};
const groups=[];
function section(label){groups.push({label,items:[]})}
function row(source,names,label,method,origin,cases=''){
  groups.at(-1).items.push({source,names:names.split(' '),label,method,origin,cases:cases?cases.split(' '):[]});
}
section('01    矩阵与张量    /    src/tensor/{linalg,spectrum,contract,elementwise}.ts');
row('Linear','expm halvings','矩阵指数 expm','[13/13] Padé 加平方 s 次，s 由 A⁴ 至 A¹⁰ 的范数和 |A|²⁷ 定，θ = 4.25。三角阵每步重写对角与次对角。见 08c。','Al-Mohy、Higham 2009 · 不平衡','matrix');
row('Linear','det','行列式 det','1 至 3 阶展开，用双倍精度数对。3 阶或复数的结果 ≤ 2⁻⁹⁸ × 各积之和作 0。跨度超 2²⁸⁰ 或 4 阶起列主元消元。','Dekker 1971、Hida 2001','det');
row('Linear','solve solveBoth inverse','线性求解与逆','1 至 3 阶用伴随阵除以行列式，中间是双倍精度数对。4 阶起或跨度过大时列主元消元回代。行列式或主元为 0 判奇异。','同上 · 消元 7d861a5','inverse');
row('Linear','condition','接近奇异的提示','1-范数条件数 ‖A‖₁ · ‖A⁻¹‖₁ ≥ 2⁵² 时给值并提示。A⁻¹ 是算出来的那个，所以只是估计。','条件数定义 · 本仓阈值');
row('Spectrum','eigen schur','特征值和特征向量','A = A† 时 Householder 化三对角，隐式 QL，偏移照 imtql2，末 2 × 2 直接解。其余先平衡，化 Hessenberg，再用带位移 QR 到三角：实阵 Francis 双位移，复阵 Wilkinson 单位移。向量回代求。非对角元 ≤ 2⁻⁵² × 相邻对角元之和作 0，一段 60 轮不收敛给 NaN。','Francis 1961、Parlett 与 Reinsch 1969、EISPACK 算法','eigenvalues');
row('Spectrum','svd','奇异值分解','单边 Jacobi：列两两正交化，每轮先按列长从大到小排。内积 ≤ 2⁻⁵² √m × 两列长之积作已正交，60 轮不收敛给 NaN。比最大元素小 10³⁰⁸ 倍的数作 0。奇异值是列长，2 × 2 的小的那个取 |det| / σ₁，det 见上。0 的那几列用 Gram–Schmidt 补齐。','Hestenes 1958、de Rijk 1989','singular');
row('Spectrum','leastSquares','最小二乘','A 不是方阵时用。x = V Σ⁺ U† b，再用余量改正一次。小于最大奇异值 × max(行, 列) × 2⁻⁵² 的奇异值作 0，所以有好几个解时给最短的。','界限同 NumPy lstsq · 自写');
row('Matfun','sqrtm','矩阵平方根 sqrtm','A = A† 时由特征值和特征向量合成，末位误差造成的负特征值作 0。其余先化复 Schur 三角阵，再用 Björck–Hammarling 递推。实阵没有负特征值时舍去虚部。','Björck、Hammarling 1983 · Higham 2008');
row('Matfun','logm','矩阵对数 logm','三角阵反复开方到 ‖T − I‖₁ ≤ 0.264，[7/7] Padé 写成 7 点 Gauss–Legendre 和，乘回 2ˢ。对角用标量 ln，次对角用两个特征值的差商。特征值有 0 时给 NaN。','Higham 2008 第 11 章 · Al-Mohy 2012');
row('Matfun','powm powerOf','矩阵的次方','整数次方反复平方，负的先求逆。半整数用平方根。其余在三角阵里算 exp(p ln T)。行列式为 0 时用特征分解，向量组条件数 ≥ 2²⁶ 判没有。数的矩阵次方是 exp(ln c · A)。','定义 · 依赖 expm、logm');
row('Matfun','sinm cosm tanm sinhm coshm tanhm','矩阵的三角和双曲函数','A = A† 时按特征值。其余由 exp(±iA)、exp(±A) 合成，‖A‖₁ ≤ 1 的奇函数用 Taylor 到 19 次，正切是解方程。','与 SciPy 同式 · 自写');
row('Pairs','product plus minus times','双倍精度数对','一个数写成高低两段。积按 2²⁷ + 1 拆分，和用 TwoSum，两对相加的相对误差约 2⁻¹⁰⁵。乘数小于 2⁻³⁰⁰ 或大于 2³⁰⁰ 时不保证。','Dekker 1971、Knuth、Hida 2001');
row('Contract','contract dot dotu matmul cross cross2 outer kron trace','缩并、矩阵乘、点积','贪心最小化中间元素净增量，逐项乘加。dot 共轭左项，dotu 不共轭。','本仓 7d861a5 / a6c353f');
row('Elem','norm normalize','范数、归一化','逐切片按实部、虚部绝对值最大者缩放，平方求和后开方。方向在缩放域算。','本仓 563f520','norm tiny');
row('Elem','sum mean min max reduce','归约','按遍历顺序逐项累积，均值除以归约项数。普通求和无补偿。','本仓 7d861a5');
row('Elem','isApprox','张量 ≈','先精确比，等形时比较差的范数与较大范数 × relative，默认 2⁻²⁶。','本仓 · Julia 语义参照');
section('02    基础数学    /    src/exact-math/exact.ts    ·    CatsUp e20aedeb2    ·    F = fdlibm 5.3，B = FreeBSD msun');
row('M','sin cos','sin / cos','分段减 π/2，核多项式 13 / 14 次。|x| ≥ 3294198 时先对 binary64 的 2π 取模。','F k_sin / k_cos + CatsUp','sin cos');
row('M','tan','tan','同一约角。13 项正切系数，约 0.6744 起转到 π/4 附近的差，奇象限用负倒数。','F k_tan + CatsUp','tan');
row('M','atan atan2','atan / atan2','按 0、½、1、1½、∞ 分段变换，11 项奇次修正。atan2 单独还原象限。','F s_atan / e_atan2','atan atan2');
row('M','asin acos','asin / acos','小区间有理式，|x| ≥ ½ 时用半角和平方根，接近端点时分拆尾差。','F e_asin / e_acos','asin acos');
row('M','exp','exp','按 ln 2 约化，5 系数有理重构。|x| < 2⁻²⁸ 取 1+x，x=1 单列常数。','F e_exp + V8 特例','exp');
row('M','expm1','expm1','ln 2 高低位约化，5 系数修正，按指数分段还原。|x| < 2⁻⁵⁴ 返回 x。','F s_expm1 + B','expm1');
row('M','log log1p','ln / log1p','按 2 的幂归一化，用 s=f/(2+f) 的 7 系数核。log1p 补偿 1+x 的舍入。','F e_log / s_log1p + B','log log1p');
row('M','log2 log10','log₂ / log₁₀','提取二进制指数。log₂ 用拆分的倒 ln 2，log₁₀ 合并 ln 尾数与分拆常数。','B e_log2 / F e_log10','log2 log10');
row('M','pow','pow','分拆 log₂ 与乘积后作指数还原；大指数且底数绝对值近 1 时用局部展开。','F e_pow + CatsUp','pow');
row('M','cbrt','cbrt','指数位初估，4 次多项式修正，截短中间值后作一次有理迭代。','B s_cbrt','cbrt');
row('M','hypot','hypot 2 / 3 元','按二次幂缩放，拆分乘积、补偿求和，平方根残差修正一次。','CatsUp 自写 · Dekker','hypot');
row('M','sinh cosh','sinh / cosh','近零用 expm1，|x| ≥ 22 舍去负指数项，临近溢出改用半指数乘积。','F e_sinh / e_cosh','sinh cosh');
row('M','tanh','tanh','|x| < 2⁻²⁸ 返回 x，至 22 用 expm1 分段，≥22 饱和到 ±1。','F s_tanh + B','tanh');
row('M','asinh acosh atanh','asinh / acosh / atanh','按绝对值切换 log1p 与 log。前两项在约 2²⁸ 以上用 ln|x|+ln 2。','F s_asinh / e_acosh / e_atanh','asinh acosh atanh');
section('03    特殊函数和数值方法    /    src/numeric.ts');
row('Num','erf erfc','erf / erfc','|x| < 2 的 erf 同号级数，项 ≤ 和 × 1e−17 停。erfc 在 [2,27.5] 用 120 层连分式，更大取 0。','本仓 · 外部库未考','erf erfc');
row('Num','NORMAL','正态分布 P / Q / R','左右尾分别用 erfc(∓t/√2)/2，中间面积用 |erf(t/√2)|/2。','本仓 · 依赖上项','normal');
row('Num','gamma','Γ','正整数转阶乘，非整数 x < ½ 用反射，x < −150 转对数域。其余 Lanczos 8 项，g=7。','Lanczos · 系数库未考','gamma');
row('Num','beta','B','正参且和 <100、较小项 >1e−140 时用 Γ 比。其余正参用递推或合并 Lanczos 对数。','本仓 · 外部库未考','beta');
row('Num','besselJ','Jₙ(x)','整数阶，|n|、|x| ≤ 10000。积分中点数 ceil(|n|+|x|)+40，x=0 单列。','贝塞尔积分 · 本仓','j');
row('Num','realHarmonic','实球谐','归一化递推，起点 l=|m|，最高 10000。正 m 用 cos，负 m 用 sin。归一化和 (−1)ᵐ 是系数，下拉里选。','本仓 · 外部库未考');
row('Num','complexHarmonic','复球谐','同一递推，乘 e^(imφ)。归一化和 (−1)ᵐ 同上。','约定同 SciPy sph_harm_y · 自写');
row('Num','spinHarmonic','自旋加权球谐 ₛYₗᵐ','(−1)ˢ √((2l+1)/4π) dˡ(m, −s) e^(imφ)。d 从 l = max(|m|, |s|) 的闭式起，三项递推到 l，最高 10000。','Goldberg 1967 · Varshalovich 4.8');
row('Poly','rootsOf','二次、三次方程','判别式用双倍精度算，差在系数末位以内就当重根。三次先查重根，再从最外面照 Kahan 的牛顿法取一个，除掉它解二次，各补三步牛顿法。','Kahan 1986 · 自写');
row('Poly','polynomialRoots','多项式全部的根','伴随矩阵的特征值，再各走至多 4 步牛顿法，只收变好的。三次以内的实系数走上一行。','法同 NumPy roots · 自写');
row('Stat','summary','平均、标准差','Neumaier 补偿求和，离差平方和除以 n 或 n − 1。','Neumaier 1974 · 自写');
row('Stat','fitted estimate unfitOf','回归','直线的最小二乘，x 或 y 先换成对数、倒数。二次在中心化的坐标里解最小二乘。直接拟合时给定 B 的 A 有闭式，沿 B 粗扫、黄金分割，再两个一起走牛顿法。','法同 linregress、polyfit · 自写');
row('Num','integral integrals','定积分','Gauss–Kronrod 7/15，8 段起，误差最大段二分，阈值 1e−10，150 段时超过 1e−6 返 NaN。每格各有误差，按最差的一格二分。到 150 段时，比最大那格小 2⁻⁴⁶ 的误差算舍入。','本仓 · 节点库未考','area pulse');
row('Num','derivative derivatives SHARP ROUGH','数值导数','四点中心差分。h 取 2 的幂，从约 |x|·2⁻²⁸ 或零点 2⁻¹⁰⁰ 起，按 8 倍扩到 2⁻¹⁰·max(1, |x|)。变化超过噪声，且再往外两步也不缩到一半，就停。噪声变大也停。每格各停各的。噪声按 2⁻⁵¹ 估，式子里另有积分、求导、求根时按 2⁻³⁶。','本仓 · 外部库未考');
row('Num','solve zeros','数值求根','牛顿法，至多 100 步，相对步长 1e−13，末次或不再缩短时 1e−9，另查近零根。走不通时，一个数照 fzero 往两边找变号再二分。几个数时步子减半，到同一雅可比矩阵给的下一步变短为止。','MATLAB fzero · Deuflhard 阻尼 · 自写');
row('Calculus','integralOf derivativeOf rootOf','复数和张量的积分、求导、求根','实部虚部各当一格，用上面三行的核。复数两端沿直线。复数处求导沿实、虚两个方向各算一次，差超过 1e−6 判没有导数。复数求根时实部虚部是两个未知数。','本仓 · 依赖上三行');
row('Num','quotient roundTo fromDms toDms isApprox','商、舍入、角度、≈','商从余数反推，roundTo 十进制移位，角秒输出到 0.01″，≈ 默认相对容差 2⁻²⁶。','本仓 · 见 08 第 04 栏','q');
row('Num','factorial permutations combinations gcd lcm','整数运算','阶乘、排列用浮点连乘，组合取较短边逐步乘除。gcd 取余，lcm 先除后乘。','本仓 · binary64','comb');
section('04    复数    /    src/tensor/complex.ts    ·    初等函数沿用基础数学核');
row('Complex','times over','复乘 / 复除','乘法直接展开。除法按分母分量绝对值分支，先求小分量与大分量之比。','Smith 法 · 7d861a5');
row('Complex','log sqrt pow','log / sqrt / pow','主值分支。平方根用模与实部重建。纯实整数指数 |n| ≤ 1024 时平方乘，否则走 exp(w log z)。','本仓 7d861a5');
row('Complex','exp sin cos sinh cosh','exp / sin / cos / sinh / cosh','实虚部分解，调用实数 exp、三角和双曲核。大参数可能产生溢出乘零。','本仓 7d861a5');
row('Complex','asin acos acosh asinh atanh atan log10','复反三角 / 反双曲 / log10','反正弦、反余弦、反双曲余弦由 √(1 ± z)、√(z ± 1) 的实虚部合成，其余用 i 的恒等式换。log10 的实部用模，虚部是辐角 / ln 10。分支切割和 Julia 一致。','Kahan 1987 · 自写');
row('Complex','tanh tan','复 tanh / tan','|Re z| > 20 时实部取符号，虚部取 2sin(2y)exp(−2|x|)。tan z = −i tanh(iz)。','源码注明 Kahan · 7d861a5');
section('05    标量、训练与展开式    /    src/{calc,graphics,learning,definitions,quantities,number-text}.ts');
row('Calc','root power logBase mod','根、幂、对数','二次根用 Math.sqrt，三次根用 cbrt，其余用 pow。对数底 2 与 10 特化。∑ 和 ∏ 在解释器里按索引顺序，张量的 ∏ 按矩阵乘。','本仓 · 见基础数学','mod');
row('Fn1','sind cosd tand sin cos tan arcsin arccos arctan cot sec csc sinh cosh tanh asinh acosh atanh ln log exp gamma erf erfc','角度与单参函数','按度的先折到 0–45°，π/180 分两段乘并补尾差，45° 取 √½，tand = sind/cosd。余切、正割、余割直接取倒数。其余调用上述核。','本仓 · 见 01–03','sind');
row('Fn2','atan2 hypot gcd lcm beta besselj','双参函数','转入对应初等核、整数运算或特殊函数。','本仓 · 见 02–03','j beta hypot');
row('Fn3','lerp smoothstep hypot','插值、三元斜边','lerp 用 a+(b−a)t，smoothstep 截到 [0,1] 后用 t²(3−2t)。三元斜边共用 hypot 核。','本仓 · 插值定义');
row('Graphics','perlin1 perlin perlin4 noise1 noise noise3 noise4','柏林噪声与叠层','三维、四维照原参考实现，二维是三维 z=0 的平面，一维用斜率 ±1 至 ±8 乘 0.188。256 项循环，不另缩放。叠层每层频率 ×2、振幅 ×2^(−H)，除以振幅和，至多 64 层。','Perlin 2002 · 一维 Gustavson noise1234');
row('Graphics','ease','缓动','十种形状直接求值，正弦、指数用基础数学核，输入截到 [0,1]。out 与 in-out 由 in 翻转得到。','Penner 公式 · easings.net');
row('Curve','gelu gelu_tanh','两种 GELU','正态版 xΦ(x)。tanh 版以 √(2/π)(x+0.044715x³) 为参数，独立模型近似。','本仓 · 外部库未考','gelu tanh');
row('Curve','sigmoid softplus silu tanh relu step','激活曲线','Sigmoid 依符号改写，Softplus 提取线性项再用 log1p。SiLU 乘 Sigmoid，tanh 用实核。','本仓 · 563f520 核查点','sigmoid soft');
row('Curve','lif_rate hill discount resonance maxwell weibull','其他非线性曲线','LIF 用 log1p，Hill 用幂，折现和松弛用 exp，共振用 hypot，Weibull 用 −expm1。','本仓 · 见基础数学');
row('Curve','michaelis_menten call_payoff spring holling2 logistic_growth','代数曲线','按模型公式直接计算。无独立的截断或迭代。','本仓 · calc.ts');
row('Learn','gradients','梯度和损失','标量反传按实际格累加，tanh 版 GELU 对近似式求导。|x| 在 0 取 0，ReLU 在 0 取负侧斜率。','本仓 563f520');
row('Blocks','op_squareloss op_binaryloss','平方误差 / 二元交叉熵','误差平方直接乘。交叉熵按 logit 符号拆出线性项，再加 log1p(exp(−|x|))。','本仓 563f520','bce');
row('Qty','PHYSICAL CONVERSIONS','物理常数与单位','表列小数、定义量及派生式均转双精度；实测常数有效位见原表。换算用比例或仿射式。','源码注明 CODATA / NIST');
row('Text','numberText','数字转文字','最多 10 位有效数字；舍入后绝对值在 [0.01,1e10) 用普通记法，否则用科学记法。','本仓 b29bb69');
row('Text','shortText','运行结果格子里的短写','上面的文字超过 7 个字符时改用 4 位有效数字，小数点前的位数更多时按那么多位。指向或点选显示全部位数。','本仓 v0.2.139');
section('06    时序模型    /    src/timed.ts    ·    输入按调用时刻采样');
row('System','system_vanderpol system_predation system_epidemic','非线性系统 RK4','四阶显式法。子步数 min(2000, ceil(dt·max(120, fast)))，Van der Pol 的 fast=8μ，其余为 0。','本仓 3e85a6b','sir_infected');
row('System','system_spring system_rlc','弹簧跟随 / RLC','按阻尼分支求常输入解。r=√|ω²−a²|，r·dt < 1e−6 时用临界阻尼极限。','本仓 3e85a6b');
row('Timed','STOPWATCH','游戏秒表','按两次读数的帧差除以帧率，Kahan 补偿求和。初读或清零归零。30 和 60 帧对照恒一积分。','本仓 stage-blocks 4');
row('Time','pid accumulate rate','PID / 积累 / 变化率','积分用梯形，微分用后向一阶差分；PID 对 Ki·误差积累。','本仓 3e85a6b');
row('Time','low_pass high_pass moving_average','低通、高通、滑动平均','指数衰减按当前样值保持。高通取输入减低通。滑动窗口按时长加权，左端按重合量截取。','本仓 3e85a6b');
row('Time','kalman','标量 Kalman','过程方差按 dt 增长，观测噪声按样本计算，分母为 0 时增益置 1。','本仓 3e85a6b');
row('Time','delay slew debounce hysteresis sample_hold peak_hold','延迟与保持','延迟在相邻样本间线性插值。限速和峰值按 dt 更新，去抖阈值减 1e−9 秒，迟滞和保持按采样判定。','本仓 3e85a6b');
row('Time','sine square triangle sawtooth adsr','波形、包络','频率梯形积分，相位按圈取小数；四种波形逐点求值，未带限。ADSR 分段线性。','本仓 3e85a6b');
row('Time','pink_noise wandering','有色噪声','Box–Muller 取正态样本，指数自回归。粉噪声用 8 路等权近似，时间常数 2ⁱ/60 秒，i=0…7。','本仓 3e85a6b');
row('System','system_neuron','LIF 电压和脉冲','分段常电流，解析计算到阈时间，每次调用最多处理 1000 个脉冲。','本仓 3e85a6b');
row('System','system_pll system_lockin','锁相环、锁相放大','PLL 用指数均方估计及显式相位、频率更新，系数 1.4。锁相放大做正交混频与指数低通，相位取两路的 atan2，以同时开始的正弦为 0。','本仓 3e85a6b');

section('07    示波器和信号测量    /    src/{scope,scope-blocks}.ts');
row('Scope','Trace Steps','时序与步数降采样','时间轴保留 7200 帧，触发前留 floor(0.2n) 帧。步轴满 7200 点保留偶数索引，同步覆盖，倒退清空。','本仓 f7585db');
row('Scope','readingsOf','幅值、均值、频率估计','极值和均值只计有限值。低于极值中点减 0.1 倍极差后检测上穿；相邻点线性插值，首末上穿估频。','本仓 f7585db');
row('Scope','spectrumOf','频谱与幅度','剔除非有限点，n≥4 时去均值，加周期 Hann 窗，补零至 2 的幂，基 2 FFT。全部频格乘 2/窗权和。','本仓 f7585db · Math 核','interior nyquist');
row('Path','scope-blocks','光标与采样','窗口至少 2 帧。光标取最近样点或频格，秒取 3 位小数，Hz 标光标频率 3 位有效数字。手动画图留最后 7200 行，照到的先后连。它和随步数都不报频率。','scope-blocks.ts · paint');
row('Path','scope-blocks','读数舍入','常规至多 5 位有效数字，非零绝对值 <1e−3 或 ≥1e6 用 2 位。','scope-blocks.ts · brief');
section('08    科学模型共用的时间步与随机采样    /    src/{vm,information}.ts');
row('Path','vm','模型时间步','时序块同帧复用，Δt=帧号差/fps，首次为 0。输入钳位到参数范围，非有限输入不更新状态。','vm.ts · remembered');
row('Path','information vm','随机采样与区间映射','无种子用宿主源，有种子取 32 位格点。整数按 floor(u·区间大小) 分桶，实数跨度溢出改加权和。','GameRandom · Mulberry32');
section('09    手册里的独立数学实现    /    ai-docs/golden/{neurons,matrices}.js');
row('Timed','normal','正态随机数 randn','Box–Muller：√(−2 ln(1−u))·cos(2πv)，每个数从这局的随机数源取两个均匀数 u、v。Julia、NumPy 用 Ziggurat，分布相同，同一种子抽出的数不同。','本仓 3e85a6b');
row('Path','neurons.js','手册曲线与正态 GELU','正态版从 x 起递推 80 次。tanh 版用 0.044715。Sigmoid 直接求指数，Hill 直接作幂之比。','neurons.js · 563f520','gelu');
row('Path','matrices.js','手册 2×2 实矩阵指数','m=tr(A)/2，(A−mI)²=qI。√|q| < 1e−5 时系数取 1+q/6+q²/120，其余按符号用 sin 或 sinh 比值。','matrices.js · 538b464','matrix');
row('Path','neurons.js matrices.js','手册有效数字与复数读数','数值格式化到 5 位有效数字。泡利矩阵演示中绝对值 <1e−14 的分量显示为 0。','本仓 · fmt / probeValues');

export {groups};
// Non-numerical dispatch, direct operations, or aliases to the registered kernels above.
const covered={
  Spectrum:'byLargest sortedBy',
  Graphics:'EASES EASE_WAYS MOST_LAYERS pingpong remap remapClamped',
  Calculus:'Sideways Unequal Uneven',
  Stat:'MODELS',
  Scope:'CHANNEL CHANNELS KEPT LEAST_SECONDS MOST_SECONDS STEP marks rangeOf outline',
  Linear:'adjoint diagonal evening side',Num:'BITS bitNot fromBase toBase',Calc:'CALCS EASE fnOf CONSTANTS CURVES CURVE_BLOCK DEGREE FN1 FN2 FN3 FN_GROUPS GRADIAN binaryLoss calcOf clamp curvesOf inputsOf isCurve runOf sigmoid squareLoss wholeOf',
  Elem:'acos acosh asin asinh atan atanh log10 abs add arg conj cos cosh div exp log map mul neg pow product sin sinh sqrt sub tan tanh',
  Timed:'FIELDS SYSTEMS SYSTEM_NAMES TIMED TIMED_BLOCK goesByMenu isSystem isTimed parametersOf timedOf',
  Fn1:'sign fract round trunc', Fn2:'min max step pingpong', Fn3:'clamp min max',
  Blocks:'op_power op_powereach op_sqrt op_root op_abs op_floor op_ceil op_negate op_degrees op_log op_quotient op_percent op_roundto op_dms op_todms op_tobase op_bits op_bitnot op_gradians op_fromradians op_polar op_factorial op_choosing op_normal op_physical op_unit op_constant op_fn1 op_fn2 op_fn3 op_curve op_remap op_ease op_noise op_noise1 op_noise3 op_noise4',
};
export function checkCoverage(){
  const paths=groups.flatMap(g=>g.items.filter(i=>i.source==='Path').flatMap(i=>i.names));
  assert.deepEqual([...new Set(paths)].sort(),Object.keys(mixed).sort());
  for(const item of groups.flatMap(g=>g.items))assert.ok(item.source==='Path'||Object.hasOwn(tables,item.source),item.label);
  for(const [name,module] of Object.entries(tables)){
    const listed=groups.flatMap(g=>g.items.filter(i=>i.source===name).flatMap(i=>i.names));
    const expected=[...listed,...(covered[name]?.split(' ')??[])];
    assert.deepEqual(expected.sort(),Object.keys(module).sort(),'数值入口和近似算法登记不符，请核对 '+name);
  }
}
