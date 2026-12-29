# 测试分档：推之前只等几秒到半分钟，整跑没有人等

> Claude Code · 2026-12-26 · as-of v0.2.20
> 仓主 2026-12-26 夜：「管理一下莉莉娜的所有施工agent，它们在疯狂测试排队反复劳动，看一下catsup里面的测试规矩。我们得学习过来了」。
> 全家共同的规矩 = 家族根 `ai-docs/20261112-test-tiers-and-release.md`，三维那一页 = CatsUp `ai-docs/20261110-test-tiers.md`。这一页只写本仓的命令、秒数和对照表；对不上时以家族根那一页为准。

起因：入口原来写着每次推之前都跑整份冒烟测试，而它只能从头串到尾。几个会话轮流合 main、改版本号，每合一次就重跑一整份，碰撞形状那个会话连着三遍，每遍 7–8 分钟。

## 四档

| 档 | 命令 | 多久（12-26 量） | 什么时候 |
|---|---|---|---|
| 快档 | `bash scripts/build.sh`（带类型检查）和 `npm test` | 约 3 秒 | 每次提交、每次推之前，等它 |
| 点名 | `npm run smoke -- copy math`，名字见下表，可以只点一半：`math-touch` | 一段 4–72 秒 | 改到哪一块跑哪一块，推之前跑完。别的段不跑 |
| 红线 | `npm run redline`（= `ipad` 和 `pc` 两段：重新载入还在、存出去再打开一样、读不出来的存档不覆盖） | 约 22 秒 | 改了 `src/` 的版本，推完开发版后台跑。改到 `project.ts`、`storage.ts` 的，推之前跑完。推正式版之前，在那个提交上要是绿的 |
| 整跑 | `npm run smoke` | 约 72 秒，10 份并行 | 没有人等。改到公共层（`editor.ts`、`app.ts`、`selection.ts`、`index.html`、`styles.css`、换 Blockly）的，推完开发版后台跑一次 |

## 怎么跑

1. 合进 main、改版本号、改文档、改注释之后，不重跑界面测试。合并有冲突、动到自己那一块的，只重跑那一块。快档照跑。
2. 同一份代码不跑第二遍。红了只重跑红的那一段。
3. 后台跑的时候接着做别的，不空等。推了新版本上一轮还没跑完的，杀掉自己起的那一份。
4. 审查和接手的会话不重跑施工会话跑过的，除非有具体的怀疑，那就点名跑一段。
5. 并行时红的，脚本自己单独再跑一次，还红才算红；单跑绿的会点名说出来。
6. 不砍测试、不放宽断言来换时间。收工时写一行：跑了哪一档、哪几段、在哪个提交上。

## 改了哪里跑哪几段

`npm run smoke -- --list` 列出全部名字。

| 改到 | 跑 |
|---|---|
| 开机、载入（`boot-guard.js`、`pwa-shell.ts`） | `early` |
| 手指拖积木、数字键盘、舞台放大 | `ipad` |
| 存档、开文件、键盘事件、变量 | `pc` |
| 打字搜积木（`block-finder.ts`、`block-match.ts`、`carry.ts`） | `find` |
| 复制、框选、拖给别的角色（`selection.ts`、`drag-piece.ts`、`sprite-places.ts`） | `copy` |
| 笔框选、长按选中的（`selection.ts`） | `pen` |
| 角色、造型、声音、消息、克隆、帧率、跳台游戏（`sprite-sheet.ts`、`stage.ts`、`audio.ts`、`vm.ts`） | `game` |
| 数学积木收成公式（`math-view.ts`、`block-tex.ts`、`typeset.ts`） | `math` |
| 求和（`sum-blocks.ts`） | `sum` |
| 单击、双击、点舞台上的角色 | `tap` |
| 舞台的两个视图、鼠标归谁、平移缩放（`editor-state.ts`、`stage.ts`） | `stage` |
| 格式化字符串、积木栏里的数学（`template.ts`、`source-field.ts`、`source-sheet.ts`） | `text` |
| 碰撞框（`collision-sheet.ts`、`geometry.ts`） | `collision` |
| 自制积木（`procedure*.ts`） | `custom` |
| 执行并退出（`procedures_tailcall`） | `exit` |
| 「做」和几种写法互转 | `do` |
| 可以被…打断（`control_interruptible`） | `interrupt` |
| 帽子的别名（`hat-alias.ts`） | `alias` |
| 生成时传参（`spawn-blocks.ts`、`sprite-sheet.ts` 里打勾的那一节） | `spawn` |
| 变量板、带槽的赋值积木、变量名的小积木块、点舞台上的克隆体看它的值（`board-blocks.ts`，`app.ts` 里看哪一只的那一节，`block-defs.ts` 的变量类） | `board` |
| 积木变成自制积木、拆开（`procedure-swap.ts`、`procedure-rewrite.ts`） | `swap` |
| 参数断行、函数的参数名、形参排序（`param-lines.ts`、`param-drag.ts`、`fn-names.ts`、`procedure-sheet.ts`） | `params` |
| 积木接在右边（`block-lines.ts`） | 单独一份 `npm run lines`，两档画法各一遍，约 2 分钟；动了拖动、复制、画法也跑它 |
| 场景：tab 和箱子、拖上台拖回箱子、搬到别的场景、旗和开场、三块积木、积木拖过 tab（`sprite-drag.ts`、`sprite-places.ts`、`app.ts`、`stage.ts`、`block-defs.ts`） | `scene` |
| 录舞台（`record.ts`，`reel.ts`，`gif.ts`，`audio.ts` 的出声线路，`stage.ts`） | `film` |
| 版面、各种屏幕大小 | `sizes` |
| 语言、界面上的字（`src/words/`、`strings.ts`、`page-text.ts`、`index.html`） | `english`；只改措辞不用跑，`npm test` 就够 |

解释器和文件格式的规则先写在单元测试里（`test/*.test.mjs`），界面测试只管手到画面这一段。

## 加一段

`test/smoke.mjs` 里一段一个 `part("名字", …)`；手指和鼠标各跑一遍的用 `both("名字", …)`。每段用自己的浏览器，不靠别的段留下的状态。新的功能新开一段，不往 `game`、`copy` 这种已经一分钟的里面加；名字加进上面那张表。跑的程序是 `test/parts.mjs`。
