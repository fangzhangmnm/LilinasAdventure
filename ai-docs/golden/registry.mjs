// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。手册注册表，现行能力以程序为准。plan: 只在试验中展示。
// 供应商和展位、与程序对账由 Claude Code 同日加。
// 一种操作只收录一次。code 为类型和可选的菜单值，输入以语义命名，跨主题陈列另指回同一组。
// Catalog data is a design sketch. One entry can expose several distinct, already existing operations.
import {STANDS} from '../../src/shelves.ts';
const groups=[];
function group(name,note,rows){groups.push({name,note,items:rows.map(r=>{
 const [code,label,args='',alias='']=r.split('|');return {code,label,args,alias};
})})}
// Each placeholder names the role of its socket. The example keeps inputs by role, never by ordinal.
group('循环','「当…时」每圈开始前检查，「重复…直到」做完一圈才检查。次数只在进入时读取一次并四舍五入。一直重复没有后接口。「每一帧」「每一拍」也能换成每几帧、每几拍。别的循环平时不等，选中以后能选多久一次，选了就写进那句话里。一圈里等掉的时间算在里面。「每一帧」也能换成「一直重复」，就是不等。选项变了，里面的两句和手调的数字照旧。',[
 'control_forever|每一帧||每一拍 每几帧 每几拍 一直重复 main loop 主循环 forever loop while true 无条件',
 'control_repeat|重复指定次数|[次数=10] 次|for repeat loop',
 'control_while|当…时重复|[条件=x 坐标 < 100]|while loop 条件 先查',
 'control_dountil|重复，直到…|直到 [条件=x 坐标 > 100]|先做再问 do until loop 条件 先做 重复直到',
 'control_for|让 i 从…数到…|从 [起点=1] 数到 [终点=10] ＋ − 收着：每次加 [步长=1]|计数循环 for i range product itertools 多维 双重循环 步长'
]);
group('分支','从上往下问，做第一个成立的那一支。第一行的「＋」加一支「否则如果」或者「否则」，其他行的「−」拿掉那一行。拿掉的那支里有积木，先放在旁边。',[
 'control_if|如果|[条件=血量 < 1] ＋|if','control_if:else|如果 · 否则|[条件=血量 < 1] ＋ · 否则 −|if else elif 否则如果'
]);
group('switch','按值选一段，做从上往下第一支相同的，做完就出去，不会漏到下一支。加减分支和「如果」一样：第一行的「＋」加，其他行的「−」拿掉。',['control_switch|看 …… 是 ……|[值=状态] ＋ 是 1 −、是 2 −、否则 −|switch case default 多选一']);
group('按条件取值','只有被选中的输入才会求值。它可以放进算式里，和执行两段程序的分支分开。',['op_choose|如果|[条件=x > 0] 就取 [真值=x] 否则取 [假值=0]|choose']);
group('做一段','这段程序能有自己的名字和局部变量。自制积木可声明输入类型和具名输出，其他角色能沿用同一声明。定义、普通调用、尾调用和返回随作品出现。从调用下沿拖出答案，同名看圆点。拖几次都只读这一次的答案。点「新建点名」，在接收帽下搭自己的做法。需要回答时给点名加输出，用「返回」一次答齐。别处用「能…吗？」问一只角色有没有接，再用「让…」给它下命令，从下沿拖出这次的答案。也可以点「让」选「如果是指定角色」或「试着让」，只填一次目标。点「＋」展开「否则」或「没接到」。',['procedures_do|做|[段名=更新位置]|do 局部']);
group('动作','自制积木可以先交给别人，到时候再调用。从「定义」上的名字拖出来，放进自制积木的参数或变量里。给几个值由调用的一方定，先给没有平时的值的参数，有的可以不给。和定义对不上时说明原因，不调用。',['procedures_callaction|调用|[动作=走] 给 [值=7] ＋ −||回调 函数引用 callback']);
group('跳出循环','离开最里面的一层循环，不等这一圈的时间。多维的「让 i 从…数到…」整块离开。自制积木里只认它自己里面的循环。',['control_break|跳出循环||break']);
group('查询列表','从第 0 项起查一次。按下标拖「这一项」，按值拖第一次找到的「位置」。只能拖进找到时执行的那一支。点＋展开「没找到」。下标不是整数或接错列表时两支都不走。',['control_ifitem|如果在|[列表=追击] 找到第 [下标=0] 项 ＋|lookup if let 下标 没找到','control_ifposition|如果在|[列表=追击] 找到 [值=七号] ＋|按值查位置 index of']);
group('查询字典','键槽里直接打 7 是文字，接数字积木 7 是数。找到时可拖出这一项，点＋展开没找到。',['control_ifkey|如果在|[字典=积分表] 找到键 [键=小绿] ＋|dictionary lookup 查询 没找到']);
group('辨认角色','从菜单选角色，拖这个名字到成功分支里。选的是角色定义，拿到的是本次匹配的那一只。它能否接收点名还要另查。',['control_ifrole|如果|[号码=出手人] 那头是 史莱姆 ▾ ＋|sprite role identity 是不是 这只']);
group('逐个取','从列表的第一项走到最后一项，名字可以改，拖下来用。进循环时列表是什么样就走什么样，中途加的、删的下次再算。',['control_foreach|逐个取|[列表=队伍] 里的每一个 它|foreach for in 遍历']);
group('return','只离开当前调用或脚本。',['control_stop:this|return||退出 exit']);
group('变量板','当前实例自己的状态。换克隆会看到各自的值。',['data_board|变量板||variable']);
group('导入板','手动导入全局变量。还没有连线也保留导入并保护源变量。',['data_importboard|全局变量导入板||import board']);
group('常量板','同种角色共享，作者可调，脚本只读。',['data_constantboard|常量板||constant']);
group('改变量','让甲抄选中，甲就记住这一刻的值。抄角色号码，仍是那一只。抄动作，调用时才执行。换成增加时保留两边的接线。',['data_setcell|让|[变量=甲] 抄 [值=选中]|抄 赋值 设为 copy set','data_changecell|增加|[数=10]|change']);
group('列表的动作','对变量里的那张列表做。下标从 0 起，插在长度处等于追加。遍历时插队不改本轮要访问的项。列表里放不进另一张列表。逐个取时把列表名直接接在循环头，拖下「它」可只移除本次登记。',['list_add|加到末尾|[东西=苹果]|append push','list_insert|插入一项|第 [第几项=0] 项前插入 [东西=梨]|插队 insert','list_replace|换一项|第 [第几项=0] 项 [东西=梨]|set replace','list_delete|删一项|第 [第几项=0] 项|remove pop','list_removecurrent|从本表移除这一项|[循环项=它]|foreach remove current 删除当前项']);
group('改字典','把变量名直接拖进字典槽。键和值都能接线。再记同一个键会更新原值。改副本不改原表。',['dict_set|在|[字典=伤害表] 记 [键=出手人] → [值=30]|dictionary set put 更新','dict_delete|删去|[字典=伤害表] 的键 [键=出手人]|delete remove']);
group('读字典','键可以是文字、有限数或角色号码。不同分身能各记一笔。直读缺键会提示并跳过使用它的指令。',['dict_empty|空字典||new dictionary map','dict_length|字典|[字典=积分表] 有几项|length size','dict_item|键的值|[字典=积分表] 中键 [键=小绿] 的值|get lookup']);
group('读列表','抄到另一格，两张表各自增删，里面的角色还是同一只。直读缺项会提示并跳过使用它的指令。允许缺项时用控制里的「如果在…找到第…项」。',['list_empty|空列表||new list array','list_length|有几项|[列表=队伍]|len size','list_contains|里有吗|[列表=队伍] 里有 [值=七号] 吗？|包含 contains has','list_item|按位置取值|[列表=队伍] 第 [第几项=0] 项|item index get','list_position|按值查位置|[值=七号] 在 [列表=队伍] 的第几项|第一次 index of']);
group('四则运算','保留左右两棵算式，换符号。',['op_add|＋||+ 加 add','op_subtract|−||- 减 subtract','op_multiply|×||* 乘 multiply','op_divide|÷||/ 除 divide']);
group('代入','把值代进一条式子，像 SymPy 的 subs，用圆括号说就是 f(x = 3)。点「x =」加一条，名字拖进式子里用，按次序各算一次，后面的能用前面的，出了这块就没有意义。怎么印出来和它无关：科学计算的积木本来就照教科书排，「视图」里可以换成文字。',['op_subs|代入|[式子=x 的 2 次方] x = [值=3]|公式 subs substitute where 其中 let']);
group('比较','比较共用两个输入，外形始终表示真假。',['op_gt|>||大于','op_lt|<||小于','op_equals|=||等于','op_ge|≥||大于等于','op_le|≤||小于等于','op_ne|≠||不等于','op_approx|≈||约等于 isapprox allclose']);
group('组合条件','与、或都会按需检查右边的条件，左边已经决定结果就跳过右边。',['op_and|与||and','op_or|或||or']);
group('条件取反','只有一个条件。',['op_not|不成立|[条件=已经落地]|not']);
group('逻辑门','两个条件都会检查，不短路。',['op_gate|xor / nand / nor / xnor|[条件=左] [条件=右]|异或 与非 或非 同或']);
group('截取','按字数，从 1 数起，两头都含。',['op_length|有几个字|[文字=你好！]|长度 length','op_part|前几个 / 后几个字|[文字=你好！] 前 [数=1]|head tail','op_substring|第几到第几个字|[文字=你好！] 第 [起=1] 到 [止=2]|substr']);
group('找文字','大小写算不同。位置从 1 数起，找不到是 0。什么都不填着找，结果照 Python。',['op_has|包含 / 开头是 / 结尾是|[文字=苹果派] 包含 [找=苹果] ?|in contains startswith endswith','op_find|在第几个字|[文字=苹果派] 里 [找=派]|find index','op_count|有几个|[文字=苹果派] 里 [找=苹果]|count']);
group('改文字','得到一段新的文字，原来那段不变。',['op_replace|都换成|[文字=苹果派] 里的 [找=苹果] 换成 [新=梨]|replace','op_recase|大写 / 小写 / 去掉两头空白|[文字=Hello]|upper lower strip trim']);
group('连接文字','拼接两段文字。',['op_join|连接|[前=得分] 和 [后=20]|join']);
group('文字模板','模板里的名字决定有哪些输入。',['op_format|文字|[模板=得分 {分数}]|format']);
group('取整与拆数','round 和现有的四舍五入都走 Math.round。目录给同一个入口，旧名字仍能搜到。',['op_round|四舍五入|[数=2.7]|round','op_floor|向下取整|[数=2.7]|floor','op_ceil|向上取整|[数=2.7]|ceil','op_fn1:trunc|截去小数|[数=2.7]','op_fn1:fract|小数部分|[数=2.7]']);
group('符号与绝对值','负号、绝对值、取符号都作用在同一个数上。',['op_negate|取负|[数=-3]','op_abs|绝对值|[数=-3]|abs','op_fn1:sign|符号|[数=-3]']);
group('余数','与除法相关，但单独列出除数和被除数。商向下取整，除数 × 商 + 余数 = 被除数。',['op_quotient|商|[数=13] 除以 [除数=5]|div 整除','op_mod|余数|[数=13] 除以 [除数=5]|mod']);
group('百分号','后缀，除以 100。',['op_percent|%|[数=50] %|percent']);
group('按位数舍入','按写出来的十进制数字舍入，和四舍五入同向。位数是负的就舍到十位、百位。',['op_roundto|四舍五入到几位小数|[数=3.14159] [位数=2]|Rnd']);
group('公约数与公倍数','只收整数。',['op_fn2:gcd|gcd|[数=12] [第二=18]|最大公约数','op_fn2:lcm|lcm|[数=12] [第二=18]|最小公倍数']);
group('度分秒','60 进位。度是负的，整个就是负的。',['op_dms|度分秒|[度=12] ° [分=30] ′ [秒=0] ″','op_todms|写成度分秒|[度=12.5]|文字']);
group('进位制','写出来的是文字，负数带负号。',['op_tobase|写成二 / 八 / 十六进制|[数=255]|hex bin oct','op_frombase|读二 / 八 / 十六进制|[文字=FF]|hex bin oct']);
group('逐位逻辑','整数逐位算，不限位宽。负数往左一直是 1。',['op_bits|and / or / xor / xnor|[数=12] [第二=10]|位运算','op_bitnot|按位非|[数=0]|not 位运算']);
group('大小与范围','输入的意义要保留。最小和最大可选两个或三个数，clamp 的上下限另有名字。',[
 'op_fn2:min|min · 两数|[数=5] [第二=8]','op_fn3:min|min · 三数|[数=5] [第二=8] [第三=12]','op_fn2:max|max · 两数|[数=5] [第二=8]','op_fn3:max|max · 三数|[数=5] [第二=8] [第三=12]','op_fn3:clamp|clamp|[数=5] 限在 [下限=0] 到 [上限=10]|限制'
]);
group('幂与根','同一个数可以求幂或开方。指数和根次分别保留。接到方阵，次方是整个矩阵自乘，同 Julia 的 ^。每格的次方各算各的，同 .^。',['op_power|乘方|[数=9] 的 [指数=2] 次方|power matrix_power','op_powereach|每格的次方|[张量=M] 每格的 [指数=2] 次方|.^ elementwise','op_sqrt|平方根|[数=9]|sqrt','op_root|开方|[数=9] 的 [根次=3] 次方根|root']);
group('指数与对数','按底数和含义选。选择任意底后才出现底数。',['op_fn1:exp|exp|[数=8]','op_fn1:ln|ln|[数=8]','op_fn1:log|log10|[数=8]','op_log|指定底数|以 [底数=2] 为底，取 [数=8] 的对数']);
group('三角函数','普通三角函数以弧度为输入。反三角函数返回角。atan2 用两个坐标，归到方向与长度。','sin cos tan cot sec csc arcsin arccos arctan'.split(' ').map(f=>'op_fn1:'+f+'|'+(f==='sin'?'sin 弧度':f)+'|['+(f.startsWith('arc')?'比值=0.5':'弧度=1')+']'));
group('按度的三角函数','单独一块，直接填度，三项在下拉里换。sin 仓主 2026-12-29 定，cos、tan 2026-12-31 定。',['op_fn1:sind|sin 度|[度=90]|sin deg 正弦','op_fn1:cosd|cos 度|[度=60]|cos deg 余弦','op_fn1:tand|tan 度|[度=45]|tan deg 正切']);
group('方向与长度','保留 x、y 的实际含义。atan2 先写 y 再写 x，hypot 先写 x 再写 y。换成三维长度再出现 z。',['op_fn2:atan2|atan2|y [y=4] x [x=3]','op_fn2:hypot|hypot · 平面|x [x=3] y [y=4]','op_fn3:hypot|hypot · 空间|x [x=3] y [y=4] z [z=12]']);
group('极坐标','x、y 和长度、角来回换，两样结果从下沿拖出来，角的单位在积木上选。只要一样、写在一行里时：取 x 或 y 用第三块，反过来用 hypot 和 atan2。',['math_topolar|换成极坐标|x [x=3] y [y=4] 弧度 −π 到 π ⟶ r θ|Pol atan2 hypot','math_frompolar|从极坐标换回|r [长度=5] θ [角=1] 弧度 ⟶ x y|Rec','op_polar|极坐标的 x / y|r [长度=5] θ [角=1]|Rec']);
group('插值与阶跃','插值读起点、终点和比例。阶跃读边界与采样位置，不能只按槽的顺序搬值。',['op_fn3:lerp|lerp|从 [起点=2] 到 [终点=8] 比例 [比例=0.5]','op_fn2:step|step|边界 [边界=0] 位置 [位置=0.5]','op_fn3:smoothstep|smoothstep|从 [左界=0] 到 [右界=1] 位置 [位置=0.5]']);
group('来回','从 0 走到长度，再走回来，一直重复，小数照算。',['op_fn2:pingpong|pingpong|[数=7] 长度 [长度=3]|来回 往返']);
group('换个范围','按比例从一个范围搬到另一个范围。下拉选出了范围以后截不截断。',['op_remap|remap / 截断|[数=5] 从 [起=0] 到 [止=10] 换到 [新起=0] 到 [新止=100]|remap map range fit 映射']);
group('文字和列表','拆开的每一段都是文字，像数的照样能算。分隔的字空着，就一个字一项。',['text_split|拆成列表|[文字=苹果,梨] 按 [分隔=,]|split 分割','text_joinlist|把列表连起来|[列表=队伍] 用 [分隔=,]|join 拼接']);
group('缓动','进度从 0 到 1，换成有快有慢的 0 到 1。十种形状，各有 in、out、in-out。',['op_ease|缓动|[形状=quad] [哪头慢=out] [进度=0.5]|easing tween']);
group('噪声','同一处总是同一个数。一维、二维在 −1 到 1 之间，三维、四维偶尔会超出一点。z 接上时间，图案就原地慢慢变。层数 1 就是单层，多几层更碎，H 越小越毛糙。',['op_noise|柏林噪声 2D|x [x=0.5] y [y=0.25] 收着：层数 [层数=1] H [H=1]|perlin noise fbm 分形','op_noise1|柏林噪声 1D|x [x=0.5] 收着：层数 [层数=1] H [H=1]|perlin noise','op_noise3|柏林噪声 3D|x [x=0.5] y [y=0.25] z [z=0] 收着：层数 [层数=1] H [H=1]|perlin noise','op_noise4|柏林噪声 4D|x [x=0.5] y [y=0.25] z [z=0] w [w=0] 收着：层数 [层数=1] H [H=1]|perlin noise']);
group('双曲函数','双曲和反双曲函数可以独立成组。','sinh cosh tanh asinh acosh atanh'.split(' ').map(f=>'op_fn1:'+f+'|'+f+'|[数=0.5]'));
group('角度换算','后缀把度、百分度变成弧度。',['op_degrees|度转弧度|[度=90] °|degrees','op_gradians|百分度转弧度|[百分度=100] gon|gradians','op_fromradians|弧度换成度 / 百分度|[弧度=1]']);
group('数学常数','圆周率、自然常数、黄金分割、√2 和欧拉常数 γ。',['op_constant:pi|π||pi','op_constant:e|e','op_constant:phi|φ||黄金分割','op_constant:sqrt2|√2','op_constant:euler_gamma|γ||欧拉常数']);
group('求和与求积','每一项都能读到同一个下标。一次求出一个值，中间不逐圈让出一帧。保留表达式和下标绑定。',['op_sum|∑ 求和|i 从 [下界=1] 到 [上界=10] 每项 [式子=i × i]|sum','op_product|∏ 求积|i 从 [下界=1] 到 [上界=10] 每项 [式子=i × i]|product']);
group('数值微积分','字母和求和的下标一样拖出来用。积分自己加密取样，不收敛就说没有结果。导数取两侧四点。式子可以给出复数、矢量或矩阵，每格各算。两端和位置可以是复数，积分沿直线走。求导的位置放矢量或矩阵，式子给一个数就得梯度，给矢量就得雅可比矩阵，一行一个式子。',['op_integral|∫ 定积分|从 [下界=0] 到 [上界=1] [式子=x × x]|integral','op_derivative|d/dx 某点导数|在 [位置=1] [式子=x × x]|derivative gradient jacobian 梯度 雅可比矩阵']);
group('求根','从初值出发用牛顿法找一个。走不通时，一个数就往两边找变号的地方，几个数就把步子缩短。还找不到就说没找到。初值是矢量或矩阵，就一次解出那么多个数，式子也要给出一样多。初值是复数，就在复数里找。',['op_solve|求根|从 [初值=1] 附近，0 = [式子=x × x − 2]|SOLVE']);
group('二次和三次方程','系数从最高次写起。插排，每个根一个口，实根从小到大。重根只算一个，没有的根没有结果。下拉换成「连复根」就每个根都给，重根各占一个口。最高次的系数是 0 时按低一次的解。',['math_quadratic|二次|[a=1] x² + [b=−3] x + [c=2] = 0 只要实根 ⟶ x₁ x₂|quadratic 一元二次 求根公式','math_cubic|三次|[a=1] x³ + [b=−6] x² + [c=11] x + [d=−6] = 0 只要实根 ⟶ x₁ x₂ x₃|cubic 一元三次']);
group('多项式的根','系数排成矢量或列表，几次都行，复数也收。连复根一起给，重根给几次。默认从最高次写起，同 NumPy 的 roots，下拉能改成从常数项写起。次序在积木上选。',['op_polyroots|多项式全部的根|系数 [系数=v] 从最高次写起 实部从小到大|roots 高次方程']);
group('函数表','x 从起点按步长走到终点，每一步算一次式子，字母和求和的下标一样拖出来用。插排，出三个口：整张表的第一列是 x，后面是答案。式子给矢量，答案就有好几列。',['math_table|函数表|x 从 [起点=1] 到 [终点=20] 步长 [步长=1] 列出 [式子=x × x] ⟶ 整张表 x 答案|TABLE 数值表 成长曲线']);
group('数列','后一项由前一项算出来。两片名字拖进式子里用：上一项，和正在算的是第几项。第 1 项可以是矢量，结果一行一项，斐波那契就这样写。只要通项的用函数表。',['op_sequence|数列|第 1 项 [首项=1] 第 n 项由 上一项 得 [式子=上一项 × 2] 共 [项数=10] 项|recurrence 递推 递归 斐波那契']);
group('一组数','收矢量、张量和列表，所有的数一起算。插排，六个口。标准差默认除以 n，同 NumPy，能改成 n − 1。',['math_summary|平均、标准差、最值|[数据=v] 收着：标准差除以 [标准差除以=n] ⟶ 平均 标准差 最大 最小 收着：个数 和|mean std sum max min 统计 方差 平均数']);
group('回归','x、y 各一排数。七种曲线在下拉里选，出 A、B、C 和 R²，再估 x 是某个数时的 y。指数和幂默认先取对数再拟合，同 Excel 和计算器，R² 是取对数以后的。改成直接拟合，就是让 y 的误差平方和最小，同 SciPy 的 curve_fit。',['math_fit|两组数的回归|x [x=u] y [y=v] 直线 A + Bx 收着：拟合 [拟合=先取对数] x 是 [x=0] 时估 y ⟶ A B C 收着：R² 估的 y|fit linregress polyfit 拟合 最小二乘 趋势线']);
group('阶乘','n!! 隔一个乘一个。只收非负整数。',['op_factorial|n! / n!!|[数=5]|factorial']);
group('选取','排列数、组合数。',['op_choosing|nPr / nCr|[总数=5] [取出=2]|排列 组合']);
group('正态分布','标准正态曲线下的面积。P 从最左到 t，Q 从 0 到 t，R 从 t 到最右。',['op_normal|P / Q / R|[t=1]|normal 高斯']);
group('理化常数','40 个，国际单位，CODATA 2022。单位写在下拉里。',['op_physical|物理化学常数|[常数=光速]|c h k R G']);
group('单位换算','20 对，两个方向都有。',['op_unit|单位换算|[数=1] [换算=英寸 → 厘米]|inch mile kg']);
group('复数','写在数字里：i、-i、1+2i。加减乘除、绝对值、根、乘方和 exp、sin 这些都收。反三角和反双曲函数也收。要实数的积木接到复数会说用不了。',['la_number|i||complex 复数 虚数']);
group('张量','格子里写数，或者放一块能算出一个数的积木，空着算 0。单格拖走是移动，⧉ 拖出来是副本，整块放到更大的表上就照落点铺开。改大小、折起、空格填几，选中以后在旁边。行列从 0 数起。',['op_table|张量||matrix vector 矩阵 矢量 向量 数组']);
group('取格和换格','下标从 0 起，可以放变量和算式，＋ 加一条轴。下标不是整数、出了界、个数对不上，都会说是哪条轴，没有结果。换格子是抄一份，原来那张不动。',['op_at|取一格|[张量=M] 第 [i=0] , [j=1] 格|index getindex 下标','op_with|抄一份，换一格|抄一份 [张量=M] 第 [i=0] , [j=1] 格换成 [新=5]|setindex 替换']);
group('生成张量','尺寸可以写算式，＋ − 加减轴。全填只算一次，按下标算每格算一次，随机每格各抽一个。随机数用这局游戏的种子。',['op_filled|全填同一个|[值=0] 尺寸 [行=2] × [列=2]|zeros ones full fill','op_tabulate|按下标算|每格 [式子=10i + j] i 从 0 起共 [行=2] j 从 0 起共 [列=3]|tabulate fromfunction 推导式','op_randomtable|随机|[分布=均匀 rand] 尺寸 [行=2] × [列=2]|rand randn 正态']);
group('矩阵和矢量的乘法','公式里照 Julia：矩阵乘写 *，逐项乘写 .*。逐项乘就是四则里的 ×。点乘写成 ⟨a|b⟩，默认左边取共轭，外积默认不取，都在积木上选。克罗内克积拼成一张矩阵，外积把两边的轴接起来。尺寸对不上会说是哪两条轴。',['op_matmul|矩阵乘|[左=M] [右=M]|matmul *','op_dot|点乘|[左=u] [右=v] 左边取共轭|dot 内积','op_cross|叉乘|[左=u] [右=v]|cross','op_cross2|二维叉乘|[左=u] [右=v]|cross2','op_kron|克罗内克积|[左=M] [右=M]|kron 张量积 ⊗','op_outer|外积|[左=u] [右=v] 不取共轭|outer 张量积 ∘']);
group('取实部虚部','每个数各取各的，张量也收。辐角的单位和范围在积木上选。模和绝对值一样。',['op_real|实部|[数=3+4i]|real re','op_imag|虚部|[数=3+4i]|imag im','op_modulus|模|[数=3+4i]|abs','op_angle|辐角|[数=3+4i] 弧度 −π 到 π|angle arg 相位','op_conj|共轭|[数=3+4i]|conj']);
group('模和辐角','由模和辐角得一个复数。弧度还是角度在积木上选。两个槽都收张量。',['op_complexpolar|r∠θ|[模=5] ∠ [辐角=1] 弧度|polar cis 相量 phasor']);
group('球谐函数','θ 从 z 轴量起，φ 绕着它转。约定都在积木上选：弧度还是角度；整个球面上的平方积分是 1、4π 还是 4π/(2l+1)；带不带 (−1)ᵐ。实的默认不带，同图形学。复的默认带，同 SciPy 的 sph_harm_y 和量子力学。自旋加权的默认照 Goldberg 等 1967，s = 0 就是复球谐，引力波用 s = −2，ð 前面的负号也能选掉。l 比 |m| 或 |s| 小时没有结果。',['op_realharmonic|实球谐|l [l=2] m [m=0] θ [θ=0] φ [φ=0] 弧度 平方积分 1 不带 (−1)ᵐ|spherical harmonic SH 图形学','op_complexharmonic|复球谐 Yₗᵐ|l [l=2] m [m=0] θ [θ=0] φ [φ=0] 弧度 平方积分 1 带 (−1)ᵐ|sph_harm spherical harmonic','op_spinharmonic|自旋加权 ₛYₗᵐ|s [s=−2] l [l=2] m [m=2] θ [θ=0] φ [φ=0] 弧度 平方积分 1 带 (−1)ᵐ ð 带负号|sYlm spin-weighted 引力波 CMB']);
group('换形状','数的个数不变。逐行排是最后一条轴走得最快，同 NumPy。逐列排是第一条轴走得最快，同 Julia。个数对不上会说各有多少。',['op_reshape|换形状|[张量=M] 逐行排 尺寸 [行=1] × [列=4]|reshape']);
group('对角阵','矢量放在对角线上，别处是 0。',['op_diagonal|对角阵|[矢量=v]|diagm Diagonal']);
group('特征值和奇异值','次序在积木上选。NumPy、SciPy 的 eigvals 不保证次序，默认的从小到大同它们的 eigvalsh，也同 Julia。先比实部再比虚部。实矩阵的特征值全是实数就给实数。向量一列一个，次序跟着自己积木上选的走，和特征值选一样的才对得上。前两块是一步算完，几样结果从下沿拖出来，次序只选一次，彼此对得上。A = U · 对角阵(奇异值) · V†，分解给的是 V†，单独那块给的是 V。',['linear_svd|奇异值分解|[矩阵=M] 从大到小 ⟶ U 奇异值 V†|svd SVD','linear_eigen|特征分解|[矩阵=M] 实部从小到大 长度 1，最大的数取正 ⟶ 特征值 特征向量|eig eigen 本征分解','op_eigenvalues|特征值|[矩阵=M] 实部从小到大|eigvals 本征值','op_eigenvectors|特征向量|[矩阵=M] 实部从小到大 长度 1，最大的数取正|eigvecs 本征矢量','op_singularvalues|奇异值|[矩阵=M] 从大到小|svdvals SVD','op_leftsingular|左奇异向量 U|[矩阵=M] 从大到小|SVD','op_rightsingular|右奇异向量 V|[矩阵=M] 从大到小|SVD']);
group('一个矩阵或矢量','超过两条轴时看最后两条，前面的各算各的。范数和归一化看整张，矩阵的范数是 Frobenius 范数。矩阵指数是 1 + A + AA/2 + …，不是逐项的 exp。名字带 m 的函数同理，照 SciPy 的叫法，平方根就是自乘得 A 的那个矩阵。',['op_transpose|转置|[矩阵=M]|transpose','op_adjoint|共轭转置|[矩阵=M]|adjoint dagger 厄米共轭','op_inverse|逆|[矩阵=M]|inv 逆矩阵','op_det|行列式|[矩阵=M]|det','op_trace|迹|[矩阵=M]|trace','linear_unit|单位矢量和长度|[矢量=v] ⟶ 单位矢量 长度|normalize 归一化 norm','op_norm|范数|[矢量=v]|norm 长度 模长','op_normalize|归一化|[矢量=v]|normalize 单位矢量','op_expm|矩阵指数|[矩阵=M]|expm','op_matrixfn|矩阵函数|sqrtm [矩阵=M]|sqrtm logm sinm cosm tanm 矩阵平方根 矩阵对数']);
group('线性方程组','求 A x = b 的 x。b 是矢量或矩阵，矩阵时一列一组。方阵的行列式是 0 时没有结果。A 是长方形时，给误差平方和最小的 x，有好几个就给最短的。',['op_linearsolve|解方程 A x = b|[A=M] [b=v]|solve linsolve lstsq 线性方程组 最小二乘']);
group('特殊函数','Bessel J 的阶只收整数。',['op_fn1:gamma|Γ|[数=5]|gamma','op_fn1:erf|erf|[数=0.5]','op_fn1:erfc|erfc|[数=0.5]','op_fn2:beta|Β|[数=2] [第二=3]|beta','op_fn2:besselj|Bessel J|阶 [阶=0] x [x=1]|贝塞尔']);
group('节奏','整个作品共用一个节奏，开始时照作品设置里的每分钟几拍。只有导演有这块。',['control_settempo|节奏设为|[拍数=120] 拍 / 分|tempo BPM']);
group('秒表','每一块、每一只独立计游戏秒。初读为零，清零为真时保持零。',['control_stopwatch|秒表|清零？ [清零=空] 秒|计时器 stopwatch timer']);
group('停下脚本','包括正在发令的脚本。场景和导演还可以选择我和全部孩子。再次触发事件仍能运行。',['control_stopscripts|停下脚本|[范围=我]|停止 stop scripts']);
group('读节奏','第几拍从 1 数，从头开始时重新数。节奏是每分钟几拍。',['control_beat|第几拍||beat','control_tempo|节奏']);
group('等待','时间、条件和消息都让当前脚本停一下。等待消息等下一次投递，和循环体被消息打断是两件事。',['control_wait|等待|[时长=1] 秒|wait','control_waitframes|等待几帧|[帧数=1] 帧|frame','control_waitbeats|等待几拍|[拍数=1] 拍|休止 rest beat','control_waituntil|等待条件|[条件=已经落地]|wait until','event_waitreceived|等待广播|[消息=开局]|wait receive']);
group('收到消息时','新脚本的入口。和脚本中途等消息分开。',['event_received|当接收到|[消息=开局]']);
group('广播','接收帽点＋编辑参数，拖名字到下面。三种广播按同一声明开口，各接收者拿自己这一次的值。等待消息只等事件。',['event_broadcast|广播|[消息=开局]','event_broadcastwait|广播并等待|[消息=开局]','event_broadcastself|广播给自己|[消息=开局]']);
group('允许打断','这段程序在里面等着的时候也可能被广播打断。循环的条件只在一圈的开头或末尾看。',['control_interruptible|可以被打断|收到 [消息=结束] 时']);
group('注释','单独放是便签，接在脚本里解释下一段。点文字编辑，回车换行。运行时跳过。',['debug_note|注释|[文字=解释这一步]|便签 note comment']);
group('示波器','放进一个变量就是一条线，再空出下一个插口。点绿旗就画。点左边的数换幅度，点下边的数换时长，右下角拖大小。下拉有随时间、随步数、莉萨如、频谱、手动画图。随步数多一个「步数」插口，它往右走。手动画图不跟时钟走，露出「步进」「清零」两个按钮，点一下添一个点，也能拖下来放进脚本。上面的动物说它是哪一台的。',['signal_scope|示波器|[变量=x 坐标]|scope oscilloscope 波形 频谱 XY 手动画图 步进 清零 plot']);
group('控制器','接着上一拍往下算：上一拍的误差、走到了哪、是不是已经开着，都记在这一块自己肚子里。每个实例各记各的。',[
 'op_timed:pid|PID|[误差=0] [P=1] [I=0] [D=0]|pid 比例积分微分 控制器 调节器 自动控制',
 'op_timed:slew|限速跟随|[目标=0] [每秒最多变=100]|slew 限速器 慢慢靠近 压摆率',
 'op_timed:hysteresis|滞回开关|[x=0] [到这里开=1] [到这里关=0]|hysteresis 施密特触发器 恒温器 回差',
 'op_timed:debounce|去抖|[条件=条件] [稳住几秒才算=0.1]|debounce 消抖 按键']);
