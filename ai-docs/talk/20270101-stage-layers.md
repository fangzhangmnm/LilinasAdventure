# Ninja 为什么在平台后面，走到树前又该谁让谁

> GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）。接[二维舞台第 17 刀](../workorders/stage-blocks.md#第-17-刀)和[上轮 Scratch 对照](20270101-scratch.md#仓主原话)。[八组可操作的遮挡示意](20270101-stage-layers.html)是独立讨论图，未接入莉莉娜。

## 仓主原话

> 莉莉娜 stage blocks17 讨论。
> 我的思路很简单，首先你帮我科普一下 Scratch它本身的排序是怎么做的。其实我现在的 Ninja Jump确实有这个 bug，就是 Ninja在平台后面。然后我现在的思路是，我希望我们这个东西退化的时候，比如说只用一块 Scratch你任何的方块的时候，有和 Scratch一样的行为。但是如果你用高级方块的话，我希望你是能做到，能做到饥荒这种游戏的水平的。然后也能做到 RPG Maker，RPG Maker其实很多不同的版本有不同的地图系统，图层系统。可以看一下怎么设计。我想的就是比较简单的置点排序吧。就是说两种方案，一种是我们有不同的图层定义，然后可以放在不同的图层上面，甚至我们不同的图层可以定义是否跟随摄像机。这样的话跟随摄像机这个东西就可以退役了。然后第二种方法更原始，就是说只有一个数，只是相同数值我们对Y进行排序。 然后就是Y排序的你的脚站哪里，中心站哪里。这个确实是造型里面要定义一下。然后这个以后甚至可以当做旋转的中心，就是我觉得这个行为可以变一下。还是说这两个可以单独分开来，应该要单独分开来，我也不清楚。 不过旋转的重心肯定是坐标的重心，这个是应该没问题的。

**记录者的理解。** 仓主要保住只用 Scratch 积木时的行为，明确把坐标所指的点当作转轴。原话「置点排序」照录，下文暂称「站位点」。层的表示、是否退役已有积木、站位点与转轴的关系都在谈。

## Scratch 的层是一摞画里的位置

Scratch 3 的[舞台分组](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/engine/stage-layering.js)从后到前有背景、视频、画笔和角色。只看角色和克隆，设现在是「树 → Ninja → 平台」，最右边的压在上面。Ninja 前移一层，变成「树 → 平台 → Ninja」。再前移十层也停在这里。改 x、y 或换造型不改这个先后。[外观积木](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/blocks/scratch3_looks.js#L528-L545)在角色组里[抽出来再插入](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-render/src/RenderWebGL.js#L553-L590)。[克隆](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/blocks/scratch3_control.js#L146-L162)插在被复制的那只紧后方。即使平台本体藏着，排在哪儿仍然有用。

[存档](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/serialization/sb3.js#L1390-L1421)分开保存角色栏顺序与画面次序。[手动调层](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/sprites/rendered-target.js#L812-L867)还会调整运行器的目标顺序。下一次给多个角色[启动帽子](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/engine/runtime.js#L1710-L1747)会从前往后找。已经排进队的脚本没有每帧重新洗牌。细究逐项兼容，还有[说话泡泡也在角色绘制组里](https://github.com/scratchfoundation/scratch-editor/blob/develop/packages/scratch-vm/src/blocks/scratch3_looks.js#L211-L223)的边角。

## 今天的莉莉娜

以本地 main `b76807e` 为准。拿[仓内跳台](../../test/doodle-jump.mjs)和[单测的实心遮罩](../../test/vm.test.mjs#L459-L463)，固定随机数 0.5，开局跑一拍。让主角和第一块平台克隆同 x，中心 y 分别比平台高 5、齐平、低 5。查绘制名单、平台中心点到谁、绿旗刚按下的脚本队列。未查阅 Ninja Jump 原件。

| 角色卡从左到右 | 三次重叠都画在上面，也会被点到 | 两者中先启动的 |
| --- | --- | --- |
| 主角、平台 | 平台克隆 | 平台本体 |
| 平台、主角 | 主角 | 主角 |

运行中把平台卡移到主角卡之前，现存的克隆也改到主角后面。[拖卡](../../src/app.ts#L716-L722)会排原名单，[克隆](../../src/vm.ts#L852-L859)紧挨被复制者。[绘制](../../src/stage.ts#L159-L171)先场景后贴屏，[点击](../../src/vm.ts#L689-L709)倒过来找命中的那只，[启动](../../src/vm.ts#L928-L951)倒着走传入名单。前面两种次序与脚本先后已经可以不同。参看[广播的原决定](../workorders/game.md#第-8-刀)与[碰撞类别独立](../workorders/engine.md#第-7-刀)。

## 画地图和排遮挡

[XP 有三张绘图层](https://www.rpgmakerweb.com/products/rpg-maker-xp)。[VX Ace 到 MV](https://rpgmakerofficial.com/product/mv/guide/002_004.html)从上层放一块装饰到能叠两块。[MZ](https://store.rpgmakerofficial.com/products/rpg-maker-mz)可指定四层之一，也能自动放。[事件](https://rpgmakerofficial.com/product/MZ_help-en/01_09_03.html)另选人物下方、同级或上方。看 [MZ 的 Tilemap](https://developer.rpgmakerweb.com/rpg-maker-mz/Tilemap.js.html) 更直观。四层地图数据绘制时分成下层和上层两批瓦片，普通人物夹在中间。绘制对象先比 z，再比 y，最后比 spriteId。作者分开画草、路和花，走路时三样仍可全在人脚下。无需给每片草都排一次人物的队。

[《饥荒联机版》社区手册](https://www.dstmod.com/system_component/)列了设层和设顺序的接口，未据此推定引擎内部的算法。[Godot 的同层 Y 排序](https://docs.godotengine.org/en/stable/classes/class_canvasitem.html#class-canvasitem-property-y-sort-enabled)允许把一组零件当成一个站位，且不改变处理顺序。莉莉娜可以借这个办法让锤子跟着人一起绕树，握在手里时自行决定露在身体前还是后。参看[锤柄和右手](../workorders/play.md#第-16-刀)。

## Codex 的试案

1. **一开始只有一摞。** 普通层手动排，给「移到〔最前／最后〕」「〔前移／后移〕〔1〕层」。数字相同就强制比 y 会让默认值相同的两个角色一动就换位，连跳台也会穿帮。只用基础积木时，手动调层也照 Scratch 改后续新帽子的启动次序。
2. **需要时给这一摞起名。** 图层上下位置就是第一重顺序，作者不必再维护一份数值。每层自己选「手动／按站位」和「场景／屏幕」。例如地面、林子、遮顶、界面。只有林子里的人、树、怪物一起比站位。莉莉娜 y 向上，站位 y 大的先画，同高按手动顺序。只给绘制和点击看排好的结果，别把它写回脚本名单。碰撞仍查原来的形状和类别。
3. **造型上默认一个点。** 沿用 [Scratch 造型中心](https://scratchfoundation.org/learn/learning-library/costumes)，角色坐标落在哪儿就绕哪儿转。[现状](../../src/geometry.ts#L77-L85)用整图正中。站位点默认借用这个点，可以另标。大树标根部，翻跟头的人可以绕腰转。原地跳时，画中的鞋往上走，脚下那块地没动。可以把坐标留在地上，只抬高画，或明确给出这一次排序用的地面 y。转动或换帧时也要能保持站位。
4. **跨层移动。** 如果「移到〔界面〕层」也能像[今天切到屏幕](../../src/vm.ts#L680-L688)一样保持眼前位置，吃到的金币就能飞进计分栏。「我跟着〔场景／屏幕〕」可考虑并入换层。[摄像机跟随角色](../../src/vm.ts#L1575-L1581)仍要单独表达。第 18 刀再谈视差。镜头只是把整幅画歪一下时保留遮挡，真要绕人物换观察方向时要按新视角下的地面远近排。

**最值得接着试的一块。** 人在树后，执行「移到最前」怎么办？Codex 暂倾向手动顺序在自动层内只管同高，强行出现在树前就换到前景层。这样普通积木在不同高度时可能看不出效果。另一种是立即脱离自动排序，还要说清何时归队。两种都未定，未排施工。
