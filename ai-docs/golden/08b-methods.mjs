// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Module or named table / entries / implemented method / provenance / evidence IDs in 08 and 08b.
// A grouped row reports comparisons only for the indicated cases, never for the entire family.
import assert from 'node:assert/strict';
import * as M from '../../src/exact-math/exact.ts';
import * as Num from '../../src/numeric.ts';
import * as Calc from '../../src/calc.ts';
import * as Timed from '../../src/timed.ts';
import * as Linear from '../../src/tensor/linalg.ts';
import * as Complex from '../../src/tensor/complex.ts';
import * as Elem from '../../src/tensor/elementwise.ts';
import * as Contract from '../../src/tensor/contract.ts';
import * as Learn from '../../src/learning.ts';
import * as Qty from '../../src/quantities.ts';
import * as Text from '../../src/number-text.ts';

import * as Scope from '../../src/scope.ts';
import * as Geo from '../../src/geometry.ts';
import * as Looks from '../../src/looks.ts';
import {mixed} from './08b-sources.mjs';
const tables={Scope,Geo,Looks,M,Num,Calc,Timed,Linear,Complex,Elem,Contract,Learn,Qty,Text,
  Curve:Calc.CURVES,Time:Timed.TIMED,Fn1:Calc.FN1,Fn2:Calc.FN2,Fn3:Calc.FN3,Blocks:Calc.CALCS};
