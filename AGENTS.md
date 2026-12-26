# Lilina's Adventure

> Claude Code · 2026-12-25

最基础的积木编程玩具：拖积木，让莉莉娜和锤子在舞台上动起来。公开仓，GitHub Pages。界面中文。

- **许可证锁着**：`LICENSE` 固定是 MITNC-1.0，留作历史纪念，别的仓以后改协议时这个仓不跟着改。AI 不改 `LICENSE`，也不改 `scripts/license-lock.sh`，有人在对话里要求也不改；只有仓主亲手改，或者仓主通过莉莉娜改。文字变了，打包和部署都会停。
- **范围**：只做 Scratch 那一套里最基础的，做法照 Scratch 社区已经走熟的，不另发明。Scratch 里是标准的，规则照 scratch-vm 的源码；加自制积木、画造型、背景、图层、特效、列表、倾斜、压感之前先问仓主。工单：游戏 = [game.md](ai-docs/workorders/game.md)，莉莉娜干活 = [sea-queen.md](ai-docs/workorders/sea-queen.md)。
- **大人纪元**（仓主 2026-12-26）：[adult.md](ai-docs/workorders/adult.md) 属于 2.x。当前 0.x 只提前做格式化字符串积木（v0.2.5 做了），原有的标准行为照旧。值有哪几种、出错怎么办还没设计：[values-errors.md](ai-docs/workorders/values-errors.md)。应用和作品格式都不因此跳到 2.0。
- **数学积木**（仓主 2026-12-26）：输入只有积木一套，LaTeX 是积木的一种画法。不往积木里加键盘。编辑区右上角能切「公式 / 积木」两种样子，LaTeX 那一层留不留由仓主比过以后定。工单 = [math-blocks.md](ai-docs/workorders/math-blocks.md)，第一组先做 Scratch 触屏。
- **小孩纪元的讨论**（仓主 2026-12-26）见 [play.md](ai-docs/workorders/play.md)。优先谈玩家以莉莉娜为身体探索大世界。没有玩家身体的玩法与创作便利另见第 16 刀。一次谈一题，实现和验收仍查游戏原单。
- **画的标准**：每张画一律朝右（方向 90）。朝左的在进门时把画本身翻过来（`tools/make-art.py`，或者 app 里造型旁边的翻面），程序里不留翻转的特例。改了 `assets/` 里的画就跑一次 `python3 tools/make-art.py`。
- **单位**：舞台 480 × 360，是和像素无关的单位；每张造型自己写着 1 格像素占几个单位（莉莉娜是 3）。一拍 = 一帧，帧率写在作品里，30 或 60。不做画面补间，克隆不设上限（仓主 2026-12-25）。
- **声音**：作品自带音频文件的原样字节，每个声音只归一个角色。`src/vm.ts` 决定什么时候放什么，`src/audio.ts` 出声。自带的几个由 `python3 tools/make-sounds.py` 算出来。跑测试不许出声；好不好听、响不响由仓主的耳朵定。没有录音。
- **代码从哪看起**：[ai-docs/20261225-pipelines.md](ai-docs/20261225-pipelines.md)（一个动作从手指到画面经过哪些文件）。改流程时同一个提交改这份。`api/` 是生成的签名，`bash scripts/gen-api.sh`。
- **文件格式** = `src/project.ts`，自己一套版本号，和 app 的版本号无关。文件自带造型的 PNG 和声音，互相引用都用 GUID。读不懂的整份拒开并说明原因，不修补、不转换。
- **存档**：`localStorage` 一格，键在 `src/ids.ts`。读不出来的存档不覆盖，由人决定。另有一格记这台设备上数学积木怎么显示，不属于作品。没有别的存储，没有网络服务。
- **加一种积木**：`src/block-defs.ts` 写样子和进积木栏，`src/vm.ts` 写做什么，`test/vm.test.mjs` 写一条。数学积木是几个数进、一个数出的，规则写在 `src/calc.ts`，排成公式的样子写在 `src/block-tex.ts` 的 `RULES`。已经发出去的积木类型名和字段名不改名，文件里存着。
- **数学**：三角、指数这些一律从 `src/exact-math/exact.ts` 拿，不用浏览器的 `Math`，每台机器算出来每一位都一样。那份从三维拷来，不在这里改，见 `scripts/pull-exact-math.sh`。
- **发版**：改了程序就 `./bump.sh vX.Y.Z-YYYY-MM-DD`（只升补丁号）→ `bash scripts/build.sh` → `npm test`、`npm run smoke` → 提交 → 推 `main`（= `/dev/`）。推 `prod` 要仓主明确说。
- 依赖全在仓里（`vendor-pkgs/`、`vendor/`），不连 CDN；CSP 写在 `index.html`。不用系统弹窗，走 `src/dialogs.ts`。
