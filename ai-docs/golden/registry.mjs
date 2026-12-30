// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。手册注册表，现行能力以程序为准。plan: 只在试验中展示。
// 一种操作只收录一次。code 为类型和可选的菜单值，输入以语义命名，跨主题陈列另指回同一组。
// Catalog data is a design sketch. One entry can expose several distinct, already existing operations.
const packages = [
 ['基本控制','#985007','语言','决定先做哪句、哪一段会运行，以及局部名字的有效范围。循环何时让出执行权，还要和运行时约定。'],
 ['值与状态','#965093','语言','基本运算和读写状态可以跨宿主。变量板和常量板负责编辑。每个角色或克隆各有几份值，由宿主的实例规则决定。'],
 ['数学','#087663','可移植库','按数学含义找函数，选好再给出对应的输入。求和、求积还要借用语言绑定下标。一元响应曲线只有一个主输入，参数可调。矩阵是手册试算。'],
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
group(1,'导入板','手动导入全局变量。还没有连线也保留导入并保护源变量。',['data_importboard|全局变量导入板||import board']);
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
const mathSections=[
 ['数与运算',['四则运算','取整与拆数','符号与绝对值','余数','大小与范围']],
 ['代数',['幂与根','指数与对数']],
 ['常数与单位',['数学常数','角度换算']],
 ['三角与双曲',['三角函数','双曲函数']],
 ['几何与向量',['方向与长度']],
 ['数值方法',['插值与阶跃']],
 ['有限序列',['求和与求积']]
];
// 样稿里的名字对应程序里的名字（src/calc.ts 的 CURVES）。Claude Opus 5.6 · Claude Code · 2026-12-29，曲线接进编辑器时加。
const curveIds={"Step": "step", "ReLU": "relu", "Sigmoid": "sigmoid", "Tanh": "tanh", "Softplus": "softplus", "SiLU": "silu", "GELU": "gelu_tanh", "LIF": "lif_rate", "Hill": "hill", "Michaelis": "michaelis_menten", "Call": "call_payoff", "Discount": "discount", "Spring": "spring", "Resonance": "resonance", "Relax": "maxwell", "Weibull": "weibull", "Holling": "holling2", "Growth": "logistic_growth"};
// [name, display, input [meaning,min,max,initial,step], parameters, equation, interpretation, search terms]
function curves(name,table){
 mathSections.at(-1)[1].push(name);
 groups.push({pkg:2,name,note:'',items:table.map(([fn,label,x,params,formula,hint,alias=''])=>({
  code:'op_curve:'+curveIds[fn],fn,label,x,params,formula,hint,args:'',alias:name+' '+fn+' '+alias+(name==='神经激活'?' 神经元 '+label+'神经元 机器学习 ML activation':'')
 }))})
}
mathSections.push(['一元响应曲线',[]]);
const signed=['输入 x',-5,5,1,.01], positive=label=>[label,0,10,2,.01];
curves('神经激活',[
 ['Step','阶跃',signed,[['阈值 θ',-3,3,0,.1]],'x ≥ θ 时为 1，否则为 0','观察恰好等于阈值的那一点。','阈值 binary step'],
 ['ReLU','ReLU',signed,[['负侧斜率 α',0,1,0,.01]],'x ≥ 0 时取 x，否则取 αx','α = 0 是 ReLU。调高一点得到 Leaky ReLU，负输入也有坡度。','LeakyReLU 整流'],
 ['Sigmoid','Sigmoid',signed,[['陡度 β',.1,6,1,.1]],'1 / (1 + exp(−βx))','有限实数映到 0 与 1 之间。零处总是半开。','logistic 逻辑函数'],
 ['Tanh','tanh',signed,[],'tanh(x) = 2 sigmoid(2x) − 1','正负对称，零点不偏移。也能从双曲函数找到。','双曲正切'],
 ['Softplus','Softplus',signed,[['锐度 β',.2,10,1,.1]],'ln(1 + exp(βx)) / β','调大 β，弯道越来越像 ReLU 的折角。斜率是 sigmoid(βx)。'],
 ['SiLU','SiLU / Swish',signed,[['陡度 β',0,5,1,.1]],'x · sigmoid(βx)','β = 1 是 SiLU。试负半轴，看看开关怎样由输入本身控制。','Swish'],
 ['GELU','GELU（tanh 近似）',signed,[],'x · Φ(x)    Φ 为标准正态累积分布函数','与 SiLU 对照。手册采用 tanh 近似，正式算子应区分精确式与近似式。']
]);
curves('神经生理',[
 ['LIF','LIF 放电频率',['相对电流 x',0,5,2,.01],[['膜时间常数 ms',5,40,20,1],['不应期 ms',1,10,2,.5]],'x ≤ 1 时为 0，否则为 1000 / (tᵣ + τ ln(x/(x−1))) Hz','恒定电流除以阈电流，复位到静息电位。纵轴是长时间平均每秒放电数。不应期限制最高频率。简化模型，未拟合人脑数据。','人脑 神经元 神经科学 频率 f-I 积分发放 脉冲']
]);
curves('生物化学',[
 ['Hill','Hill 激活',positive('浓度 c'),[['半响应 K',.1,6,2,.1],['希尔系数 n',.5,8,2,.1]],'cⁿ / (Kⁿ + cⁿ)','c = K 时总是半开。调 n 改变陡度，n 不直接等于结合位点数。示意相对响应。','协同 配体 蛋白质 希尔'],
 ['Michaelis','米氏酶速率',positive('底物浓度 S'),[['极限速率 V',.1,8,2,.1],['半速浓度 K',.1,8,2,.1]],'V S / (K + S)','单底物米氏模型的初速。底物再多也受酶处理能力限制。与 Holling II 默认曲线重合。','Michaelis Menten 米氏 米曼 酶动力学 蛋白质']
]);
curves('金融',[
 ['Call','看涨期权到期支付',positive('到期价格 S'),[['行权价 K',0,10,4,.1]],'max(S − K, 0)','把 ReLU 的折角右移到行权价。每单位多头合约的到期支付，未扣权利金。','call payoff 欧式期权'],
 ['Discount','连续贴现',positive('年数 t'),[['年利率 r',-.1,.5,.1,.01]],'exp(−r t)','恒定连续复利下，未来 1 元的现值。试 r = 0 或负利率。','discount 现值 折现']
]);
curves('机械',[
 ['Spring','弹簧回复力',['位移 x',-5,5,1,.01],[['刚度 k',.1,5,2,.1]],'−k x','线性弹性范围内，力总指向平衡点。','Hooke 胡克'],
 ['Resonance','受迫振动放大率',['频率比 r',0,3,1,.002],[['阻尼比 ζ',.02,1,.2,.01]],'1 / √((1 − r²)² + (2ζr)²)','线性单自由度系统受简谐力，稳态振幅除以静位移。r 是驱动频率与固有频率之比。调阻尼看峰值移动。','resonance 共振 振子']
]);
curves('材料',[
 ['Relax','Maxwell 应力松弛',positive('时间 t'),[['松弛时间 τ',.1,10,2,.1]],'exp(−t / τ)','施加阶跃应变后保持不动。单一 Maxwell 模型中剩余应力占初始值的比例。','黏弹性 聚合物'],
 ['Weibull','Weibull 断裂概率',positive('应力 σ'),[['尺度 σ₀',.2,8,4,.1],['形状 m',.5,12,4,.1]],'1 − exp(−(σ / σ₀)ᵐ)','同尺寸同载荷方式下的两参数模型。σ = σ₀ 时约 63.2% 已断裂。示意分布，不用于工程判定。','陶瓷 脆性 威布尔']
]);
curves('生态',[
 ['Holling','Holling II 捕食率',positive('猎物密度 N'),[['搜寻率 a',.1,3,1,.1],['处理时间 h',.1,2,.5,.05]],'a N / (1 + a h N)','每个捕食者单位时间的捕获数。处理时间决定上限 1/h。与米氏同形，K = 1/(ah)。','Holling II 功能反应 捕食'],
 ['Growth','种群净增长率',positive('种群数量 N'),[['内禀增长率 r',.1,2,1,.1],['环境容量 K',1,10,8,.1]],'dN/dt = r N (1 − N/K)','纵轴是整个种群每单位时间的净增量。N = K/2 时最大，超过 K 后为负。','logistic Verhulst 逻辑斯蒂']
]);
mathSections.push(['张量 · 手册试算',['矩阵与表象']]);
groups.push({pkg:2,name:'矩阵与表象',note:'',items:['泡利矩阵','γ 矩阵','矩阵指数','看中间值'].map((label,i)=>({
 code:'plan:tensor:'+i,label,lab:true,args:'',alias:'张量 Pauli gamma Clifford Dirac Weyl expm 矩阵指数 保利 伽马'
}))});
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
 'op_curve:relu':'负数能不能直接归零？',
 'op_curve:sigmoid':'怎样把一个数压到 0 和 1 之间？',
 'op_curve:lif_rate':'电流加倍，每秒放电数也翻倍吗？',
 'op_curve:hill':'蛋白质的响应能有多像开关？',
 'op_curve:holling2':'猎物再多，为什么也吃不快？',
 'op_curve:resonance':'为何有些频率会摇得特别厉害？',
 'op_curve:weibull':'同一批材料为什么有的先断？',
 'op_curve:call_payoff':'期权的折角跟 ReLU 有什么关系？',
 'plan:tensor:3':'不拆开算式，能单看里面这块吗？',
 'plan:tensor:2':'零矩阵取指数会得到什么？',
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
const presets={'全库':'22222222','发现':'11111111','搭网络':'22211001'};
// Cross-list an existing group, preserving the same example and identity.
const cross={2:['四则运算'],3:['做一段','退出'],4:['四则运算']};
export {packages,groups,names,discovery,picks,presets,cross,mathSections};
