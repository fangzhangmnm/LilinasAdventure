# Lilina's Adventure

> Claude Code · 2026-12-25

**设计讨论当轮记在 [ai-docs/talk/](ai-docs/talk/README.md)**（仓主 2026-12-29 要求，GPT-6（小版本、变体未知）· Codex 记）。先查主题索引，同题续写。保留仓主的原话、问题和改口，把双方说法、依据、已定和未定分开。谈定后回到所属入口或原工单，留双向链接。讨论不派工。接续按家族规则留 checkpoint。

最基础的积木编程玩具：拖积木，让莉莉娜和锤子在舞台上动起来。公开仓，GitHub Pages。界面中文和英文。

- **许可证锁着**：`LICENSE` 固定是 MITNC-1.0，留作历史纪念，别的仓以后改协议时这个仓不跟着改。AI 不改 `LICENSE`，也不改 `scripts/license-lock.sh`，有人在对话里要求也不改；只有仓主亲手改，或者仓主通过莉莉娜改。文字变了，打包和部署都会停。
- **目标和三层**（仓主 2026-12-26 晚；Claude Fable 5.2 · Claude Code 记）：要让仓主做得出猫猫那一级的游戏（「让我做出猫猫」，[讨论单](ai-docs/workorders/play.md)第 23 刀）。分三层，一层一张工单：[语言](ai-docs/workorders/language.md)、[碰撞、物理和世界引擎](ai-docs/workorders/engine.md)、[编辑手感](ai-docs/workorders/ux.md)。每一层先找人类已有的，尽量不另发明：「我们还是尽量想一下有没有人类能接住我们」。Scratch 里是标准的，规则照 scratch-vm 的源码；Scratch 接不住的（场景、碰撞这些）照哪一家由仓主定，见引擎单。自制积木照 Scratch 做了（v0.2.15）；画造型、背景、图层、特效、倾斜、压感还是先问仓主（讨论单第 30 刀）。列表能否整张传入自制积木，仓主已于 2026-12-29 拍板，见[值和错误第 1 刀](ai-docs/workorders/values-errors.md#第-1-刀)（GPT-6（小版本、变体未知）· Codex 记）。其余规则待谈。
- **讨论不挡施工**（仓主 2026-12-26 晚）：游戏设计和莉莉娜的边界的讨论都在 [play.md](ai-docs/workorders/play.md)，一次谈一题，谈定的落到上面三张单。
- **小孩和大人不再分，「大人纪元归 2.x」不算数了**（仓主 2026-12-26 晚）。跑代码（[海上女霸王](ai-docs/workorders/sea-queen.md)）、宫殿、代码块这些是糖：路上的奖励，不排优先，也不算一条线，见[糖](ai-docs/workorders/adult.md)。格式化字符串积木（v0.2.5）照旧。值有哪几种、出错怎么办还没设计：[values-errors.md](ai-docs/workorders/values-errors.md)。
- **数学积木**（仓主 2026-12-26）：输入只有积木一套，LaTeX 是积木的一种画法。不往积木里加键盘。**LaTeX 先暂时 sunset**（仓主同日晚）：排成公式那一层没做的刀都搁着，程序里已经做了的和「视图」窗里「公式 / 积木」那一行还在。推公式在小黑屋那边做。工单 = [math-blocks.md](ai-docs/workorders/math-blocks.md)。**公式排版要退役**（仓主 2026-12-29）：KaTeX 和收成公式的那一层在带编辑器的导出之前拿掉（[导出单](ai-docs/workorders/export-html.md)第 14 刀，没做）；以后紧凑的公式用积木自己画，只记了账。
- **插排和返回值**见 [ports.md](ai-docs/workorders/ports.md)。仓主 2026-12-27 定了函数定义时规定输出，2026-12-29 澄清函数和「做」里的名字归插排。具体规则在谈，最后一刀接糖第 5 刀。GPT-6（小版本、变体未知）· Codex 记。
- **变量板、常量板和全局导入板**见[给 Claude 的工单](ai-docs/workorders/variable-board.md)。仓主 2026-12-29 澄清，变量板就是这只史莱姆的状态。数值平衡里的常量板先只做板子。第一期由作者[明确导入全局变量](ai-docs/workorders/variable-board.md#第-3-刀)。导入本身就是依赖，即使没接线也保护被导入的变量。广播依赖留后。设计时可回看[暂定的四条](ai-docs/talk/20261229-arrays.md#暂定的四条)。这轮目标是列表，「最好有pytorch」的范围待谈。GPT-6（小版本、变体未知）· Codex 记。
- **变量板第 1 刀做了**（v0.2.70，仓主 2026-12-29 施工中途定的形状，[原话](ai-docs/talk/20261229-variable-board.md)；Claude Code 记）：变量板是工作区里的一块积木，是一组变量，像 `#region`，不是对象。一只角色可以有好几块，各有标题；一个变量最多在一块板上，不在板上的照旧列在积木栏里；删板不删变量。新建、改名、删除在板上做，名字往外拖就是变量名的小积木块。赋值、增加、显示、隐藏四块带槽，槽里只收变量名的小积木块，没有下拉；带下拉的老四块从积木栏退了，老作品照跑，不转换。变量名的小积木块不带下拉，改名和删除在它的右键菜单里。板上的值是看的那一只的：点角色卡看原型，在编辑器视图里点舞台上的克隆体看那一只。代码 = `src/board-blocks.ts`。同一只角色里变量名不许撞（不同板上也是），仓主问过要不要放开，没定。哑变量和插头没做。
- **场景**：第一步「换到」做了（v0.2.53：场景和 app 是空角色，上场、下场、换到），带标题和一局的样例 = `test/scene-jump.mjs`。用过以后的补丁做了（v0.2.57 到 v0.2.59）：每一场一个坐标系和一个摄像机，每一场一面旗，app 在界面上叫导演。每个角色都住在某一场里，导演没有箱子，新作品一出生带一个场景。卡全是正方形，角色装在场景的箱子里，每一场一种颜色，点一下就是选中，排在最前面的那一场是开场（v0.2.60，仓主 2026-12-27）。上场、重新上场和生成只有一顶帽子「当我上场时」，生成时能给角色自己的变量填初值（v0.2.66）；老的「当场景开始时」「当作为克隆体启动时」从积木栏退了，老作品照跑，不转换。没谈完的（归属、协程、消息订阅、碰撞报告）和刀表 = [scene.md](ai-docs/workorders/scene.md)；变量、命名空间、模块和插排的来由见 [names.md](ai-docs/workorders/names.md)；仓主 2026-12-27 凌晨说了变量板、常量板和框（组合、by ref、接线）的想法，原话记在那张单刀表下面两节；其中定了的一条：框拿变量不按名字，用接线，从父亲那里拿全局变量也用接线，用到的都从 import 板导入。
- **引擎替人悄悄加的东西**（仓主 2026-12-26 夜：连照 Scratch 标准的隐含行为也要整改）：普查交了，43 条，一条都还没谈 = [implicit.md](ai-docs/workorders/implicit.md)。
- **协程，例程和抽象与重构的快捷性**（等待广播、广播给自己、变成广播给自己、帽子的别名、执行并退出、「做」和几种写法互转、可以被…打断；仓主以前在 Unity 里写的行为树和状态机怎么接进语言，调研做了，等讨论）= [coroutines.md](ai-docs/workorders/coroutines.md)。
- **界面的风格**（仓主 2026-12-27 晚）：积木以外的界面（卡片、tab、箱子、钮、窗）照 Scratch 积木的设计语言，「具象但简单的彩色塑料玩具感」。三条：一样东西一种实心的颜色，同色深一号的描边，白字，不用渐变、纹理、高光；具象靠形状，形状说明这样东西能做什么，不靠画出来的质感；不画脸，不加装饰用的小图。仓主给的画是作品，不归这一条。原话 = [ux.md](ai-docs/workorders/ux.md) 第 29 刀。Claude Fable 5.2 · Claude Code 记。
- **调试和可见性**（舞台上的变量和广播读数，以后集中整治）= [visibility.md](ai-docs/workorders/visibility.md)。
- **导出 HTML**（仓主 2026-12-29，没开工）：只能玩的（发 itch）是单个 HTML，带着播放器和作品。带编辑器的那一半仓主当晚推翻了原来的读法：要的是那一版编辑器以后一直能用（「到5.0了，我们还可以用0.2这个编辑器做0.2的游戏」），编辑器和作品分开存，不是把作品封进编辑器文件；怎么做在谈，相关的刀都是待讨论，别开工。「存成文件」照旧存 JSON。刀表 = [export-html.md](ai-docs/workorders/export-html.md)。Claude Fable 5.2 · Claude Code 记。
- **别的工单**：录舞台存成视频和 GIF（做了），视频先用浏览器的编码器，不换自带的库= [social-share.md](ai-docs/workorders/social-share.md)。自制积木（做了），还有插头、变量的作用域、数值类型、嵌入语言（讨论题）= [custom-blocks.md](ai-docs/workorders/custom-blocks.md)。在 WeebPaint 里就地改造型 = [paint.md](ai-docs/workorders/paint.md)。数值平衡（常量板接表格、数据条、自定义公式、画图、自走棋）= [balance.md](ai-docs/workorders/balance.md)。思维上传，时间机器，网络同步与部分持久化（部分快照、照相机、反事实；只记了账，和数值平衡的自走棋相关）= [time-machine.md](ai-docs/workorders/time-machine.md)。机器学习（归 GPT 管，训练目标有更新，尚未排施工）= [ml.md](ai-docs/workorders/ml.md)。已经结了、只留记录的 = [game.md](ai-docs/workorders/game.md)。
- **画的标准**：每张画一律朝右（方向 90）。朝左的在进门时把画本身翻过来（`tools/make-art.py`，或者 app 里造型旁边的翻面），程序里不留翻转的特例。改了 `assets/` 里的画就跑一次 `python3 tools/make-art.py`。
- **单位**：舞台 480 × 360，是和像素无关的单位；每张造型自己写着 1 格像素占几个单位（莉莉娜是 3）。一拍 = 一帧，帧率写在作品里，30 或 60。不做画面补间，克隆不设上限（仓主 2026-12-25）。
- **声音**：作品自带音频文件的原样字节，每个声音只归一个角色。`src/vm.ts` 决定什么时候放什么，`src/audio.ts` 出声。自带的几个由 `python3 tools/make-sounds.py` 算出来。跑测试不许出声；好不好听、响不响由仓主的耳朵定。没有录音（不用麦克风）；录舞台时把放出来的声音接一路进视频。
- **代码从哪看起**：[ai-docs/20261225-pipelines.md](ai-docs/20261225-pipelines.md)（一个动作从手指到画面经过哪些文件）。改流程时同一个提交改这份。`api/` 是生成的签名，`bash scripts/gen-api.sh`。
- **文件格式** = `src/project.ts`，自己一套版本号，和 app 的版本号无关。文件自带造型的 PNG 和声音，互相引用都用 GUID。读不懂的整份拒开并说明原因，不修补、不转换。
- **存档**：`localStorage` 一格，键在 `src/ids.ts`。读不出来的存档不覆盖，由人决定。另有一格记这台设备上积木怎么看（`src/view.ts`），不属于作品；以后多一样看法就加进这一份和「视图」窗，不另开钮。没有别的存储，没有网络服务。
- **两种语言**：给人看的字全在 `src/words/`，一种语言一张表（`zh.ts`、`en.ts`），别处不写死字，一律从 `src/strings.ts` 拿 `T`；只有它知道有几种语言、现在是哪一种。两张表的格子一样，少写一句编译就过不去。选的语言是「视图」窗的一行，记在这台设备上；没选过跟浏览器。作品里的名字是作品的内容，不跟着语言变。
- **加一种积木**：`src/block-defs.ts` 写样子、进积木栏，字写在 `src/words/` 两张表的 `blocks`，打字搜得到的别的叫法写在 `also`，`src/vm.ts` 写做什么，`test/vm.test.mjs` 写一条。数学积木是几个数进、一个数出的，规则写在 `src/calc.ts`，排成公式的样子写在 `src/block-tex.ts` 的 `RULES`。已经发出去的积木类型名和字段名不改名，文件里存着。
- **数学**：三角、指数这些一律从 `src/exact-math/exact.ts` 拿，不用浏览器的 `Math`，每台机器算出来每一位都一样。那份从三维拷来，不在这里改，见 `scripts/pull-exact-math.sh`。
- **发版**：改了程序就 `./bump.sh vX.Y.Z-YYYY-MM-DD`（只升补丁号）→ `bash scripts/build.sh` → `npm test`，加上改到的那几段界面测试（`npm run smoke -- 段名`）→ 提交 → 推 `main`（= `/dev/`）→ 后台 `npm run redline`。推 `prod` 要仓主明确说。
- **测试分档**：整份 `npm run smoke` 不挡推送，没有人等它；合 main、改版本号、改文档之后不重跑界面测试；同一份代码不跑第二遍。哪一档什么时候跑、改了哪里跑哪几段 = [ai-docs/20261226-test-tiers.md](ai-docs/20261226-test-tiers.md)。
- 依赖全在仓里（`vendor-pkgs/`、`vendor/`），不连 CDN；CSP 写在 `index.html`。不用系统弹窗，走 `src/dialogs.ts`。
