# Lilina's Adventure

把积木拼起来，让莉莉娜动起来。

- 正式版：https://fangzhangmnm.github.io/LilinasAdventure/
- 开发版：https://fangzhangmnm.github.io/LilinasAdventure/dev/

舞台上有莉莉娜和一把锤子，各有各的积木。从左边拖出来，点一下就跑；或者拼在「当绿旗被点击」下面，按绿旗。跑着的时候也能改。iPad 上有屏幕按键，电脑上用键盘。

作品自动存在这台设备的浏览器里，也可以存成一个 `.json` 文件带走，再打开。没有账号，什么都不上传。能装到主屏幕，断网也能用。

有的积木：运动、外观、事件（绿旗、按键、点角色）、控制、侦测、运算、变量。没有的：声音、广播、克隆、自制积木、画造型。

## 开发

```
npm install            # 依赖在 vendor-pkgs/，另外只取 TypeScript
bash scripts/build.sh  # 类型检查 + 打包到 dist/，并改 index.html
npm test               # 解释器，不用浏览器
npm run smoke          # 无头浏览器里真拖真点一遍
```

`main` 分支 = 开发版（`/dev/`），`prod` 分支 = 正式版（`/`）。从哪里看起：[AGENTS.md](AGENTS.md)。

## License

[MITNC-1.0](LICENSE) (https://github.com/the-shop/mitnc). [Blockly](https://github.com/RaspberryPiFoundation/blockly) is Apache-2.0 ([text](vendor/blockly-media/LICENSE)). Not affiliated with the Scratch Foundation.