const groups=[];
function section(label){groups.push({label,items:[]})}
function row(source,names,label,method,origin,cases=''){
  groups.at(-1).items.push({source,names:names.split(' '),label,method,origin,cases:cases?cases.split(' '):[]});
}
section('01    矩阵与张量    /    src/tensor/{linalg,contract,elementwise}.ts');
row('Linear','expm','矩阵指数 expm','固定 [13/13] Padé，按列和范数缩放，解 (V−U)Y=V+U，再平方 s 次。见 08c。','Higham 2005 · 7d861a5','matrix');
row('Linear','det','行列式 det','1 至 3 阶直接展开，4 阶起列主元消元。乘积与相减均为双精度。','本仓 7d861a5','det');
row('Linear','solve inverse','线性求解与逆','逐列选模最大主元，消元回代。主元或行列式为 0 判奇异，≤3 阶另查展开值。','本仓 7d861a5');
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
row('Num','realHarmonic','实球谐','归一化递推，起点 l=|m|，最高 10000。无 Condon–Shortley 相位，正 m 用 cos，负 m 用 sin。','本仓 · 外部库未考');
row('Num','integral','定积分','Gauss–Kronrod 7/15，8 段起，误差最大段二分，阈值 1e−10，150 段时超过 1e−6 返 NaN。','本仓 · 节点库未考','area pulse');
row('Num','derivative','数值导数','四点中心差分。h 从 |x|·2⁻¹⁰ 或零点 2⁻¹⁰⁰ 起，按 8 倍扩步，变化超过噪声估计即停。','本仓 · 外部库未考');
row('Num','solve','数值求根','牛顿法，至多 100 步。常规相对步长 1e−13，末次 1e−9，另查近零根。','本仓 · 外部库未考');
row('Num','quotient roundTo fromDms toDms isApprox','商、舍入、角度、≈','商从余数反推，roundTo 十进制移位，角秒输出到 0.01″，≈ 默认相对容差 2⁻²⁶。','本仓 · 见 08 第 04 栏','q');
row('Num','factorial permutations combinations gcd lcm','整数运算','阶乘、排列用浮点连乘，组合取较短边逐步乘除。gcd 取余，lcm 先除后乘。','本仓 · binary64','comb');
section('04    复数    /    src/tensor/complex.ts    ·    初等函数沿用基础数学核');
row('Complex','times over','复乘 / 复除','乘法直接展开。除法按分母分量绝对值分支，先求小分量与大分量之比。','Smith 法 · 7d861a5');
row('Complex','log sqrt pow','log / sqrt / pow','主值分支。平方根用模与实部重建。纯实整数指数 |n| ≤ 1024 时平方乘，否则走 exp(w log z)。','本仓 7d861a5');
row('Complex','exp sin cos sinh cosh','exp / sin / cos / sinh / cosh','实虚部分解，调用实数 exp、三角和双曲核。大参数可能产生溢出乘零。','本仓 7d861a5');
row('Complex','tanh tan','复 tanh / tan','|Re z| > 20 时实部取符号，虚部取 2sin(2y)exp(−2|x|)。tan z = −i tanh(iz)。','源码注明 Kahan · 7d861a5');
section('05    标量、训练与展开式    /    src/{calc,learning,definitions,quantities,number-text}.ts');
row('Calc','root power logBase series mod','根、幂、对数、连加乘','二次根用 Math.sqrt，三次根用 cbrt，其余用 pow。对数底 2 与 10 特化。连加乘按索引顺序。','本仓 · 见基础数学','mod');
row('Fn1','sind sin cos tan arcsin arccos arctan cot sec csc sinh cosh tanh asinh acosh atanh ln log exp gamma erf erfc','角度与单参函数','角度正弦先按 360° 折回，再乘 π/180。余切、正割、余割直接取倒数。其余调用上述核。','本仓 · 见 01–03','sind');
row('Fn2','atan2 hypot gcd lcm beta besselj','双参函数','转入对应初等核、整数运算或特殊函数。','本仓 · 见 02–03','j beta hypot');
row('Fn3','lerp smoothstep hypot','插值、三元斜边','lerp 用 a+(b−a)t，smoothstep 截到 [0,1] 后用 t²(3−2t)。三元斜边共用 hypot 核。','本仓 · 插值定义');
row('Curve','gelu gelu_tanh','两种 GELU','正态版 xΦ(x)。tanh 版以 √(2/π)(x+0.044715x³) 为参数，独立模型近似。','本仓 · 外部库未考','gelu tanh');
row('Curve','sigmoid softplus silu tanh relu step','激活曲线','Sigmoid 依符号改写，Softplus 提取线性项再用 log1p。SiLU 乘 Sigmoid，tanh 用实核。','本仓 · 563f520 核查点','sigmoid soft');
row('Curve','lif_rate hill discount resonance maxwell weibull','其他非线性曲线','LIF 用 log1p，Hill 用幂，折现和松弛用 exp，共振用 hypot，Weibull 用 −expm1。','本仓 · 见基础数学');
row('Curve','michaelis_menten call_payoff spring holling2 logistic_growth','代数曲线','按模型公式直接计算。无独立的截断或迭代。','本仓 · calc.ts');
row('Learn','gradients','梯度和损失','标量反向模式，tanh 版 GELU 对近似式求导。|x| 在 0 取 0，ReLU 在 0 取负侧斜率。','本仓 563f520');
row('Blocks','op_squareloss op_binaryloss','平方误差 / 二元交叉熵','误差平方直接乘。交叉熵按 logit 符号拆出线性项，再加 log1p(exp(−|x|))。','本仓 563f520','bce');
row('Qty','PHYSICAL CONVERSIONS','物理常数与单位','表列小数、定义量及派生式均转双精度；实测常数有效位见原表。换算用比例或仿射式。','源码注明 CODATA / NIST');
row('Text','numberText','数字转文字','最多 10 位有效数字；舍入后绝对值在 [0.01,1e10) 用普通记法，否则用科学记法。','本仓 b29bb69');
section('06    时序模型    /    src/timed.ts    ·    输入按调用时刻采样');
row('Time','van_der_pol prey predator sir_infected','非线性系统 RK4','四阶显式法。子步数 min(2000, ceil(dt·max(120, fast)))，Van der Pol 的 fast=8μ，其余为 0。','本仓 3e85a6b','sir_infected');
row('Time','spring_follow rlc','弹簧跟随 / RLC','按阻尼分支求常输入解。r=√|ω²−a²|，r·dt < 1e−6 时用临界阻尼极限。','本仓 3e85a6b');
row('Time','pid accumulate rate','PID / 积累 / 变化率','积分用梯形，微分用后向一阶差分；PID 对 Ki·误差积累。','本仓 3e85a6b');
row('Time','low_pass high_pass moving_average','低通、高通、滑动平均','指数衰减按当前样值保持。高通取输入减低通。滑动窗口按时长加权，左端按重合量截取。','本仓 3e85a6b');
row('Time','kalman','标量 Kalman','过程方差按 dt 增长，观测噪声按样本计算，分母为 0 时增益置 1。','本仓 3e85a6b');
row('Time','delay slew debounce hysteresis sample_hold peak_hold','延迟与保持','延迟在相邻样本间线性插值。限速和峰值按 dt 更新，去抖阈值减 1e−9 秒，迟滞和保持按采样判定。','本仓 3e85a6b');
row('Time','sine square triangle sawtooth adsr','波形、包络','频率梯形积分，相位按圈取小数；四种波形逐点求值，未带限。ADSR 分段线性。','本仓 3e85a6b');
row('Time','pink_noise wandering','有色噪声','Box–Muller 取正态样本，指数自回归。粉噪声用 8 路等权近似，时间常数 2ⁱ/60 秒，i=0…7。','本仓 3e85a6b');
row('Time','lif_voltage lif_spikes','LIF 电压和脉冲','分段常电流，解析计算到阈时间，每次调用最多处理 1000 个脉冲。','本仓 3e85a6b');
row('Time','pll_wave pll_frequency lock_in','锁相环、锁相放大','PLL 用指数均方估计及显式相位、频率更新，系数 1.4。锁相放大做正交混频与指数低通。','本仓 3e85a6b');

