# 一个动作经过哪些文件

> Claude Code · 2026-12-25 · as-of v0.1.0

```
手指 / 鼠标 / 键盘
  ├─ 积木区 → editor.ts（Blockly）─ 积木变了 ─→ app.ts ─→ project（脚本的正本）─→ vm.setScripts
  │                               └ 点一下积木 ─────────→ vm.toggleStack / runLoose / report
  ├─ 舞台   → stage.ts ─ 点到谁、拖到哪、鼠标在哪 ───────→ vm
  └─ 按键   → app.ts（键盘、屏幕按键）────────────────→ vm.keyDown / keyUp
app.ts 的 frame()：每秒 30 拍 vm.tick() → stage.draw() → 角色卡片的坐标、亮起来的积木
存：app.ts snapshot() = project 的脚本和造型 + vm 的位置、大小、变量 → project.ts writeProject → storage.ts
```

**谁是正本**：打开着的时候，位置、方向、大小、造型、显示、变量的值归 `vm.ts`；脚本、名字、造型图归 `project`。只在存的时候合到一起。Blockly 的工作区只是把当前角色的脚本画出来。

| 动作 | 走哪条 |
| --- | --- |
| 拖、改、删积木，撤销 | Blockly 事件 → `editor.report()`（拖着的时候等放手）→ 整份脚本换进 `project` 和 vm → 半秒后自动存 |
| 换角色 | `editor.open()`：关掉事件、清空、装入另一份脚本；撤销记录从这里重新开始 |
| 绿旗 | `vm.greenFlag()`：全停，再启动每个「当绿旗被点击」 |
| 新建、改名、删变量 | Blockly 的变量表 → `app.ts variables()`；别的角色还在用的变量不让删，编辑器撤销那一步 |
| 打开文件 | `project.ts parseProject`（逐项检查）→ 解码造型 → 都成了才换掉眼前的 |
| 新版本 | `pwa-shell.ts` 四路检测 → 一条「有新版本」→ 存 → 刷新 |

**解释器**（`vm.ts`）：一叠积木 = 一个 generator。每走一块都按 id 到最新的脚本里去找，所以跑着的时候能改。循环每拍转一圈。`等待`、`滑行` 按拍数算，不看钟，测试里可以一拍一拍走。

随内容变多而变贵的：每次改动存整份作品；`碰到` 另一个角色按两者重叠的面积取样。
