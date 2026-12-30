// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。手册注册表，现行能力以程序为准。plan: 只在试验中展示。
// 一种操作只收录一次。code 为类型和可选的菜单值，输入以语义命名，跨主题陈列另指回同一组。
// Catalog data is a design sketch. One entry can expose several distinct, already existing operations.
const packages = [
 ['基本控制','#985007','语言','决定先做哪句、哪一段会运行，以及局部名字的有效范围。循环何时让出执行权，还要和运行时约定。'],
 ['值与状态','#965093','语言','基本运算和读写状态可以跨宿主。变量板和常量板负责编辑。每个角色或克隆各有几份值，由宿主的实例规则决定。'],
 ['数学','#087663','可移植库','按数学含义找函数，选好再给出对应的输入。求和、求积还要借用语言绑定下标。这里没有把尚未实现的张量和训练算子算进去。'],
 ['调用与消息','#6848a8','语言与运行时','例程、协程、广播和点名可以从这里找。普通调用与尾调用随作品出现，点名还在讨论。时钟、随机源、消息投递和任务调度要与宿主约定。'],
 ['二维舞台','#2164af','宿主','莉莉娜提供角色、造型、舞台、生成和碰撞。换一个引擎时分别核对坐标系、对象寿命和碰撞规则。'],
 ['输入','#07748c','宿主','按键和指针来自设备。指针在场景里的坐标还需要坐标变换。按下的瞬间和此刻按着要分开。'],
 ['声音','#a23964','宿主','播放和调音需要声音服务。“等待播完”还涉及脚本何时继续。'],
 ['观察','#486175','工具','显示或隐藏变量和广播的读数。这里的可见性属于舞台上的观察工具，和左栏陈列互不影响。']
];
const groups=[];
function group(pkg,name,note,rows){groups.push({pkg,name,note,items:rows.map(r=>{
 const [code,label,args='',alias='']=r.split('|');return {code,label,args,alias};
})})}
// Each placeholder names the role of its socket. The example keeps inputs by role, never by ordinal.
group(0,'循环','每次进循环前检查「直到」。次数只在进入时读取一次并四舍五入。一直重复没有后接口。选项变了，里面的两句和手调的数字照旧。',[
 'control_forever|一直重复||forever loop while true 无条件',
 'control_repeat|重复指定次数|[次数=10] 次|for repeat loop',
 'control_repeatuntil|重复直到|[条件=x 坐标 > 100]|until while loop 条件'
]);
group(0,'分支','加一支时保留原来那一支。撤去「否则」时，如果已有内容，先把它留在旁边。',[
 'control_if|如果|[条件=血量 < 1]|if','control_ifelse|如果 · 否则|[条件=血量 < 1]|if else'
]);
group(0,'按条件取值','只有被选中的输入才会求值。它可以放进算式里，和执行两段程序的分支分开。',['op_choose|如果|[条件=x > 0] 就取 [真值=x] 否则取 [假值=0]|choose']);
group(0,'做一段','这段程序能有自己的名字和局部变量。已经定义的自制积木、普通调用和尾调用随作品出现。',['procedures_do|做|[段名=更新位置]|do 局部']);
group(0,'退出','退出只离开当前调用或脚本。停止全部会影响别的脚本，单独陈列。',['control_stop:this|退出||return exit']);
group(0,'停止全部脚本','与退出共用底层类型，作用范围相差很大。建议保留单独入口。',['control_stop:all|停止全部脚本||stop all']);
group(1,'变量板','当前实例自己的状态。换克隆会看到各自的值。',['data_board|变量板||variable']);
group(1,'常量板','同种角色共享，作者可调，脚本只读。',['data_constantboard|常量板||constant']);
group(1,'改变量','两个动作可复用同一个目标和数值。保留变量小积木，切换的是动作。',['data_setcell|设为|[数=10]|set','data_changecell|增加|[数=10]|change']);
group(1,'四则运算','保留左右两棵算式，换符号。',['op_add|＋||+ 加 add','op_subtract|−||- 减 subtract','op_multiply|×||* 乘 multiply','op_divide|÷||/ 除 divide']);
group(1,'比较','比较共用两个输入，外形始终表示真假。',['op_gt|>||大于','op_lt|<||小于','op_equals|=||等于','op_ge|≥||大于等于','op_le|≤||小于等于','op_ne|≠||不等于']);
group(1,'组合条件','与、或都会按需检查右边的条件，左边已经决定结果就跳过右边。',['op_and|与||and','op_or|或||or']);
group(1,'条件取反','只有一个条件。',['op_not|不成立|[条件=已经落地]|not']);
group(1,'连接文字','拼接两段文字。',['op_join|连接|[前=得分] 和 [后=20]|join']);
group(1,'文字模板','模板里的名字决定有哪些输入。',['op_format|文字|[模板=得分 {分数}]|format']);
group(2,'取整与拆数','round 和现有的四舍五入都走 Math.round。目录给同一个入口，旧名字仍能搜到。',['op_round|四舍五入|[数=2.7]|round','op_floor|向下取整|[数=2.7]|floor','op_ceil|向上取整|[数=2.7]|ceil','op_fn1:trunc|截去小数|[数=2.7]','op_fn1:fract|小数部分|[数=2.7]']);
group(2,'符号与绝对值','负号、绝对值、取符号都作用在同一个数上。',['op_negate|取负|[数=-3]','op_abs|绝对值|[数=-3]|abs','op_fn1:sign|符号|[数=-3]']);
group(2,'余数','与除法相关，但单独列出除数和被除数。',['op_mod|余数|[数=13] 除以 [除数=5]|mod']);
group(2,'大小与范围','输入的意义要保留。最小和最大可选两个或三个数，clamp 的上下限另有名字。',[
 'op_fn2:min|min · 两数|[数=5] [第二=8]','op_fn3:min|min · 三数|[数=5] [第二=8] [第三=12]','op_fn2:max|max · 两数|[数=5] [第二=8]','op_fn3:max|max · 三数|[数=5] [第二=8] [第三=12]','op_fn3:clamp|clamp|[数=5] 限在 [下限=0] 到 [上限=10]|限制'
]);
group(2,'幂与根','同一个数可以求幂或开方。指数和根次分别保留。',['op_power|乘方|[数=9] 的 [指数=2] 次方|power','op_sqrt|平方根|[数=9]|sqrt','op_root|开方|[数=9] 的 [根次=3] 次方根|root']);
group(2,'指数与对数','按底数和含义选。选择任意底后才出现底数。',['op_fn1:exp|exp|[数=8]','op_fn1:ln|ln|[数=8]','op_fn1:log|log₁₀|[数=8]','op_log|指定底数|以 [底数=2] 为底，取 [数=8] 的对数']);
group(2,'三角函数','普通三角函数以弧度为输入。反三角函数返回角。atan2 用两个坐标，归到方向与长度。','sin cos tan cot sec csc arcsin arccos arctan'.split(' ').map(f=>'op_fn1:'+f+'|'+f+'|['+(f.startsWith('arc')?'比值=0.5':'弧度=1')+']'));
group(2,'方向与长度','保留 x、y 的实际含义。atan2 先写 y 再写 x，hypot 先写 x 再写 y。换成三维长度再出现 z。',['op_fn2:atan2|atan2|y [y=4] x [x=3]','op_fn2:hypot|hypot · 平面|x [x=3] y [y=4]','op_fn3:hypot|hypot · 空间|x [x=3] y [y=4] z [z=12]']);
group(2,'插值与阶跃','插值读起点、终点和比例。阶跃读边界与采样位置，不能只按槽的顺序搬值。',['op_fn3:lerp|lerp|从 [起点=2] 到 [终点=8] 比例 [比例=0.5]','op_fn2:step|step|边界 [边界=0] 位置 [位置=0.5]','op_fn3:smoothstep|smoothstep|从 [左界=0] 到 [右界=1] 位置 [位置=0.5]']);
group(2,'双曲函数','双曲和反双曲函数可以独立成组。','sinh cosh tanh asinh acosh atanh'.split(' ').map(f=>'op_fn1:'+f+'|'+f+'|[数=0.5]'));
group(2,'角度换算','输入角度，得到弧度。',['op_degrees|度转弧度|[度=90] °|degrees']);
group(2,'数学常数','圆周率和自然常数。',['op_constant:pi|π||pi','op_constant:e|e']);
group(2,'求和与求积','每一项都能读到同一个下标。一次求出一个值，中间不逐圈让出一帧。放在数学包，保留表达式和下标绑定。',['op_sum|∑ 求和|i 从 [下界=1] 到 [上界=10] 每项 [式子=i × i]|sum','op_product|∏ 求积|i 从 [下界=1] 到 [上界=10] 每项 [式子=i × i]|product']);
group(3,'等待','时间、条件和消息都让当前脚本停一下。等待消息等下一次投递，和循环体被消息打断是两件事。',['control_wait|等待|[时长=1] 秒|wait','control_waituntil|等待条件|[条件=已经落地]|wait until','event_waitreceived|等待广播|[消息=开局]|wait receive']);
group(3,'收到消息时','新脚本的入口。和脚本中途等消息分开。',['event_received|当接收到|[消息=开局]']);
group(3,'广播','同一条消息能唤起多段接收脚本。下拉试「广播」「广播并等待」和「广播给自己」，看接收者和下一句各有什么变化。',['event_broadcast|广播|[消息=开局]','event_broadcastwait|广播并等待|[消息=开局]','event_broadcastself|广播给自己|[消息=开局]']);
group(3,'允许打断','这段程序在里面等着的时候也可能被广播打断。「重复直到」只能到循环头再看条件。',['control_interruptible|可以被打断|收到 [消息=结束] 时']);
group(3,'随机数','两次输入相同也可能得出不同结果。换宿主要约定随机源。',['op_random|取随机数|从 [下界=1] 到 [上界=10]|random']);
group(4,'上场时','当角色或场景上场时开始一段脚本。',['event_onstage|当我上场时||绿旗']);
group(4,'说话','选时长后显示秒数。说完再继续的行为要能从块面读出来。',['looks_say|说|[文字=你好！]|泡泡 say','looks_sayfor|说一会儿|[文字=你好！] [时长=2] 秒|泡泡']);
group(4,'移动','沿当前方向走一段距离。',['motion_move|移动|[步数=10] 步']);
group(4,'转向','同一个角度换左右方向。',['motion_turnright|右转|[角度=15] 度','motion_turnleft|左转|[角度=15] 度']);
group(4,'移到','先选去某个目标还是给坐标。滑行另有时长。',['motion_gototarget|移到目标|[目标=鼠标指针]','motion_goto|移到坐标|x [x=0] y [y=0]','motion_glide|滑行到|x [x=0] y [y=0] 用 [时长=1] 秒']);
group(4,'面向','指定方向和指定目标需要不同输入。',['motion_point|面向角度|[角度=90] 度','motion_pointtowards|面向目标|[目标=鼠标指针]']);
group(4,'改坐标','选择轴和动作，保留位移或坐标的输入。',['motion_changex|x 增加|[数=10]','motion_changey|y 增加|[数=10]','motion_setx|x 设为|[数=10]','motion_sety|y 设为|[数=10]']);
group(4,'旋转方式','控制画面如何随方向旋转。',['motion_rotationstyle|旋转方式|[方式=左右翻转]']);
group(4,'读角色属性','读这只角色的状态，保留具体属性名。',['motion_x|x 坐标','motion_y|y 坐标','motion_direction|方向','looks_size|大小','looks_costumenumber|造型编号']);
group(4,'显示与隐藏','操作的是角色。',['looks_show|显示角色','looks_hide|隐藏角色']);
group(4,'切换造型','指定造型与按顺序切换。',['looks_costume|换成造型|[造型=走路]','looks_nextcostume|下一个造型']);
group(4,'改大小','相对和绝对数值要明写。',['looks_changesize|大小增加|[数=10]','looks_setsize|大小设为|[数=10] %']);
group(4,'碰撞','选分类碰撞后露出双方的碰撞类别。',['sensing_touching|碰到|[目标=史莱姆] ?','sensing_touchingcategory|按类别碰撞|我的 [自己=剑] 碰到 [目标=史莱姆] 的 [对方=身体] ?']);
group(4,'生成','目标和出生参数保留，位置规则要显式。相对偏移和绝对坐标分开存放。',['control_clone|在我这里生成|[角色=史莱姆]','control_clonerelative|相对位置生成|[角色=史莱姆] Δx [dx=10] Δy [dy=0]','control_cloneabsolute|绝对位置生成|[角色=史莱姆] x [x=0] y [y=0]']);
group(4,'删除此克隆体','删除正在运行的克隆体，单列。',['control_deleteclone|删除此克隆体']);
group(4,'上场与下场','变更场上对象。',['scene_enter|让它上场|[目标=史莱姆]','scene_leave|让它下场|[目标=史莱姆]']);
group(4,'切换场景','更换当前演出的场景。',['scene_switch|换场|[场景=森林]']);
group(4,'移动摄像机','移到固定位置或跟随目标。',['camera_goto|摄像机移到|x [x=0] y [y=0]','camera_follow|摄像机跟随|[角色=莉莉娜]']);
group(4,'读摄像机坐标','读摄像机的位置。',['camera_x|摄像机 x 坐标','camera_y|摄像机 y 坐标']);
group(5,'按键时','按键触发一次脚本。',['event_key|当按下|[按键=空格] 键']);
group(5,'点击角色时','角色点击需要舞台做命中检测。',['event_click|当角色被点击']);
group(5,'检查按键','读此刻的输入状态，和启动脚本的事件帽分开。',['sensing_key|按着键吗|[按键=空格]','sensing_mousedown|按着鼠标吗']);
group(5,'指针坐标','指针在场景中的位置。',['sensing_mousex|鼠标 x 坐标','sensing_mousey|鼠标 y 坐标']);
group(6,'播放','是否等待播完要写回积木。',['sound_play|播放声音|[声音=铃声]','sound_playuntildone|播放并等待播完|[声音=铃声]']);
group(6,'停止所有声音','作用于全部声音，单列。',['sound_stopall|停止所有声音']);
group(6,'音效','保留音效种类和值。',['sound_changeeffect|音效增加|[效果=音调] [数=10]','sound_seteffect|音效设为|[效果=音调] [数=10]']);
group(6,'清除音效','清空效果。',['sound_cleareffects|清除音效']);
group(6,'音量','设为和增加都写回动作名。',['sound_changevolume|音量增加|[数=10]','sound_setvolume|音量设为|[数=10] %']);
group(6,'读音量','取值和修改分开。',['sound_volume|音量']);
group(7,'变量读数','显示和隐藏同一变量的舞台读数。',['data_showcell|显示变量|[变量=分数]','data_hidecell|隐藏变量|[变量=分数]']);
group(7,'广播读数','舞台上的广播观察工具。',['event_showmessages|显示广播','event_hidemessages|隐藏广播']);
// 手册中的激活函数。按同类计算共用一个菜单。别名进入搜索，数学库已有的函数标明对应项。
// 对照 PyTorch nn、Keras activations 与 GLU 变体，范围和参数见 README。
packages.push(['机器学习','#78369a','激活函数试验','用「神经元」找激活函数。示例只算激活这一步，输入已经是加权和，权重、偏置与训练另计。']);
const mathSections=[
 ['数与运算',['四则运算','取整与拆数','符号与绝对值','余数','大小与范围']],
 ['代数',['幂与根','指数与对数']],
 ['常数与单位',['数学常数','角度换算']],
 ['三角与双曲',['三角函数','双曲函数']],
 ['几何与向量',['方向与长度']],
 ['数值方法',['插值与阶跃']],
 ['有限序列',['求和与求积']]
];
function activationGroup(name,mode,table){
 groups.push({pkg:8,name,mode,note:'',items:table.map(([fn,hint,alias='',uses])=>({
  code:'plan:ml:'+fn,label:fn+' 神经元',fn,hint,args:'',alias:'ml 激活函数 '+alias,...(uses?{uses}:{})
 }))});
}
activationGroup('整流','scalar',[
 ['ReLU','负数归零，正数保留。和 max(x, 0) 一样。'],
 ['ReLU6','把输出夹在 0 和 6 之间。'],
 ['LeakyReLU','负半轴保留 1% 的斜率。','leaky_relu'],
 ['PReLU','负半轴的斜率可学习，这里固定为 0.25。'],
 ['RReLU','训练时随机选负斜率。这里展示推理时两端 1/8 和 1/3 的均值。']
]);
activationGroup('指数整流','scalar',[
 ['ELU','负半轴向 −1 靠近。示例取 α = 1。'],
 ['CELU','零点两边的斜率连续。示例取 α = 2。'],
 ['SELU','指数整流后再缩放，正半轴的斜率约为 1.051。']
]);
activationGroup('平滑开关','scalar',[
 ['GELU','用标准正态分布的累积概率为输入加权。图中用数值近似。'],
 ['SiLU','把 x 乘以 Sigmoid(x)。也叫 Swish。','Swish'],
 ['Mish','把 x 乘以 Tanh(Softplus(x))。'],
 ['Hardswish','用折线近似开关，再乘以输入。','HardSiLU HardSwish hard_silu hard_swish']
]);
activationGroup('压缩范围','scalar',[
 ['Sigmoid','把一个数压到 0 和 1 之间。','logistic'],
 ['LogSigmoid','直接算 Sigmoid 的自然对数。','log_sigmoid'],
 ['Hardsigmoid','从 −3 到 3 线性升高，两端封顶。','hard_sigmoid'],
 ['SparseSigmoid','从 −1 到 1 线性升高，两端封顶。','sparse_sigmoid'],
 ['Tanh','以 0 为中心，输出在 −1 和 1 之间。','双曲正切','op_fn1:tanh'],
 ['Hardtanh','用 clamp(x, −1, 1) 可以得到同一条曲线。','hard_tanh'],
 ['Softsign','输入除以 1 加上输入的绝对值。','soft_sign']
]);
activationGroup('正值输出','scalar',[
 ['Softplus','平滑地从接近 0 过渡到接近 x。示例取 β = 1。'],
 ['SparsePlus','小于等于 −1 时为零，大于等于 1 时原样通过，中间用抛物线连接。','sparse_plus'],
 ['Squareplus','用平方根平滑整流，示例取 b = 4。','square_plus'],
 ['Exponential','计算 e 的 x 次方。','exp 指数','op_fn1:exp']
]);
activationGroup('阈值与收缩','scalar',[
 ['Linear','原样返回输入，可以与其他函数对照。','identity 恒等'],
 ['Step','达到 0 就输出 1，否则输出 0。对应 step(0, x)。','binary step 阶跃','op_fn2:step'],
 ['Threshold','大于 1 时保留输入，其他情况输出 0。'],
 ['Hardshrink','绝对值不超过 0.5 时归零，其余保留。','hard_shrink'],
 ['Softshrink','向 0 缩短 0.5，到 0 为止。','soft_shrink'],
 ['Tanhshrink','从 x 中减去 Tanh(x)。','tanh_shrink']
]);
activationGroup('门控','gate',[
 ['GLU','值乘以 Sigmoid(门)。用两个输入展示分成两半后的单个位置。'],
 ['ReGLU','值乘以 ReLU(门)。'],
 ['GEGLU','值乘以 GELU(门)。'],
 ['SwiGLU','值乘以 SiLU(门)，示例取 β = 1。']
]);
activationGroup('整组归一化','vector',[
 ['Softmax','整组一起换算成比例，总和为 1。分数越大，占比越大。'],
 ['Softmin','整组比例和为 1。分数越小，占比越大。'],
 ['LogSoftmax','对每个 Softmax 比例取自然对数。显示的是对数。','log_softmax'],
 ['Softmax2d','固定图像中的一个像素，只比较这个位置的三个通道。'],
 ['Sparsemax','把这组数投影到概率单纯形。部分分量可以恰好等于零。']
]);
// 搜索另一门语言里的名字也能找到同一项。以下是对应算式或特例。
const related={
 'op_fn3:lerp':'GLSL mix','op_fn3:clamp':'GLSL clamp','op_fn2:step':'GLSL step','op_fn3:smoothstep':'GLSL smoothstep',
 'op_fn2:hypot':'GLSL length','op_fn3:hypot':'GLSL length','op_fn2:max':'GLSL max','op_fn1:fract':'GLSL fract'
};
for(const g of groups)for(const e of g.items)if(related[e.code])e.alias+=' '+related[e.code];
// Additional variants are explicitly outside the count of existing blocks.
const loops=groups[0].items;
loops.push({code:'plan:for',label:'下标 i · 试案',args:'从 [起点=1] 到 [终点=10]',alias:'for i'},
 {code:'plan:each',label:'逐项 · 试案',args:'[列表=步数表]',alias:'foreach item 遍历'},
 {code:'plan:kv',label:'逐对 · 试案',args:'[字典=价格表]',alias:'foreach key value k v 键值'});
