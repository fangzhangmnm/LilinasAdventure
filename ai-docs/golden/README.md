# 莉莉娜的语言与积木手册

> GPT-6（小版本、变体未知）· Codex · 2026-12-29（美东）。依据仓主[本轮要求](../talk/20261229-palette.md#总图和手册)，参考 CatsUp 的 `ai-docs/golden/README.md`。本仓第一版。

[打开离线手册](手册.html)。第一页点函数行即可试用。第二页查语言特性。打印只出这两页。「试积木」中的一元曲线和矩阵可以调输入看数值，普通积木只演示编辑行为。

| 页 | 回答什么 | 核对哪里 |
| --- | --- | --- |
| [积木列表](01-积木列表.svg) | 每家供应商有哪些展位，展位里有哪些互换组？ | [积木栏](../../src/block-defs.ts)、[函数表](../../src/calc.ts)、[函数整理](../workorders/ux.md#第-3-刀) |
| [边界情况](03-边界情况.svg) | 相等、NaN、空、无穷、真假、精度这些地方今天怎么算？**早期可以经常吃书**，图上写的不是承诺，哪一格不好就改。 | [解释器](../../src/vm.ts)、[值](../../src/values.ts)、[数值](../../src/numeric.ts)、[没定的](../workorders/values-errors.md) |
| [语言特性](02-语言特性.svg) | 换宿主时保留什么，名字和接线怎样处理？ | [语言单](../workorders/language.md#语言核心与周边)、[解释器](../../src/vm.ts)、[接线规则原话](../talk/20261229-palette.md#循环和失去来源的线) |
| [UI规范之积木](04-UI规范之积木.svg) | 槽、下拉、能拖的名字、按钮各长什么样？带好几张嘴的积木怎么排？下半页（早期，会很快吃书）：形状、颜色、小图标各说什么？ | [画法表](../../src/control-looks.ts)（页和程序读同一份）、[排行和对齐](../../src/block-lines.ts)。由[单独的生成器](04-UI规范之积木.gen.mjs)画，不进手册 HTML（Claude Code · 2026-12-29（美东）） |
| [复数、矢量、矩阵和张量规则](05-复数、矢量、矩阵和张量规则.svg) | 数、轴和缓冲区怎么分？缩并与计算图的线分别表示什么？静态检查能保证什么？ | [值和错误](../workorders/values-errors.md#第-1-刀)与[讨论](../talk/20261229-types.md#从地图复数和插座再看静态验证)。已定指设计方向，试案不作实现承诺。 |
| [作品约定、导出和老编辑器](06-作品约定、导出和老编辑器.svg) | 莉莉娜随时可以从底层推翻，读不懂的作品怎么办，哪些不用背、哪些要守住？导出的三种文件各装什么，到 5.0 怎么继续用 0.2 的编辑器？ | [导出单](../workorders/export-html.md)、[作品约定](../20261229-project-map.md#作品约定)、家族根 `ai-docs/20261229-prototype-persistence.md`。[生成器](06-作品约定、导出和老编辑器.gen.mjs)从导出单读刀的先后和状态，刀表改了就重新生成。（Claude Code · 2026-12-30（美东）） |
| [UI规范之公式](07-UI规范之公式.svg) | 放进公式的积木怎么排？字多大，层级怎么看出来，哪里自己加括号，乘号什么时候不写，手指按哪里？ | [规则表](../../src/formula-rules.ts)（页和程序读同一份）、[画法](../../src/formula-look.ts)。由[单独的生成器](07-UI规范之公式.gen.mjs)出图。（Claude Code · 2026-12-30） |
| [科学计算的精确和近似](08-科学计算的精确和近似.svg) | binary64 数值检查表。实现用什么算法、哪些地方近似、固定输入下各方偏离参照多少？ | [张量单第 5 刀](../workorders/tensor.md#第-5-刀)、[生成器](08-科学计算的精确和近似.gen.mjs)、[对拍与复验](#第-08-页对拍)。 |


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