group('随时间滤波','输出跟着输入，慢多少由截止频率或窗口定。换帧率结果基本不变，Kalman 按每拍一次测量算。',[
 'op_timed:low_pass|低通|[x=0] [截止频率 Hz=1]|low pass 平滑 滤波 指数平均 RC',
 'op_timed:high_pass|高通|[x=0] [截止频率 Hz=1]|high pass 滤波 去掉直流',
 'op_timed:moving_average|移动平均|[x=0] [最近几秒=0.5]|moving average 滑动平均 平滑',
 'op_timed:kalman|一维 Kalman|[测量值=0] [每秒过程方差=1] [测量方差=1]|kalman 卡尔曼 滤波']);
group('随时间记住','积分、变化率、延时、采样保持和峰值，靠自己记住的过去算。',[
 'op_timed:accumulate|随时间积分|[x=0] [清零=空]|accumulate 积分器 累加',
 'op_timed:rate|每秒变化|[x=0]|rate 微分器 速度 导数',
 'op_timed:delay|延时|[x=0] [几秒前=0.5]|delay 延时线 回声',
 'op_timed:sample_hold|采样保持|[x=0] [采样=条件]|sample hold 锁存 记住',
 'op_timed:peak_hold|峰值保持|[x=0] [每秒回落=0]|peak hold 最大值 包络检波']);