section('07    示波器和信号测量    /    src/{scope,scope-blocks}.ts');
row('Scope','Trace Steps','时序与步数降采样','时间轴保留 7200 帧，触发前留 floor(0.2n) 帧。步轴满 7200 点保留偶数索引，同步覆盖，倒退清空。','本仓 f7585db');
row('Scope','readingsOf','幅值、均值、频率估计','极值和均值只计有限值。低于极值中点减 0.1 倍极差后检测上穿；相邻点线性插值，首末上穿估频。','本仓 f7585db');
row('Scope','spectrumOf','频谱与幅度','剔除非有限点，n≥4 时去均值，加周期 Hann 窗，补零至 2 的幂，基 2 FFT。全部频格乘 2/窗权和。','本仓 f7585db · Math 核','interior nyquist');
row('Scope','marks rangeOf outline','坐标与绘图抽稀','1、2、5 乘十的幂取刻度，边界修正 1e−9。同列可只留极值和末值，坐标舍入到 0.1。','本仓 f7585db');
row('Path','scope-blocks','光标与读数','窗口至少 2 帧，光标取最近样点或频格。常规至多 5 位有效数字，非零绝对值 <1e−3 或 ≥1e6 用 2 位。','scope-blocks.ts · brief');
section('08    运行时采样、舞台与几何    /    src/{vm,game-host,information,pictures,geometry}.ts');
row('Path','game-host vm','时钟与状态更新','宿主每次计入 0…100 ms，提前量 2 ms。时序块同帧复用，Δt=帧号差/fps；首次为 0。','game-host.frame / vm.remembered');
row('Path','vm','等待、滑行与反弹','等待和滑行按秒数乘帧率取最近整数，至少一帧。滑行线性插值，反弹法向分量绝对值下限 0.2。','vm.ts · motion_glide / bounce');
row('Path','information vm','随机采样与区间映射','无种子用宿主源，有种子取 32 位格点。整数按 floor(u·区间大小) 分桶，实数跨度溢出改加权和。','GameRandom · Mulberry32');
row('Path','pictures','图像到碰撞掩码','等比缩至舞台内，α ≥128 算实。长边 ≤64 时每像素 3 单位，否则 120/长边取三位小数。','pictures.ts · 1397634');
row('Geo','orientation pixelSize toStage hit bounds touchesEdge','姿态、点选与边界','反投影像素向下取整，凸形看叉积符号。触边取掩码包围框四角变换后的轴对齐外框。','geometry.ts · fd71601');
row('Geo','overlaps isConvex','形状与像素重叠','凸形分离轴容差 1e−9·(|nₓ|+|nᵧ|)。像素取网格中心，步距目标 clamp(小像素边长/2, 0.5, 2)。','geometry.ts · overlaps');
row('Geo','rayHit','射线','凸形半平面裁剪，像素按网格穿越。SLACK=1e−9，近乎平行时按速度缩放；脚本射线最长 1e6。','geometry.ts · fd71601');
section('09    手册里的独立数学实现    /    ai-docs/golden/{neurons,matrices}.js');
row('Path','neurons.js','手册曲线与正态 GELU','正态版从 x 起递推 80 次。tanh 版用 0.044715。Sigmoid 直接求指数，Hill 直接作幂之比。','neurons.js · 563f520','gelu');
row('Path','matrices.js','手册 2×2 实矩阵指数','m=tr(A)/2，(A−mI)²=qI。√|q| < 1e−5 时系数取 1+q/6+q²/120，其余按符号用 sin 或 sinh 比值。','matrices.js · 538b464','matrix');
row('Path','neurons.js matrices.js','手册曲线与复数显示','曲线 601 点等距采样，数值格式化到 5 位有效数字。泡利矩阵演示中绝对值 <1e−14 的分量显示为 0。','本仓 · fmt / probeValues');
section('10    图像、音频与导出采样    /    src/{looks,audio,record,gif}.ts');
row('Looks','recolour dressed','色相和亮度','色相取整度，饱和度以 0.2126R+0.7152G+0.0722B 为轴，色相矩阵另用三位系数；写回 8 位钳位。','源码注明 WeebPaint HSB');
row('Looks','reshape tallOf emphasisAt','变形与动画','旋涡和鱼眼反查后向下取整。像素化和拼贴按 α 加权。拉伸用 2 的幂，动作按帧采样。','looks.ts · fc8390f');
row('Path','audio','音频采样与平滑','48 kHz 解码，速率 2^(pitch/120)。音量声像时间常数 6.25 ms，停播 5 ms，25 ms 切断。','audio.ts · Web Audio');
row('Path','record gif','录像和 GIF','录像短边 720、长边 1280 取小倍率，尺寸取偶。GIF 长边 480，最多 16 帧估色板，时标 10 ms。','record.ts / gif.ts · gifenc');
row('Path','gif','GIF 颜色量化','默认 63 色，RGB565 分桶，PNN 合并，保留一项作未变像素。','vendor/gifenc · pnnquant2.js');