const names={'plan:for':['i'],'plan:each':['item'],'plan:kv':['k','v']};
// 发现清单按“可能没有想到的做法”选取。每条用同一操作的 id 指回原登记项。
const discovery={
 'plan:ml:ReLU':'负数能不能直接归零？',
 'plan:ml:Sigmoid':'怎样把一个数压到 0 和 1 之间？',
 'plan:ml:Softmax':'怎样让几个选项分完 100%？',
 'plan:ml:GLU':'用一个数控制另一个数能通过多少',
 event_received:'几段脚本怎样一起开始？',
 event_broadcast:'让所有接收者开工，自己继续',
 event_broadcastwait:'等这一批接收脚本结束再往下走',
 event_waitreceived:'在半路等下一次消息',
 control_interruptible:'正在等待时也能打断吗？',
 control_forever:'重复做下去',
 control_repeatuntil:'何时停？让循环每圈自己看',
 control_ifelse:'两种情况分别怎么办？',
 procedures_do:'这一小段能有自己的名字吗？',
 data_board:'两只史莱姆各剩多少血？',
 data_constantboard:'只调一次，让所有克隆都读到',
 op_choose:'算式中也可以有条件',
 'op_fn3:clamp': '把数限制在一个范围',
 op_sum:'不写循环也能累加一串数',
 'op_fn3:lerp':'两个值之间走到一半',
 op_sqrt:'根号里面还能再放分数',
 looks_say:'让角色说出刚算出的数',
 looks_sayfor:'显示一会儿，再继续',
 event_onstage:'谁来启动这段程序？',
 control_clone:'同一个角色怎么同时出现两只？',
 event_click:'点一下角色就能开始',
 sensing_key:'按住和按下有什么区别？',
 sound_playuntildone:'最后一个音结束再继续',
 event_showmessages:'看看谁在发消息',
 data_showcell:'不打断脚本也能看数值'
};
const picks=Object.keys(discovery);
const presets={'全库':'222222222','发现':'111111111','搭网络':'222110012'};
// Cross-list an existing group, preserving the same example and identity.
const cross={2:['四则运算'],3:['做一段','退出'],4:['四则运算']};
export {packages,groups,names,discovery,picks,presets,cross,mathSections};