group('信号源','不用输入也会自己走的波形和噪声。包络由一个条件按住和放开。',[
 'op_timed:sine|正弦波|[频率 Hz=1]|sine 振荡器 LFO 信号发生器',
 'op_timed:square|方波|[频率 Hz=1]|square',
 'op_timed:triangle|三角波|[频率 Hz=1]|triangle',
 'op_timed:sawtooth|锯齿波|[频率 Hz=1]|sawtooth',
 'op_timed:adsr|ADSR 包络|[按住=条件] [起音秒=0.1] [衰减秒=0.2] [保持=0.6] [释音秒=0.5]|adsr 包络 合成器',
 'op_timed:pink_noise|粉红噪声|[标准差=1]|pink noise 1/f 噪声 随机',
 'op_timed:wandering|Ornstein–Uhlenbeck 噪声|[平均=0] [标准差=1] [时间常数 秒=1]|wandering OU 过程 随机游走 噪声']);
group('会自己动的系统','走到它就往前解一步微分方程，同一帧里只走一步，几样结果从下沿拖出来。放在每帧重复的循环里。两块是两个系统，各走各的。锁定放大的相位拿同时开始的正弦当 0，单位在积木上选。',[
 'system_spring|弹簧跟随|目标 [目标=0] 频率 Hz [频率=1] 阻尼比 [阻尼比=0.5] ⟶ 位置 每秒变化|spring follow 阻尼 平滑跟随 缓动 Q弹 振子',
 'system_neuron|LIF 神经元|相对电流 [电流=2] 膜时间常数 ms [时间常数=20] 不应期 ms [不应期=2] ⟶ 电位 这一拍放电次数|neuron 人脑 神经元 积分发放 脉冲',
 'system_vanderpol|Van der Pol 振子|非线性 μ [μ=1] 外力 [外力=0] ⟶ x 每秒变化|van der pol 范德波尔 极限环 心跳',
 'system_predation|猎物和捕食者|猎物增长率 [增长率=1] 捕食率 [捕食率=0.5] 捕食者死亡率 [死亡率=0.75] 转化率 [转化率=0.25] 猎物起始 [猎物=4] 捕食者起始 [捕食者=2] ⟶ 猎物 捕食者|洛特卡-沃尔泰拉 Lotka-Volterra 生态',
 'system_epidemic|SIR 传染|感染率 [感染率=1] 康复率 [康复率=0.25] 起始比例 [起始比例=0.01] ⟶ 易感 感染 康复|sir 传染病模型 疫情',
 'system_rlc|RLC 电路|电源 V [电源=1] 电阻 Ω [电阻=1] 电感 H [电感=0.5] 电容 F [电容=0.02] ⟶ 电容电压 电流|rlc 电路 电阻 电感 电容 谐振',
 'system_pll|锁相环|x [x=0] 中心频率 Hz [中心频率=1] 带宽 Hz [带宽=0.2] ⟶ 正弦 频率|PLL 同步 测频',
 'system_lockin|锁定放大|x [x=0] 参考频率 Hz [参考频率=1] 时间常数 秒 [时间常数=2] 弧度 −π 到 π ⟶ 振幅 相位|lock in 锁相放大 相敏检波']);
