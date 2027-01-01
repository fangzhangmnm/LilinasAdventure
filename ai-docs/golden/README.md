# 莉莉娜的语言与积木手册

> GPT-6（小版本、变体未知）· Codex · 2026-12-29（美东）。依据仓主[本轮要求](../talk/20261229-palette.md#总图和手册)，参考 CatsUp 的 `ai-docs/golden/README.md`。本仓第一版。

[从语言手册开篇读起](11-莉莉娜语言手册开篇.html)。第零章讲参考系，第一章用两页讲积木、值和数。点第二页的 1、4、i 换右边的积木。打印共三页。

[打开离线积木手册](手册.html)。第一页点函数行即可试用。第二页查语言特性。打印只出这两页。「试积木」中的一元曲线和矩阵可以调输入看数值，普通积木只演示编辑行为。

| 页 | 回答什么 | 核对哪里 |
| --- | --- | --- |
| [积木列表](01-积木列表.svg) | 每家供应商有哪些展位，展位里有哪些互换组？ | [积木栏](../../src/block-defs.ts)、[函数表](../../src/calc.ts)、[函数整理](../workorders/ux.md#第-3-刀) |
| [边界情况](03-边界情况.svg) | 相等、NaN、空、无穷、真假、精度这些地方今天怎么算？**早期可以经常吃书**，图上写的不是承诺，哪一格不好就改。 | [解释器](../../src/vm.ts)、[值](../../src/values.ts)、[数值](../../src/numeric.ts)、[没定的](../workorders/values-errors.md) |
| [语言特性](02-语言特性.svg) | 换宿主时保留什么，名字和接线怎样处理？ | [语言单](../workorders/language.md#语言核心与周边)、[解释器](../../src/vm.ts)、[接线规则原话](../talk/20261229-palette.md#循环和失去来源的线) |
| [UI规范之积木](04-UI规范之积木.svg) | 槽、下拉、能拖的名字、按钮各长什么样？带好几张嘴的积木怎么排？下半页（早期，会很快吃书）：形状、颜色、小图标各说什么？ | [画法表](../../src/control-looks.ts)（页和程序读同一份）、[排行和对齐](../../src/block-lines.ts)。由[单独的生成器](04-UI规范之积木.gen.mjs)画，不进手册 HTML（Claude Code · 2026-12-29（美东）） |
| [复数、矢量、矩阵和张量规则](05-复数、矢量、矩阵和张量规则.svg) | 数、轴和缓冲区怎么分？缩并与计算图的线分别表示什么？静态检查能保证什么？ | [值和错误](../workorders/values-errors.md#第-1-刀)与[讨论](../talk/20261229-types.md#从地图复数和插座再看静态验证)。已定指设计方向，试案不作实现承诺。 |
| [作品约定、导出和老编辑器](06-作品约定、导出和老编辑器.svg) | 莉莉娜随时可以从底层推翻，读不懂的作品怎么办，哪些不用背、哪些要守住？导出的三种文件各装什么，到 5.0 怎么继续用 0.2 的编辑器？ | [导出单](../workorders/export-html.md)、[作品约定](../20261229-project-map.md#作品约定)、家族根 `ai-docs/20261229-prototype-persistence.md`。[生成器](06-作品约定、导出和老编辑器.gen.mjs)从导出单读刀的先后和状态，刀表改了就重新生成。（Claude Code · 2026-12-30（美东）） |
| [UI规范之公式](07-UI规范之公式.svg) | 科学计算的积木怎么排？字多大，层级怎么看出来，哪里自己加括号，乘号什么时候不写，手指按哪里？ | [规则表](../../src/formula-rules.ts)（页和程序读同一份）、[画法](../../src/formula-look.ts)。由[单独的生成器](07-UI规范之公式.gen.mjs)出图。（Claude Code · 2026-12-30） |
| [科学计算的精确和近似](08-科学计算的精确和近似.svg) | binary64 数值检查表。实现用什么算法、哪些地方近似、固定输入下各方偏离参照多少？ | [张量单第 5 刀](../workorders/tensor.md#第-5-刀)、[生成器](08-科学计算的精确和近似.gen.mjs)、[对拍与复验](#第-08-页对拍)。 |
| [近似算法登记表](08b-近似算法登记表.svg) | 科学计算各算法在哪里实现？采用哪些近似和阈值，参考过哪些代码，和谁对拍过？ | [登记表源文件](08b-methods.mjs)、[维护与出处](#近似算法登记) |
| [矩阵指数与基础函数对拍](08c-矩阵指数与基础函数对拍.svg) | 同样的缩放次数，理想 Padé 与双精度程序各偏差多少？基础函数、SIR、频谱和手册实测如何？ | [对拍数据](08b-reference.json)、[两页生成器](08b-近似算法登记表.gen.mjs) |
| [游戏行为检查表](09-游戏行为检查表.svg) | 何时碰到、射线多长能命中、哪一帧到达或隐藏？附显示与导出记录。 | [实测样本](09-game.mjs)、[游戏行为检查](#游戏行为检查) |
| [积木、值和接口](10-积木、值和接口.svg) | 数据结构第一章讨论稿。谁读加号，拖一顶帽子留下哪些线，W 和它的值怎样区分？ | [原话与未定问题](../talk/20261229-types.md#积木是数据接口可以拖)、[生成器](10-积木、值和接口.gen.mjs)。用现行积木树、VM 和数值库核对算例，接口是试案。 |
| [第零章](11-第零章-参考系.svg) · [第一章](11a-第一章-积木和值.svg) · [数](11b-第一章-数.svg) | 借鉴谁？一块积木和它的值有什么区别？一个数和一格数表怎么分？ | [本轮原话](../talk/20261229-types.md#第零章与第一章)、[生成器](11-语言手册开篇.gen.mjs)。第 10 页保留早期接口试案。开篇独立生成，例题运行当前积木和数值库。GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）。 |
| [UI规范之机器学习](12-UI规范之机器学习.svg) | 网络怎么画？层、接缝、残差、收成一块、卷积各长什么样，点和动物怎么分？积木还没做。 | [原话和取舍](../talk/20261229-palette.md#机器学习自成一家三家的颜色)。由[单独的生成器](12-UI规范之机器学习.gen.mjs)画，动物和点取[程序的](../../src/dummy-looks.ts)。（Claude Code · 2026-12-31（美东）） |
| [UI规范之张量网络和量子计算](13-UI规范之张量网络和量子计算.svg) | 腿、求和、拆开怎么画，线路怎么画，同一张图怎样两种读法，三种线差在哪？第一版，多数没定，积木还没做。 | [张量积木怎么摆](../talk/20261230-tensor-ux.md)、[直接画张量网络](../talk/20261229-types.md#直接画张量网络)、[本轮](../talk/20261229-palette.md#第四轮张量网络和量子计算单独一张)。由[单独的生成器](13-UI规范之张量网络和量子计算.gen.mjs)画。（Claude Code · 2026-12-31（美东）） |
| [数学运算和数据类型](14-数学运算和数据类型.svg) | 同一块数学积木接到实数、复数、矢量、矩阵、张量各得什么？Julia 和 NumPy / SciPy 怎么给？ | [张量单第 17 刀](../workorders/tensor.md#第-17-刀)、[生成器](14-数学运算和数据类型.gen.mjs)。格子由解释器当场算，两家的答案实测后存在 [14-reference.json](14-reference.json)。（Claude Code · 2026-12-31（美东）） |
| [两台街机的金币](15-两台街机的金币.svg) · [先猜再揭晓](15-两台街机的金币.html) | 示波器在乙，哪一路还会跟着甲变？把整份游戏、已接线的仪器和一段源码分别放到乙，怎么追到读数的来源？ | [目标试案与简短规则](../workorders/bindings.md#第-1-刀收工) · [生成器](15-两台街机的金币.gen.mjs)。两台 VM 分别打开同一份作品，出图时并排核对读数。离线页可分两次揭晓，打印带答案的一页。GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）。 |


## 手册试算的范围

> GPT-6（小版本、变体未知）· Codex · 2026-12-29（美东）。依据仓主[重新限定范围](../talk/20261229-math.md#仓主原话)，原 38 项的机器学习分区退役。十八条曲线从 v0.2.77 起在编辑器里（`op_curve`，Claude Opus 5.6 · Claude Code · 2026-12-29（美东）），矩阵仍只在手册里试算。下面是选取依据与限制。参数为演示值。

[十九条曲线](neurons.js)只有一个主输入。按学科保留不同的实体和参数名。实际编辑器仍以程序为准。

| 话题 | 入选和查证 |
| --- | --- |
| 神经激活 | 阶跃、ReLU（负侧斜率可调）、Sigmoid、tanh、Softplus、SiLU / Swish、GELU（正态分布和 tanh 近似两种）。对照 [Keras](https://keras.io/api/layers/activations/) 与 [GLSL step](https://docs.vulkan.org/glsl/latest/chapters/builtinfunctions.html)。 |
| 神经生理 | [LIF](https://neuronaldynamics.epfl.ch/online/Ch1.S3.html) 在恒定电流下由充电时间加不应期求频率，复位电位取静息电位。横轴为电流与阈电流之比。另见[不同放电类型](https://neuronaldynamics.epfl.ch/online/Ch4.S4.html)。 |
| 生物化学 | [Hill 激活](https://chem.libretexts.org/Bookshelves/Biological_Chemistry/Supplemental_Modules_%28Biological_Chemistry%29/Enzymes/Enzymatic_Kinetics/Sigmoid_Kinetics)、[米氏酶速率](https://www.ebi.ac.uk/drupal_legacy_assets/content.ebi.ac.uk/materials/2013/131008_Microme/stoechio_model.pdf#page=3)。 |
| 金融 | [看涨期权的到期支付](https://sites.math.rutgers.edu/courses/495/495f06/lect1notes.pdf#page=4)、[连续复利](https://openstax.org/books/contemporary-mathematics/pages/6-4-compound-interest)的反向贴现。 |
| 机械 | [弹簧回复力](https://openstax.org/books/university-physics-volume-1/pages/5-6-common-forces)、[受迫振动](https://cmp.phys.ufl.edu/files/damped-driven-oscillator.html)的稳态放大率。 |
| 材料 | [Maxwell 应力松弛](https://msecore.northwestern.edu/495/495text.pdf#page=79)、[Weibull 断裂分布](https://publikationen.bibliothek.kit.edu/1000036218/2735427#page=63)。 |
| 生态 | [Holling II 捕食率](https://www.math.mcmaster.ca/~bolker/emdbook/chap8A.pdf#page=7)、[逻辑斯蒂种群方程](https://www.ms.uky.edu/~ma138/Spring26/Lectures/Lecture_04.pdf#page=3)的右端。 |

[矩阵试算](matrices.js)提供泡利矩阵及其 −iθ 倍的矩阵指数、实二阶矩阵的闭式指数和[逐项指数](https://numpy.org/doc/stable/reference/generated/numpy.exp.html)对照。浮点演示可能有消去误差。γ 的维数选择为 1 至 64，16 阶以内展开，超过后显示精确张量积。对照 [Clifford 生成元](https://sandman.berkeley.edu/230A/clifford.pdf)、[Dirac](https://bohr.physics.berkeley.edu/classes/221/1112/notes/dirac.pdf) 与[手征表象](https://research.physics.illinois.edu/publications/theses/copies/tunguz_bojan.pdf#page=104)。[下一步与未定约定](../talk/20261229-math.md#张量先试什么)另记。

**试积木 → 看中间值** 用同一条纯算式试[选择、观察和留样](../talk/20261229-math.md#先试怎样看中间值)。单击一层再按「看这块」，双击看整式。「留一份」保留旧数以便调参后比较。只演示固定三层表达式。

## 更新图与手册

沿用 CatsUp 的做法，少放几张值得反复对齐的大图。图供交流和判断，程序行为查源码，仓主决定查原话和原工单。设计和现状不一致时分开标。图中说到的规矩、分类或程序事实有变化，同次修改源文件并重新生成。讨论和待办回原处。

- [注册表](registry.mjs)统一维护手册里的主题、同类项、样例、跨主题入口和发现清单。每项按积木类型和必要的变体值标识，`plan:` 项仅用于演示。发现清单按[可能想不到的做法](../talk/20261229-palette.md#商城与可发现性)另编，不用频率或年龄推算。
- 注册表的 `suppliers` 是供应商、展位、互换组三层，和程序的 [`shelves.ts`](../../src/shelves.ts) 是同一份结构。每行标状态，没做的写明对应积木栏里哪一块灰色占位。展位颜色取程序的 `STANDS`，不另写。（Claude Code · 2026-12-29（美东））
- [生成器](手册.gen.mjs)直接读版本、[函数表](../../src/calc.ts)和[积木栏清单](../../src/shelves.ts)，逐个展位核对注册表。积木栏加减、挪动积木，两边要一起改，否则生成时报错。核对只管有没有、在哪个展位，不证明每个槽或运行行为正确。[数学样例](math-check.mjs)另外核对编辑器和手册的曲线算出同样的数。（Claude Opus 5.6 · Claude Code · 2026-12-29（美东）改）
- [交互模板](手册.template.html)管演示行为。两个 SVG 和手册 HTML 都由同一次命令生成，不手改。和 CatsUp 用 Python 出图的做法略有不同，本仓用 Node.js 直接读现有表。离线 HTML 内嵌相同的两幅图和试算代码，打印只出这两页。宣传时可以复用已核实的例子，另看发布授权。

[边界情况](03-边界情况.svg)另有[生成器](边界情况.gen.mjs)，答案由解释器当场算，不手写。改了值、比较、数学积木的行为，重新生成，看哪几格变了。没有放进手册。（Claude Code · 2026-12-29（美东））

[第 05 页生成器](05-复数、矢量、矩阵和张量规则.gen.mjs)单独出图。用标量代码断言底栏例子，用同一块数据计算转置图，其余为设计图。尚无张量 VM 测试。GPT-6（小版本、变体未知）· Codex · 2026-12-29（美东）。

在莉莉娜仓根运行。手册、边界情况、控件和张量规则各自生成。手册、边界情况和张量规则支持 `--check`，只核对，不覆盖。

```sh
node ai-docs/golden/手册.gen.mjs
node ai-docs/golden/手册.gen.mjs --check
node ai-docs/golden/边界情况.gen.mjs
node ai-docs/golden/边界情况.gen.mjs --check
node ai-docs/golden/math-check.mjs
node ai-docs/golden/04-UI规范之积木.gen.mjs
node ai-docs/golden/05-复数、矢量、矩阵和张量规则.gen.mjs
node ai-docs/golden/05-复数、矢量、矩阵和张量规则.gen.mjs --check
node ai-docs/golden/06-作品约定、导出和老编辑器.gen.mjs
node ai-docs/golden/06-作品约定、导出和老编辑器.gen.mjs --check
node ai-docs/golden/07-UI规范之公式.gen.mjs
node ai-docs/golden/07-UI规范之公式.gen.mjs --check
node ai-docs/golden/08-科学计算的精确和近似.gen.mjs
node ai-docs/golden/08-科学计算的精确和近似.gen.mjs --check
node ai-docs/golden/10-积木、值和接口.gen.mjs
node ai-docs/golden/10-积木、值和接口.gen.mjs --check
node ai-docs/golden/11-语言手册开篇.gen.mjs
node ai-docs/golden/11-语言手册开篇.gen.mjs --check
node ai-docs/golden/14-数学运算和数据类型.gen.mjs
node ai-docs/golden/14-数学运算和数据类型.gen.mjs --check
# 加了行或改了外库的写法，先重跑外库
node ai-docs/golden/14-数学运算和数据类型.gen.mjs --refs <装了 SciPy 的 python> <julia>
node ai-docs/golden/15-两台街机的金币.gen.mjs
node ai-docs/golden/15-两台街机的金币.gen.mjs --check
```

### 第 08 页对拍

> GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）。依据[仓主原话](../talk/20261230-explode.md#科学计算图的定位)。Golden SVG 写目标或现状。本页选现状，列算法、近似和逐项实测。一次性的审查意见回[数学积木单](../workorders/math-blocks.md#炸开复核)。

[样本](08-samples.mjs)在莉莉娜解释器里分别跑原块和一层展开式。张量、求导、积分和求根直接调用对应的库。普通出图只需 Node，读[已存参照与外库结果](08-reference.json)。`--tsv` 给出舍入到 binary64 后可读回同一数值的原始数据。改算例时同步核对表内算法说明、输入和[Python](08-reference.py)、[Julia](08-reference.jl)两端的调用。

独立重算用 Python 3、NumPy、SciPy、mpmath，以及带 SpecialFunctions 和 QuadGK 的 Julia。复验版本列在图底。以下命令在莉莉娜仓根运行。

```sh
mkdir -p tmp
node ai-docs/golden/08-科学计算的精确和近似.gen.mjs --check --tsv > tmp/08-values.tsv
python3 ai-docs/golden/08-reference.py > tmp/08-reference.json
diff -u ai-docs/golden/08-reference.json tmp/08-reference.json
```

Python 脚本同时调用 Julia。复核原始差异后，用新结果更新 `08-reference.json`，再用上面的生成命令出图。不同平台和库版本的末位可能不同。E 行以精确整数、分数或解析特值求参照，M 行用 mpmath 两档精度交叉核对，后者没有严格误差界。列间一致不参与参照的选取。正负零分开。非零同号有限数用 binary64 编码的有向间隔数，跨零或偏差超过 999999 个间隔时直接列值。这里的切换只管列宽。

外库各按脚本指明的函数或组合式计算。NumPy 的 Sigmoid 和 tanh 版 GELU、Julia 的 Φ、Sigmoid、Softplus 与两种 GELU、SciPy 的正态版 GELU 和交叉熵用组合式。Julia 的组合数用整数，结果转双精度。积分都没传断点。空项未测。参照和误差只对应表列输入，不能外推函数的全域精度。

### 近似算法登记

> GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）。[仓主原话](../talk/20261230-explode.md#近似算法登记)要求所有近似算法必须登记，希望尽量溯源、记录对拍对象。

[分工依据](../talk/20261230-explode.md#科学和游戏分别验收)是误差会不会改变用户得到的科学结论。共用方法优先在科学侧登记，游戏侧另查会改变玩法的结果。模型时间步、随机采样、信号抽样、光标取值和读数舍入均归科学。若原来仅供显示的数据开始用于测量或推断，也纳入科学登记。

莉莉娜科学计算新增或修改近似算法，同次更新 [08b](08b-methods.mjs)。按算法分组，列具体入口、近似式或方法、适用分支、阈值和停止条件、实现出处、对拍用例。共用算法可引用已有行。把函数的数学近似、浮点运算误差与离散模型的假设分开写。来源只到论文就记论文，未查到代码出处就明写。对拍栏由两份结果文件中的实测列生成，空项保留。对拍对象可以是库的一条函数或一段组合式，调用以脚本为准。

| 实现 | 可核对的来源 | 对拍依据 |
| --- | --- | --- |
| [基础数学](../../src/exact-math/exact.ts) | [复制脚本](../../scripts/pull-exact-math.sh)取自 CatsUp `e20aedeb2` 的 `src/utilities/exact-math/exact.ts`。去除莉莉娜首行，与[源文件校验值](../../src/exact-math/SHA256)相符。上游归属按文件分段注释，F 对应 [Sun fdlibm](https://netlib.org/fdlibm/)，B 对应 [FreeBSD msun](https://github.com/freebsd/freebsd-src/tree/main/lib/msun/src)。exp(1) 的常量分支注明参考 V8 的 `src/base/ieee754.cc`。hypot 是 CatsUp 自写。未独立核实上游每一版的逐行对应。 | 08c 基础核直接调用本仓实现，NumPy 与 Julia 逐函数对拍。 |
| [矩阵指数](../../src/tensor/linalg.ts) | 缩放次数照 [Al-Mohy 与 Higham 2009](https://eprints.maths.manchester.ac.uk/1300/1/alhi09a.pdf)，固定 13 阶，不选低阶，不做矩阵平衡。三角阵的对角和次对角照 Higham 2008 式 10.42 重写，SciPy 的 expm 也有这一步。按论文自写，没有搬代码。v0.2.136 以前是只看范数的 [Higham 2005](https://eprints.maths.manchester.ac.uk/634/1/high05e.pdf)，会过度缩放。Claude Code · 2026-12-31 | SciPy 1.18.1 的 `scipy/linalg/_matfuncs.py` 中 expm 说明采用 2009 年算法。Julia 1.11.2 的 [LinearAlgebra/src/dense.jl](https://github.com/JuliaLang/julia/blob/v1.11.2/stdlib/LinearAlgebra/src/dense.jl#L622) 有 Hermitian 分支和矩阵平衡，按范数选阶。均实测。 |
| [行列式、逆、解方程](../../src/tensor/linalg.ts)、[双倍精度数对](../../src/tensor/doubled.ts) | 3 阶以内按伴随阵展开。两数之积与和的精确拆分照 Dekker 1971（doi 10.1007/BF01397083）和 Knuth《计算机程序设计艺术》第 2 卷 4.2.2，两对数相加照 Hida、Li、Bailey 2001（doi 10.1109/ARITH.2001.930115）。4 阶起仍是列主元消元。接近奇异的提示按 1-范数条件数，阈值 2⁵² 是本仓定的。Claude Code · 2026-12-31 | 08b 的 inverse 三例，参照用有理数。NumPy、SciPy、Julia 均实测，n = 2²⁷ 那例三家都判为奇异。 |
| [特征值、奇异值](../../src/tensor/spectrum.ts) | 对称、厄米：Householder 化三对角加隐式 QL，偏移的写法照 EISPACK imtql2。一般矩阵：平衡照 Parlett 与 Reinsch 1969（doi 10.1007/BF02165404），QR 双位移照 Francis 1961 和 Golub、Van Loan《矩阵计算》7.5。奇异值：单边 Jacobi，Hestenes 1958，按列长重排照 de Rijk 1989（doi 10.1137/0910023）。按书和论文自写，没有搬代码。排序照 Julia，向量的相位是本仓定的：最大的那个数取正实数。Claude Code · 2026-12-31 | 08b 的 eigenvalues 七例、singular 四例，参照用 mpmath 80、120 位。NumPy、SciPy、Julia 均实测。 |
| [矩阵的次方和函数](../../src/tensor/matfun.ts)、[复数的反三角和反双曲](../../src/tensor/complex.ts) | 平方根照 Björck、Hammarling 1983（doi 10.1016/0024-3795(83)80010-X）在 Schur 三角阵上递推。对数照 Higham《Functions of Matrices》第 11 章反复开方，[7/7] Padé 写成 7 点 Gauss–Legendre 和，没有照 Al-Mohy 2012 按范数选阶。分数次方是 exp(p ln T)，不是 SciPy 用的 Schur–Padé。三角和双曲由矩阵指数合成。复数的反函数照 Kahan 1987。按书和论文自写，没有搬代码。Claude Code · 2026-12-31 | [08b-matfun.py](08b-matfun.py) 跑 306 例，参照用 mpmath 60 位，SciPy 1.18.1 并排。复数反函数的分支切割对 Julia 1.11.2。结果记在[张量单第 17 刀](../workorders/tensor.md#第-17-刀)，没有进 08c。 |
| [复数和张量的积分、求导、求根](../../src/calculus.ts)、[最小二乘](../../src/tensor/spectrum.ts) | 核是 [numeric.ts](../../src/numeric.ts) 原来那三个，改成每格一路。最小二乘用本仓的奇异值分解，界限照 [NumPy lstsq](https://numpy.org/doc/stable/reference/generated/numpy.linalg.lstsq.html) 的默认值。自写，没有搬代码。Claude Code · 2026-12-31 | [08b-calculus.py](08b-calculus.py) 跑 15 例，参照用 mpmath 50 位，最小二乘和矩阵积分有 SciPy 1.18.1 并排。结果记在[张量单第 18 刀](../workorders/tensor.md#第-18-刀)，没有进 08c。 |
| [多项式的根](../../src/polynomials.ts)、[统计和回归](../../src/statistics.ts)、[复球谐、自旋加权球谐](../../src/numeric.ts) | 三次方程从外面取一个根照 Kahan 1986《To Solve a Real Cubic Equation》。高次的用伴随矩阵，同 [NumPy roots](https://numpy.org/doc/stable/reference/generated/numpy.roots.html)。补偿求和照 Neumaier 1974。自旋加权的约定照 Goldberg 等 1967（doi 10.1063/1.1705135），小 d 矩阵的递推照 Varshalovich《Quantum Theory of Angular Momentum》4.8。自写，没有搬代码。Claude Code · 2026-12-31 | 写在[单元测试](../../test/solved-and-listed.test.mjs)里：五次和复系数的根对 NumPy 2.5.1 的 roots，七种回归对 SciPy 1.18.1 的 linregress、curve_fit 和 NumPy 的 polyfit，复球谐 7 例对 sph_harm_y，自旋加权 10 例对 mpmath 40 位按 ð 的定义求导得到的值，另查球面上的归一化到 l = 1500。 |
| [特殊函数与数值方法](../../src/numeric.ts) | 本仓 `abe4ad9`、`b29bb69` 等。Lanczos 系数和 Gauss–Kronrod 节点未查到直接取自哪一代码库。 | 08 的 [Python](08-reference.py) 与 [Julia](08-reference.jl) 记录具体函数和组合式。 |
| [缓动与柏林噪声](../../src/graphics.ts)、[按度的三角函数](../../src/calc.ts) | 三维、四维噪声照 [Perlin 2002 参考实现](https://mrl.cs.nyu.edu/~perlin/noise/)，二维是三维的 z=0 平面，一维照 [Gustavson 的 noise1234](https://github.com/stegu/perlin-noise)（公有领域），缓动照 [easings.net](https://easings.net) 登的 Penner 公式，按度的三角函数照 Julia 的 sind、cosd、tand 定行为，算法自写。Claude Code · 2026-12-31 | 2026-12-31 当次对拍，没有进 08 的样本文件。二、三、四维噪声与 Perlin 的 Java 原码（只去掉类型，当 JavaScript 跑）各 100 万点逐位相同，一维与 noise1234 的 C 码（float 换成 double）10 万点逐位相同。随机搜到的最大绝对值，一维 0.752、二维 1、三维 1.036、四维 1.312，不是上界的证明。缓动与 easings.net 源码最多差 5.6e−16，按度的三角函数对 Julia BigFloat 21441 点最多差 1.05、1.07、2.53 ulp。 |
| [时序](../../src/timed.ts)、[曲线](../../src/calc.ts)、[反传](../../src/learning.ts)、[展开式](../../src/definitions.ts) | 本仓 `3e85a6b`、`d4a0e26`、`563f520`、`41f7343` 等。公式与领域参考见上文，未推定移植关系。 | SIR 的 RK4 对解析解和 SciPy solve_ivp 的 DOP853。其余照表中用例。 |

**复验。** [Python](08b-reference.py) 调用 [Julia](08b-reference.jl) 获取外库实测，并以有理数核对 Padé 匹配阶数。08c 矩阵的理想列使用高精度系数和高精度运算，缩放次数与本仓复算一致。它和按 binary64 参照统计的外库误差不能直接相减来分解舍入误差。脚本分别在 560、650 位精度求解，核对理想误差的五位有效数字和参照矩阵的双精度结果。没有宣称全域误差界。

在莉莉娜仓根运行，外部数值环境同第 08 页。更换参照前核对差异。生成器读取已存结果，实时运行莉莉娜。TSV 中矩阵按行展平。

```sh
mkdir -p tmp
python3 ai-docs/golden/08b-reference.py > tmp/08b-reference.json
diff -u ai-docs/golden/08b-reference.json tmp/08b-reference.json
node ai-docs/golden/08b-近似算法登记表.gen.mjs
node ai-docs/golden/08b-近似算法登记表.gen.mjs --check --tsv > tmp/08b-values.tsv
node test/approximations.test.mjs
```

[登记检查](../../test/approximations.test.mjs)比对表列模块的导出项、积木与菜单变体，另查 [计算文件与选定片段](08b-sources.mjs)的代码标记是否与出图时相同。新增独立计算模块时将其接入检查。检查发现变化后按实际改动更新登记，是否使用了新近似、来源是否可靠仍需读代码判断。

**从计算结果回查入口。** GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）。依据仓主本轮补查要求。除数值库外，顺着数据从哪里采、按什么时钟更新、怎样测量、如何取得读数走一遍。手册和运行时各有计算代码，分别登记。混合文件中的函数、类和 switch 分支按名字查，代码变动或名字消失时复核。独立模块仍需主动接入，自动检查不判断新代码是否包含近似。

- [示波器](../../src/scope.ts)与[显示](../../src/scope-blocks.ts)分别负责采样、估计和显示舍入。频谱用 NumPy 和 SciPy 的 rfft 单独对拍，输入、窗和幅度标度见 [08b-reference.py](08b-reference.py)。两库的变换结果均按同一单边幅度约定换算，没有借用莉莉娜的 FFT。
- [手册曲线](neurons.js)与[手册矩阵](matrices.js)直接加载演示源文件。手册 exp2 共用矩阵输入和参照，手册 NormalGELU 共用 08 的 −3 样本。对拍中能调用的范围与界面滑条范围分开看。

### 游戏行为检查

> GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）。分工见[仓主原话](../talk/20261230-explode.md#科学和游戏分别验收)，样本与状态归[引擎第 13 刀](../workorders/engine.md#第-13-刀)。

[09](09-游戏行为检查表.svg) 的游戏部分记录离散判定和事件顺序。改动[几何](../../src/geometry.ts)、[运行时](../../src/vm.ts)或[宿主时钟](../../src/game-host.ts)时，按实际行为核对相关边界，记录输入、预期、实测和实现出处。同一数值方法可引用科学表。即使数值偏差很小，游戏仍需独立检查命中与否、事件先后和触发帧。

[样本](09-game.mjs)直接调用几何函数和脚本虚拟机。[回归测试](../../test/game-accuracy.test.mjs)核对已采用的预期。标作 `probe` 的开放样本只进入报告，结果有差异列为待核。重出 09 后用 `--check` 比对图和实测，图与实测一致时仍可能有待核项。游戏检查可独立执行。

```sh
node test/game-accuracy.test.mjs
node ai-docs/golden/09-游戏行为检查表.gen.mjs
node ai-docs/golden/09-游戏行为检查表.gen.mjs --check
```

09 附录保留示波器画线、手册绘图、[音频](../../src/audio.ts)和[视频](../../src/record.ts)的采样与量化信息，仅供备查。[颜色处理](../../src/looks.ts)的文件头标明参考 WeebPaint 的 `src/backend/filters/hsb-kernel.ts`。[GIF 导出](../../src/gif.ts)用仓内 [gifenc 的 PNN](../../vendor/gifenc/pnnquant2.js)，其文件头标出处。浏览器内部解码、重采样和编码算法未追溯。
