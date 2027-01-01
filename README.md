# Lilina's Adventure

把积木拼起来，让莉莉娜动起来。

- 正式版：https://fangzhangmnm.github.io/LilinasAdventure/
- 开发版：https://fangzhangmnm.github.io/LilinasAdventure/dev/

舞台上有莉莉娜和一把锤子，各有各的积木；还能加平台、史莱姆和金币，从图片加自己的角色和造型，或者加一个没有画的空角色来放管全局的积木。声音有自带的几个，也能从文件加。从左边拖出来，点一下就跑；或者拼在「当绿旗被点击」下面，按绿旗。跑着的时候也能改。iPad 上有屏幕按键，电脑上用键盘。

作品自动存在这台设备的浏览器里，也可以存成一个 `.json` 文件带走，再打开。没有账号，什么都不上传。界面有中文和英文，在「视图」（View）里换。能装到主屏幕，断网也能用。

有的积木：运动、外观、声音、事件（绿旗、按键、点角色、广播）、控制（含生成）、摄像机、侦测、运算、变量（共用的，或只归一个角色的）。没有的：自制积木、画造型、录音。

舞台平常是 480 × 360，可以改成 16:9、竖的，或者自己填宽和高，跟着作品走。中间是 0, 0。摄像机不动时就是一块固定的舞台；用了摄像机积木，外面的世界没有边。画一律朝右。一秒 30 帧，可以改成 60，跟着作品走。

[test/doodle-jump.mjs](test/doodle-jump.mjs) 是用这些积木拼的 Doodle Jump：`node test/doodle-jump.mjs > jump.json`，再在页面里打开。

## 版本

- **0.3　还债纪元**。从[值分类](ai-docs/workorders/values-errors.md#第-9-刀)开始。比不出大小时，提醒你一句也不会多抽一次随机数。
- **0.2　圣诞酗酒**。

## 开发

```
npm install            # 依赖在 vendor-pkgs/，另外只取 TypeScript
bash scripts/build.sh  # 类型检查 + 打包到 dist/，并改 index.html
npm test               # 解释器，不用浏览器
npm run smoke          # 无头浏览器里真拖真点一遍
```

`main` 分支 = 开发版（`/dev/`），`prod` 分支 = 正式版（`/`）。从哪里看起：[AGENTS.md](AGENTS.md)。

## License

[MITNC-1.0](LICENSE) (https://github.com/the-shop/mitnc). [Blockly](https://github.com/RaspberryPiFoundation/blockly) is Apache-2.0 ([text](vendor/blockly-media/LICENSE)). The two letters on the Text button are outlines from Droid Sans Fallback, also Apache-2.0. Not affiliated with the Scratch Foundation.