group('随机数','两次输入相同也可能得出不同结果。换宿主要约定随机源。',['op_randomint|取随机整数|从 [下界=1] 到 [上界=10]|random']);
group('游戏种子','同一个种子重放同一串游戏随机数，种子按低 32 位取值。没有设种子时读到空文字。',[
 'game_seed|游戏随机种子设为|[种子=42]|seed','op_seed|下一次的游戏种子||state','game_unseed|恢复系统随机数||random'
]);
group('文字编码','文字用 UTF-8。',['op_encode64|Base64 编码|[文字=abc]','op_decode64|Base64 解码|[文字=YWJj]']);
group('日期时间','现在读出从 1970 年元旦 UTC 零点起的秒数。让格子抄一次，再把同一格接到两地。将「本机时区」接到地区槽即可跟随运行设备，也可填时区名，如 Asia/Kolkata。取数按公历和 24 小时制。把插排上的数拖入格式化字符串，写成「{年}年{月}月{日}日 {时:02}时{分:02}分」。',[
 'datetime_now|现在的时刻（Unix 秒）||时间戳 now timestamp',
 'datetime_zone|本机时区||本地 设备 地区 local time zone',
 'datetime_parts|拆成年月日时分秒|把 [时刻=1798812000] 按 [地区=纽约] 拆开 ⟶ 年 月 日 时 分 秒|时区 插排 格式化字符串 format',
 'datetime_format|写成日期时间|把 [时刻=1798812000] 按 [地区=纽约] 写成日期时间|时区 time zone',
 'datetime_part|取年月日时分秒|[时刻=1798812000] 在 [地区=上海] 的 [部分=时]|时区 date part']);
