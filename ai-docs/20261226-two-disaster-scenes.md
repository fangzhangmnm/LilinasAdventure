# 两个灾难现场的对照表

> Claude Fable 5.2 · Claude Code · 2026-12-26 晚（美东），家族根的设计会话。[引擎单](workorders/engine.md)第 1 刀的交付物。
>
> as-of v0.2.13（`fb2ff79`）/ 2026-12-26

两个「灾难现场」是仓主的叫法：仓主亲手搭的「莉莉娜的跳台」，和 Coltroc 的 [Scratch cat's adventure](https://scratch.mit.edu/projects/333315197/) 原作（下面叫猫猫）。下面每一行是作者为了让游戏跑起来亲手造的一样东西：它是什么、专业上叫什么、人类哪一家已经有。

- 两件作品里有什么，读的是[讨论单](workorders/play.md)第 22、23、25 刀的记录，这一轮没有重新打开两份原件。
- 先例只查了「有没有、官方怎么说」，各查一处原文，出处在最后一节，没有读它们的实现。标了「没查」的是凭印象，用之前要查。
- 第四、五节是 Claude Fable 5.2 的读法和建议，由仓主定（引擎单第 2 刀）。

## 一、场景和归属

| 作者亲手造的 | 专业上叫什么 | 人类哪一家已经有 |
| --- | --- | --- |
| **跳台**：锤子用两次「广播并等待」管开局、结算、回标题。**猫猫**：`LoadMinigame`、`ExitMinigame`、`Start.PlayerMovement`、`Stop.PlayerMovement`，全作 32 个普通广播，没有一个「广播并等待」。 | 场景（scene）；游戏状态机（game state machine）。进小游戏再原样回来，是状态的栈（pushdown automaton）。 | GameMaker 的 room；Phaser 的 Scene；Godot 的场景。Scratch 自己只有「当背景换成…」和「换成…背景并等待」，换的是画，脚本和克隆体不跟着换。 |
| **跳台**：一局结束时平台本体还卡在一次「等待」里，锤子等它，回不了标题。回标题要发清场消息，平台分身各自「删除此克隆体」。**猫猫**：退出小游戏时，一顶帽子下面只有「删除此克隆体」。 | 生命周期和归属（lifetime、ownership）。脚本跟着它的所有者一起结束，叫 structured concurrency。 | GameMaker：常驻的实例才带到下一个 room，Room End 事件给离场的收尾。Phaser：停一个 Scene 会清掉它的显示列表和计时器。Unity：物体失活或者销毁，它的协程就停。Kotlin：协程开在一个 scope 里。DOTween 的 `SetLink`：物体销毁时补间自动停。 |
| **猫猫**：进小游戏时，`Player` 用「停止该角色的其他脚本」停掉读键；`Visuals` 另看一个开关 `Minigame.On` 决定画不画地图。两套办法各管一半。**跳台**：字符串变量「游戏状态」，平台本体「重复执行直到」它变了。 | 暂停（pause）。停更新和停画是两件事。 | Phaser 分得最清：pause 是不更新、还画，sleep 是不更新也不画。Godot：`get_tree().paused`，每个节点自己选暂停时停不停。GameMaker：room 勾了 persistent，离开再回来还是离开时的样子。 |
| **猫猫**：`Sounds`、`Music` 两个角色在绿旗下初始化，进出小游戏时写开关（仓主说的会长）。**跳台**：「停止全部脚本」会截断「输了」的声音，仓主改成等它播完。 | 不随场景结束的那一层：常驻的对象、全局的服务。 | GameMaker：实例勾 persistent，「从一个 room 带到下一个」。Godot：Autoload，「不管现在跑的是哪个场景都在」。Phaser：声音管理器挂在整个游戏上，不在哪个 Scene 里。 |
| **跳台**：「记录」跨局，「最高层」只管这一局，两个都是全局变量，区别只在开局时清不清零。 | 数据的作用域：整个游戏的，和这个场景的。 | Godot 的 Autoload 文档举的例子就是跨场景的分数。Phaser 有整个游戏的 registry 和每个 Scene 的 data（没查用法）。 |
| **猫猫**：四个小游戏里所有的东西都是 `Mingames` 一个角色的分身，靠私有的 `id`、`digit` 区分；每关先造一个返回箭头。 | 场景里有哪些东西。 | 三家的场景都各有自己的一批东西，在编辑器里摆进去（没查）。 |
| **跳台**：状态用字符串，锤子写「游戏中」，莉莉娜写「标题画面」，要来回翻页核对拼法。 | 枚举（enum）。 | 一般的语言都有。Scratch 没有。 |

## 二、碰撞

| 作者亲手造的 | 专业上叫什么 | 人类哪一家已经有 |
| --- | --- | --- |
| **跳台**：「碰到平台」比的是整张画，头发和耳朵也算，所以能蹭着台阶往上爬。**猫猫**：换成 `hitbox` 造型来判会误判，真正决定能不能走的是五张平行的列表（x、y、类型、宽、高，325 行）上的坐标比较。 | 碰撞形状和画分开：collision mask、hitbox、包围盒（AABB）。 | GameMaker：每个 sprite 有一个 collision mask。Godot：CollisionShape2D。Phaser Arcade：body（没查它怎么设大小）。 |
| **猫猫**：`PlayerMove` 先试着走，撞了就撤回这次位移。 | 位置查询：问「挪到那里会不会碰到」。 | GameMaker 的 `place_meeting(x, y, obj)`，手册的说法是等于让引擎把实例挪到新位置查一下碰撞。 |
| **跳台**：想要从下面穿得过、从上面落得住的台阶。 | 单向平台（one-way platform）。 | Godot：CollisionShape2D 的 `one_way_collision`。Phaser Arcade：body 的 `checkCollision` 按方向开关。 |
| **跳台**：莉莉娜落地时广播「落地」，所有平台都收到，各自再查碰到的是不是自己。**猫猫**：舞台把鼠标按下广播成 `click`，各分身再查指针碰没碰到自己。 | 知道碰到的是哪一个：碰撞里的对方；对象的引用。 | GameMaker：碰撞事件里的 `other` 就是撞上的那一个实例。Snap! 能对一个指定的角色说话（没查）。 |
| **猫猫**：类型 4 的格子是入口。退出时把玩家往下挪 40，多半是为了离开入口的触发区（Codex 的推断）。 | 触发区（trigger、sensor）；进入和离开。 | 各家都有进入、离开的事件（没查）。仓主在跳台里说过未必需要这种事件，更喜欢随时查重叠、自己决定怎么弹开。 |

## 三、镜头和画面

| 作者亲手造的 | 专业上叫什么 | 人类哪一家已经有 |
| --- | --- | --- |
| **跳台**：镜头的夹取写在莉莉娜的主循环里，锤子回标题时也去挪镜头，两处在动同一个镜头。**猫猫**：`Player` 记世界位置，每拍减去镜头位置得到画面位置，一屏 480 × 360，按屏号换镜头。 | 镜头（camera）；世界坐标和屏幕坐标。 | Phaser：镜头是每个 Scene 自己的一套。GameMaker：room 的 view（没查）。莉莉娜已经有摄像机，缺的是它归谁。 |
| **跳台**：锤子当开局的按钮，却住在世界坐标里，玩几局坐标到几千上万，画外的东西拖不回来。 | 界面层（HUD、GUI layer），不跟着镜头走。 | GameMaker：Draw GUI 事件，画的东西不受镜头的缩放和旋转影响。Godot：CanvasLayer，文档举的例子就是血条。Phaser：再开一个并行的 Scene 放界面。 |
| **猫猫**：`Player` 藏着，由 `Visuals` 把猫和看得见的东西按 y 插进一张临时的表，再一个一个换造型、盖图章。 | 按 y 排前后（y-sort）。 | Godot：CanvasItem 的 `y_sort_enabled`。 |
| **猫猫**：地图上 325 件东西的位置和大小写在列表里。 | 关卡数据；在编辑器里摆出来的实例；格子地图（tilemap）。 | GameMaker 的 room 编辑器、Godot 的 TileMap（都没查）。 |
| **猫猫**：进小游戏的十步遮罩过渡。 | 转场（transition）。 | 没查。 |

## 四、从表里看得出的（Claude Fable 5.2 的读法）

- 第一节的七行说的是同一件事：没有「场景」这个可以拥有东西的单位。跳台小，绕得过去；猫猫的作者把它整个手工造了一遍。
- 第二节里，仓主在跳台上撞到的三样（头发蹭台阶、单向的台阶、碰到的是哪一个），猫猫的作者也都没有用 Scratch 的「碰到」，自己拿列表做。
- 第三节里缺的两样（界面层、按 y 排前后），在别家各是一个属性或者一个事件那么大。
- 猫猫的作者用到、莉莉娜现在没有的 Scratch 标准功能有两样：自制积木（已经在[自制积木](workorders/custom-blocks.md)第 1、2 刀）和列表。列表在猫猫里是拿来装碰撞和地图数据的；碰撞由引擎接住以后，列表就不急。

## 五、两处各照哪一家（建议，由仓主定）

### 场景和归属

> 2026-12-26 夜（Claude Fable 5.2 · Claude Code 记）。仓主：「其实我更倾向于多场景并行」。下面照 GameMaker 的 room、一次一个场景的建议不再作数，接着谈在[场景单](workorders/scene.md)。

**建议照 GameMaker 的 room。** 一次只有一个场景在跑。换场景时，这个场景里不常驻的实例连同它们的脚本一起结束。实例可以勾「常驻」，带到下一个场景。场景可以勾「常驻」，回来时还是离开时的样子。实例有「场景开始」「场景结束」两个事件。

- 两件作品都装得下。
  - 跳台：标题一个场景，一局一个场景。这一局结束就是换场景，平台和它没等完的脚本跟着没有，锤子不用等。
  - 猫猫：大地图一个常驻的场景，四个小游戏各一个。进去时地图停下、不读键，出来时地图还是原样。`Sounds` 那个会长是一个常驻的实例。
- 它和 Scratch 一样是平铺的：对象对角色，实例对克隆体，事件对帽子，没有树。作者要多记的只有「场景」和两个「常驻」的勾。
- 积木的样子可以借 Scratch 自己的背景积木（「换成…」「当…换成…」「换成…并等待」），Scratch 的作者认得；规矩照 GameMaker。
- 代价：GameMaker 不开源，只有手册可以对，对不到源码。

**备选是 Phaser 的 Scene。** MIT，源码读得到。比 room 多两样：几个场景可以并行（一个放游戏，一个放界面），暂停和睡分开。概念多，两件作品都用不上并行。

Godot 的场景是一棵树，离 Scratch 的平铺最远，不建议照它。它的三个开关（单向碰撞、按 y 排前后、界面层）可以单独借。

### 碰撞

**建议两样一起：碰撞形状和画分开，加上位置查询；不要会自动把人推开的物理引擎。**

- 碰撞形状照 GameMaker 的 collision mask：每个造型带一个形状，缺省就是现在的画，不去动它的作品和以前一样。给莉莉娜画一个只有身体和脚的形状，头发就蹭不上台阶。
- 位置查询照 `place_meeting`：「如果挪到那里，会不会碰到…」。单向的台阶常见的写法是「现在没碰到，往下挪一拍会碰到，才算落地」（凭印象，没查）。
- 不要物理引擎，依据是仓主在跳台里说的：喜欢随时查重叠、自己决定怎么弹开，未必要进入、离开事件或者引擎自动推开（讨论单第 22 刀第六步）。Box2D 的取舍仓主留在讨论单第 5 刀。
- 「碰到的是哪一个」要有对象的引用。引用的对象没了以后怎么办是语言那一层的题（讨论单第 20 刀、第 22 刀第六步），这里先不定。
- 原版逐像素的「碰到」留不留，仓主留在讨论单第 5 刀，这里不动。

### 要仓主定的

1. 场景照 GameMaker 的 room，还是照 Phaser 的 Scene，还是都不照。
2. 碰撞照「形状和画分开，加位置查询，不要物理引擎」，还是别的。

## 出处（2026-12-26 读的）

- GameMaker 手册（`manual.gamemaker.io/monthly/en/`）：`place_meeting`；实例的 `persistent`；Room Properties 里的 Persistent；Other Events 里的 Room Start、Room End、Game Start；Draw Events 里的 Draw GUI；Sprites 里的 Collision Mask；Instance Keywords 里的 `other`。
- Phaser 源码（`phaserjs/phaser` 的 `master`，MIT）：`src/scene/ScenePlugin.js` 里 `start`、`launch`、`pause`、`sleep`、`stop` 的说明；`src/scene/InjectionMap.js`；`src/physics/arcade/Body.js` 的 `checkCollision`。
- Godot 文档（`godotengine/godot-docs` 的 `master`）：`tutorials/scripting/pausing_games.rst`；`tutorials/scripting/singletons_autoload.rst`；`classes/class_collisionshape2d.rst`；`classes/class_canvasitem.rst`；`classes/class_canvaslayer.rst`。
- scratch-vm（`develop`）：`src/blocks/scratch3_event.js` 的 `event_whenbackdropswitchesto`；`src/blocks/scratch3_looks.js` 的 `looks_switchbackdroptoandwait`。
- Robert Nystrom，《Game Programming Patterns》的 State 一章，Pushdown Automata 一节。
- Kotlin 文档 Coroutines basics 里的 structured concurrency；Unity 手册 Coroutines 一页（协程什么时候停）；DOTween 文档的 `SetLink`。
