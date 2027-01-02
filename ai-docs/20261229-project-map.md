# 莉莉娜项目地图

> GPT-6（小版本、变体未知）· Codex · 2026-12-29（美东）。按仓主本轮要求从原入口 `a3cc440` 整理。只查手头那一项。工单记决定和进度，下面的代码说明对应 v0.2.72。

## 设计从哪里接

讨论语言时先[按语言书查问题](talk/README.md#按语言书查问题)。看大局先查[语言与积木手册](golden/README.md)。第一页查积木和函数，第二页查语言特性。离线交互样稿能试换块和激活函数。改图和核对注册表也从那里接。

从[仓主的定位](talk/20261229-positioning.md#箴言)和[做出猫猫那一级游戏的目标](workorders/play.md#第-23-刀)看取舍。[游戏设计与边界](workorders/play.md)一次谈一题，讨论不挡施工。主线分[语言](workorders/language.md)、[碰撞与世界引擎](workorders/engine.md)、[编辑手感](workorders/ux.md)。先找已有设计。Scratch 已有的行为对照 scratch-vm 源码，超出它的部分回原单看仓主决定。

| 要做什么 | 查哪里 |
| --- | --- |
| 取列表项、按键查字典、从条件拖出「这只史莱姆」 | [查询原单](workorders/lists.md#本轮作者能搭什么)和[自定义嘴巴的讨论](talk/20270101-lookup.md)。 |
| 抄值、角色号码、生成、点名和返回值 | [本批原单与 LD40 验收程序](workorders/ports.md#第-12-刀)。[抄号码与两种方言的讨论](talk/20270101-phone-numbers.md)。 |
| 实例状态、常量、显式导入 | [变量板原单开头的当前设计](workorders/variable-board.md)和[看过开发版后的澄清](talk/20261229-variable-board.md#看过开发版以后)。板名、[宽窄](workorders/variable-board.md#宽窄)和[导入与删除保护](workorders/variable-board.md#第-3-刀)查本单。[数值平衡](workorders/balance.md)另列。 |
| 列表、函数、传值、作用域 | [这一轮的目标与暂定四条](talk/20261229-arrays.md#变量板第一期和暂定的四条)。[列表的已定与未定](workorders/values-errors.md#第-1-刀)、[自制积木](workorders/custom-blocks.md)、[插排和返回值](workorders/ports.md)、[名字、作用域和接线](workorders/names.md)各查原单。 |
| 玩家小屋与跳台，场景寿命、命中号码、带参广播及 dev 验收 | [本批工单](workorders/world.md)和[仓主确认](talk/20270102-lifecycle.md#同意的四种写法和交付范围)。 |
| 场景、导演、生成、并发 | [场景](workorders/scene.md)、[协程和中断](workorders/coroutines.md)。[第 33 刀](workorders/scene.md#L1622)仓主要求避免静默合并引起递归生成。保留两顶老帽子是当时的实现选择。 |
| 数学和公式 | [数学积木](workorders/math-blocks.md)只用积木输入。公式排版 v0.2.72 退役了，见[导出第 14 刀](workorders/export-html.md#第-14-刀)。推公式归小黑屋。[数学仓鼠](talk/20261229-math.md)查曲线严选、张量、矩阵指数与 γ 表象试算。 |
| 二维舞台的积木：对话、外观、声音、动作 | [二维舞台的积木](workorders/stage-blocks.md)：做了什么、还欠哪些。 |
| 图片和数表：数表当造型、读造型的像素、图像处理 | [图片和数表](workorders/pixels.md)，配色和[张量单第 9 刀](workorders/tensor.md#第-9-刀)共用。 |
| 编辑、显示和画造型 | [手指和笔的优先级](workorders/ux.md)见触屏试用反馈。[界面风格](workorders/ux.md#第-29-刀)管卡片、钮、窗等，仓主的作品不在此列。[画造型](workorders/paint.md)、[调试和可见性](workorders/visibility.md)、[隐含行为普查](workorders/implicit.md)。画造型、背景、图层、特效、倾斜和压感见[待仓主定的边界](workorders/play.md#第-30-刀)。 |
| 老作品进新版 | [老作品单](workorders/old-works.md)：施工时不顾虑，做完追加一行，转换另开会话写。[来由](talk/20261230-old-works.md)。 |
| 导出与保存 | [前 alpha 作品库和积木原稿](workorders/project-library.md)。[导出 HTML](workorders/export-html.md)默认交付能看积木、可复位的游戏，另有只玩版和空白编辑器备份。[视频和 GIF](workorders/social-share.md)、[时间机器与部分持久化](workorders/time-machine.md)另列。 |
| 主菜单、视口上面、设置、安全和隐私、防呆 | [菜单、视口和页签](workorders/menus.md)，[安全和隐私](workorders/security.md)，[讨论](talk/20261231-menus-and-locks.md)。 |
| 大模型、网络锁、作品联网 | [AI 积木和网络锁](workorders/ai-blocks.md)。往外发只走 [net.ts](../src/net.ts)，以后的多人也从那里走。能连哪些地址在工单的「定了的」。 |
| 机器学习和密码学 | [训练与追锤子例子](workorders/ml.md#标量网络已跑通)、[手写 SHA-256 和系统实现](workorders/ux.md#信息科学及相邻项独立核查)、[信息科学操作路径](20261225-pipelines.md)。 |
| 科学计算原型 | [示波器和有记忆的积木](workorders/scope.md)，[神经网络与声音处理两个用例](workorders/ml.md#科学计算测试案例)，[虚拟仪器的时间问题](talk/20261229-sound-switch.md#虚拟仪器和内部状态)。 |
| micro:bit | [工单](workorders/microbit.md)，[同行和浏览器的调研](talk/20261231-embedded.md)。板子的程序在 `microbit/`。 |
| 外部设备与其他方向 | [海上女霸王](workorders/sea-queen.md)含[串口与 USB](workorders/sea-queen.md#第-13-刀)。另见[糖](workorders/adult.md)和[早期游戏单](workorders/game.md)。小孩与大人二分及 2.x 的旧计划已撤回。 |

## 作品约定

> 原题「幼年期的作品」。仓主 2026-12-30 撤回「幼年期」这个说法，[原话](talk/20261229-variable-board.md#撤回幼年期这个说法)。以后会有稳定的大版本，现在没有，都按下面几条做。12-30 仓主另定：不认识的积木变灰，不再整份拒开；便宜、能扔的转换可以有。两样都还没做，做法见[老作品单](workorders/old-works.md)，下面和它不一致的以那张单为准。Claude Code 记。

仓主要求把以前的写法当作从未存在过。见[本轮问答与考古](talk/20261229-variable-board.md#幼年期的拒开与另存)、[数学积木第 8 刀](workorders/math-blocks.md#第-8-刀)、[场景第 30 刀](workorders/scene.md#第-30-刀)。家族根 `ai-docs/20261229-prototype-persistence.md` 给出通用做法。本仓按下面几处接。

- **作品**是 [JSON](../src/project.ts)，含造型 PNG 和声音原件，引用靠 GUID。[操作路径](20261225-pipelines.md)开头说明哪些运行状态进文件。自动存档是 [localStorage 一格](../src/ids.ts)，设备[视图设置](../src/view.ts)另存一格。无网络存储。
- **读入**看[解析器](../src/project.ts#L230)。`format` 要全等，`formatVersion` 是三段数字，现版先比大号，再读内容。较新的小号可能触发提示。`savedWith` 只供查写出程序。相同版本也能因内容不合规而拒开。不要为一次退役另立版本、升大号或换格式名。任何大号变动仍须仓主明确批准。
- **改定义**时只写现行规则。退役的积木连定义和旧执行逻辑一并撤掉，现用名字保持含义。用通用的未知积木错误，别列历代名单、猜旧默认、静默修补或弹框迁移。仓内样例按今天的定义写。比如实例变量必须恰好归一块板，不能自动补板。实现与设计差距见[调查](20261229-variable-board-review.md)。
- **关系**能用结构保证就不再查。例如角色只能归场景，场景无父级。确实须无环的关系在读入和改线时守住。脚本可以循环或递归。能停下运行归[执行环境](workorders/scene.md#第-20-刀)，不靠开文件时证明会停。
- **拒开**说清哪里读不懂。[手选文件](../src/app.ts#L142)失败不换掉眼前作品。启动拿到自动存档却读不成作品，[暂停自动写](../src/app.ts#L1144)，提供「把读不出来的那份存成文件」，把原文直接交给 [saveFile](../src/storage.ts#L32)。导出、取消、失败都不解除暂停。只有人明确放弃原件才能覆盖。要救一份，由仓主把指定副本交给 AI，在程序外另写新件，说明损失，原件不动。
- **实现边界**。上述导出要求已拿到原文。[readSlot](../src/storage.ts#L8) 在存储访问抛错时也返回 `null`，与空格无法区分。较新小号的提示也不能防止未知字段在另存时消失。这两点不能算已受保护。

## 施工从哪里接

沿用原入口的工程约定。改动涉及哪一项就查哪一项。

| 改动 | 落点 |
| --- | --- |
| 加积木 | [定义](../src/block-defs.ts)、[摆在积木栏哪一类](../src/shelves.ts)、[清单](golden/registry.mjs)（和积木栏对不上时生成器会报）、[中英文](../src/words/)的 `blocks` 和搜索别名 `also`、[解释器](../src/vm.ts)、[单元测试](../test/vm.test.mjs)。 |
| 积木的分类、颜色和样子 | 先看[积木列表](golden/01-积木列表.svg)和[UI规范之积木](golden/04-UI规范之积木.svg)。自家的一个颜色一个类，科学计算同一种灰，[仓主怎么定的](talk/20261229-palette.md#一个颜色一个类)。分类只写在[积木栏](../src/shelves.ts)，颜色只写在[来历表](../src/origins.ts)，控件画法只写在[画法表](../src/control-looks.ts)。 |
| 数学 | [运算](../src/calc.ts)。三角、指数等用[精确数学](../src/exact-math/exact.ts)，从三维[同步](../scripts/pull-exact-math.sh)，不在本仓改。张量、复数和矩阵只从 [src/tensor/index.ts](../src/tensor/index.ts) 拿，见[张量单](workorders/tensor.md)。 |
| 舞台与素材 | 舞台大小由作品定（`stage`，新作品 480 × 360），造型自带像素比例。一拍一帧，作品选 30 或 60 帧，不补间，克隆不设上限。每张画朝右，方向 90。改 `assets/` 的画后用 `python3 tools/make-art.py`，朝左的在导入时翻面。 |
| 声音 | 每个声音归一个角色。解释器定时，[播放器](../src/audio.ts)出声。自带音由 `tools/make-sounds.py` 生成。测试静音，听感归仓主。录舞台时取播放声音，不开麦克风。 |
| 界面 | 文案用 [T](../src/strings.ts)，中英文两张表同步。语言和设备看法进「视图」，不翻译作品里的名字。用[应用对话框](../src/dialogs.ts)。依赖在 `vendor-pkgs/` 和 `vendor/`，不连 CDN，CSP 见 [index.html](../index.html)。 |
| 流程与交付 | 改流程同提交更新[操作路径](20261225-pipelines.md)。`api/` 由 `bash scripts/gen-api.sh` 生成。版本、命令和测试结果查[本仓分档](20261226-test-tiers.md)。 |