group('摘要','UTF-8 文字算出十六进制摘要。',['op_sha256|SHA-256 摘要|[文字=abc]','op_sha256state|SHA-256 轮状态|[文字=abc] 第 [组=1] 组 第 [轮=1] 轮 a…h','crypto_hash|系统 SHA-256 / 384 / 512|[文字=abc] ⟶ 摘要|hash']);
group('公钥','为签名和加密分别生成密钥对。公钥可保存，私钥随当前打开的作品关闭而消失。',[
 'crypto_key|生成 RSA 密钥对|⟶ 公钥','crypto_sign|RSA-PSS 签名|[文字=abc] 用 [公钥=签名公钥] ⟶ 签名',
 'crypto_verify|RSA-PSS 验证|[文字=abc] 签名 [签名=签名] 公钥 [公钥=签名公钥] ⟶ 有效',
 'crypto_encrypt|RSA-OAEP 加密|[文字=abc] 公钥 [公钥=加密公钥] ⟶ 密文','crypto_decrypt|RSA-OAEP 解密|[文字=密文] 用 [公钥=加密公钥] ⟶ 原文'
]);
group('学习','把要更新的变量放入权重。训练一步会把同名权重的梯度加起来，同时更新。',[
 'op_weight|权重|[变量=w]','op_squareloss|平方误差|[预测=0.8] 目标 [目标=1]','op_binaryloss|二元交叉熵|logit [预测=2] 目标 [目标=1]',
 'op_gradient|梯度|[损失=平方误差] 对权重 [变量=w]','ml_train|训练一步|损失 [损失=平方误差] 学习率 [速率=0.1] ⟶ 训练前的损失|SGD'
]);
group('随机小数','含下界。',['op_randomreal|取随机小数|从 [下界=0] 到 [上界=1]|random uniform']);
group('上场时','角色可以点帽子的加号声明生成参数，点名字改名，拖下来用。没填时读 0。',['event_onstage|当我上场时||绿旗']);
group('说话','选时长后显示秒数。说完再继续的行为要能从块面读出来。',['looks_say|说|[文字=你好！]|泡泡 say','looks_sayfor|说一会儿|[文字=你好！] [时长=2] 秒|泡泡','looks_sayuntilclick|说，等鼠标点破|[文字=你好！]|泡泡','looks_think|想|[文字=嗯……]|思考 think','looks_thinkfor|想一会儿|[文字=嗯……] [时长=2] 秒|思考','looks_thinkuntilclick|想，等鼠标点破|[文字=嗯……]|思考']);
group('问玩家','停下来等玩家打字，回车或点勾才往下走。跟着「说的话放在」走：泡泡里输入框长在泡泡里，对话框里是最后一行，整页文字里接在后面，答案留在页上。像数的答案就是数。同时只问一个，后来的排队。',['looks_ask|询问玩家|[文字=你叫什么名字？]|问 回答 输入 input stdin']);
group('让玩家选','每项下面接自己的积木，选了哪项就走哪一支，走完接着往下。加减和 switch 一样。跟着「说的话放在」走：泡泡里每项是旁边的小泡泡，对话框里竖排在画面中间，整页文字里一行一项。',['looks_choose|让玩家选|[文字=去哪里？] ＋ 选了 [文字=森林] −、选了 [文字=海边] −|选项 选择 choices menu']);
group('说话的样子','归角色，三种说和想都跟着走。四块在一个下拉框里换：放在哪里（泡泡、底部对话框（ADV）、整页文字（NVL））、头像用自己的造型、文字和底的颜色、清空整页。',['looks_speechway|说的话放在|[哪里=底部对话框]|对话框 ADV NVL galgame','looks_portrait|说话带头像|[造型=笑]|对话框 立绘','looks_speechcolour|说话的颜色|[哪一样=文字] [颜色=蓝]|对话框','looks_newpage|整页文字换新的一页||NVL']);
group('图形特效','只改看上去的样子，位置和碰撞不变。颜色的算法和 WeebPaint 一样。',['looks_changelook|特效增加|[特效=虚像] [数=10]|虚像 亮度 色相 饱和度 拉伸 像素化 马赛克 旋涡 鱼眼 透明','looks_setlook|特效设为|[特效=虚像] [数=50]|虚像 亮度 色相 饱和度 拉伸 像素化 马赛克 旋涡 鱼眼 透明']);
group('清除图形特效','四样都回到 0。',['looks_clearlooks|清除图形特效']);
group('强调','不等它做完。场景自己用，就是整个画面。',['looks_emphasize|强调|[样子=闪白] [时长=0.4] 秒|闪白 抖动 震屏 转场']);
group('到角色的距离','中心到中心，量到本体。也能换成到一个坐标。方向是面向它时自己的方向，已经在那里就是现在的方向。带口的走到它算一次，四样从下沿拖出来。要写在一行里的用另一块，选读哪一样。',['sensing_offset|到某个角色的距离和方向|[角色=星星] ⟶ 距离 方向 x差 y差|distance bearing','sensing_offsetxy|到 x y 的距离和方向|x [x=0] y [y=0] ⟶ 距离 方向 x差 y差|distance bearing','motion_distance|到某个角色的距离|[角色=星星] [读=距离]|distance','motion_distancexy|到 x y 的距离|x [x=0] y [y=0] [读=距离]|distance']);
group('手柄震动','不等它震完。最多 5 秒。',['sound_rumble|手柄震动|[强弱=100] % [时长=0.2] 秒|振动 rumble']);
group('移动','沿当前方向走一段距离。',['motion_move|移动|[步数=10] 步']);
group('转向','同一个角度换左右方向。',['motion_turnright|右转|[角度=15] 度','motion_turnleft|左转|[角度=15] 度']);
group('移到','可选镜头内随机位置，按游戏画面取点。',['motion_gototarget|移到目标|[目标=鼠标指针]','motion_goto|移到坐标|x [x=0] y [y=0]']);
group('面向','指定方向和指定目标需要不同输入。',['motion_point|面向角度|[角度=90] 度','motion_pointtowards|面向目标|[目标=鼠标指针]','motion_pointxy|面向坐标|x [x=0] y [y=0]']);
group('改坐标','选择轴和动作，保留位移或坐标的输入。',['motion_changex|x 增加|[数=10]','motion_changey|y 增加|[数=10]','motion_setx|x 设为|[数=10]','motion_sety|y 设为|[数=10]']);
group('跟着场景还是屏幕','血条、分数、准星跟着屏幕，摄像机怎么动它都不动。切换时看上去不动，数自己换算。',['motion_goeswith|我跟着|[跟着=屏幕]|HUD 血条 摄像机']);
group('旋转方式','控制画面如何随方向旋转。',['motion_rotationstyle|旋转方式|[方式=左右翻转]']);
group('读角色属性','读这只角色的状态，保留具体属性名。',['motion_x|我的 x 坐标','motion_y|我的 y 坐标','motion_direction|我的方向（度）','looks_size|我的大小','looks_costumenumber|我的造型编号','looks_costumename|我的造型名称']);
group('显示与隐藏','操作的是角色。',['looks_show|显示角色','looks_hide|隐藏角色']);
group('切换造型','指定造型与按顺序切换。',['looks_costume|换成造型|[造型=走路]','looks_costumeby|按编号或名字|[造型=1]','looks_nextcostume|下一个造型']);
group('换成图片','只在运行时换上，换别的造型或全部停下就没了。张量的图片一格是一个舞台单位，要放大就调大小。想留下，在角色那一页按「存成造型」。',['looks_wear|换成图片|[图片=热图]|imshow 当造型']);
group('造型的图片','造型变成图片这种值，能放进变量、递给自制积木。照片先加成造型。',['looks_costumepicture|造型的图片|[造型=走路]|imread 读图片']);
group('张量变成图片','函数，自己不改角色。一格一个像素，第 0 行在上。行 × 列套配色：相位（正红负青）或黑白。行 × 列 × 3 或 4 直接当 RGB(A)，0 到 1。放大时硬边还是平滑自己选，存成什么格式跟着它，要指定就用「图片存成」。',['picture_oftable|张量变成图片|[张量=M] 收着：上色 [上色=按相位] 上限 [上限=空] 对数色标的数量级 [数量级=0] 放大时 [放大=像素化]|imshow 热图 heatmap vmax']);
group('图片存成','函数。指定存进作品、发出去时的格式和质量。眼前的图不变，双击看得见压过的样子、格式和大小。JPEG 没有透明。',['picture_aslossy|图片存成 WebP 或 JPEG|[图片=照片] [格式=WebP] 收着：质量 [质量=85]|imwrite 压缩','picture_aspng|图片存成 PNG|[图片=照片]|无损']);
group('图片的像素和大小','像素是张量，每个数 0 到 1。颜色是行 × 列 × 4，黑白是行 × 列。宽和高按像素数。',['picture_pixels|图片的像素|[图片=照片] [读成=颜色]|imread','picture_size|图片的宽或高|[图片=照片] [哪边=宽]|分辨率']);
group('大模型','接别人训练好的模型，地址、型号、钥匙都用自己的。接口照 OpenAI，兼容的都能用，本机的也行。作品要联网，先在舞台上面把网络打开。钥匙只存在这台设备上，不进作品。',['ai_use|选用哪个 AI|[做什么=回答] 的 AI 找 [地址=https://api.openai.com/v1] 的 [型号=型号] ，钥匙 [钥匙=没填]|OpenAI LLM base_url key model','ai_ask|问 AI|[文字=你好] 收着：图片 [图片=空] ⟶ 回答|ChatGPT 看图','ai_draw|让 AI 画|[文字=月亮上的狐狸] ⟶ 图片|文生图 GenAI']);
group('micro:bit 的按钮','帽子在按下的那一下跑一次，一直按着不再跑。「任意」照 Scratch：按着 A 再按 B 不算新的一下。',['microbit_whenbutton|当按下按钮|[按钮=A]|microbit','microbit_button|按下按钮？|[按钮=A] ？|microbit']);
group('micro:bit 的动作','移动、晃动、抛起由板子自己认。',['microbit_whengesture|当被|[动作=移动]|microbit 手势 摇一摇']);
group('micro:bit 的点阵','5 × 5 个灯。点开格子画图案，接进来的文字要 25 个 0 和 1。图案和清空不占时间，文字滚完才往下走，最多 19 个英文字母、数字或半角符号。全部停下以后还亮着。',['microbit_show|显示|[图案=爱心]|microbit LED','microbit_text|显示文本|[文字=Hello!]|microbit 滚动','microbit_clear|清空屏幕||microbit 关灯']);
group('micro:bit 的倾斜','歪 15 度以上算倾斜。倾角是度，往反方向是负的。',['microbit_whentilted|当向……倾斜|[方向=任意]|microbit 加速度','microbit_tilted|向……倾斜？|[方向=任意] ？|microbit 加速度','microbit_tilt|倾角|向 [方向=前]|microbit 角度']);
group('micro:bit 的引脚','引脚和 GND 接通的那一下跑一次。可以夹水果、铝箔，也可以用手。',['microbit_whenpin|当引脚接地|[引脚=0]|microbit 鳄鱼夹']);
group('micro:bit 的麦克风','要第二代的板子，放莉莉娜的程序。板子只送一个响度，0 到 255，不送录音。作品里有这两块时麦克风才开，板子上的小灯跟着亮。',['microbit_whensound|当周围变|[响度=大声]|microbit 麦克风 拍手','microbit_loudness|声音响度||microbit 麦克风']);
group('micro:bit 的喇叭','也要第二代的板子和莉莉娜的程序。音效是板子自带的。同时只响一个，后来的接替前面的。全部停下时跟着停。',['microbit_playsound|播放音效|[音效=咯咯笑]|microbit 喇叭','microbit_playsounduntildone|播放音效等待播完|[音效=咯咯笑]|microbit 喇叭','microbit_playtone|播放音调|[音符=60] 持续 [数=0.5] 秒|microbit 喇叭 蜂鸣器','microbit_stopsounds|停止所有声音||microbit 喇叭']);
group('改大小','大小按原图的百分比计算。50% 增加 10% 得 60%。',['looks_changesize|大小增加|[数=10] %','looks_setsize|大小设为|[数=10] %']);
group('如果碰到','在成功的一支拖出「碰到的这一只」。同时碰到多只按遍历顺序取第一只，等过一拍仍是那个号码。',['control_iftouch|如果碰到|[类别=任意] 碰到 [角色=平台] 的 [类别=任意] ⟶ 碰到的这一只']);
group('碰撞','碰到镜头边缘指越出游戏画面。选分类碰撞后露出双方的碰撞类别。碰撞箱在角色的造型里画。',['sensing_touchingxy|碰到坐标|x [x=0] y [y=0] ?','sensing_touching|碰到|[目标=史莱姆] ?','sensing_touchingcategory|按类别碰撞|我的 [自己=剑] 碰到 [目标=史莱姆] 的 [对方=身体] ?']);
group('射线','从自己的中心出发，不碰自己，碰得到自己的克隆体。没碰到时，距离是射线的长，x、y 是射线的尽头。开着碰撞框时画出来。走到它才射，只射一次，选最近一只，等距取第一只。五样结果从下沿拖出来，下面的积木都能接，再射一次才换。写在一行里、放进条件里的用第二块，问一次射一次。',['sensing_raycast|射线|方向 [方向=90] 长度 [长度=100] 目标 [目标=任何角色] 类别 [类别=任意] ⟶ 命中 距离 x y 号码|raycast 视线 一发 命中 测距','sensing_ray|射线，读一样|方向 [方向=90] 长度 [长度=100] 目标 [目标=任何角色] 类别 [类别=任意] [读=命中]|raycast 视线 命中 测距']);
group('生成','只留这一场的分身在下场时消失，下次来还在的分身可在玩具箱点「摆分身」放置和修改。从下沿拖出「这一只」，就能把新角色加进名单。再拖一次还是同一只。参数交给「当我上场时」的这一条脚本。要留在角色身上，在脚本里抄进变量。',['control_clone|在我这里生成|[角色=史莱姆] ⟶ 这一只','control_clonerelative|相对位置生成|[角色=史莱姆] Δx [dx=10] Δy [dy=0] ⟶ 这一只','control_cloneabsolute|绝对位置生成|[角色=史莱姆] x [x=0] y [y=0] ⟶ 这一只']);
group('本场的分身名单','每次只取这时在场的同款分身，按出生顺序。隐藏还在，回箱不算。接列表的长度、逐项或抄给变量。',['actor_clones|本场的分身名单|[角色=平台]|名单 克隆']);
group('我是克隆体吗','本体答假，生成的每一代都答真。把「我是克隆体吗？」放进「不成立」，就能让上场时的生成只由本体执行。',['actor_isclone|我是克隆体吗？||本体 分身 am I a clone']);
group('角色引用','「我」是正在跑这段积木的那一只，可以存进变量、递给自制积木。之后再读，读到的是它那时的样子。用 = 比是不是同一只。点属性换读法，号码不变。坐标按对方自己读到的算，造型从 1 编号。',['actor_me|我||自己 引用 self this','actor_x|谁的 x 坐标|[谁=选中]|别的角色 属性','actor_y|谁的 y 坐标|[谁=选中]|别的角色 属性','actor_direction|谁的方向|[谁=选中]|别的角色 属性','actor_size|谁的大小|[谁=选中]|别的角色 属性','actor_costumenumber|谁的造型编号|[谁=选中]|别的角色 属性','actor_costumename|谁的造型名称|[谁=选中]|别的角色 属性']);
group('上场与下场','本体和持久分身下场回箱，临时分身下场即删除。旧号可比较、查字典，不能再取位置。',['scene_enter|让它上场|[目标=史莱姆]','scene_leave|让它下场|[目标=史莱姆]']);
group('切换场景','更换当前演出的场景。',['scene_switch|换场|[场景=森林]']);
group('移动摄像机','移到固定位置或跟随目标。',['camera_goto|摄像机移到|x [x=0] y [y=0]','camera_gototarget|摄像机移到对象|[角色=莉莉娜]','camera_follow|摄像机跟随|[角色=莉莉娜]']);
group('摄像机缩放和角度','缩放 100 是原样，越大越近。角度绕画面中心转，摄像机右转，画面往左歪。对话和跟着屏幕的角色不动。',['camera_changezoom|摄像机缩放增加|[数=10]','camera_setzoom|摄像机缩放设为|[数=100]','camera_changeangle|摄像机角度增加|[度=15]','camera_setangle|摄像机角度设为|[度=0]']);
group('画面特效','全屏后处理：整个画面一起变，跟着屏幕的角色也变，对话不变。停止全部时清掉。',['camera_changelook|画面特效增加|[特效=饱和度] [数=-10]|全屏后处理 滤镜 黑白 转场','camera_setlook|画面特效设为|[特效=饱和度] [数=-100]|全屏后处理 滤镜 黑白 转场','camera_clearlooks|清除画面特效']);
group('读摄像机坐标','读摄像机的位置、缩放和角度。',['camera_x|摄像机 x 坐标','camera_y|摄像机 y 坐标','camera_zoom|摄像机的缩放','camera_angle|摄像机的角度']);
group('按键时','按键触发一次脚本。',['event_key|当按下|[按键=空格] 键','event_pad|当按下手柄|[按钮=A]']);
group('点击角色时','角色点击需要舞台做命中检测。',['event_click|当角色被点击','event_clickbutton|当被左 / 中 / 右键点击|[按钮=右键]']);
group('检查按键','读此刻的输入状态，和启动脚本的事件帽分开。',['sensing_key|按着键吗|[按键=空格]','sensing_mousedown|按着鼠标吗','sensing_pad|按着手柄吗|[按钮=A]']);
group('指针坐标','指针在场景中的位置。',['sensing_mousex|鼠标 x 坐标','sensing_mousey|鼠标 y 坐标']);
group('手柄摇杆','−1 到 1，右和上为正。静止时可能差一点不到 0。',['sensing_axis|手柄摇杆|[轴=左摇杆 x]']);
group('停止一个声音','只停这只角色正在放的那一个。',['sound_stop|停止声音|[声音=铃声]']);
group('播放','是否等待播完要写回积木。',['sound_play|播放声音|[声音=铃声]','sound_playuntildone|播放并等待播完|[声音=铃声]','sound_playloop|循环播放|[声音=铃声]|音乐 BGM','sound_playpitch|播放，带音调|[声音=铃声] 音调 [数=20]|变调','sound_playnote|弹奏|[声音=钢琴] 音符 [音符=60 C4 do]|演奏 note']);
group('音效','保留音效种类和值。',['sound_changeeffect|音效增加|[效果=音调] [数=10]','sound_seteffect|音效设为|[效果=音调] [数=10]']);
group('清除音效','清空效果。',['sound_cleareffects|清除音效']);
group('音量','设为和增加都写回动作名。',['sound_changevolume|音量增加|[数=10]','sound_setvolume|音量设为|[数=10] %']);
group('读音量','取值和修改分开。',['sound_volume|音量']);
group('变量读数','显示和隐藏同一变量的舞台读数。',['data_showcell|显示变量|[变量=分数]','data_hidecell|隐藏变量|[变量=分数]']);
group('广播读数','舞台上的广播观察工具。',['event_showmessages|显示广播','event_hidemessages|隐藏广播']);
// 样稿里的名字对应程序里的名字（src/calc.ts 的 CURVES）。Claude Opus 5.6 · Claude Code · 2026-12-29，曲线接进编辑器时加。
const curveIds={"Step": "step", "ReLU": "relu", "Sigmoid": "sigmoid", "Tanh": "tanh", "Softplus": "softplus", "SiLU": "silu", "NormalGELU": "gelu", "GELU": "gelu_tanh", "LIF": "lif_rate", "Hill": "hill", "Michaelis": "michaelis_menten", "Call": "call_payoff", "Discount": "discount", "Spring": "spring", "Resonance": "resonance", "Relax": "maxwell", "Weibull": "weibull", "Holling": "holling2", "Growth": "logistic_growth"};
// [name, display, input [meaning,min,max,initial,step], parameters, equation, interpretation, search terms]
function curves(name,table){
 groups.push({name,note:'',items:table.map(([fn,label,x,params,formula,hint,alias=''])=>({
  code:'op_curve:'+curveIds[fn],fn,label,x,params,formula,hint,args:'',alias:name+' '+fn+' '+alias+(name==='神经激活'?' 神经元 '+label+'神经元 机器学习 ML activation':'')
 }))})
}
const signed=['输入 x',-5,5,1,.01], positive=label=>[label,0,10,2,.01];
curves('神经激活',[
 ['Step','阶跃',signed,[['阈值 θ',-3,3,0,.1]],'x ≥ θ 时为 1，否则为 0','观察恰好等于阈值的那一点。','阈值 binary step'],
 ['ReLU','ReLU',signed,[['负侧斜率 α',0,1,0,.01]],'x ≥ 0 时取 x，否则取 αx','α = 0 是 ReLU。调高一点得到 Leaky ReLU，负输入也有坡度。','LeakyReLU 整流'],
 ['Sigmoid','Sigmoid',signed,[['陡度 β',.1,6,1,.1]],'1 / (1 + exp(−βx))','有限实数映到 0 与 1 之间。零处总是半开。','logistic 逻辑函数'],
 ['Tanh','tanh',signed,[],'tanh(x) = 2 sigmoid(2x) − 1','正负对称，零点不偏移。也能从双曲函数找到。','双曲正切'],
 ['Softplus','Softplus',signed,[['锐度 β',.2,10,1,.1]],'ln(1 + exp(βx)) / β','调大 β，弯道越来越像 ReLU 的折角。斜率是 sigmoid(βx)。'],
 ['SiLU','SiLU / Swish',signed,[['陡度 β',0,5,1,.1]],'x · sigmoid(βx)','β = 1 是 SiLU。试负半轴，看看开关怎样由输入本身控制。','Swish'],
 ['NormalGELU','GELU（正态分布）',signed,[],'x · Φ(x)','Φ 为标准正态累积分布函数。'],
 ['GELU','GELU（tanh 近似）',signed,[],'x · (1 + tanh(√(2/π) · (x + 0.044715x³))) / 2','与正态分布版对照。']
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
groups.push({name:'矩阵与表象',note:'',items:['泡利矩阵','γ 矩阵','矩阵指数','看中间值'].map((label,i)=>({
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
loops.push({code:'plan:kv',label:'逐对 · 试案',args:'[字典=价格表]',alias:'foreach key value k v 键值'});
const names={'control_for':['i'],'control_foreach':['它'],'control_ifitem':['这一项'],'control_ifposition':['位置'],'control_ifkey':['这一项'],'control_ifrole':['这只史莱姆'],'plan:kv':['k','v']};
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
 control_while:'何时停？让循环每圈自己看',
 control_dountil:'至少先做一次，再问要不要停',
 'control_if:else':'两种情况分别怎么办？',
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
 actor_isclone:'上场时，怎么只让本体生成一只？',
 control_clone:'同一个角色怎么同时出现两只？',
 event_click:'点一下角色就能开始',
 sensing_key:'按住和按下有什么区别？',
 sound_playuntildone:'最后一个音结束再继续',
 event_showmessages:'看看谁在发消息',
 data_showcell:'不打断脚本也能看数值'
};
const picks=Object.keys(discovery);
const presets={'全库':'22222222','发现':'11111111','搭网络':'12212200'};
// 供应商 → 展位 → 互换组。仓主 2026-12-29 口述，原话在 talk/20261229-palette.md。和程序的积木栏（src/shelves.ts）是同一份结构，生成时逐个展位对账。
// 一行是一个互换组，写作「名字|内容|状态|同类项|占位」。同类项后面的 @ 指定点开哪一个变体。占位是积木栏里灰色那一块的键。
// 状态：1 有，2 有一部分，0 没做，c 留给 Codex。* 表示 fx-991ES PLUS 有这一项，照官方说明书核对。只供查，不显示。以 # 开头的是展位里的小标题。展位的划分是仓主 2026-12-30 定的，见同一篇的「一个颜色一个类」。
// 展位颜色不写在这里，取程序的 STANDS。Claude Code · 2026-12-29（美东）
const suppliers=[
 ['二维舞台','#2164af','宿主','莉莉娜提供角色、造型、碰撞、镜头、输入设备和声音。换一个引擎时分别核对坐标系、对象寿命和碰撞规则。',[
  ['动作',['左转右转移动|低幼糖|1|移动,转向','移到|x y / 对象|1|移到@motion_goto','面向|方位角 / x y / 对象|1|面向','x y|设为 / 增加|1|改坐标','大小|设为 / 增加|1|改大小','旋转方式|左右翻转 / 自由旋转 / 不旋转|1|旋转方式','读自己|x / y / 方向 / 大小|1|读角色属性','跟着场景还是屏幕|场景 / 屏幕|1|跟着场景还是屏幕']],
  ['对话',['对话泡泡|说 / 说几秒 / 说到泡泡被点击|1|说话','思考泡泡|想 / 想几秒 / 想到泡泡被点击|1|说话@looks_think','说话的样子|放在泡泡、对话框（ADV）、整页文字（NVL） / 头像 / 颜色 / 换新的一页|1|说话的样子','问玩家|打字，返回答案|1|问玩家','选项|choices，像 switch|1|让玩家选']],
  ['外观',['显示与隐藏|显示 / 隐藏|1|显示与隐藏','切换造型|名字 / 下标 / 文字 / 下一个|1|切换造型','当前造型|编号 / 名称|1|读角色属性@looks_costumenumber','换成图片|换上一张图片，不写进作品|1|换成图片','造型的图片|造型变成图片这种值|1|造型的图片','图形特效|虚像 / 亮度 / 色相 / 饱和度，照 WeebPaint 的调色|1|图形特效,清除图形特效','强调|闪白 / 抖动 / 放大 / 跳，角色或整个画面|1|强调','画笔|落笔 / 抬笔 / 图章，跟着世界走|0||pen','自己画特效|shader graph|0||shaders']],
  ['侦测',['#碰撞','碰到|对象 / x y / 碰撞箱定义|1|碰撞','如果碰到|命中这一只|1|如果碰到','距离|到某个角色 / 到 x y|1|到角色的距离','射线|碰到吗 / 距离 / x / y / 号码|1|射线','#输入','当按下|键 / 手柄（帽子，暂放这里）|1|按键时','当被点击|左键 / 中键 / 右键（帽子，暂放）|1|点击角色时','正按着吗|键 / 鼠标 / 手柄|1|检查按键','读数值|鼠标 x、y / 手柄摇杆|1|指针坐标,手柄摇杆']],
  ['镜头',['摄像机移到|x y / 对象|1|移动摄像机','摄像机跟随|对象|1|移动摄像机@camera_follow','缩放和角度|设为 / 增加|1|摄像机缩放和角度','画面特效|设为 / 增加 / 清除|1|画面特效','摄像机坐标|x / y / 缩放 / 角度|1|读摄像机坐标']],
  ['声音',['播放|不等 / 等播完 / 循环 / 带音调 / 弹一个音符|1|播放','停止声音|停一个|1|停止一个声音','音效|音调 / 左右平衡，增加或设为|1|音效','清除音效|全部还原|1|清除音效','音量|增加 / 设为 / 读|1|音量,读音量','手柄震动|强弱 / 秒数|1|手柄震动']]
 ]],
 ['基本语言','#985007','语言','决定先做哪句、哪一段会运行，值怎样算、存在哪里，几段脚本怎样同时跑、互相等。换宿主时基本不变，角色的一生、消息投递和任务调度要与宿主约定。',[
  ['生命周期',['上场时|角色或场景上场|1|上场时','生成|我的位置 / 相对位置 / 绝对位置|1|生成','本场的分身名单|当前在场|1|本场的分身名单','我是克隆体吗|本体答假，克隆体答真|1|我是克隆体吗','上场与下场|上场 / 下场|1|上场与下场','切换场景|更换正在演出的场景|1|切换场景','角色引用|我 / 坐标 / 方向 / 大小 / 造型|1|角色引用']],
  ['控制',['如果|if / else if / else|1|分支','switch|看一个值，按它选一段 / 可加否则|1|switch','重复|forever / for n 次，每 n 帧 / 拍 / 不等|1|循环','for i|i 从…到…，步长 / 加一维 j、k|1|循环@control_for','查询列表|按位置找项 / 按值找位置|1|查询列表','查字典|键存在 / 没找到|1|查询字典','辨认角色|号码那头是哪一种角色|1|辨认角色','foreach|列表里的每一个|1|逐个取','while|while 先查 / do until 先做|1|循环@control_while','break|离开最里面的循环|1|跳出循环','做一段|do with variables|1|做一段','return|只离开这一层|1|return']],
  ['变量',['板|变量板 / 导入板 / 常量板|1|变量板,导入板,常量板','改变量|抄 / 增加|1|改变量','舞台读数|显示变量 / 隐藏变量|1|变量读数','改列表|追加 / 插入 / 换项 / 删除 / 移除这一项|1|列表的动作','读列表|空列表 / 有几项 / 里有吗 / 取项 / 查位置|1|读列表','改字典|按键记录 / 删除|1|改字典','读字典|空字典 / 项数 / 按键取值|1|读字典']],
  ['运算',['四则运算|+ / − / × / ÷|1|四则运算','乘方|a 的 b 次方|1|幂与根@op_power','整除与余数|商 / 余数|1|余数','比较|> / < / = / ≠ / ≥ / ≤ / ≈|1|比较','逻辑|and / or / not / xor / nand / nor / xnor|1|组合条件,条件取反,逻辑门','按条件取值|满足取 A，否则取 B|1|按条件取值','取整全家|round / floor / ceil / trunc / fract|1|取整与拆数','大小与绝对值|min / max / clamp / abs|1|大小与范围,符号与绝对值','随机数|两端之间取整数或小数|1|随机数,随机小数']],
  ['文字',['连接|cat|1|连接文字','模板|format|1|文字模板','截取|substr / head / tail / 长度|1|截取','找|in / startswith / endswith / find / count|1|找文字','改|replace / upper / lower / strip|1|改文字','文字和列表|split / join|1|文字和列表']],
  ['协程和消息',['等待|秒 / 帧 / 拍 / 条件 / 下一次广播|1|等待','节奏|第几拍 / 每分钟几拍，导演能改|1|节奏,读节奏','允许打断|收到指定广播就放弃这一段|1|允许打断','收到消息时|启动一段接收脚本|1|收到消息时','广播|发送 / 并等待 / 只给自己|1|广播','舞台读数|显示广播 / 隐藏广播|1|广播读数','秒表|从初读或清零起算的游戏秒|1|秒表','停下脚本|我 / 我和全部孩子|1|停下脚本']],
  ['自制积木',['定义与调用|随作品出现|1','动作|从定义的名字拖出来，以后再调用|1|动作']],
  ['调试',['注释|单放便签或接进脚本|1|注释','示波器|随时间 / 莉萨如 / 频谱 / 手动画图，画在积木里|1|示波器']]
 ]],
 ['科学计算','#5d6b7a','可移植库','按数学含义找函数，选好再给出对应的输入。求和、求积借用语言绑定下标。',[
  ['算术',['四则运算|+ / − / × / ÷|1*|四则运算','代入|把值代进一条式子，x = 3，可以几条|1*|代入','符号|负号 / abs / sign|1*|符号与绝对值','百分号|后缀，等于除以 100|1*|百分号','取整全家|再加按位数舍入 Rnd|1*|取整与拆数,按位数舍入','整数|余数 / gcd / lcm|1|余数,公约数与公倍数','度分秒|60 进位的输入和互转|1*|度分秒']],
  ['函数',['#代数','根|平方根 / 立方根 / n 次根|1*|幂与根@op_sqrt','幂|平方 / 立方 / n 次方 / 倒数|1*|幂与根@op_power','指数|e^ / 10^ / a^|1*|指数与对数','对数|ln / log10 / log₂ / 任意底|1*|指数与对数@op_log','常数|π / e / φ / √2 / γ|1*|数学常数','解方程|二次 / 三次，每个根一个口 / 任意次全部的根|1*|二次和三次方程,多项式的根','#三角与坐标','三角函数|sin cos tan 和反函数，cot sec csc|1*|三角函数,按度的三角函数','双曲函数|sinh cosh tanh 和反函数|1*|双曲函数','角度单位|度 / 弧度 / 百分度|1*|角度换算','直角与极坐标|Pol / Rec / atan2 / hypot|1*|方向与长度,极坐标','#复数','写法|i，a+bi|1*|复数','极坐标写法|r∠θ|1*|模和辐角','取一部分|实部 / 虚部 / 模 / 辐角 / 共轭|1*|取实部虚部']],
  ['高等数学',['#微积分','逐项|Σ / Π|1*|求和与求积','数值微积分|∫ 定积分 / d/dx 某点导数|1*|数值微积分','求根|SOLVE，从初值找一个|1*|求根','函数表|x 从…到…，步长|1*|函数表','数列|后一项由前一项算，首项能放矢量|1|数列','#特殊函数','特殊函数|Γ / Β / erf / 贝塞尔|1|特殊函数','球谐函数|实 / 复 / 自旋加权 ₛYₗᵐ|1|球谐函数']],
  ['线性代数',['#矢量和矩阵','张量|2 × 2 / 矢量，1 到 8 条轴，大小能改|1*|张量','一格|取一格 / 抄一份换一格，下标能放算式|1*|取格和换格','形状|换形状，个数和先后不变|1|换形状','#生成','生成|全填 / 按下标算 / 随机|1|生成张量','对角|矢量放到对角线上|1|对角阵','#乘法','乘法|矩阵乘 / 点乘 / 叉乘 / 二维叉乘 / 克罗内克积 / 外积|1*|矩阵和矢量的乘法','#一个矩阵或矢量','变换和性质|转置 / 共轭转置 / 逆 / 行列式 / 迹 / 范数 / 归一化 / 矩阵指数 / sqrtm 等|1*|一个矩阵或矢量','次方|整个矩阵自乘 / 每格各算|1*|幂与根@op_power','解方程|A x = b，一列一组|1|线性方程组','#特征值和奇异值','分解|特征值 / 特征向量 / 奇异值 / 左右奇异向量|1*|特征值和奇异值','#张量','常数|泡利矩阵 / γ 矩阵|0*|矩阵与表象|tensors','张量和缩并|留给 Codex|c||tensors']],
  ['概率统计',['#排列组合','阶乘|n! / n!!|1*|阶乘','选取|nPr / nCr|1*|选取','#统计学','一组数|个数 / 和 / 平均 / 标准差 / 最值|1*|一组数','两组数与回归|直线、二次、对数、指数等七种|1*|回归','正态分布|P / Q / R|1*|正态分布']],
  ['各科公式',['物理化学常数|光速、普朗克常数等 40 个|1*|理化常数','单位换算|长度、质量、压强等 40 条|1*|单位换算','激活函数和兄弟|神经 / 生化 / 金融 / 机械 / 材料 / 生态|1|神经激活,神经生理,生物化学,金融,机械,材料,生态']],
  ['动力系统',['会自己动的系统|弹簧 / LIF / Van der Pol / 捕食 / SIR / RLC / 锁相|1|会自己动的系统']],
  ['信号处理',['控制器|PID / 限速 / 滞回 / 去抖|1|控制器','滤波|低通 / 高通 / 移动平均 / Kalman|1|随时间滤波','记住过去|积分 / 变化率 / 延时 / 采样保持 / 峰值|1|随时间记住','信号源|四种波形 / 包络 / 噪声|1|信号源']]
 ]],
 ['信息科学','#2f6fe0','可移植库','讲的是机器：数怎么写成一串 0 和 1，怎么加密，随机从哪里来。密码学使用宿主的 Web Crypto。',[
  ['编码',['进位制|二 / 八 / 十 / 十六，逐位逻辑|1*|进位制,逐位逻辑','Base64|编码 / 解码|1|文字编码']],
  ['密码学',['摘要|SHA-256 逐轮 / 系统 SHA-2|1|摘要','RSA|生成密钥 / 签名 / 验签 / 加密 / 解密|1|公钥']],
  ['日期时间',['现实时间|Unix 秒 / 本机时区 / 拆出六项 / 显示 / 取一项|1|日期时间']],
  ['随机种子',['随机数|随机整数 / 随机小数|1*|随机数,随机小数','游戏种子|设定 / 读取 / 恢复系统随机数|1|游戏种子']]
 ]],
 ['图形学','#7d2670','可移植库','插值、缓动、噪声和图片。以后手搓渲染器要用的都放这里。图片是一种值，不归任何一家。',[
  ['图形学',['着色器常用|lerp / step / smoothstep|1|插值与阶跃','来回|pingpong|1|来回','换个范围|remap，截断或不截断|1|换个范围','缓动|十种形状，in / out / in-out|1|缓动','噪声|柏林噪声，一到四维，可以叠层|1|噪声','#图片','张量变成图片|相位 / 黑白 / RGB(A)，Linear / Log，可指定上限|1|张量变成图片','图片存成|WebP / JPEG 加质量 / PNG|1|图片存成','读图片|像素读成张量 / 宽 / 高|1|图片的像素和大小']]
 ]],
 ['机器学习','#3452c4','可移植库','用变量板上的权重搭小网络，在作品里现场训练。训练一步会改写变量。',[
  ['机器学习',['激活|ReLU / Sigmoid / tanh / GELU 等|1|神经激活','训练|权重 / 损失 / 梯度 / 训练一步|1|学习']]
 ]],
 ['AI','#6a4aa3','宿主','接别人训练好的大模型和生成模型来玩，和机器学习分开。地址、型号和钥匙用自己的。',[['GenAI',['大模型|选用哪个 / 问，可以给它看图 / 画|1|大模型','逐字输出|答案边来边用，先谈语言怎么表达|0||ai']]]],
 ['嵌入式','#37751f','宿主','接在电脑上的板子，走蓝牙。要用电脑上的 Chrome 或 Edge，在舞台上面点「micro:bit」连上。积木照 Scratch 的，麦克风和喇叭是另加的。',[['micro:bit',['按钮|当按下 / 按下？，A、B 或任意|1|micro:bit 的按钮','动作|移动 / 晃动 / 抛起|1|micro:bit 的动作','点阵|图案 / 文字 / 清空|1|micro:bit 的点阵','倾斜|当倾斜 / 倾斜？/ 几度|1|micro:bit 的倾斜','引脚|0、1、2 和 GND 接通|1|micro:bit 的引脚','麦克风|当周围变大声 / 安静，响度|1|micro:bit 的麦克风','喇叭|音效 / 音调 / 停止|1|micro:bit 的喇叭','别的板子|还没谈|0||embedded']]]]
];
// 从积木栏拿掉的，旧作品里还在的照样能跑。
const retired=['停止全部脚本','移到随机位置'];
// 展位里的同类项，手册的左栏按它陈列。同一组可以在几处出现，第一处算它的家。
const usesOf=row=>(row.split('|')[3]||'').split(',').filter(Boolean).map(q=>q.split('@')[0]);
const sections=suppliers.map(q=>q[4].map(([name,rows])=>[name,[...new Set(rows.flatMap(usesOf))]]));
const packages=suppliers.map(q=>q.slice(0,4));
const standColours=Object.values(STANDS),flat=sections.flatMap((q,p)=>q.map(([title,names])=>({p,title,names})));
// 在前面的展位里只是陪着摆的，家在后面。
const homes={'神经激活':'机器学习'};
for(const g of groups){const k=flat.findIndex(q=>q.names.includes(g.name)&&(homes[g.name]??q.title)===q.title);if(k<0)throw new Error(g.name+'：不在任何展位里');g.pkg=flat[k].p;g.color=standColours[k]}
export {packages,groups,names,discovery,picks,presets,sections,suppliers,retired};
