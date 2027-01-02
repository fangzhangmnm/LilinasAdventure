# 一个动作经过哪些文件

> GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）。摆放、试玩、找回、秒表、停脚本和镜头边界按[编辑器 45、46](workorders/ux.md#第-45-刀)与[舞台 4、5、15](workorders/stage-blocks.md#第-4-刀)更新。作品格式 1.99.0。

> Claude Code · 2026-12-25 · as-of v0.2.59；变量板那几行和那一节 as-of v0.2.74（2026-12-29）；总图、两边怎么说话、运行时那几节 as-of v0.2.129（2026-12-30）

```
页面这一侧                                                           游戏那一侧（Web Worker，game-thread.ts → game-host.ts）
手指 / 鼠标 / 键盘
  ├─ 积木区 → editor.ts（Blockly）─ 积木变了 ─→ app.ts ─→ project ─→ order.scripts ──→ vm.setScripts
  │                               └ 双击积木 ─→ order.toggleStack / runLoose、report ─→ vm.toggleStack、runLoose、preview
  ├─ 舞台   → runtime.ts：在画布的哪一点、哪个钮、第几根手指 ───→ input.touch ──→ stage.ts ─ 试玩：鼠标在哪、按没按、点到谁 → vm
  │                                                                               └ 摆放：拖角色 → vm 的位置；点角色 → 说 picked；拖空地、两指 → 直接平移作品的摄像机
  ├─ 按键   → runtime.ts（键盘、屏幕按键）─→ input.keyDown / keyUp ──→ vm（Tab、Esc 是编辑器的，在 app.ts）
  ├─ 手柄   → runtime.ts 每帧先问 pad.ts，变了才说 ─→ input.pads ───→ vm.padIs（新按下的启动帽子）
  └─ 角色的页签 → sprite-page.ts（样子、声音；加角色也在这份文件）、project-page.ts（导演的「作品」）─ pictures.ts、audio.ts → app.ts → project ─→ order.parts、costume、addSprite…

                                                                     frame()：每秒 30 或 60 拍 vm.tick() → 有东西变了才 stage.draw() → tell()
app.ts afterFrame()：场景卡上的旗、箱子里的格子、                 ←── news.frame：每个本体的姿势、每个变量的值、谁在跑、示波器读到的数
  亮起来的积木、变量板、示波器、自动存
audio.ts（Web Audio）、pad.ts rumblePads()                          ←── news.play / tune / hush / rumble
读：文字 → project.ts parseProject → runtime.ts load()（造型、声音解码，有一张图读不出就抛，屏幕上什么都没动）→ order.use（建 vm 和舞台）→ app.ts present()
存：app.ts snapshot() = project（姿势是游戏上一次说的）+ 变量 → project.ts writeProject → storage.ts
```

**两边怎么说话**（v0.2.129，[工单](workorders/ux.md)第 42 刀）：话的单子在 `game-talk.ts`，`Orders` 和 `Inputs` 是页面叫游戏做的，`News` 是游戏说的。`calls.ts` 把一口气叫的几条合成一个消息，那边也一口气听完。没有返回值，要答的（`report`）另说一条。图和画布交过去就不在这边了，别的都是抄一份。
- 每条 `Orders` 前面带一个号（`turn`），游戏听到就回同一个号（`heard`）。号没追上的时候，游戏说的状态是下命令之前的，页面不收，等它再说一次。所以页面改了 `project` 又下了命令，不会被旧的盖回去。换了作品以后，上一份作品说的话都不听。
- 游戏画过一帧就把本体的姿势和变量的值全说一遍，随角色数和变量数涨，和积木、克隆体的多少无关。
- 只在两种时候慢下来：页面卡住时，声音、手柄、按键和录像跟着晚（它们在页面这边），游戏照走；游戏一帧算太久时，舞台和变量板跟着晚，编辑器照常能用。
- 下文写 `vm.某某()` 而由编辑器发起的，都是经 `runtime.order` 里同名的一条过去。

**运行时**：`runtime.ts` 是页面这一侧，编辑器和导出的播放器都用它，两边玩起来一样。它不知道编辑器、卡片、录像、存档和窗。编辑器多要的从钩子上接：每一帧之后、一帧太久时问人、人在别的窗里时不收按键、舞台上拖角色和平移缩放。线程的程序由 `scripts/build.sh` 先打成一段文字放进 `build/game.txt`，再包进页面的程序里，所以导出的单个文件断网也能开。

v0.3.7 起中间的 `game.txt` 用 UTF-8。最外层的编辑器和播放器打包时转义一次中文，避免把线程里的反斜线又转义一次。GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东。

**变量的实际位置**（[变量第 7 刀](workorders/names.md#第-7-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东）。接线保存的是声明 id。每次使用时，[VariableCells.at](../src/variable-cells.ts) 按声明和当前调用的实例找到一格。私有格的值在实例的 `own`，全局格和同一原型共用的常量在声明的 `value`。改名不换格。克隆时只复制私有值。舞台读数和存档看本体，点选克隆后改它的私有格，克隆消失就不写。常量仍限作者在板上改。

脚本赋值、增加、改列表和训练都把找到的格子交给写入操作。显示和隐藏改的是声明。跨角色调用以当前执行者为准。移交算式的实验用 `Vm.captureCell` 递只读入口，同一格再取一次拿到同一个入口。它借用现有的实例寿命，原格失效后读到 `undefined`。已经取样的数仍可重放。这个入口只在运行时用。

**让〔甲〕抄〔选中〕**（[插排第 8 刀](workorders/ports.md#第-8-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东）。在「变量」里取「让 … 抄 …」，也能搜「设为」或「赋值」。从板上把甲拖到左槽，选中拖到右槽。点「抄」可换成「增加」。[设值积木](../src/block-defs.ts)仍是 `data_setcell`。[VM](../src/vm.ts) 用 `cell()` 找到左边的格，右边算一次，再用 `write()` 写入。

- 右边放「选中的 x」就记住当时的数。放「选中」就抄到里面的值。若是角色号码，后来读甲的 x 仍去问那一只。「我」也给出当前实例的号码。抄动作会记住定义和接收者，调用时才执行。要跟着改选，每次都读「选中」。
- 名单抄给另一格以后各自增删。两段脚本都要改同一张表，就导入同一个全局变量。实参、生成时填的值和[自制积木返回值](workorders/ports.md#第-3-刀)都按抄值理解。
- 打开[七号与八号](../experiments/copy-values/seven.json)，点绿旗，再点舞台上的莉莉娜。甲的 x 从 12 变 13，乙仍是 10。点绿旗可再来一次。

**谁是正本**：打开着的时候，位置、方向、大小、造型、显示、音量、变量的值、摄像机归 `vm.ts`，页面上 `project` 里的是它上一次说的那一份；脚本、名字、造型图、声音、帧率归 `project`。克隆体只活在 `vm.ts` 里，不存。只在存的时候合到一起。Blockly 的工作区只是把当前角色的脚本画出来。

| 动作 | 走哪条 |
| --- | --- |
| 拖、改、删积木，撤销 | Blockly 事件 → `editor.report()`（拖着的时候等放手）→ 整份脚本换进 `project` 和 vm → 半秒后自动存（开发版 `/dev/` 和正式版各存各的格子，`storage.ts` 的 `slot()`）|
| 打字找积木 | Tab、按着 Shift 点空地、空地上的右键菜单（手指是长按） → `block-finder.ts`：现读积木栏里的每一块（文字、槽、菜单里的每一项），`block-match.ts` 排先后（字面对得上的在前，拼音在后；拼音 = `pinyin.ts` 加一张「字 → 读音」的表，全拼、首字母、最后一个字没打完都行，多音字几个读音都认）→ 选中的那块由 Blockly 的 `Dragger` 从积木栏复制一份，挂在鼠标上，再按一下放下；从列表里直接拖出来也行。右键或 Esc 扔掉。挂着的时候 `ws.isDragging()` 算在拖。没有鼠标就放在小窗的位置。积木栏里有的就搜得到，英文名和别名写在 `block-defs.ts` 的 `src/words/` 里的 `also`，逗号隔开 |
| 换成同组的另一块 | 点块上的字（`swap-field.ts SwapField`，不存盘；一块里本来就有函数菜单的，用那个菜单）→ `swapTo()`：`swap-groups.ts carryOver()` 按含义对槽 → 没处去的积木 `setAside()` 放旁边 → 存下来、拆掉、用同一个 id 造新的一块 → 接回外面和后面，接不上的放旁边。整个算一步撤销。在积木栏里点，只换那一组露哪一块（`palette.ts front()`） |
| 填一个张量 | 点空格子打字 → `table-blocks.ts` 当场造一块数字接进那一格，Tab 走到下一格。粘贴制表符隔开的文字、从已有的数上往外铺，都走同一个铺开：从那一格起往右往下填，已有的表达式放到旁边，一步撤销，一次最多 256 个数。拖格子里的积木 = 移动；要复制，用 ⧉ 或者按着 Alt 拖（`table-copy.ts`），手里挂着副本可以连着放。右键改尺寸、「全填…」、折起。只有看得见的和填了东西的格子有槽，所以随看得见的格数和另填的格数涨，不随表的大小涨 |
| 翻一张大表、切成像素、换行列 | 选中以后旁边的选项（`table-blocks.ts tableOptions()`）或者结果窗（`value-panel.ts`）→ `tensor-view.ts` 算出新的 `View`：哪条轴当行、当列、翻页，加一个完整下标。点范围开 `view-bar.ts` 的小窗，每条轴一行 → 积木只补看得见的槽。结果窗停在哪另记一个 `Frame`，拖动、滚轮、按小图只改它，选中的格子不变，用 `partIn()` 只读窗口里的。像素的颜色归 `tensor-colours.ts`，结果窗第一次切像素要扫一遍整张求最大模长。`View` 不进作品、不进撤销 |
| 改像素的色标 | 结果窗或张量积木上的 `scale-bar.ts` → 一份 `Scale`（几个数量级、锁定的上限）→ `tensor-colours.ts colourOf()` 重上一遍看得见的点。结果窗的那份留给下一个结果。积木默认各有一份，框选几张右键共用时指向同一份，其中一张的数变了，别的也重画。不进作品、不进撤销 |
| 全填、按下标算、每格各抽，取一格、换一格 | `made-tables.ts` 管积木上的轴和下标（加一条、去一条在选中以后的旁边，照文字写的时候是积木上的 ＋、−，一步撤销，拿掉的槽里的积木放旁边）→ `vm.ts` 先算尺寸，再算格子：全填一次，按下标算和 randn、rand 随格数涨。取一格只读一个数。换一格抄一整张，随表的大小涨 |
| 看一组数算出来是多少 | 双击张量、乘法或变量，或者点变量板上带轴的值 → `app.ts` 看到值带轴 → `value-panel.ts showValue()` 开面板，里面的数由 `value-sheet.ts` 画：放得下就整张排出来，放不下就开一扇窗口拖着看。看值、找回写它的积木（`editor.ts written()`、`showWritten()`）、取一份值变成新的张量。脚本改了，`lookAgain()` 重对一遍，值不重算，只标出这块积木后来改过。随窗口里看得见的格子数涨，「取一份值」随整张涨 |
| 炸开一块科学积木 | 右键（手指长按）→ `explode.ts open()`：存下来 → `definitions.ts explode()` 把 `DEFINITIONS` 里那一条式子读成积木，槽里的东西挪到公式的 `WHERE_`，本来就是名字的直接用那个名字，在公式里又没有新名字时不套公式 → 拆掉原来那块，接回原处，一步撤销。只随这一块里的积木数涨 |
| 移动画布 | 滚轮、手指在空地上拖（Blockly 自带）；按住鼠标中键拖，压在积木上也一样（`pan.ts`）。手里挂着积木时中键不动作 |
| 复制一块积木 | 右键「复制」、Ctrl+D、Ctrl+C：连下面的一起（`selection.ts`，照 Scratch）。右键和 Ctrl+D 复制的由 `carry.ts` 挂在鼠标上，再按一下放下，和打字找到的积木走同一条；手指点的放在旁边。按着 Ctrl 拖 = 只拿走这一块，Blockly 自带 |
| 一次动好几块 | `selection.ts`：按着 Shift 点 = 加一块或去掉一块，鼠标左键或者笔在空地上拖 = 拉框，重新选；手指、笔长按亮着的 = 出菜单，管所有亮着的；按着 Shift 从哪里开始拖都是拉框，加到已经选的上面；点页面上别的地方就放开。亮着的连同嵌在里面的一起动，下面没亮的留下、接回去。拖 = `carry.ts` 给每一叠一个 `Dragger`；Delete、Ctrl+C / X / V / A 也认亮着的。撤销一步。拖到一半按 Esc，先放回去，再把拆开的那一步撤掉。只动工作区，之后照「拖、改、删积木」那一行 |
| 积木拖到别的角色的卡上 | `sprite-places.ts`：箱子里每个别的角色的卡、开着箱子的那张场景卡、导演的卡，都是 Blockly 的一个拖放目标 → `app.ts give()`：换新 id，只归本角色的变量换成那边同名的那个（没有就新建，从 0 开始）→ 加进那边的脚本。拖的那一份回原位；刚从积木栏拿的和刚复制的没有原位，就没了。这一步不在编辑器的撤销里 |
| ☰ 主菜单 | `app.ts MENU_ROWS`，界面库的 `openPopupMenu`：新建、打开、存成文件、导出、作品设置、设置、关于。手里正拖着积木时点了不做。「作品设置」= 换到导演、翻到她的「作品」页 |
| 设置 | `settings-sheet.ts`：语言、舞台放哪边（`app.ts setLook()` → `placeStage()` 换一个类，版面在 `styles.css`），还有一个钮通到安全和隐私。跟设备走，记进 `View` 那一格 |
| 舞台的「视图」小窗 | `view-window.ts createStageWindow()` 提供碰撞框、显示变量、显示广播。后两样经 `runtime.show()` 告诉舞台，录制也照它。作品里的 `shown` 和 `messagesShown` 保持原值。 |
| 积木区的「视图」小窗 | `createScriptsWindow()`：积木样子、缩进、供应商图标 → `setLook()` → 整份 `View`（`view.ts`）存进 `localStorage` 一格、交给 `editor.ts setView()`。不在「代码」页时灰着 |
| 翻页签：代码、样子、声音 | `app.ts turnPage()` → `editor-state.ts setPage()` → `showPage()`：盖住积木区的一页，由 `sprite-page.ts spritePage()` 现做。换角色时留在同一页；导演的第二页叫「作品」。不在「代码」页时，撤销、重做和积木的键盘快捷键都不收 |
| 「设置」里换语言 | 记进 `View.language` → `app.ts reloadWithWords()`：先存作品，再刷新页面；没有自动保存时先问。刷新以后 `strings.ts` 读一次 `View.language`（没选过跟浏览器），从 `words/` 挑一张表给出 `T`；`page-text.ts writePage()` 照 `index.html` 上的 `data-text`、`data-title` 填字，`editor.ts` 换 Blockly 自带的那一份字。作品一个字不动：积木存的是类型名 |
| 「视图」窗里换积木或缩进 | `block-look.ts setLook()`：换尺寸，工作区和积木栏的积木全部重画，不进作品、不进撤销 |
| 点积木 | 单击只选中（嵌在里面的也能单独选），500 毫秒内在差不多同一个地方（24 像素内）、同一叠上再点一下才跑：积木区 = 整叠，积木栏 = 那一块，报数的 = 冒出答案。Scratch 是单击就跑，仓主 2026-12-26 改成双击 |
| 换角色 | 点一下任何一张卡（角色、场景、导演），或者在摆放时点、拖舞台上的角色（克隆体算本体；试玩里不换，问的是下面那张表）→ `app.ts openScripts()`：她在的那一场的箱子跟着打开 → `editor.open()`：关掉事件、清空、装入另一份脚本；撤销记录从这里重新开始。导演用另一份积木栏（`DIRECTOR_TOOLBOX`） |
| 摆放与试玩 | 舞台上方就地切换 → `app.ts showStage()` → `editor-state.ts` → `stageChanged()`。打开作品先进摆放，任一绿旗进试玩，红停回摆放。脚本结束、按键帽等候、双击积木都不替作者切换。切回摆放可以边跑边改。 |
| 放大、缩回舞台 | 放大临时进试玩，缩回或按 Esc 恢复此前选择。放大时按红停也会缩回。意图、场景改变或中途取消时，`stage.cancel()` 收回手势，清掉玩家按住的状态。 |
| 平移、缩放 | 摆放时一指拖空白、中键拖或两指平移 → `stage.ts moveEye()` 将触点经 `geometry.fromScreen()` 还原，平移当前场景的摄像机。－和＋以画面中心为准减半或加倍。每次手势结束时 `framed` 交给当前脚本的撤销栈，`moved` 触发自动存。正在跟随时下一帧会跟回去。 |
| 找回角色 | 点角色卡选本体或在摆放时点具体克隆 → 箱子标题栏「找回」→ `app.ts locate()`。标题标明场景、角色和本体或克隆号。「去看它」或双击角色卡移动镜头，角度和缩放保持，目标闪一下。跟屏幕走的只闪。「移回镜头中央」只动角色，屏幕角色回 (0, 0)。`game-host.ts` 按实例号码、原型和场景核对，消失就取消。两项各自可撤销，不启动上场或点击事件。 |
| 画舞台 | `game-host.ts frame()` → `stage.draw()` → `paint()`。摆放和试玩共用场景摄像机，跟屏幕走的角色直接用屏幕坐标。摆放显示当前箱子的角色、细栅格、选中标记和可选碰撞框。试玩显示正在演的场景和画面特效。录制和独立播放器只画试玩画面。 |
| 画特效和强调 | `stage.ts drawSprite()`：造型先过 `looks.ts dressed()`（先 `recolour()` 亮度、色相、饱和度，再 `reshape()` 旋涡和鱼眼、像素化、马赛克；算好的留着，一张造型最多留 24 份，第一次算碰造型的每个像素），再过 `crisp.ts` 放大，虚像是画的时候的透明度。强调 = `vm.emphasisOf()` 说做到几成 → `emphasisAt()` 给偏多少、多大、多白；场景自己的强调套在它里面每个角色外面。谁先画按 `vm.inOrder()`，跟着屏幕的在后面、也就是在上面；从哪里看按 `vm.cameraFor()`，跟着屏幕的不过摄像机。先到屏幕中心（`lookAtScreen()`，强调套在这里），再过摄像机的缩放和角度（`enterCamera()`）；场景和屏幕之间的换算都在 `geometry.ts` 的 `toScreen()`、`fromScreen()`、`seenBy()`。画面特效：同一场的角色挨着的一串先画在另一张画布上（`drawFilmed()`），整张过 `screen-effects.ts`，再贴回来，随屏幕的像素数涨；没有画面特效时不走这条。没有脚本在跑时靠 `vm.moving` 让 `frame()` 接着画 |
| 说话 | `vm.ts speak()`：六块说和想都走这里，按角色的 `speech.way` 记成 `bubble`，或者加进这个场景的那一页 → `stage.ts drawSpeech()` → `speech.ts`：泡泡跟着角色，对话框和整页画在这个场景的屏幕上 → 点舞台先问 `answers`（等人点的对话框和整页，点哪都算）→ `vm.clickBubble()` |
| 询问玩家 | `vm.ts askPlayer()`：排进 `questions`，轮到了才说出来 → `stage.ts drawSpeech()` 照 `speech.way` 画进泡泡、对话框或整页，隐藏的角色没有泡泡就用对话框 → `Stage.field()` 是输入框在舞台上的位置和矩阵，变了才经 `News.field` 告诉页面 → `ask-box.ts` 把真的输入框盖在上面 → 打一个字 `Inputs.drafted`，画布上同一处也写出来，录像里才有 → 回车或点勾 `Inputs.replied` → `vm.reply()` → `give()` 从下沿交出去 |
| 让玩家选 | `vm.ts choose()` 在排队前算好各项，`CallValues.temporary()` 留住原值，显示用当时的文字。排队和画在哪同上 → `speech.ts rowsOf() drawRows()` 画在画布上，项太多就缩字 → `stage.ts` 记下各项的框 `picks`，按下先问它，中了这一按就不再给游戏 → `vm.reply(第几项)` → `give()` 先让输出拿住选中的那一项，放掉全部暂存，再跑那一支。没有网页元素 |
| 现在能做什么 | `editor-state.ts can()`：一张表，按编辑器的状态（摆放、试玩、放大试玩）回答作品收不收鼠标、拖角色、点角色换脚本、平移缩放、Tab 搜积木、积木的键盘快捷键、Esc 缩回舞台各能不能做。`app.ts`（键盘，和经 `runtime.show()` 交给 `stage.ts` 的那几条）、`selection.ts` 都问它；`src/` 里别的文件不读写它生成的类，`test/editor-state.test.mjs` 守着。作品有没有脚本在跑不在这份状态里，那是 `vm.running` |
| 录舞台（红点） | `app.ts film()` → `audio.ts listenIn()` 把放出来的声音接一路，闪着等 → `aim()` 告诉游戏要多大的画（短边 720，长边最多 1280，照作品的舞台比例，`filmSize()`）→ 有积木跑起来的第一拍，或者按了绿旗起，`game-host.ts shoot()` 每一拍用 `stage.drawOn()` 照舞台重画一张送过来 → 第一张到了就 `roll()`，`record.ts` 开录；路上最多 4 张，再多的不画 → 再按一下、按「停止」，或者页面被切走 → 小窗写几秒、多大 → `storage.ts saveFile()`。视频只在内存里，不进 `project`。GIF：录的时候每秒另送 30 张长边 480 的（`gifSize()`），`takePicture()` 交给 `reel.ts` 存和上一帧的差 → 小窗打开就由 `gif.ts toGif()` 做出来（随录的长短涨） |
| 从首帧计时 | 从「协程和消息」取「秒表」。在场景的「当我上场时」下面接每帧重复，把秒表读数写到共享变量，别的角色读这一个变量。清零口留空或接真假，真时保持 0。每个实例的每一块各有记忆，同帧第一次读取生效。红停重开清记忆。双击试算用 `vm.preview()` 的临时记忆。 |
| 停脚本 | 「协程和消息」里的封底命令 → `vm.stopFor()`。按实际执行者停自己，含当前脚本。场景、导演还可选「我和全部孩子」。命中主人结束整条，命中被点名的角色从那层退出。不会删克隆或统一停声音，后续事件仍能启动。 |
| 绿旗 | `vm.greenFlag()` = 从头开始：全停，所有场景下场，排在最前面的那一场算在场，再启动在戏里的每个「当我上场时」（`event_onstage`）和老作品里的「当场景开始时」（`event_flag`），导演的先。带一个场景的 id = `playOnly()`：这一场上场，别的在场的场景都下场，导演不动，和积木「现在演的换成 X」走同一条 |
| 改模板 | 点积木上的白底 → `source-sheet.ts`（每打一个字就读一遍，读不懂不能按「好」）→ `source-field.ts change()`：要没了的槽里的积木先放到旁边，再换文字 → `reshape()` 照文字长出槽 |
| 变量拖到模板的字上，从字里拖出来 | `source-drop.ts` 接在 Blockly 的拖动上：手下面是模板的白底，就不找槽，画一条竖线（字和字之间）或者描红框（已有的空，同名的一起）→ 放手 → `source-field.ts insert()`：插一个同名的空或填那个空，变量接进它的槽。从字里的框开始拖 → `TextDrag.getTargetBlock()` 把槽里那块交给手，积木不动；放到同一段字的别处 = 那个空搬过去。都是一步撤销。变量、自制积木的参数、求和的字母才这样，别的积木照旧进右边的槽 |
| 做、改自制积木 | 积木栏「制作新的积木」，或者长按（右键）定义、调用选「编辑这块积木」→ `procedure-sheet.ts` → `procedure-blocks.ts make()` / `change()`：要没了的槽里的积木先放到旁边，再换定义写的内容 → 调用照定义重画，参数片换名字 |
| 声明输入和输出 | 在制作或编辑页给参数选类型。「＋ 输出」加一项，填名字、选类型，拖把手排顺序。自制积木栏把「返回」拖到对应的定义里，按名字填每一项。从调用块下沿拖出所需的读数或条件。每项能拖多次，同名口看圆点分来源。改名、调序时线跟着原字段走。拆开有输出或带返回的定义会丢掉返回的去向，`procedure-swap.ts` 暂不提供这项互转 |
| 按号码点名 | 在接收方的「自制积木」里点「新建点名」，写「设置高度」，加参数「高度」并选「数」。帽子下接自己的脚本，也可以接本地自制积木，把帽子上的参数拖到调用槽。换一个角色可直接从栏里拖这顶帽子，各搭各的做法。右键或长按接收帽选「编辑这项点名」，改名、改参数及撤销会同步到其他角色 |
| 点名取回答 | 给「推进一帧」的接收帽加一个真假输出「是否退出本表」。在接收方从自制积木栏拖「返回」，填好条件。回调用方，从「让…推进一帧」下沿把答案拖到下面的「如果」里。一次可答多项，见[点名取回答](../experiments/outputs/replies.mjs) |
| 先问再叫 | 在调用方打开「自制积木」，把「能设置高度吗？」拖到「如果」里，把「让…设置高度」放进这个分支。两处都接第二次生成下沿的「这一只」。填高度 24，只升右边那一只。见[双地刺](../experiments/outputs/commands.mjs) |
| 条件点名 | 点普通点名块开头的「让」，选「如果是指定角色」再选角色名，或选「试着让」。目标和参数都留在原处。点块末的「＋」展开「否则」或「没接到」，点「−」收起，里面的积木放到旁边。选「直接点名」恢复普通调用。见[史莱姆和木箱](../experiments/outputs/conditional.mjs) |
| 两个角色各写一份实现 | 在另一个角色的自制积木栏点「沿用其他角色的声明」，选名字，搭这个角色自己的做法。改其中一处的声明，`app.ts` 经 `procedure-links.ts syncDeclarations()` 改其他角色的定义、调用和返回，撤销重做也走这里 |
| 同一段积木换一种写法 | 散着的积木、「做」、自制积木、广播给自己（最后这种只写不读），互相换都走 `procedure-rewrite.ts` 的 `Segment`（名字和局部变量、初始值、里面的积木）：`fromBlocks` / `fromDo` / `fromCall` 读，`toBlocks` / `toDo` / `toProcedure` / `toMessage` 写。放回工作区、说出哪里不一样，在 `procedure-swap.ts`。加一种写法 = 加一个读、一个写 |
| 包成「做」、改「做」的名字和局部变量 | 菜单「包成「做」」、Ctrl+J → `makeDo()`：问名字和局部变量（`askDo()`，可以都空着）→ 原处换上。菜单「改名字和局部变量」→ `procedure-blocks.ts changeDo()`，和改自制积木一样：要没了的槽里的积木先放到旁边 |
| 几块积木变成一块自制积木 | 选中的一叠，或者没选中时这一块和下面的（和复制一样）：菜单「变成一块自制积木」、Ctrl+G → `procedure-swap.ts makeProcedure()`：存成数据，`draftOf()` 找出要跟着带进去的参数（原来就在一块定义里的、外面计数循环的 i，在自制积木里变成参数）→ `procedure-sheet.ts` 起名字 → `toProcedure()` 出定义和调用 → 调用放在原处，定义放在脚本右边有空的地方。一步撤销。选中的包括帽子时帽子留下。选中的以退出收尾时，原处放的是「跳转到…」 |
| 几块积木变成广播给自己 | 选法和上一行一样：菜单「变成广播给自己」→ `procedure-swap.ts makeMessage()`：问消息的名字 → `toMessage()` 出「当接收到」和「广播…给自己」→ 和上一行同一个 `put()` 放回去。跑起来不一样的（后面的不等了、循环里会重来、退出、自制积木的参数、消息本来就有人用）弹一条说出来。没有逆操作，靠撤销 |
| 给帽子起别名 | 帽子的菜单「起个别名」/「改别名」→ `hat-alias.ts`：问一行字 → 写在帽子原来的字上面，存在 `extraState.alias`。空着 = 拿掉。只给人看，解释器不读 |
| 拆开一块自制积木 | 调用或定义的菜单「拆开这块自制积木」、Ctrl+Alt+G → `inlineProcedure()`：数定义外面有几处在用；多于一处就问「只拆这一处」还是全拆；只有一处直接拆 → `fromCall()`，再 `toBlocks()`：参数换成调用里填的 → 放回原处。全拆完删定义，只拆一处留着。一步撤销。跑起来会和原来不一样的地方（退出、参数里会变的值）弹一条说出来。拆的是「跳转到…」时，后面还有东西就补一块「退出」 |
| 删自制积木的定义 | 删得掉就删。定义外面还有调用在用：撤销这一步，说一声（照 Scratch）。从哪条路删的都一样，`keepIfCalled()` 看的是删除事件 |
| 新建、改名、删变量 | 全局的在全局变量导入板上按「＋」（新建并导入），只归一个角色的在变量板上按「＋」，都走 `boards.name(哪一种)`，只问名字→ Blockly 的变量表 → `app.ts variables()`；全局变量有任何角色导入着就不让删（零接线也算），说出是谁；编辑器撤销那一步。编辑器的变量表里仍有全部全局变量，导没导入另看导入板。改名、删除的入口是板上的名字和变量名小积木块的右键菜单，两处都叫 Blockly 自己的 `Variables.renameVariable` / `deleteVariable` |
| 从定义的名字上拖出动作 | `procedure-blocks.ts NamesDrag`：按下的地方在第一段字上 → 新放一块 `procedures_action`，接着拖的是它（`ActionDrag`），定义不动。手下面是接值的槽，就照平常接进去；靠近命令串，就用一块藏着的调用预览，放手时换成 `procedures_call`。放在空地上的动作再拖到命令串上也一样。都是一步撤销 |
| 从板上拖名字 | `board-blocks.ts BoardDrag.getTargetBlock()`：按下的地方在名字上 → `drag-piece.ts pieceOver()` 在名字上新放一块 `data_get`，接着拖的是它，板子不动。和自制积木定义上的参数片同一套 |
| 点板上的值 | `ValueBox.showEditor_()` → `app.ts boards.edit()`：问一个数 → `vm.setValueIn(看的那一只, 变量, 打的字)`，照 `data_setcell` 读字的规矩。看的那一只这时已经不在了就不写，说一声 |
| 说好一个变量装什么 | 板上点名字 → 「装什么」→ `board-blocks.ts pickHolds()` → `app.ts boards.setHolds()` 记进变量的 `holds`，现在的值不动，不进撤销。脚本往里装时 `vm.ts into()` 问 `holds.ts belongs()`，不合就提醒一句，照样装 |
| 变量名小积木块丢在板上 | 拖着时 `held()` 看手里那块的中间落在哪块板上，亮边（`aim()`）→ 松手 `dropOn()` 在同一个撤销步里：别的板去掉它，这块板按松手的高度放进那一行，小积木块删掉 |
| 板上的值跟着变 | `app.ts afterFrame()` 里画过新的一帧 → `editor.paintBoards()` → `board-blocks.ts paintBoards()`：每块板问 `boards.all()`（这只角色看得见的变量，分 `own`、`constant`、`shared` 三种，值是看的那一只的）和 `boards.whose()`，字不一样才改。手里有积木时不改。碰的东西随板子的块数和板上的行数涨 |
| 缩放积木区 | 两指捏合、张开或点缩放钮 → Blockly 改脚本比例。商城取编辑器初始比例，`palette.ts Palette.reflow()` 跳过缩放引起的重排。换内容、在商城里编辑、拖宽窄或换同组积木仍重排。 |
| 拖积木栏的右边沿 | `palette.ts letPaletteWiden()` → 改宽度，`Palette.reflowInternal_()` 取「最宽的积木、人要的宽、给脚本留的」里最小的 → 松手记进 `View.palette`（这台设备）。拉过了最窄或最宽，边还跟着手再走一点，越拉越沉，松手弹回（`letPaletteWiden()` 的 `pull()` / `spring()`，弹的时候只改宽度，不重排积木）。装不下的横着滚：在空处拖、触控板、Shift 加滚轮，没有滚动条；点分类回到左端。点两下变回平常的宽度。拖的手法在 `drag-edge.ts`，和下一行共用 |
| 滚积木栏 | `palette.ts notePlace()`：在哪个分类、往下多少 → `app.ts` 停下 0.3 秒后记进 `View.shelf`（这台设备，不分角色）。积木栏重新装完 `toPlace()` 放回那里；导演没有那一类时停在原处，不改记着的 |
| 积木栏重新装（换角色、换变量） | `refreshPalette()` 等 0.1 秒 → `Palette.show()`：旧的交给 `keep()` 收着，`loadKept()` 按说法和菜单选项找回原来那块，找不到才新建 → 重排。新建的只随变了的积木涨，重排随整个商城涨 |
| 拖积木区和舞台之间的分界 | `split.ts letSplitMove()` → 改 `#app` 上的一个比例（横屏 `--beside`、竖屏 `--above`），最窄多少在 `styles.css` → 舞台重新量大小，积木区和积木栏跟着变 → 松手记进 `View.beside` / `View.above`（这台设备，横竖各记各的）。点两下回到平常的样子 |
| 积木区占满全屏、退回 | 积木区顶上那条最右边的钮 → `app.ts showWhole()` → `editor-state.ts setScriptsSize()`：`body` 上的类 `scripts`，版面在 `styles.css`。全屏时撤销和重做挪到那一条上。不进作品 |
| 真全屏、退回 | 舞台放大后那条上的「全屏」，或导出的那一份舞台右下角的钮 → `full-screen.ts`：整页 `requestFullscreen()`，浏览器给不了（iPhone、不许全屏的 iframe）就藏起钮。导出的那一份在舞台横着时再请系统锁成横屏，编辑器不锁（按键在舞台下面，横过来舞台更小）。编辑器里缩回舞台时一起退出；系统自己退出只改钮的样子。iPhone 上改说「添加到主屏幕」：编辑器头一次放大时弹一句，导出的那一份写在开始那一层，只在 https 又不在别人的 iframe 里时说。不进作品 |
| 改舞台大小、一秒几帧、一分钟几拍 | 导演的「作品」页 → `project-page.ts projectSettings()`：几种现成的比例，或者自己填宽和高。改一样就立刻生效 → `app.ts setProject()` 写进 `project`，`order.settings` 告诉游戏 → `runtime.ts resize()` 把宽高比写成 `--ratio`，版面照它留位置。角色的位置不动，中间还是 0, 0 |
| 整理积木 | 空地上的右键菜单（手指是长按）→ `tidy.ts tidyScripts()`：量每一叠的外框 → `pack.ts pack()`：左边、顶上差不多齐的算一列、一行，然后各列朝左、各行朝上压紧，左右和上下的先后不变，不重叠 → 一起搬，一步撤销 → 视野移到左上角。随这个角色的叠数涨 |
| 拖变量板的右边沿 | `board-blocks.ts letBoardsWiden()` 比 Blockly 早接手 → `asked` → 松手一个 `mutation` 事件，存进 `extraState.width`。不会比板上的行窄；比标题窄时标题截断 |
| 示波器画线 | `editor.scopeReads()` 列出眼前这只角色的每台示波器要读哪几个插口，经 `runtime.show()` 告诉游戏 → 游戏每走一拍（`vm.onTick`）用 `vm.readSocket()` 读一行，跟着这一帧的状态送过来 → `editor.feedScopes()` → `scope-blocks.ts` 里那一条 `Trace`（`scope.ts`）。画在 `app.ts afterFrame()`：这一帧走过拍才 `paintScopes()`。存点数随屏上的秒数和帧率涨，和作品大小无关。画出来的线不进作品，换一只角色看就从头画 |
| 拖示波器的右下角 | `scope-blocks.ts` 的屏先接手 → 边拖边排 → 松手一个 `mutation` 事件，存进 `extraState.width`、`height`，一步撤销。「高级」折叠走同一种事件 |
| 往示波器里放变量、拿出来 | 六个输入一直都在，`lay()` 只让有东西的和第一个空的看得见。不另记一份，所以撤销只有拖积木那一步 |
| 点示波器边上的数 | `setUpScopes()` 认出按在哪一边 → `goOn()` 换 `SECONDS` 或 `RANGE`、`LOW`、`HIGH` 这几个字段，一步撤销 |
| 绿旗、全部停下时的示波器 | `app.ts` → `editor.playScopes()`：绿旗清空重画，停下就定格。手动画图停下不算定格，点都还在，还能接着点「步进」；看的是克隆体就定格，它已经没了 |
| 手动画图：脚本走到「步进」「清零」 | `vm.ts` 走到 `plot_step` 当场求横槽和各条纵槽，各一次 → 加进这个实例自己的 `Plot`（`plot.ts`），看不看都加 → 一帧走完 `game-host.ts` 的 `Teller` 只挑眼前那一只新添的行，跟着这一帧的状态送过来 → `feedScopes()` 抄进页面那一份 → `paintScopes()`。随这一帧添的行数涨，最后留 7200 行。清零是换一个空的 `Plot`。换一只看、停住以后继续，整份重发一次 |
| 手动画图：人点「步进」「清零」 | `scopes.press`（`app.ts`）→ 命令 `pressPlot` → `vm.pressPlot()` 在眼前那一只身上读面板接着的数，读一次，然后和上一行走同一条路。手动画图的面板不在每拍要读的名单里 |
| 从示波器上拖「步进」「清零」 | `scope-blocks.ts ButtonDrag` 认出按在哪个按钮上 → `pieceOver()` 铸一块 `plot_step` 或 `plot_clear`，带上那台的 `plot` 身份 → 照常拖。动物由 `nameDummies()` 画，来源不在就是「?」。整组复制在 `freshCopy()` 换新身份，单独复制的仍指原来那台 |
| 换「随时间」那类积木的菜单 | 和响应曲线同一套（`curve-blocks.ts`）：同名的槽留着，没有的拿掉，一步撤销。有哪些、各有哪些槽，只写在 `timed.ts` 的 `TIMED` |
| 常量板：新建、改数、改名、删 | 和变量板同一套（`board-blocks.ts`，`forConstants()` 分叉）。新建 = Blockly 变量表里类型为 `constant` 的一项 → `app.ts variables()` 记成 `constant: true`。改数 = `boards.edit()` 只收数，写进 `Variable.value`，各只实例都读这一格。改名、删走 `rename()`、`remove()`：在用就不删，移到第一处 |
| 导入、移除导入全局变量 | 导入板上按「导入」或名字的菜单 → `change()` 改 `extraState.cells`，一个 `mutation` 事件。移除时 `dropImport()` 先数这份脚本里的 `data_get`，有用处就不动，点亮并移到眼前 |
| 指或点导入板上的一格 | `usesOf()` 找这份脚本里所有指着它的 `data_get` → 加 `la-used` 描边。鼠标指着就亮；点右边的「读写 n 处」钉住、屏外的挪到刚好看得见，再点到下一处。随这个角色的积木数涨 |
| 来了用着未导入的全局变量的积木（粘贴、从别处来） | `editor.ts report()` 上报之前查 `missingImports()` → 有就停下上报，`boards.mayImport()` 问 → 导入：`importHere()` 接在粘贴那一个撤销步里；取消：撤销粘贴。拖给别的角色在 `app.ts give()` 里先问，再放 |
| 点舞台上的一只 | `stage.ts` 把点到的那一只（克隆体也是它自己）交给 `app.ts`：不是打开着的角色就先换角色，再 `watch()` 记下看的是它。点角色卡 = 看原型。`afterFrame()` 每帧查看的那只还在不在，不在了退回原型、说一声 |
| 加角色、加造型 | 自带的画，或从文件：`pictures.ts open()` 逐个解码 → `picture-sheet.ts askPictures()` 问像素化、多大、压不压缩 → `untouched()` 原样，或 `squeezed()` 重写到上限以内（随像素数涨）→ 超过上限的说一声，窗不关 → `costumeOf()` → `project` 加一份 → `vm.addSprite`。加的造型马上换上。空角色 = 普通角色加一张透明造型，`vm.ts` 不认识它 |
| SVG 造型 | `image` 里就是源码。从文件来的先过 `svg-file.ts completed()`：缺的补上，太大的缩小，`foreignObject` 去掉，做了什么写在加图片的窗里，宽高在那里改 → `svg.ts readSvg()` 定大小或说出为什么不收，读作品时也问它 → 页面上的图用 `srcOf()` 现拼的地址 → 给游戏的位图由 `bitmapOf()` 重画，每单位 4 个像素，最多 400 万像素，勾了像素化的照原来的格数。碰撞和「造型的图片」仍按 SVG 自己的格数。翻面 = `mirroredSvg()`，源码外面套一层，还是 SVG |
| 张量变成图片 | `vm.ts colouredIn()`：画不成的说一声，结果是 NaN → `table-picture.ts dotsOf()` 当场算出每个像素，随格数涨 → `pictured()` 给它一个 GUID，成了 `values.ts PictureValue`，之后不变 |
| 造型的图片 | `vm.ts` 问 `pictureOf()` → `game-host.ts` 把造型画到画布上读回来，一张造型只读一次，随像素数涨 |
| 图片的像素 | `table-picture.ts pixelsOf()` 变成张量，一张图片的颜色和黑白各只算一次，随像素数涨 |
| 换成图片 | `VmSprite.painted` 记下那张图片 → 有人碰它时 `maskOf()` 算碰撞的格子，有人画它时 `stage.ts sheetOf()` 变成画布，一张图片各只算一次 → 之后和造型走同一条路。换任何造型走 `vm.wear()`，和停止、下场一样把它拿掉。穿着哪张不进文件 |
| 图片在变量里 | 游戏每帧告诉页面变量的值，图片的像素只送一次，之后只送是哪一张（`game-host.ts tell()` 的 `sent`，`runtime.ts` 的 `held`）。存：`pictures.ts imageOf()`，像素化的写 PNG，别的写 WebP，写不了时不透明的写 JPEG、透明的写 PNG；「图片存成」指定过的照指定的写（`PictureValue.as`）。一张只写一次，随像素数涨；从文件里来的照原来的字节写回。开：`readValue()` 只认格式 → `runtime.ts load()` 解码 |
| 存成造型 | 打开角色那一页时 `runtime.painted()` 问游戏那一刻穿着的图片，有就多一行 → 按下存的就是看见的那一张：`imageOf()`，像素化和 1 格几个单位照图片自己的 → 之后和加造型一样。看着克隆体时要的是它的 |
| 选用哪个 AI | `vm.ts` 走到 `ai_use`：地址和型号记在这个角色的 `s.ai` 上，回答和画画各一份，当场做完。克隆抄一份，全部停下清空，不进作品 |
| 问 AI、让 AI 画 | `vm.ts askAi()`：没选过、给的不是图片就说一声，不发 → `ask` → `news.ask` → `runtime.ts` 的 `ask` 钩子 → `ai-wire.ts`：查地址和网络开没开，图片这时才写成 JPEG 或 PNG（积木指定过格式的照它），钥匙在这里加上 → `net.ts send()` → 答案经 `input.answered` 回去 → `give()`，只有这一条脚本等。脚本停了、积木删了、角色离场就 `news.unask`，请求当场断。碰多少：只随这一次的文字和图片涨 |
| micro:bit 的读数 | 蓝牙通知 → `microbit-link.ts` → `microbit.ts heardFrom()` → `runtime.microbit()`，攒到下一帧，开着窗时不送 → `input.microbit` → `vm.ts microbitIs()`：从不是变成是的那些开帽子。碰多少：每次十几个字节 |
| micro:bit 显示、出声 | `vm.ts` 拼字节 → `tellMicrobit` → `news.microbit` → `microbit-link.ts send()`：灯、声音、麦克风各留最后一个，等板子收到上一个再写。文字和音调按算好的秒数等，音效等板子报放完 |
| 填钥匙 | 点积木上的钥匙格（`ai-blocks.ts KeyField`）→ `net-sheet.ts askKey()` → `ai-keys.ts`：按地址的 origin 存在这台设备的一格。作品、撤销、游戏线程里都没有它，填过的不再显示 |
| 安全和隐私 | 舞台上面的披露图标，或者 ☰「设置」→ `safety-sheet.ts createSafety()`。网络和 micro:bit 各一个开关，碰一下开、碰一下关；存着的钥匙列出地址，能换能删。图标：都关着是锁，开着的画出来变绿，作品要用而关着就变红，按「开始」重新算 |
| 打开、关上网络 | 安全和隐私里的开关 → `app.ts openNet()` → `net.ts set()`，记进这台设备的一格，刷新还在。开着时下面写连过哪些地址、各几次；关上时在等的请求当场断。新建、打开文件就回到关，micro:bit 也断开。作品要用而关着：积木说一声，图标变红，不弹窗。积木开不了 |
| 玩导出的作品时联网 | 用到 AI 积木的才有这个钮（`ai-talk.ts usesNet()`），导出时 `single-file.ts` 才把 CSP 放宽 → `player-net.ts`：每次打开都是关的，钥匙只在内存里 |
| 翻面、改大小、改像素化 | 换造型自己的 `image`，或 `picture-sheet.ts askSize()` 问出的 `unitsPerPixel` 和 `pixelated` → 重新算碰撞用的格子；碰撞框跟着翻、跟着放大缩小；位置和方向不动 |
| 画碰撞框 | 角色那一页 → `collision-sheet.ts`（在放大的造型上拖，放手才交出去）→ `app.ts setShapes()`：造型的 `shapes` 和 `masks` 里那一份一起换 → vm 下一次问就是新的 |
| 新建、改名、删碰撞类别 | 全部在导演的「作品」页（`sprite-page.ts` 的 `categories`）；画框那一页和积木菜单最后一项「新类别…」只能新建 → `project.collisionCategories`，整个作品一份。框或积木还在用的不删，说出是谁 |
| 射线 | 积木 → `vm.ts ray()` → `cast()`：场上每个角色问一次 `geometry.ts rayHit()`（框 = 直线切凸多边形，照画来判 = 一格一格走过像素），取最近的 → 记进 `rays`（每块积木只留最后一帧射的）→ 开着「碰撞框」时 `stage.ts drawRay()` 画 `vm.casts()`；没有脚本在跑时靠 `vm.moving` 画到它消失。随场上角色的个数涨 |
| 「视图」小窗的「碰撞框」 | 摆放时画，只管画不画出来：`stage.ts drawShapes()`。有框描框，没框用虚线描画的外沿。不进作品，刷新就关 |
| 加声音 | 自带的，或 `audio.ts fromAudioFile()`（字节原样放进作品；这台设备解不了的不加）→ `project.sounds` 和这个角色的 `soundIds` → 积木栏的菜单刷新 |
| 改声音从哪里循环到哪里 | 角色那一页的「循环」→ `loop-sheet.ts`（拖或打数，算法在 `loop-region.ts`，放手才交出去）→ `app.ts editLoop()`：声音的 `loop`，整个声音就去掉这一项 → 下一次「循环播放」时 `runtime.ts` 现查，交给 `audio.ts play()` 的 `loopStart`、`loopEnd`。正在响的那一遍不变。波形每个像素扫一遍它那一段采样，随声音长度涨，只在开窗和变宽时算 |
| 删角色、删造型、删声音 | 别的积木还指着它（或者它的造型、声音）就不删，说出是谁在用。删角色时，有别的角色正穿着它的造型，就换回自己的第一个 |
| 0.1.x 存的作品 | 照原样打开 → 弹框问要不要换成朝右的新画 → 同意了才按造型的 id 换掉图 |
| 打开文件 | `project.ts parseProject`（逐项检查）→ 解码造型 → 都成了才换掉眼前的。解不了的声音不拦着打开：留在作品里，角色那一页写明放不了，积木放到它就直接往下走 |
| 导出只能玩的 | 顶上「导出」→ `export-window.ts` 一打开就用现在的作品做好，写出大小；改名字重做一次 → 从 `ownFiles()` 里挑播放器的四个文件 → `singleFile()`，作品 JSON 原样放在 `lilinas-adventure-project` 那个标记里，页面的名字 = 打的名字 → `saveFile()`。碰的东西随作品大小涨 |
| 玩导出的那一份 | `player.html` + `player.ts`（打成 `dist/player.mjs`，v0.3.7 约 796 KB，没有 Blockly；中英文的词表页面和线程各有一份）：从标记里读作品 → `parseProject()`（不查积木认不认识）→ `runtime.ts`。先盖着一层「点一下开始」，点之前按键不归游戏；点了 = 从头那面绿旗。不碰任何存储，不连网，文字跟浏览器的语言（没有人先写 `LILINA_LANGUAGE`）。读不出来就整页说原因 |
| 打开带积木的示例页 | 制作者用 `singleFile` 打包编辑器，`data.id` 用 `EXAMPLE_PREFIX` 加示例编号，`data.json` 放作品。首次进入或禁用储存时读内嵌作品，有本示例草稿时优先读草稿。普通导出不带示例。 |
| 导出这一版的编辑器 | 顶上「导出」→ `export-window.ts` 一打开就做，做好写出大小 → `own-files.ts ownFiles()`：先用留着的那一份，没有就照 `own-files.js` 的清单从网站取齐，前后各核对一次还是不是这一版 → `single-file.ts singleFile()` 写成一页 → `saveFile()`。不带作品。碰的东西随程序大小涨，和作品无关 |
| 打开编辑器单文件 | 页面里的 `boot()`（`single-file.ts`）解开每个文件，把 `index.html` 摆上页面，再启动程序 → 之后和线上同一条路，自己的文件由 `ownFile()` 给 `data:` 地址，不注册 service worker，自动存的格子带版本 |
| 新版本 | `pwa-shell.ts`：打开 3 秒后、回到前台、每十分钟，问一次网站的首页指的还是不是正在跑的这个程序（`own-files.ts siteMovedOn()`）→ 不是就出一条「有新版本」→「先存下这一版编辑器和作品」（`export-window.ts saveBeforeUpdate()`，两个文件）、「等会儿」、「刷新」（存 → `renewOwnFiles()` 把离线缓存整套换新 → 重新载入） |
| 留一份这一版的文件 | 打开 10 秒后 `own-files.ts keepOwnFiles()`：没留过就从网站取齐，放进单独的缓存 `lilinas-adventure-kept`，没有页面在跑的版本扔掉：每个开着的页面占着一把按自己那一版起名的锁（Web Locks），页面没了锁就没了。导出编辑器先从这里取，所以网站换了版本以后还存得出这一版。每个版本取一次，碰的东西随程序大小涨 |

**解释器**（`vm.ts`）：一叠积木 = 一个 generator。每走一块都按 id 到最新的脚本里去找，所以跑着的时候能改。只有写明等的积木占时间，别的都在同一帧里做完，调用、改音量、等待 0 秒也是。`等待` 按帧数算，不看钟，测试里可以一帧一帧走。

**循环**（六种都走 `loop()`）：每圈开头现查 `PACE`：一帧、一拍、几帧、几拍、不等，只有几帧、几拍带着 `EVERY`。不等 = 直接下一圈，只看一眼 `look()`。帧 = 记下开头的帧号，做完等到满那么多帧，里面等掉的算在内。拍 = 第一圈先等到一条拍线（`toLine()`），做完等下一条比开头那条晚的，已经在线上就不等，错过的不补。所以循环套循环不会多出帧来。

**循环怎么写字**（v0.3.12，Claude Code）：`pace-blocks.ts reshape()` 照 `PACE` 换字。没有尽头的那块就叫「每一帧」「每一拍」「每 4 帧」「一直重复」，菜单就是这几个字，和同组的循环在一张单子上（`swap-groups.ts WAY`），选了走 `swapTo()`。别的循环的 `PACE` 菜单收在旁边那一格（`PACE_ASIDE`），不等就不写，选了在句子后面接「，每 2 拍一次」，数字的空位也在句子里。「让 i 从…数到…」的步长收在同一格，不是 1 才写「，每次加 2」（`for-blocks.ts byOf()`）。只随这一块涨。

**让 i 从…数到…**（`control_for`，一维和多维同一种）：给 `loop()` 的那个「还有没有下一圈」是 `through()`。每一维有起点、步长、圈数、第几圈，最下面一维先走，走完上一维才走一步，下面的重新算起点、终点、步长，所以下面的行能用上面的 i。i 由这一层的 `CallValues.indices()` 记录，和「做」的局部变量放在一处，等待、打断不会串，自制积木里看不见。积木上加减行在 `for-blocks.ts`，和张量的轴共用 `made-tables.ts` 的画法。每圈的代价不随维数以外的东西涨。

**跳出循环**（`control_break`）：在线程上记一笔 `breaking`，一叠叠积木往外退，退到最里面的 `loop()` 清掉。每层调用自己数在几层循环里（`loops`），一层也没有就提醒一句，什么也不做。

**拍**（`beat.ts`）：一个 `Vm` 一份，每帧 `step()` 加一次，别处只问「到没到第几拍」「第几条线」「这一帧有没有过线」。没有脚本跑过时停在 0，头一帧是 0。拍数靠累加，中途改节奏不跳。`等待几拍`（`beats()`）紧接着上一次等拍或者拍线时，从那一拍本来的位置接着算，取整到帧的误差不累积。节奏一开始照作品的 `beatsPerMinute`，全部停下时回去；只有导演的脚本能改。

**一帧算不完**：不等的循环每圈、每次调用自制积木都过 `look()`，16 次看一次钟，这一帧超过 `patience`（1 秒）就说 `"late"`，`tick()` 记下轮到第几条脚本（`halfway`）就返回。这一帧没有完，下一次 `tick()` 从原处接着算，不会有谁多跑一轮。这条脚本自己占了一半以上时间的，在那块积木上跳 warning。`game-host.ts`：编辑器里停下来问，「接着跑」多给三倍时间；播放器里没有人可问，一段一段接着算，中间听得到「停」。

**值分类与比较**（v0.3.0，GPT-6〔小版本、变体未知〕· Codex · 2026-12-31 美东，[工单](workorders/values-errors.md#第-9-刀)）。线程收到的数值对象经 `revived()` 恢复，文件里的值按 `project.ts readValue()` 读入。运行时 `values.ts classify()` 给出种类和原值，显示、比较、变量提醒、数学警告和 `project.ts writeItem()` 各用各的规则。复数标量和带轴的张量分开，复数矩阵仍是张量，普通列表里的数再多也不变成向量。

`vm.ts value()` 比大小或「≈」时从左到右各读一次，`values.ts compare()` 只拿这两个值，返回真假或警告文字。收到文字时解释器报一次 `order`，这次比较答假。下一次执行再读两边。相等、不等和 switch 共用 `isEqual()`。

**组合值遍历**（v0.3.5，GPT-6〔小版本、变体未知〕· Codex · 2026-12-31 美东，[值和错误第 11 刀](workorders/values-errors.md#第-11-刀)）。[values.ts](../src/values.ts) 的 `ItemValue` 可以单独出现，也可以放进列表或用作字典的值。一只角色、一张图片、一整张数表各算一项。列表和字典都只有一层。按顺序逐项处理，重复几次就处理几次。字典每行先看键再看值。

- 只查看用 `visitIn()`，不用抄表。读作品时核对角色是否在文件里。运行时 `ValueHolds` 只在第一处拿起列表或字典和最后一处放手时遍历整张表。独占时改一项只交接这一项。
- 要换值用 `eachIn()`。单值给回单值，列表和字典给回新表。页面传来的表由 `ValueHolds.known()` 逐项认人。写作品时 `writeItem()` 写一项，`mapIn()` 把写好的各项装进文件的 `{ list }` 或 `{ dict }`。读回时先在 `readValue()` 检查外层，再由 `readItem()` 按所在位置读一项。打开作品的 `runtime.load()` 用 `eachInAsync()` 同时解码图片，保持原顺序。
- 两边收消息都走 [game-talk.ts](../src/game-talk.ts) 的 `received()`，逐项恢复张量和复数。每帧的变量与正在看的克隆体共用上帧的图片，过期的帧也先收下新图。页面的 `runtime.now.variables` 和编辑器变量用同一份恢复结果。双击读数带完整图片，示波器采样省去像素，两者都不改这份缓存。

**用户代码的错**（v0.2.93，`diagnostics.ts` 记，`announcer.ts` 说）：只收作品里积木的错，莉莉娜程序自己的错不进来。

1. 出错的那块照跑（当 0、得 NaN 或者什么都不做）。`vm.ts warn()` 每次都报，不记说过没有；`game-host.ts` 同一条只往页面说一次，清单清掉（`forgetWrong`）以后重新说。每次报都要拼一次键、查一次表，随出错的次数涨。
2. `diagnostics.add()` 按「谁、哪块、什么原因」只留一条，多出一条才把整份清单交给 `app.ts`。每条分 error 和 warning，现在报的全是 warning。
3. `app.ts` 圈出积木，把清单交给 `announcer.hear()`。同一时间只有一个在说：积木在眼前就自己弹泡泡；看不见的由导演从卡片上说，带上谁的哪块；导演也看不见（舞台放大时）就用提示条，没有图标。
4. 在不在眼前每帧看一次（`announcer.look()`），看的是屏幕上那一点最上面是不是它，随清单里还没答的条数涨。清单空着就不看。拖东西时不说。
5. 「知道了」答过的不再说。答导演一次，她手上那几条她都不再说；其中没念到的，积木到了眼前还会自己说。
6. 按旗、点积木、改积木、拖上台、收回箱子、扔掉角色时 `diagnostics.clear()`，还错的会重新报上来。

**文字与便签**（GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东）。点普通文字槽或格式化字符串，回车换行，点「好」或 Ctrl / ⌘ 加回车保存。长行折行不改原文。编辑框跟着内容增高，超过上限可滚动，拖右下角改大小。花括号只在模板里产生槽。调试 → 注释（也能搜「便签」或 note），可放在脚本旁边或接在语句之间。点纸面打字，点别处保留，Esc 撤回本次输入。拖右下角调纸张大小，尺寸跟作品一起保存，撤销一次退回拖之前。失焦后只显示正文。作品格式 1.101.0 增加 `debug_note`，只存文字和纸张尺寸，运行不等待也不输出。

**模板**：正本只有写在积木上的那行字（`op_format` 的 `TEMPLATE`），槽是照它长出来的，名字是 `SLOT_` 加空的名字。`template.ts` 把字读成能填的东西，编辑器、解释器、打开文件用的是同一份。槽里是变量这类只有名字的积木时，`fold()` 把它画进字里、右边那个槽不显示；存的东西不变，还是接在槽里。遇到不是数的当 0 继续跑，出一条 warning。

**如果和 switch 的分支**（v0.2.87）：点「＋」走 `branch-blocks.ts grow()`，没有「否则」时先弹菜单问；它和「−」都到 `change()`：要拿掉的插口里有积木的先 `setAside()` 放到旁边，再改 `extraState`、重排各行、发一个 mutation 事件，同一步撤销。画的时候 `block-lines.ts lineUp()` 把各行对齐成列。都只碰这一块积木，随它的分支数涨。运行时 `vm.ts`：「如果」照先后算条件，第一个成立的做，后面的不算；switch 算一次值，照 `cases` 的顺序用 `isEqual()` 找第一支相同的。

**数学的规则**：一条规则只写一份，在 `calc.ts`（幂、根、函数、取余、角度）。数学积木从那里拿（`vm.ts calculated()`，按 `CALCS` 表走）。加减乘除也经 `reckon()`。遇到读不成数的文字就提醒，按 0 算，算出来的 NaN 继续传播。「如果…那么…否则」只算选中的那一边，给出来的可以是文字。函数名存在积木的 `FN` 里，打开文件时认不得的名字整份拒开。

**数学积木接到复数或张量**（v0.2.176，Claude Code）：分派只在 `many.ts`。`manyOf()` 先查 `MANY`（整张一起算的，含 `POWER`、`MATRIX_FNS`，核在 `src/tensor/`），再看每格各算的：`CALCS` 里的实函数自动逐格，收复数的那几个在 `COMPLEX` 有自己的核，没有的遇到复数就说要实数。所以往 `CALCS` 加一个实函数，张量不用另写。尺寸从最后一条轴对齐。∑ ∏ 在 `vm.ts series()` 逐项合起来，∏ 用矩阵乘。各种类型的答案见 [golden 14](golden/14-数学运算和数据类型.svg)，改了这里要重新生成。每格各算随格子数涨，整张一起算的随 n³ 涨。

**积分、求导、求根**（v0.2.179，Claude Code）：`vm.ts along()` 取两端或位置，把式子包成函数交给 `calculus.ts`。那里把复数拆成实部虚部、把张量摊成一排数，叫 `numeric.ts` 的 `integrals()`、`derivatives()`、`zeros()`，单个实数就是只有一格的情形。先当实数算，碰到第一个复数就连虚部一起从头来。式子每个取样点走一遍：积分最少 120 次，求导约 30 次（在 0 处约 130 次），对矢量求导再乘它的个数，求根每一步是未知数的个数乘求导的次数。一层套一层时次数相乘。长方形的解方程在 `many.ts` 转给 `tensor/spectrum.ts leastSquares()`。

**积木栏**：供应商、展位、颜色、放什么和没做的灰色占位，只写在 `shelves.ts`（没有 Blockly，手册生成器也读它）→ `block-defs.ts` 的 `TOOLBOX` 和导演那一份（去掉要在场景里才有意义的）。「调用与消息」是现做的：`procedure-blocks.ts withOwnBlocks()` 把自制积木接在「做」后面。同一块可以在几个包里，搜索只列一次。同组的积木在一个展位里只露一块，其余的藏在同一个位置，搜索还读得到。整栏重做只在 `refreshPalette()` 被叫到时发生（自制积木、变量、角色、外观变了），平常改积木不重做。插件的积木回收关掉了：它按种类只记一块，同种多块会串。

**信息科学**（GPT-6（小版本、变体未知）· Codex · 2026-12-30 美东，作品 1.46.0）

- 在「权重」的空槽拖入变量，嵌进预测及损失。「梯度」求这条损失对某个权重的导数，「训练一步」按学习率改值。两者都经 `vm.ts` → `learning.ts gradients` 先算值、再沿表达式反传。每次读权重时同时取得实际格和数值。同一格的梯度累加，两个克隆的私有格分开算。先算好所有更新，再向反传用的那些格子各写一次。「训练一步」从下沿给出这一步之前的损失，是反传时已经算好的那个，不另算一遍。普通读数是常量。把隐藏层或损失先存进变量再读，只得到当时的数。需反传的整条算式放进损失槽。想留样就另用赋值积木记录。
- **日期时间**（GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东）。信息科学 → 日期时间，或搜「时间戳」「时区」。让一个格子抄「现在的时刻（Unix 秒）」，把同一格接入两块「拆成年月日时分秒」，分别选纽约、上海。到「文字」拿「格式化字符串」，写 `{年}年{月}月{日}日 {时:02}时{分:02}分`，把插排上的年、月、日、时、分分别拖到对应的空。用 `:02` 补足两位，顺序、标点和用字由作品决定。只用一个数也能直接选取一项。要快速核对数字，可用「写成日期时间」。把「本机时区」拖进地区槽，作品会读运行设备的时区名文字，按约定日期换算夏令时。读不到时提示并给空文字。选「其他时区…」可以直接填时区名，地区槽也能接装有 `Asia/Kolkata` 这样的文字的格子。作品存 Unix 秒和时区名，日期文字只供显示。VM 每次读现在用 `unixSeconds()`，与帧率和慢帧计时分开。[换算](../src/datetime.ts)用设备的时区资料、格里历和 24 小时制。坏地区或越界秒数标在输入，显示给空文字，取数给 NaN。[两地同一刻](../experiments/datetime/work.mjs)按 1 看元旦，2 看七月，空格重新取现在。[纽约约上海](../experiments/datetime/meeting.mjs)选「拨回」后分别试第一次和第二次，按选中的时刻回看两地。
- 游戏随机数、随机位置、噪声共用 `information.ts GameRandom`。设种子用整数的低 32 位。把「下一次的游戏种子」存入变量可以续用，没设时读空文字。恢复系统随机数就用原来的随机源。已在运行的滤波器和噪声积木还有自己的历史。
- 双击 SHA-256 积木经 `vm.ts` → `sha256.ts` 当场报数。组从 1 开始，轮 0 是该组的起点，轮 64 是累加前的 a 到 h。最终摘要还会把这八个字分别加回该组起点。Base64 编解码用 UTF-8。
- 系统摘要和 RSA 积木的结果从下沿拖出来，走「输出插排」那一条，不占变量。经 `information.ts compute` → Web Crypto，只等当前脚本，完成后在下一次调度时检查脚本还在，再 `give()`，后面的积木才往下跑。失败报原因，给空文字，验签给假。RSA-PSS 用于签名、验签，RSA-OAEP 用于加密、解密短文字。各自生成一对 2048 位密钥，哈希用 SHA-256，PSS 盐长 32 字节，生成的 OAEP 钥匙一次最多 190 字节。公钥为 SPKI 的 Base64，签名和密文也是 Base64。签名、解密时用公钥找同一 VM 里的私钥。关闭或重新打开作品后私钥不在了。

**响应曲线**：`calc.ts CURVES` 一条一行（学科、算式、参数名和起始值）→ `curve-blocks.ts` 照选中的那条摆槽，槽名就是参数名 → `vm.ts calculated()` 按 `inputsOf()` 的先后取数。换曲线：没有了的槽里的积木先放到旁边，再换；和换「生成」的对象同一个办法。读文件时，曲线不认识的名字、不收的槽，拒开。

**哑变量**（求和这一类的下标、自制积木和「做」的参数）：给出它的积木有 `dummies()`（id、名字、编号、在哪个口里算数），用它的那片有 `dummyId()`。每来一批事件，`dummies.ts nameDummies()` 走一遍整个工作区，让每片下标和参数照来源现在的名字和样子显示，不存。没名字的是动物，编号是序数，只说第几个，`dummy-looks.ts` 按它从 `animals.ts` 那张表里取现在排在那里的一只，超过只数从头来，所以动物可以增删、重排，存着的作品不用改；有名字的带点，外面套着几层同名的就换第几种点。 参数说好只装真假的，点后面多一个 ✓。

**一家的样子**：`origins.ts` 里一家一行（底色、渐变、描边、圈、便签、深色字）→ `block-defs.ts makeTheme()` 给 Blockly 纯色和描边 → `block-look.ts` 的 `Path.applyColour()` 换上渐变和便签，`frame()` 描圈，`Drawer.drawTop_()` 折角。搜索框是网页，用 `paintOf()`；积木栏左边的圆钮用 `buttonOf()`，可以另有一种底（`button`，图形学是浅底）。公式里的一律照公式印。随块数涨，每块只看自己那一家。（Claude Code · 2026-12-31（美东））

**左栏收放供应商**：`shelves.ts` 里标了 `ours` 的两家一直开着；别家有几个展位的能收放，只有一个展位的直接就是那个展位 → `block-defs.ts toolbox()` 给每家记上 `folds` 或 `alone` → `palette.ts ShelfList`：点那一家 → `unfolded` 改一项 → `showFolds()` 显示或藏起它的展位 → 新开的跳到第一个展位 → `View.unfolded` 记在这台设备。收着的积木还在积木栏里，滚到时亮的是那一家；滚动不开也不收。随展位数涨，不随积木数涨。（Claude Code · 2026-12-31（美东））

**积木栏顶上的找积木和「全部」**：左栏（`styles.css`）和 `palette.ts` 的画布都从 `TOP` 以下开始，`shelf-top.ts` 在上面放一条横跨两者的栏，在积木原来的地方放两张换着显示的页，显示时积木藏起来：找到的积木、全部展位。两张页的位置和宽度跟着 `overPalette()` 报的积木栏走。展位从左栏现有的那些读（`ShelfList.suppliers()`），点了走 `goTo()`。框和 Tab 打开的小窗用同一份 `block-finder.ts listIn()`；框在点进去时、积木栏重填时才重读有哪些积木，随积木数涨。（Claude Code · 2026-12-31（美东））

**字前面的小图标**：长什么样只写在 `control-looks.ts` 的 `ICONS`，`controls.ts drawIcon()` 画，规范页也从那里取。画哪一枚各问一处：引擎的问 `origins.ts` 的 `engine`，积木定义登记时由 `block-defs.ts withEngine()` 统一加上；变量、常量的问 `board-blocks.ts iconOf()`，板上的名字、拿下来的小块、搜索列表都用它。

**求和、求积**：积木上的那片下标是 `sum-blocks.ts` 的 `TileField`。从它上面开始拖 → `SumDrag.getTargetBlock()` 新放一片 `op_index`，接着拖的是它，求和那块不动。两边靠 `extraState.index` 的同一个 id 认。没名字时 `extraState.number` 存编号：新放一块、去掉名字、复制时，取这个角色里没用着的最小一个（`freeNumber()`）。没名字的超过动物的只数，`app.ts suggestName()` 让柚月提一句。粘贴走 `Paster`，换新 id。算的时候 `vm.ts` 把正在数的几层放在 `counting` 里，`op_index` 从最里面往外找同一个 id 的，找不到就是 0 加 warning。 积分、导数、求根是同一套下标，取样和收敛在 `numeric.ts`，积分最多取 150 段，每段 15 点。

**代入**（`op_subs`）：只管把值代进去，不管怎么显示。一个槽 `BODY`，值就是里面那块的值。后面可以有几条「x = …」，每条的 id 按次序存在 `extraState.where`，名字是字段 `NAME_` 加 id，值是输入 `WHERE_` 加 id。点最后的按钮加一条，走 `subs-blocks.ts change()`。平时都在一行，拖三个点换行，走「参数断行」那一条，存在 `extraState.breaks`；拖到积木栏上松手，`param-drag.ts` 叫积木自己的 `lose()`，那一条连值一起删，是一步撤销。名字那片是哑变量，拖出来的也是 `op_index`，和求和走同一条（`dummies.ts`、`sum-blocks.ts TileDrag`）；`freshCopy()` 给每一条换新 id，`breaks` 里的名字一起换。执行：`vm.ts` 按次序每条算一次，放进 `counting`，再算 `BODY`，出来就拿掉。

**两边都有的运算**：基本语言和科学计算各一块，同一个类型。哪几种在 `project.ts OF_BOTH`，科学计算那一边的存 `extraState.science`，`both-blocks.ts letBothBe()` 给它存取和上色，`swap-field.ts` 换积木时带着走，`vm.ts` 不看它。再加一种：`OF_BOTH` 加一项，`shelves.ts` 里用 `ofScience()` 放进科学计算的展位。

**科学计算的画法**：「视图」里 `science` 一项 → `editor.ts lookOf()` → `block-look.ts setLook()` 把脚本和积木栏全部重画一遍，随积木数涨，只在换的时候做。排一块时 `block-look.ts Info.measure()` 先让 Blockly 照字排完 → `formula-look.ts within()` 往上找：这条算式里有科学计算来历的值积木，就从最外面那一块起整条照教科书印，最外面那块带框（`la-print`），里外写得一样，只有常量单独放着写全名 → `typeset()`：表 `WRITTEN` 里有的积木重新摆槽、画分数线根号这些、把字藏起来，符号本身就是把手和下拉；表里没有的照写字，把几块的轴对齐。张量照 `table-look.ts` 画成方括号围着的格子，不管在哪、不管开关都是这一种大小；矩阵乘直接挨着写，有一边看得出是张量的逐项乘写 ⊙，照课本。谁写小字、谁要括号、乘号省不省，都问 `formula-rules.ts`，[规范页](golden/07-UI规范之公式.svg)读同一份。画法不存盘。拖着的时候保持拿起来那一刻的样子，放下以后 `keepLook()` 看里外变了没有（`misdrawn()`），变了才重画那一摞。随内容变多而变贵的：放下一块要问一遍它里面的积木，重画是整摞。

**输出插排**（三种生成、询问玩家、让玩家选、射线、到某处的距离和方向、极坐标来回、单位矢量和长度、函数表、二次和三次方程、一组数、回归、奇异值分解、特征分解、会自己动的系统、训练一步、系统摘要和 RSA）：有哪几块、各给几样，只有一张表 `outputs.ts SEVERAL`。积木上 `output-blocks.ts draw()` 把输出画成下沿的一排名字，每个输出一个 id，存在 `extraState.outs`。拖出来的是 `op_index`，名字、点、公式、抽成自制积木都走上面哑变量那一条。

- 执行：`vm.ts statement()` 走到它，射线在 `case RAYCAST`，只看槽里的数的在 `many.ts TOGETHER` → `give()` 把几样结果按 id 交给这次调用的 `CallValues.bind()`。`stack()` 走完一叠就恢复进来时的样子，所以循环的下一圈、分支外面、别的脚本、克隆体和递归各有各的。没有走过就读，是 0 加 warning。
- 要不要另做一块函数，看[插排单的规律](workorders/ports.md#规律)。两种都有的共用一份算法：射线是 `ray()`，距离和方向是 `apart()`，极坐标和归一化在 `TOGETHER` 里叫函数那一块的算法。函数那一块读哪一样是积木上的下拉，走下面「约定的下拉」，字段 `READ`、`MET`。函数写在条件里，问一次算一次；带口的走到它才算一次。
- 接线：手里拿着时 `ScriptsChecker.doDragChecks()` 问 `mayGo()`，只有它下面的积木（连同嘴里的）能接，还有放在一边、没有帽子的那些。放手以后、删掉、撤走时 `cut()` 走一遍这个工作区，把够不到来源的那几片拿掉，外面的算式留着，说一声断了几处，和那个动作同一步撤销。拖给别的角色在 `app.ts give()` 里问 `withoutLost()`。
- 复制：`sum-blocks.ts freshCopy()` 给每个输出换新 id，一起复制的读数跟着换，没一起复制来源的仍读原来那个。
- 再加一块：`SEVERAL` 加一行，算法写进 `TOGETHER` 或 `vm.ts`，`block-defs.ts` 的积木用 mutator `la_outputs`，`words/` 的 `outputs` 写名字。
- 收列表的（一组数、回归）在 `TOGETHER` 里写 `lists: true`，`vm.ts asRow()` 先把列表变成矢量。多项式的根也走它。
- 函数表又有字母又有口，mutator 是 `la_sum_outputs`，字母那一半和求和共用 `sum-blocks.ts giveLetter()`。算在 `vm.ts listed()`：每个 x 算一次式子，随行数涨。
- 数列不是插排。两片名字照按下标算那块存成 `axes`，mutator 是 `made-tables.ts` 的 `la_sequence`，算在 `vm.ts inTurn()`，随项数涨。
- 随内容变多而变贵的：每次改动把这个工作区的读数和来源各走一遍。

**关键字参数**（v0.3.11，Claude Code）：一块积木要的东西分两种，照 Python。位置参数写在主体上，关键字参数有名字、有默认值，平时收着。收着的也是这块积木的一个口，能拖进拖出、能填数、能撤销，显示在哪里只是画法。

- 名单只有一张，`keywords.ts KEYWORDS`：几选一（第一个是默认）、一个数、空着。加一个就加一行，再在 `words/` 写名字、在 `formula-rules.ts KEYWORD_LETTERS` 写一个字母。
- `block-defs.ts withKeywords()` 照名单给积木加口，`drawer.ts` 的扩展 `la_keywords` 管影子和字母。几选一的影子是 `key_<名字>` 积木，字段 `PICK`。
- 选中变了 → `drawer.ts openDrawers()` 让那几个口看得见 → `block-look.ts Path.lay()` 排版时跳过它们，再由 `layDrawer()` 画在积木旁边的一格里，所以不动排版。选中里面的东西、正在拖东西时不收。先放右边，不行再下、上、左，要看一遍附近积木的框。
- 读文件时 `project.ts` 拒绝认不出的选择，没写的算默认 → `vm.ts picked()`、`slotOf()` 取值。拼进去的文字和选项同名也认，不认得的出警告，没有结果。只随这一块积木涨。
- 次要的输出（`outputs.ts` 里带 `aside` 的）收在同一格，写着「还给出」，照样拖出来用。
- 自制积木的参数有 `default` 的，也收在这一格（v0.3.13）。`procedure-blocks.ts drawCall()` 把它们的口记进 `asides`，`drawer.ts isAside()` 认；改过的由 `saidOn()` 写在句子后面。改定义时 `follow()` 把还是旧默认值的调用换成新的，随这个角色里的调用数涨。解释器里没有的口用 `usualOf()`。

**选中以后旁边的选项**（v0.3.1，Claude Code）：积木上只有主体，能设的都在 `options.ts` 的一张浮层里。哪种积木有哪些，由定义它的文件用 `offer()` 登记（矩阵在 `table-blocks.ts`，加轴减轴和物理常量在 `made-tables.ts printOptions()`）。这里只有动作，要填的、要选的是上一段的关键字参数→ 选中变了、画面动了，`showOptions()` 问一遍选中的那块，选中的是数字就问它所在的那块 → 画在页面上，不进工作区，所以不动排版也不跟着缩放；颜色和边线照那块积木的来源（`origins.ts`），几选一的是下拉，列表也是同一个样式 → 上、下、右、左挑一个压得最少的位置，要看一遍最外层积木的框，随脚本堆数涨。没有事件的变化（翻页、切像素）由改的人叫 `optionsChanged()`。

**换一个物理常量**（v0.3.9，Claude Code）：点字母选中那块（`block-defs.ts ConstantField` 在公式里不开菜单）→ `made-tables.ts printOptions()` 给一个下拉，标签带全名、数值、单位 → 改 FN 字段。只碰这一块。

**双击的结果**（v0.3.4，Claude Code）：`app.ts runReporter` 拿到值 → `reply-bubble.ts` 在积木旁边放一个泡泡，到时候自己收。数表只读露出来的那几格 → 点泡泡才交给 `value-panel.ts showValue()` 开结果窗，算的时间是双击那一次的。

**从商城拖出科学积木**（v0.3.8，Claude Code。上标点选和商城缩放修订见[编辑手感第 44 刀](workorders/ux.md#第-44-刀)）：`block-lines.ts LinesDrag.getTargetBlock()` 存下商城里那一块 → `shelves.ts withoutSample()` 去掉样例 → 在脚本里照这份建。`block-look.ts drawInlineInput_()` 让每个可填数的空槽直接接收点击 → `typed-sockets.ts letSocketType()` 在那里放输入框，触屏开数字键盘 → 读成数，造一块数字接上，一步撤销。

**商城里的注释**：`palette.ts layout_()` 排到一块时问 `captionOf()`，有就先画一行字再放积木。每次重排都重画，跟着菜单里选的走。

**这是什么**：右键或长按 → `explain.ts`：名字取 `words/` 里造积木的那句话，用处在 `words/explains.ts`，没写的只有名字和别名。那个文件只有编辑器带，导出的游戏里没有。

**自制积木**（[插排第 2 刀](workorders/ports.md#第-2-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.89.0）。`procedures.ts` 的 `{ id, parts, outputs? }` 描述一份声明。`parts` 是文字和输入，`outputs` 是一排具名输出。各角色用各自的定义块和下面的脚本实现它。`project.ts` 存作品时只在第一处定义写全，其他实现只记 `{ id }`。打开先收齐声明再按 id 展开，同一声明有冲突或找不到正本就报错。

`procedure-blocks.ts` 从 `shapes` 取声明画积木。调用、跳转和返回都记声明 id，有输出的普通调用还记自己的位置标识。槽叫 `ARG_` 加字段 id。参数片只记字段 id。从定义上拖参数和求和拖下标同走 `drag-piece.ts`。改名和调序不换 id。删掉一项时，槽里接的积木移到旁边，撤销能接回。复制走 `sum-blocks.ts freshCopy()` 和 `renewProcedures()`，复制的定义、字段都换新 id，一起复制的调用、动作、参数片和返回跟着换。

`fitsPort()` 检查拖来的线，`procedure-links.ts checkWires()` 在编辑和打开时标出已知错误。改类型后原线留着可修。名单项、字典项等要跑起来才知道的值，由 `vm.ts readRow()` 按位置或字段取一次，交给 `checkedRow()`。实参不符就不进实现，答案不符就丢弃整排，已经做过的动作不会重跑。参数直接抄给有声明的变量时核对接收类型，不从初值猜。

**交回本次调用的结果**（[插排第 3 刀](workorders/ports.md#第-3-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东）。在「如果」或「做」里也能放「返回」。一到这里就交回答案，跳过定义里后面的动作，继续调用者下面的积木。没有声明输出时也能直接走到末尾或「退出」。有输出时漏格、答错类型就提示这块返回，只退出就提示退出块，走到末尾还没答就提示定义。试[返回与缺答](../experiments/outputs/returns.mjs)，绿旗走到 x = 7，点舞台上的莉莉娜看缺答。

- 每次调用开始，`Call.answer` 记住声明和调用者本层的 `CallValues`。可打断的嘴沿用这份去向。跳转替换当前层，目标能按字段 id 和类型交齐外层的输出时继承去向，否则标出跳转处的缺答，目标的动作照做。
- `readRow()` 先验齐整排，`deliver()` 在退栈前一次 `bind()`。未接线的口不多留角色或名单。任一字段失败，整排都不可用，依赖它的写入跳过。打断或停止时只清理，取消的调用不补答。
- [自动测试](../test/procedure-returns.test.mjs)覆盖不同调用、不同脚本和下一轮各用各的绑定。

**从调用下沿取答案**（[插排第 4 刀](workorders/ports.md#第-4-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.91.0）。打开[两次向前](../experiments/outputs/callouts.mjs)，按绿旗。看三个「抄」的来源点，依次读第一块、第二块、第一块，得到 3、7、3。再用第二块的真假口决定是否说出结果。点舞台上的莉莉娜，扣一次钱，连续报两次余额。

- `procedure-blocks.ts` 给有输出的普通调用和点名画下沿。`output-blocks.ts` 用同一套来源点、拖取和断线规则。只供同串下游，含下游的槽与嘴。删来源或移到别的帽子，只断失去来源的线。删掉沿用声明里的字段，`procedure-links.ts` 也替未打开的角色断线，撤销按原字段恢复。
- `extraState.site` 标记调用位置，省略时用本块 id。每根线用 `callOutputId(site, 字段 id)` 存到 `op_index`。复制时 Blockly 可能丢掉或重发积木编号，`renewProcedures()` 给一起复制的调用换发位置标识，并重接副本的线。只复制读数仍认原调用。`vm.ts flatten()` 走出一支就收起这一支里的输出。单跑下游没有这次的答案，会指出缺答，不补执行。

**按号码点名**（[插排第 9 刀](workorders/ports.md#第-9-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.90.0）。`procedures_receive` 和下接的积木是这个角色的实现。和定义一样，第一顶帽子写全声明，其他帽子记同一个 id。复制接收帽仍接原点名。新建同名点名另取 id。同名时名称旁的数字只帮助区分。`procedures_can` 和 `procedures_tell` 按声明 id 找这项点名，`WHO` 接角色号码。即使发令的角色没接帽，`syncDeclarations()` 也能用改前、改后的字段 id 更新它的槽。

- `Vm.receiver()` 查这只实例是否在场、是否只接了一顶对应的帽子。能力判断只查一次，点名时重新查。当次接不到或有歧义，标出调用处，继续下一块。广播仍只通知广播听众。
- 找到实现后，`callee()` 在调用方按声明读一次实参，`call()` 和 `begun()` 沿用自制积木和递动作的调用栈。执行时「我」指向接收者，等待后仍指向它。执行完回调用者。点名块的白色下沿表示等这一次结束。

**点名取回答**（[插排第 10 刀](workorders/ports.md#第-10-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.94.0）。接收帽的声明可写 `outputs`。在这顶帽子下用对应的「返回」一次交齐各项。直接点名和条件点名都能取答。查看能力、反复读同一项都不会执行接收方的脚本。

- 调用方可以没有接收帽。[跨角色接线](../src/procedure-links.ts)按点名和字段 id 更新其他角色的返回槽、参数和读数。[解释器](../src/vm.ts)用调用位置和字段 id 找到这一次要读的项，沿用本地调用的类型检查、交回和释放。
- 等待中改名、调换字段次序，接线仍跟原字段。移除接收帽、改成不兼容的字段或挪动等待块使已走过的路径改变，调用处会提示点名中断。保留已发生的动作。下一次调用再查当前实现。
- 答「假」可以接进条件。未命中、漏答、出错或中断都没有本次答案。用到缺答的那一块会提示并跳过，后续积木仍按原来的停止范围执行。不会用上一次的答案删项。

**条件点名**（[插排第 13 刀](workorders/ports.md#第-13-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.92.0）。[点名菜单](../src/command-blocks.ts)沿用 `procedures_tell`。默认直接点名。选择条件后，`extraState.condition` 记 `is` 或 `try`。展开时另记 `otherwise: true` 和 `ELSE` 嘴。选项、角色、加减嘴都能撤销。

- `is` 把角色定义 id 记在 `fields.TARGET`。本尊和它生成的克隆都认，另建同名角色不认。失效号码走「否则」。仍能认出的离场角色或缺接收帽的角色命中后按直接点名报错。
- `try` 看这一只此刻能否接这项点名。失效、离场、未实现走「没接到」。两种条件碰到类型错、整项声明断线、接收帽有歧义都指出错误。接收方已经开始执行后，扣血为零、出错或中断都不会改走未命中分支。
- [解释器](../src/vm.ts)在调用方只求一次目标。`receiver()` 用 `null` 表示未命中。`call()` 仅在这时执行可选的嘴，还是调用方的「我」。命中后才在调用方求一次实参，沿用原来的等待、回收和继续执行。

**动作和实例**（[自制积木第 11 刀](workorders/custom-blocks.md#第-11-刀)，GPT-6〔小版本、变体未知〕· Codex · 2026-12-31 美东，作品格式 1.81.0）。从定义名字拖出的 `procedures_action` 只存定义 id。运行时求出这个值的那一刻，[解释器](../src/vm.ts)把「我」和定义合成 `Action { action, receiver }`。同一原型可以递出好几个不同的动作。比较相等要定义和实例都相同。改名、改实现后，下次调用用最新的定义。页面从 `procedure-blocks.ts` 的 `shapes` 查名字，游戏线程从 `Vm.titleOf()` 查。

- 锤子拿到动作再按「调用〔动作〕给…」。`Vm.callee()` 用 `whoIs()` 找到当初递出动作的七号，按 id 查七号自己的定义。个数取自 `extraState.gives`。实参在锤子这边算，按位置交给形参。没有动作、实例缺失或已离场、定义找不到、参数个数或真假不合时，在调用处说明原因，继续下一块。
- `Thread.owner` 永远是启动这条脚本的那一只。帽子重启、轮到哪条脚本、编辑器显示和双击停止都按它认。`Thread.sprite` 和 `program()` 取栈顶 `Call` 的实例和程序。七号调用自己的另一块积木、跳转、等待，都继续用七号的「我」、变量、造型和声音。弹出这一层，锤子接着跑。每张能被打断的嘴听自己那一只收到的消息。
- 这一版试用现有的上场规则。离场后保留引用，别的角色不能再叫它开工。执行中下场走 `stopFor()`。脚本所属实例离场，整条走 `end()`。被叫来的一只离场，从它最外面那层起一同退出，留在台上的调用方继续。正在执行的生成器先交回控制再退栈。中途有提问、暂存或局部变量，都走已有的 `leave()` 清理。
- 动作里的角色引用由 [`actorIn()`](../src/values.ts) 取出，同样交给 `ValueHolds`。进列表、当参数、存进变量和跨帧暂存也一样。文件里 `receiver` 和角色引用用同一种写法。本体保留，克隆体写成 `{ lost, of }`。重开后仍能区分两个断开的动作，点绿旗重新生成时由原来的接线重新递出。

跑的时候（`vm.ts`）：一条脚本是一摞 `calls`，最上面的在跑；调用 = 往上放一个，跑完拿掉，`step()` 一直跑到有人说「等下一帧」。用一摞而不是生成器套生成器，所以套多深都不占 JavaScript 的栈；套到十万层停掉这条脚本并说一声。规则照 scratch-vm：
- 参数只看最近一次调用；不在调用里就是 0，跳一条 warning。找不到定义就什么都不做，接着往下，也跳一条。
- 「做」（`DO`）不往上放，在原地跑：`inside()` 把局部变量带到这叠积木自己的作用域，退出时和这叠的输出一起放掉。
- 「退出」（`control_stop`，以前叫「停止这个脚本」）在定义里 = 回到调用的地方。
- 「可以被…打断」（`control_interruptible`）的嘴单独占一格，记着哪条消息、开始时这个角色已经收到过几次（`Call.until`）；它算下面那一格（脚本或自制积木）的一部分。`step()` 每次接着跑之前从最外面那张嘴看起，次数变了就把它和它上面的全拿掉（`leave()`，和异常拆栈一样），从这块积木下面接着跑。广播那几块发完先回到 `step()`（`"sent"`），所以里面自己发的也当场算。拿掉一格时把它的生成器关掉，「说…秒」靠这个收气泡。只拆这一条脚本，用广播另开的不管。
- 「退出」和「跳转到…」都先离开所在的嘴，再离开嘴所在的那一格。
- 「跳转到…」（`TAIL_CALL`，`tailCall()`）替换当前这一层。甲调用乙，乙跳转到丙，丙结束就回到甲。直接从事件脚本跳到丙，丙结束时这条脚本也结束。跳转本身不等下一帧。
- 调用、递归都不占帧。跑个没完的见上面「一帧算不完」。

**积木接在右边**（`block-lines.ts`，[工单](workorders/ux.md)第 12 刀）：运行还是照 `next` 和嘴，解释器不知道这回事。站在右边的那块在 `extraState` 里记 `sameLine: true`：在普通积木后面 = 站在前一块右边；一张嘴里的每一块都带着 = 全站在头的右边，下面不画嘴。右边只能是一行普通积木，带嘴的总是起一行（`fits()`，挂在 Blockly 的落点检查上）。换行由人定，不自动折行。一行里顶边对齐，行高取最高的那块，别的拉到一样高。
- 排：一行里画完最左边那块（它最后画）之后，`settle()` 把这一行最后一块下面的接点重新放好，后面整串跟着走。`stackSize()` 给外面那张嘴报大小。右边的肚子是头那一行里留出来的一块地方，积木的底色铺到它上面，露出 8；原版画法下面和右边也包（`LinesInfo.closed`，Python 风格关掉）。只有行首那块有下面的凸起，肚子里的没有。行首最后才画，那时才知道整行多高：左边矮的在自己画的时候就看得见右边，右边矮的由 `fill()` 再画一遍。
- 拖一块比一行高的值（矩阵、多行公式）：Blockly 只量左边沿正中那一点离框多远，`LinesDrag.holeUnder()` 另认两种：手落在空框里，或者积木的左半边盖住空框，取离左边沿最近的。框的位置每次拖动只读一次，随当前角色的积木总数涨，之后每动一下过一遍这张名单。放着东西的框仍只认那一点。手里拿的是矩阵时，它自己的格子不吸散放的积木（`table-blocks.ts TableDrag.getLocalConnections()`）。
- 拖：Blockly 每块只有一个往下接的点。`sidePlaces()` 另外找三种落点：一行最后一块的右边、空嘴的头的右边、一整叠的左边，和 Blockly 自己找到的比谁近。插在一行中间用的是原来那个接点。碰的积木多少随当前角色的积木总数涨，每动一下算一遍。一次拖好几叠时，每一叠各有一个预览。
- 改换行 = 一个 `mutation` 事件，和那次拖动是同一步撤销。从中间抽走一块时，右边那块顶上它的位置（`takePlace()`，`selection.ts` 抽一组时也叫它）；复制出来的一叠，最上面那块不带这个记号（`standAlone()`）。
- 不认识角色和舞台，别的 Blockly 编辑器能直接拿去用。`block-look.ts` 的画法接在它的 `LinesRenderer` 上面。Blockly 自己的类一个都不改：每块积木在 `init` 时混进四个方法（`members`），拖拽是 `LinesDrag`（各种积木自己的拖法都继承它），接线检查是 `LinesChecker`，落点预览是 `LinesPreviewer`，后两个在注入时交给 Blockly，商城跟着用。`LinesDrag` 还用到 Blockly 拖拽里三个不对外的方法和两个字段，方法少一个打开就报错。升 Blockly 时核这五样。

**参数断行**（`param-lines.ts` 管状态和样子，`param-drag.ts` 管手，[工单](workorders/ux.md)第 17 刀）：正本是积木 `extraState` 里的 `breaks`，一串输入的名字。哪些积木的哪些参数能断 = `block-defs.ts` 的 `NAMED`，还要前面有字。
- 排：`block-lines.ts` 问 `startsRow()` 要不要换行，`adjustXPosition_()` 把名字和槽对成一列。断了行的积木（或者里面有断行的值）不和别的站一行：`low()`。
- 拖：在名字上按下，`param-drag.ts` 比 Blockly 早一步接手 → 两个落点各排一次、量好位置 → 手离哪一行近就排成哪样，加一块灰影 → 放手 `setBreaks()`，一个 `mutation` 事件；`ownLine()` 把站在它右边的那块放到下一行，同一步撤销。每换一次落点重画那一整叠。
- 函数换了以后参数名跟着换：`fn-names.ts`，名字写在 `src/words/` 两张表的 `fnParams`，搜积木也从那里拿。
- 自制积木形参的顺序在 `procedure-sheet.ts` 里拖，走「改自制积木」那一条。

**有记忆的积木**（`timed.ts`，[工单](workorders/scope.md)）：`vm.ts remembered()` 按「实例 + 积木」找它记住的，交给 `TIMED` 里的一步，再存回实例的 `memory`。同一拍里读几次只走一步，后面几次给同一个结果。隔了几拍没人读，下一次的 dt 就是那几拍的总长。停止、下场清空，克隆体从空的开始。都不进作品。dt 只在这一个函数里定，是临时的。会自己动的系统（弹簧、神经元、捕食、传染、RLC、锁相环……）是带口的命令，在 `timed.ts` 的 `SYSTEMS`，也走 `remembered()`，几样结果按 `outputs.ts` 里的次序一起给。加一个：`SYSTEMS` 和 `SEVERAL` 各加一行，`words/` 写名字，积木和积木栏照表生成。

**变量板**（`board-blocks.ts`，[工单](workorders/variable-board.md)第 1 刀）：一块板是一组变量，给人整理用，解释器不读它。正本是板子积木的 `extraState.cells`（变量的 id，按先后）和字段 `TITLE`。只归一个角色的变量恰好在一块板上，读文件时也查（`project.ts`）；积木栏里不列变量，只有三种板和四块操作积木（`block-defs.ts variableCategory()`）。
- 顶上那块名牌（两边露肩）在 `block-look.ts` 的 `Drawer.drawTop_()`，尺寸是 `SHOULDER`。标题是字段 `TITLE`，改名在右键菜单。
- 画：行是照 `cells` 里这只角色自己的变量长出来的（`lay()`），名字或先后变了才重排。已经不是这只角色的变量的 id 不画、不存，留在内存里，撤销删除变量时它回到原来的位置。归谁、看的是哪一只、值，都是每次现问。
- 改板上有什么（新建、插上去）= 一个 `mutation` 事件，`change()`。删变量不动板子，它的 id 留在撤销记录里，撤销回来还在原处。
- 板上还有变量就删不掉：`keepIfUsed()` 看删除事件，撤销那一步、说一声，和还有调用的自制积木同一个办法。
- 复制的板是空的（`sum-blocks.ts freshCopy()` → `emptyBoards()`）；拖给别的角色时 `app.ts give()` 给那边同名的变量，放在这块板上，那边已经有的除外。
- 用着变量的积木拖给、粘贴给别的角色，那边还没有同名变量时，变量带着板过去（`app.ts putOnBoard()`）：那边有同标题的板就放上去，没有就在脚本上方多一块同标题的。
- 带槽的四块（`data_setcell` 这一类）：槽 `CELL` 的检查也在 `doTypeChecks` 里，只收 `data_get`。解释器 `vm.ts cell()` 取槽里那块的变量 id，不问它的值。
- 变量名的小积木块 `data_get` 的字段是 `NameOnly`：还是 Blockly 的变量字段，所以改名、找引用、撤销都照旧，只是点不开、没有箭头。
- 打字搜积木：板上的变量由 `block-finder.ts readBoards()` 给出，选中时现做一块 `data_get` 挂在鼠标上。
- 常量板 `data_constantboard`、读数积木 `data_constant` 是另外两种积木，槽 `CELL` 只收 `data_get`，常量因此接不进去；`vm.ts cell()` 再拦一次。常量的值不进实例的 `own`（`isOne()`）。拖给、粘贴给别的角色时 `app.ts makeOwn()` 把数一起抄过去，名字被别的占了就加数字。
- 全局变量导入板 `data_importboard`：一个角色（或导演）最多一份声明，正本是它的 `extraState.cells`，全局变量的 id。引用数不存，每次从 `data_get` 现数。读文件时（`project.ts`）：板上只能是有的全局变量、同一角色不重复；用了没导入的就拒开，说出是谁的哪个；导入了没用合法。`lay()` 除了导入的行，还把没导入的列在下面，收起与否不存。
- 搜索（`block-finder.ts`）只给导入了的全局变量。拖导入板给别的角色 = 那边导入同一批。

**生成积木上的变量**（`spawn-blocks.ts`）：正本是变量自己的 `atBirth`，在角色的「样子」页底打勾（`app.ts setBirth()`）→ 重开脚本。三种生成积木按菜单里选的是谁，在后面长出插口 `GIVE_<变量的 id>`（`reshape()`，铺插口和调用块共用 `procedure-blocks.ts lay()`）；换了菜单、变量改名或增删、撤销之后 `syncSpawns()` 再对一遍，规模随这个角色脚本里的生成积木涨。插口里默认是 `la_birthvalue`，空着 = 照原型。
- 原位、相对、绝对生成下沿都有「这一只」（英文 new sprite）。从这里拖到下一块「把〔这一只〕加到〔全体〕末尾」。从同一个口再拖到另一张表，两张表里就是同一个角色。两块生成各有自己的口，看名字左边的标记分辨。出生参数排在输出前面。换位置写法、改出生参数、重开都按 `extraState.outs.actor` 接线。仅供撤销和复制用的 `more` 仍不进文件。
- `clone()` 填好参数、把上场脚本排进队，交回新实例的角色号码。`give()` 把它交给本次调用，下一块立刻可读，不等上场脚本。找不到目标、不能生成场景或导演、坐标非有限数时，保留生成处的警告，本次读到 `NaN`，直接加进名单也会有这一项。没有跑过生成就单独读，沿用插排的无来源提示。
- `flatten()` 只为本串有下游读数的生成口保留引用。把读数拆到另一叠不会让没接线的口留住已退场的角色。已接线的随这一层 `stack()` 退出或打断放手，名单另算。见[第 7 刀](workorders/ports.md#第-7-刀)和[双生成示例](../experiments/outputs/spawn.mjs)。GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）。
- 换菜单里的人（`changeTarget()`）：新的人没有的插口里如果有积木，先放到旁边，同一步撤销。打的字记在 `typed` 里，换回来还在。
- 装进工作区之前 `readySpawns()`：插口里有东西、但变量不能填了的，插口照样留着，积木变灰，跑到时出提示。
- 还有生成积木填着的变量，不能取消打勾，也不能删。
- 「生成自己」贴给或拖给别的角色：填了的换成那边同名的变量，没有就新建，并且在那边也打上勾（`app.ts ownBirths()`）。

**刚打开**：图片和声音要先读完才有 `vm`。在那之前整页不收输入：`#app` 在 `index.html` 里带着 `inert`，`start()` 把作品放上来以后才拿掉，键盘也从那时才开始听。

**一拍的先后**：按住的键 → 脚本一个个轮，每个在名单里只有一个位置，一拍最多跑一次 → 摄像机对准跟着的角色。之后才画。这一拍里新启动的（接收到消息的、新生的克隆体）排到名单最后，当拍就跑；还在跑或刚跑完又被启动的，回到原来的位置从头来，已经轮过就等下一拍。新生的克隆体再生的克隆体，下一拍才开始。所以一拍总有完。同一个事件启动好几个角色时，画在前面的先跑。和 Scratch 一样，只有克隆那一条是因为这边不设上限。

**场景，上场和下场**（`vm.ts`，[工单](workorders/scene.md)第 25 刀）：app 在界面上叫导演，程序和文件里还叫 `app`。场景和 app 也是 `VmSprite`，`kind` 不同；每个角色的 `parent` 都是一个场景；场景和 app 的是 `null`，只有一层。文件里恰好一个 app、至少一个场景。`onStage` 是各自留着的状态，存进作品；算不算在戏里问 `inPlay()`：自己在场，所在的场景也在场。
- 绿旗、按键、点击、广播在找帽子之前都先过 `present()`，画、点、碰也问 `inPlay()`。编辑器里双击积木不问，下了场的也能单独试。
- 上场 `bringOn()` = 先 `takeOff()` 再记成在场、跑「当我上场时」和老的「当场景开始时」，所以已经在场的再上场就是重来。场景上场，跑的是场景自己和里面在场的。
- 下场 `takeOff()`：脚本停、气泡收。是场景的话，里面全部的脚本、克隆体、声音都结束，音效清掉，它的摄像机停在原地、不再跟谁。停掉的脚本在这一拍里留着位置，一拍里换来换去也转得完。
- 克隆体属于发起克隆的那一个所在的场景，不看本体在哪。
- 数组里的先后是角色、场景、app（`project.ts addInOrder()`）：前面的先轮到，所以 app 先于场景，场景先于里面的角色。角色之间谁在前面不受影响。

**场景在编辑器里**（v0.2.60，[工单](workorders/scene.md)最后一节；`app.ts`）：全是正方形的卡，边长 `--s`。上面一排（`#scenes`：导演、各个场景、加场景）横着滑；下面是开着的那一场的箱子（`#folder`：标题条上是场景名和「演这一场」，`#sprites` 里是这一场的角色和「加角色」）。`buildCards()` 整个重排，`paintCards()` 每帧只改变了的。
- 一样规矩：单击 = 选中 = 积木区是谁的（`tapCard()` → `openScripts()`）。选中的卡有一道黄圈，摆放时她身上也是。开着哪一场的箱子 = `editor-state.ts` 的 `scene`，不存：选中场景或者里面的角色就是那一场；选中导演时不变。游戏从一场换到另一场时 `followGame()` 只翻箱子（`turnTo()`），不换脚本；手按着页面时等松手。双击在台上的角色卡走上表的「去看它」。
- 卡上、顶上那一条、造型窗里的小图，拖在手里的图，还有舞台上的角色，勾了像素化的都经过 `crisp.ts`（没勾的直接交给浏览器平滑缩放）：先把每一格放大成 n × n（n = 刚好够的整数），再平滑缩到要的大小。格子一样大，只有交界处混色；正好整数倍时不混。超过 8 倍，或者放大后超过 400 万像素的，照旧直接最近邻。
- 积木区顶上一条（`#strip`，`showWhose()`）：画、名字、所在的场景、改名的铅笔（导演没有，`rename()`），右边三个页签、「视图」和占满。
- 颜色：场景的 `colour`（可有可无，`scene-colours.ts`），卡、箱子、顶上那一条由它在 `styles.css` 里算出深浅。没写的当 `PLAIN`，不往里写。新场景拿用得最少的那一种，在「样子」页里换。导演是蓝的，不进作品。
- 开场 = 排在最前面的场景，卡上有个小三角。拖卡排序（`sprite-drag.ts`，场景一排、箱子里各一份）→ 拖着时只改 CSS 的 `order`，放手 `sortCards()` → `project.ts reorder()` 和 `vm.sort()`。角色的先后就是谁盖住谁，靠后的在前面。
- 导演没有箱子、坐标系和摄像机。她的积木栏没有要在场景里才有意义的积木（`project.ts needsScene()`）；这类积木在她的脚本里跑到时不做，要数的给 0，出一条提示。
- 只剩一场时，编辑窗里「删除场景」灰着。新加的场景先不在场。新角色的 `parentId` = 开着箱子的那一场，站在它的摄像机中间。
- 舞台画谁、点得到谁都问 `game-host.ts present()`：试玩 = `inPlay()`；摆放 = 开着箱子的那一场里自己在场的，这一场没在演也画。在箱子里的两边都不画。
- 从箱子里拖角色（鼠标直接拖，手指停一下再拖）：摆放时拖到舞台 → 先 `vm.place()` 再 `vm.comeOn()`，已经在场的只挪位置；放在别的场景的卡上 → 改 `parentId`，`vm.moveTo()`：脚本停，在不在场的状态不变，克隆体留在出生的场景；放在箱子里别的卡上 = 排序。
- 台上的角色拖着时跟着手，出了舞台的边也跟；舞台只画得到自己里面的，外面那一截由 `app.ts showOutside()` 画在页面上。在外面松手，停在舞台边上。
- 垃圾桶（`#bin`，箱子标题条左端）：从箱子拖进去（`sprite-drag.ts` 的 `bin`）、从台上拖进去（`boxed`）→ `removeSprite()`，和「样子」页底的删除同一条，先问。
- 台上的角色拖回箱子（`stage.ts` 的 `overBox`、`boxed`）→ 位置退回拖之前的，`vm.goOff()`。克隆体不进箱子。
- 旗：箱子上的「演这一场」→ `playFrom(场景的 id)`，舞台上面的「从头开始」→ `playFrom(null)`，都换到试玩，再 `vm.greenFlag()`。场景的卡上写着在演还是没在演。
- 积木拖着在别的场景的卡上停一下（`sprite-places.ts` 的 `Tab`）→ `peek()`：暂时打开那一场的箱子，拖放目标当场重量一遍，接着放到里面的卡上；放手以后箱子回到原来那一场。放在别的场景的卡上什么都不给。
- 「让…上场」的菜单是 `menus.stagers`，「现在演的换成」的是 `menus.scenes`，按打开着积木的那一个在哪一场列，从别处复制来的积木指着的那个一直留在菜单里。

**广播**：`project.messages` 是消息的名单，积木里存 GUID；`vm.ts` 和 `project` 看同一份。塞进去的如果是拼出来的字，就按名字找，不分大小写。「并等待」等到它启动的脚本全部结束或者被重新启动，至少一拍；没人接收就不等。「等待广播」（v0.2.31，Scratch 没有）停在那里，等到下一次有人发这条消息：开始等之前发的不算，谁发的都算；排在发的人后面的当拍接着跑，排在前面的下一拍。它不算「并等待」要等的接收脚本，那边只等「当接收到」启动的。「广播…给自己」（v0.2.32，临时的，见场景单第 5 刀）只有发的那一个收到：别的角色、它的克隆体、它的本体都收不到，也叫不醒它们的「等待广播」。舞台右上角照变量读数的样子，点绿旗以来发过的消息一条一行：名字和次数，刚发的亮 0.3 秒（v0.2.37；`vm.sentMessages()`）；「显示广播」「隐藏广播」开关，`messagesShown` 存进作品。没有积木在用的名字，菜单里不列（正选着的除外），存的时候不写，所以没有「删消息」这个动作，和 Scratch 一样。

**声音**：规则照 scratch-vm 和 scratch-audio。一个角色连同克隆体，每个声音只有一个播放位：再放一次就从头来，克隆体放就把别人正放的接过去，一帧里放两次算一次。`等待播完` 等到放完、被停或者被接走，至少一帧。音量和音效各归各的（克隆体照抄一份），改了马上听得见，各占一帧。绿旗和停止清掉音效、停掉全部声音，音量不动，音量存进作品。克隆体没了，它在等着播完的声音跟着停，只是启动的接着响。塞进去的如果是拼出来的字，先按名字找自己的声音，再当编号，超出就绕回来。菜单里只有自己的声音；从别的角色粘过来的积木照样写着、放着原来那个。

浏览器要按过一下才让网页出声，`audio.ts wakeOnPress()` 在每次按下时把它叫醒，从后台回来也叫一次。

**只让本体生成一只**（GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东））

在「生命周期」找到「我是克隆体吗？」（am I a clone?）。在「当我上场时」下接「如果」，条件填「〔我是克隆体吗？〕不成立」，嘴里放「生成自己在我的位置」。本体读到假，执行生成。新来的一只也从同一顶帽子开始，读到真，跳过生成。克隆体再生成的也答真。

**生成**（原来叫克隆；三块积木都走 `vm.ts clone()`）：「生成〔谁〕在我的位置」的「我」是发起者，就是跑这块积木的那一个；「相对我的位置」从发起者的位置沿场景的 x、y 偏移，不看朝向；「绝对坐标」是发起者所在场景的坐标。位置之外的（方向、大小、造型、只归这个角色的变量）照抄原型那一刻的，不看发起者；变量里声明了能在生成时填、这块积木又填了的，用填的那个值（`given()`：发起者先把所有填的值算完，再有新的那一个，再启动帽子）。生出来启动的是「当我上场时」，和本体上场是同一顶帽子。要让克隆体做别的，给它一个能在生成时填的变量，在帽子下面判断。没有判断就生成自己的，会一直生下去。克隆体和本体共用脚本，这些各有一份，排在本体下面一层。绿旗和红色停止清掉全部克隆体。没有上限：一帧算了超过 1 秒，`app.ts` 停下来问「全部停下 / 接着跑」。

**值的持有**（[值和错误第 10 刀](workorders/values-errors.md#第-10-刀)，GPT-6〔小版本、变体未知〕· Codex · 2026-12-31 美东）。[value-holds.ts](../src/value-holds.ts) 的 `ValueHolds` 管一局里的角色引用和列表共享。`vm.ts assign()` 写变量时先拿新值再放旧值，同一只交回原处也不会中途析构。
- 每一层调用有一份 `CallValues`。参数进来时就持有，所以「跳转到」能把仅剩的一份递到下一层。`stack()` 和带下标的循环进来时用 `scope()` 记住外层，离开时恢复名字并放掉本层新增的值。可打断的嘴用 `mouth()` 借读外层的名字，只释放自己拿的那份。
- 等待后还要用原值的积木，用 `temporary()` 留住它们，在 `finally` 里放手。只用文字的询问先转成文字。玩家选择要把原值交给输出，所以排队期间另一段脚本在 `[1]` 后追加 2，选到的仍是 `[1]`。选项是角色时，认的仍是同一只，后来读 x 得到它最新的位置。
- 正常返回、退出、跳转和打断都走 `leave()`。停脚本、被替换、脚本所属实例下场或删除、停止全部走 `end()`，正在跑的生成器可以就此丢下。两条路都用 `CallValues.close()` 放掉尚在本层的暂存和绑定。

**角色引用**（[工单](workorders/lists.md)第 1 刀，Claude Code · 2026-12-31（美东），作品格式 1.64.0）：「我」的值是 `values.ts Actor`，只有两个 id：`actor` 是那一只自己的（本体就是它在作品里的 id，克隆体出生时领一个 GUID），`of` 是它的原型，写名字用。克隆序号、名字、坐标都不当身份。
- 找得到它的只有 `vm.ts whoIs()`。谁还在，由 `holders.ts` 数。舞台上算场景持有一份，离开舞台由 `dismiss()` 放手。变量、列表、调用和暂存照上一条各自持有，删变量由 `dropVariable()` 放手。归零那一刻放掉它自己变量里装着的，再叫一次 `onEnd`。两只互相存着的不会归零，没有找环。
- 离开舞台的那一只不在 `sprites` 里，所以不调度、不画、不碰，只能从引用读。
- 页面和游戏线程之间过的只有这两个 id，不算持有。页面还给游戏一个已经析构的，按断了算。名字每次写字时现查（`actors.nameOf`，两边各接自己的名单）。
- 存：在作品里的写 `{ actor }`，克隆体和删掉的本体写 `{ lost, of }`，重开后是断的，读它出一条提示，几个断的之间照样分得清谁是谁。存不改眼前这一局。

**按号码读角色属性**（[舞台积木第 14 刀](workorders/stage-blocks.md#第-14-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.97.0）。在「生命周期」取「…的 x 坐标」，把生成结果、名单项或「这只史莱姆」接到左边。点属性名改读 y、方向、大小、造型编号或名称，原来接的号码跟着走。「外观」的造型编号也能切成造型名称。

- `ACTOR_READS` 共用 `WHO`。每次求一次目标，`Vm.whom` 按实例认人，`attribute` 和角色自读共用。屏幕角色给自己的屏幕坐标，转镜头不改读数。造型编号从 1 起，造型名按当前造型 id 查，交出文字。接错值、号码失效或接到场景、导演时在来源标错。数字沿用 x 的 NaN，名称没有答案。已离场但有人持有的实例仍能读。

**列表**（[工单](workorders/lists.md)第 2 刀，Claude Code · 2026-12-31（美东），作品格式 1.72.0）：`values.ts ListValue`，里面只有 `items`，装单项值，不能再装列表或字典。数值库不认它，所以数的列表不是向量。
- 列表是值：「抄」、递给自制积木、克隆体照抄变量，得到的都是自己的一份。里面的角色引用照旧只是指着，不抄角色。追加、插入、替换和删除改的是插在 `CELL` 里的那个变量（`vm.ts changeList()` → `ValueHolds.splice()`）。
- 没改之前不真抄。`ValueHolds` 数每张表有几处拿着，包括等待选择的选项。只有这个变量拿着就原地改，代价只随改动涨（删前面的那一项，后面的要挪一格）；还有别处拿着就先抄一张再改，随表长涨。
- 表里每一项替它指着的角色算一份持有，同一只登记两次算两份。表的最后一处放手时，里面的一起放。从文件或页面进来的表先抄一份，由 `known()` 逐项认人。
- 「对于…里的每一个」（`control_foreach`）：开始时 `CallValues.each()` 留住那张表，走完、跳出、被停、下场才放，所以中途增删只影响下一次。这一项借用快照里的值，键是 `extraState.index`，和计数循环的 i 同一个写法。圈数照开始时的长度。
- 取、换、删的位置从 0 起。换和删遇到无效位置会提示，保留原表。取值和条件查询见下。
- 给页面看：整张表随每一帧的变量读数抄到页面线程，随表长涨。变量板上超过 4 项只写项数，点它看前 20 项（`app.ts seeList()`），不能打字改。
- 存：`{ list: [...] }`，里面逐项照别的值写；表里再有表的文件拒开。

**按位置查列表**（[列表第 3 刀](workorders/lists.md#第-3-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.93.0）。打开[追击](../experiments/lists/work.mjs)，点绿旗。按 Q 查空名单，莉莉娜说「没找到」。按 3 让七号登记，再按 Q，她只说七号的横坐标 30。按 5 让它走到 40，再按 Q 看位置。按 R 随机挑一位队员，两次显示同一位置。按 X 移除追击的第一笔登记。

- 确定有这一项时，用「〔列表〕第〔下标〕项」。可能没有时，从「控制」取「如果在〔列表〕找到第〔下标〕项」，从条件头拖出「这一项」。点 ＋ 展开「没找到」，点 − 收回。不接这条路时，没找到就继续往下走。
- `vm.ts lookup()` 对 `list_item` 和 `control_ifitem` 各算一次列表和下标。整数越界时直读提示位置和表长，`NO_ANSWER` 令使用它的整条指令跳过，单独点读也不交出假值。条件查询此时走「没找到」。非列表、非整数或不能读作位置的输入会标错，两条路都不走。0、假、空文字都能找到。
- `branch-blocks.ts` 用 `extraState.index` 标记来源。`output-blocks.ts` 只让这片 `op_index` 接进成功的 `DO` 及其内部。整段复制时换一套标识。移出一层只摘掉失去来源的片。查询不给「从本表移除这一项」提供登记。
- `flatten()` 只给成功嘴里接了线的项留位置，`CallValues` 随该分支持有和放手。替换原项或经过等待仍读到当时的值。若是角色号码，位置向那一只现查。跳出仍找外面的循环。

**按键查字典**（[列表第 4 刀](workorders/lists.md#第-4-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.95.0）。打开[积分与追击](../experiments/lists/dictionary.mjs)点绿旗。按 1 查小绿，第一次说「没找到」。按 2 记入 0 并查询，按 3 改为 12 并直读，按 4 删键后查询。按 5 试缺键直读，出错的块有提示，「读到」保留原值。按 6 同时查文字「7」和数 7。按 7 给同一角色定义的两个分身记 30、5，换队位，用先前抄的七号再加 2，得 32 / 5。按 8 对照原表和改过的副本，得 32 / 77。

- 在「变量 → 字典」取「空字典」，让一个变量抄它。把变量名直接接到「在…记…→…」或「删去…的键」。键和值都能接线。键槽里直接输入的是原样文字，数键接数字或算式，角色键接号码。文字按原文比，0 和负零算同一个数。表里再记同一个键会换值，删不存在的键不改表。
- 确定有这个键时直读「…中键…的值」。允许缺键时，从「控制」取「如果在…找到键…」，拖「这一项」进成功嘴，点 ＋ 展开「没找到」。没接字典或键用错类型时两支都不走。变量板点一下看前 20 对，文字键带引号。自制积木和点名都可声明字典输入和输出，查到的那一项按实际值验类型。
- [dictionary.ts](../src/dictionary.ts) 的 `pairs` 保存键值对。索引按需建在各线程本地，文字和数用原值，角色另按实例 id 找行。相等看每个键及对应的值，与写入次序无关。存档用 `{ dict: [[key, value], …] }`，拒绝重键。克隆作键、作值都随原号码记为失效，相同号码仍能查到那行。找得到那行与角色还在是两件事。
- `ValueHolds.change()` 与列表共用持有计数。共享时先分出副本。独占时新增和替换先拿起新键值再放开旧键值，删键还要移动后续行。抄字典不复制角色。动作带着的接收者也参与持有。

**从条件头拖出这只角色**（[列表第 5 刀](workorders/lists.md#第-5-刀)，同上）。在「控制」取「如果…那头是…」。点角色名选定义，从名字上拖出「这只史莱姆」，可拖多次。按 9 让莉莉娜从字典取回七号的号码。在成功嘴里把「选中」换成八号，等一拍，读出七号和「我」的 x，仍是 30 / -115。按 0 换用莉莉娜自己的号码试另一支。

- `control_ifrole` 记 `TARGET` 定义 id。`vm.ts matchRole()` 只取一次号码，按实例所属定义认人。本尊和它的分身都能命中，重名不串。失效号码或别的定义走「否则」，接错类型标输入。仍被持有的退场实例可辨认，能否接收点名到执行时再查。
- 列表、字典和角色判断共用 `BINDINGS`、`la_lookup` 和成功嘴的作用域。角色片跟随定义改名，接线时按角色号码验，显式抄出的值可以带走。外层算式搬出成功嘴时，只摘失去来源的片。

**按值查列表与插队**（[列表第 6–8 刀](workorders/lists.md#第-6-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东，作品格式 1.97.0）。在仓根执行 `node experiments/lists/chase.mjs tmp/追击名单.json`，打开[追击名单](../experiments/lists/chase.mjs)，点绿旗。按 1、1 防重复，按 3 读到 0。按 2 插入八号，再按 3 读到 1。按 4、5 看七号移动前后的 x、y，按 7、8 看方向和大小、造型编号和名称。按 6 查没入队的莉莉娜。按 9 试直读缺项，读到仍是 42。按 0 清空。

- 在「变量 → 列表」拿「里有吗」问真假，拿「在…的第几项」从值查首次出现的位置。反过来取值用「第…项」。和等号一样，槽里直接打 7 按数读，文字算式或变量给的「7」仍是文字。角色按实例比。`Vm.firstPosition` 只算一次列表和目标，按 `isEqual` 从头找。0 是找到，未找到时直读报错，使用这次答案的指令跳过。
- 在「控制」拿「如果在…找到…」，把头上的「位置」拖进成功嘴。点 ＋ 展开「没找到」。`control_ifposition` 和按下标查一样用 `extraState.index` 标来源，位置按数接线。等待和改表不改变这次读到的数。它不能用来「从本表移除这一项」。
- 「在…第…项前插入…」把变量名直接接到 `CELL`，0 插在最前，填列表长度等同追加。负数、非整数、超过长度、缺输入和嵌套容器都不改表。插入和追加走同一条抄值与持有路径。

**逐项时移除本次登记**（[插排第 11 刀](workorders/ports.md#第-11-刀)，GPT-6〔小版本、变体未知〕· Codex · 2027-01-01 美东）。把变量板上的名单名直接拖到逐项循环的列表槽。在循环里放「变量 → 列表 → 从本表移除这一项」，从循环头再拖一片「它」到这块的槽里。嵌套时，拖哪一层的「它」就改那一层的名单。移到循环前会断线，撤销能接回。只传进一个列表值时可以逐项读，执行移除会提示把名单名直接接到循环头。

- `list_removecurrent` 的 `ITEM` 接 `op_index`。运行时按本次调用、循环标识和快照中的轮次认登记。等过一拍仍认同一次。相邻两项都能移除，同一只登记两次也可只移除第二次。移出表不叫角色下场。
- `variable-cells.ts` 按实际格子跟踪正在遍历的循环。首次在快照覆盖的范围内插入、删除或替换，才给相应循环建一列原序号。删除移走对应序号。插入和替换写入 −1，后面的原登记随之移动。追加不进本轮。抄给另一格不带走这些记录，整格赋值后旧请求无效。已经移除的登记再次移除无事发生。
- `CallValues` 退出作用域或关闭调用时同时注销临时记录、放开快照，含跳出、提前退出和红停。比较和存档只看列表中的值。

**坐标和摄像机**（v0.2.57，[工单](workorders/scene.md)第 28 刀）：每个场景一个坐标系、一个摄像机（场景的 `VmSprite.camera`，画面中心在这个场景里的位置），导演没有。`vm.cameraOf(谁)` 按它在哪个场景给出那一个；每个摄像机在跟谁记在 `follows`。鼠标坐标（`pointerOf()`）、碰到鼠标、碰到边缘、随机位置、积木里的摄像机都用自己那一个；游戏里点到谁由 `spriteUnderPointer()` 逐个按各自的摄像机算。两边不在一个坐标系：碰不到；移到、面向、摄像机跟随不做，出一条提示。变量读数不跟着动。

**碰没碰到**：全在 `geometry.ts`，一张造型只有一个说法：放了碰撞框就看框，一个都没放就看画的不透明像素。`碰到` 角色、`碰到` 鼠标指针、点角色、拖角色都问它，所以答案一定一样。框 = 凸多边形，存的是造型像素里的顶点，几个凑成凹的；界面现在只画得出矩形。
- 两边都是框：按边找有没有一条把两个隔开，准的，和图多大无关。挨着不算碰到。
- 有一边看画：在两者共有的那一块里隔一小段看一个点。
- `碰到` 不分类别；「我的…碰到…的…」分，两边都有「任意」。点名问一个类别时，没有框的造型答没碰到。几何只比类别的 id，不知道名字是什么意思。类别的名单只管碰撞，别的机制不借用。
- 碰撞没有推开、弹开，由积木写。

**镜头内随机位置和镜头边缘**（[舞台第 15 刀](workorders/stage-blocks.md#第-15-刀)）。在「移到」选随机位置，`vm.target()` 在画面中取点再投回角色坐标，保留小数。「碰到」选镜头边缘，用画面里的造型外沿，刚好贴边算没越过。跟屏幕走的用屏幕坐标。「碰到边缘就反弹」仍留给物理引擎。

随内容变多而变贵的：求和、求积按上下限之间的个数；每次改动存整份作品，造型的图和声音也在里面；画和点按克隆体的个数；`碰到` 另一个角色，有一边没放框时按两者重叠的面积取样；克隆体多了，每只都要问一遍。