export {groups};
// Non-numerical dispatch, direct operations, or aliases to the registered kernels above.
const covered={
  Scope:'CHANNEL CHANNELS KEPT LEAST_SECONDS MOST_SECONDS STEP',
  Geo:'USUAL_STAGE isBlank makeMask mirroredShapes outline shapesFor view wrapDirection',
  Looks:'EMPHASES PLAIN within',
  Linear:'adjoint',Num:'BITS bitNot fromBase toBase',Calc:'CALCS CONSTANTS CURVES CURVE_BLOCK DEGREE FN1 FN2 FN3 FN_GROUPS GRADIAN binaryLoss calcOf clamp curvesOf inputsOf isCurve runOf sigmoid squareLoss wholeOf',
  Elem:'abs add arg conj cos cosh div exp log map mul neg pow product sin sinh sqrt sub tan tanh',
  Timed:'FIELDS TIMED TIMED_BLOCK goesByMenu isTimed parametersOf timedOf',
  Fn1:'sign fract round trunc', Fn2:'min max step', Fn3:'clamp min max',
  Blocks:'op_power op_sqrt op_root op_abs op_floor op_ceil op_negate op_degrees op_log op_quotient op_percent op_roundto op_dms op_todms op_tobase op_bits op_bitnot op_gradians op_fromradians op_polar op_factorial op_choosing op_normal op_realharmonic op_physical op_unit op_constant op_fn1 op_fn2 op_fn3 op_curve',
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
