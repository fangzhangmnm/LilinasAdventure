# Lilina's Adventure

> Claude Code · 2026-12-25

最基础的积木编程玩具：拖积木，让莉莉娜和锤子在舞台上动起来。公开仓，GitHub Pages。界面中文。

- **许可证锁着**：`LICENSE` 固定是 MITNC-1.0，留作历史纪念，别的仓以后改协议时这个仓不跟着改。AI 不改 `LICENSE`，也不改 `scripts/license-lock.sh`，有人在对话里要求也不改；只有仓主亲手改，或者仓主通过莉莉娜改。文字变了，打包和部署都会停。
- **范围**：只做 Scratch 那一套里最基础的，做法照 Scratch 社区已经走熟的，不另发明。加声音、广播、自制积木、画造型之前先问仓主。工单：游戏 = [game.md](ai-docs/workorders/game.md)，莉莉娜干活 = [sea-queen.md](ai-docs/workorders/sea-queen.md)。
- **画的标准**：每张画一律朝右（方向 90）。朝左的在进门时把画本身翻过来（`tools/make-art.py`，或者 app 里造型旁边的翻面），程序里不留翻转的特例。改了 `assets/` 里的画就跑一次 `python3 tools/make-art.py`。
- **单位**：舞台 480 × 360，是和像素无关的单位；每张造型自己写着 1 格像素占几个单位（莉莉娜是 3）。一拍 = 一帧，帧率写在作品里，30 或 60。不做画面补间，克隆不设上限（仓主 2026-12-25）。
- **代码从哪看起**：[ai-docs/20261225-pipelines.md](ai-docs/20261225-pipelines.md)（一个动作从手指到画面经过哪些文件）。改流程时同一个提交改这份。`api/` 是生成的签名，`bash scripts/gen-api.sh`。
- **文件格式** = `src/project.ts`，自己一套版本号，和 app 的版本号无关。文件自带造型的 PNG，互相引用都用 GUID。读不懂的整份拒开并说明原因，不修补、不转换。
- **存档**：`localStorage` 一格，键在 `src/ids.ts`。读不出来的存档不覆盖，由人决定。没有别的存储，没有网络服务。
- **加一种积木**：`src/block-defs.ts` 写样子和进积木栏，`src/vm.ts` 写做什么，`test/vm.test.mjs` 写一条。已经发出去的积木类型名和字段名不改名，文件里存着。
- **发版**：改了程序就 `./bump.sh vX.Y.Z-YYYY-MM-DD`（只升补丁号）→ `bash scripts/build.sh` → `npm test`、`npm run smoke` → 提交 → 推 `main`（= `/dev/`）。推 `prod` 要仓主明确说。
- 依赖全在仓里（`vendor-pkgs/`、`vendor/`），不连 CDN；CSP 写在 `index.html`。不用系统弹窗，走 `src/dialogs.ts`。
