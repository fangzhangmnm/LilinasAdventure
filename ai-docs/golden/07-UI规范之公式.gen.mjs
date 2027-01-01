// 画「UI规范之公式」规范页。字号、哪些缩小、括号先后、符号形状取 src/formula-rules.ts，颜色取 src/origins.ts，小动物取 src/dummy-looks.ts，和程序是同一份。
// 这里的排法是给人看的样子，真正的排版在 src/formula-look.ts。运行：node ai-docs/golden/07-UI规范之公式.gen.mjs [--check]。Claude Code · 2026-12-30（美东）
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { ANIMALS } from '../../src/dummy-looks.ts';
import { ASKS, FAMILY, FLAT, HOLDS, INTEGRAL, LETTER, LINE, SMALL, SUM } from '../../src/formula-rules.ts';
import { GRIP, lookOf } from '../../src/control-looks.ts';
import { ORIGINS } from '../../src/origins.ts';
const target=new URL('./07-UI规范之公式.svg',import.meta.url),W=1760,H=1680,C=ORIGINS.science.colour,grey='#6b6a64',ink='#33373d',hold='#2f6fd0';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),mixed=k=>'#'+[1,3,5].map(i=>Math.round(parseInt(C.slice(i,i+2),16)*(1-k)).toString(16).padStart(2,'0')).join(''),dark=mixed(.11);
const t=(x,y,s,{size=17,fill=ink,weight=400,anchor='start'}={})=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
// 一段印出来的字：[宽, 轴以上, 轴以下, 画法(x, 轴)]。字宽按 Times 估
const wide=(s,k)=>[...s].reduce((w,c)=>w+(/[0-9a-z]/i.test(c)?.5:c.charCodeAt(0)>255?1:/[il,.·]/.test(c)?.3:.6),0)*LETTER[k];
const say=(s,{k=0,it=false,pad=2}={})=>{const w=wide(s,k)+2*pad;return [w,LINE[k]/2,LINE[k]/2,(x,m)=>`<text x="${x+w/2}" y="${m}" font-size="${LETTER[k]}" ${it?'font-style="italic"':''} class="m">${esc(s)}</text>`]};
const n=(s,k=0)=>say(s,{k}),v=(s,k=0)=>say(s,{k,it:true}),op=s=>say(s,{pad:5});
const line=d=>`<path d="${d}" class="l"/>`;
const row=(...q)=>[q.reduce((w,b)=>w+b[0],0),Math.max(...q.map(b=>b[1])),Math.max(...q.map(b=>b[2])),(x,m)=>q.map(b=>{const g=b[3](x,m);x+=b[0];return g}).join('')];
const move=(b,dy,dx=0)=>[b[0]+dx,Math.max(0,b[1]-dy),Math.max(0,b[2]+dy),(x,m)=>b[3](x+dx,m+dy)];
const over=(a,b)=>{const w=Math.max(a[0],b[0])+4;return [w,a[1]+a[2]+1,b[1]+b[2]+1,(x,m)=>a[3](x+(w-a[0])/2,m-1-a[2])+b[3](x+(w-b[0])/2,m+1+b[1])+line(`M${x} ${m}h${w}`)]};
const root=b=>[b[0]+17,b[1]+2,b[2]+1,(x,m)=>b[3](x+15,m)+line(`M${x+1} ${m+4}l3 -2L${x+7} ${m+b[2]-2}L${x+13} ${m-b[1]-1}H${x+b[0]+17}`)];
const power=(b,e)=>row(b,move(e,-(Math.max(1,b[1]-13)+e[2]),-5));
const round=b=>{const h=b[1]+b[2]-4;return [b[0]+14,b[1],b[2],(x,m)=>b[3](x+7,m)+line(`M${x+6} ${m-b[1]+2}q-8 ${h/2} 0 ${h}M${x+b[0]+8} ${m-b[1]+2}q8 ${h/2} 0 ${h}`)]};
const layer=(b,shade)=>[b[0]+4,b[1]+2,b[2]+2,(x,m)=>`<rect x="${x}" y="${m-b[1]-2}" width="${b[0]+4}" height="${b[1]+b[2]+4}" rx="8" fill="${shade?dark:C}"/>`+b[3](x+2,m)];
const limits=(sign,w,top,low)=>{const all=Math.max(w,top[0],low[0]);return [all,17+top[1]+top[2],17+low[1]+low[2],(x,m)=>line(`M${x+(all-w)/2} ${m}${sign}`)+top[3](x+(all-top[0])/2,m-17-top[2])+low[3](x+(all-low[0])/2,m+17+low[1])]};
const paper=(b,x,m)=>`<rect x="${x-8}" y="${m-b[1]-7}" width="${b[0]+16}" height="${b[1]+b[2]+14}" rx="8" fill="${C}"/>`+b[3](x,m);
const zone=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#ffd43b" fill-opacity=".45"/>`;
let o=`<style>.m{fill:#fff;text-anchor:middle;dominant-baseline:central;font-family:${FAMILY.replace(/"/g,"'")}}.l{fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}</style><rect width="${W}" height="${H}" fill="#fbfaf6"/>`;
o+=t(48,64,'UI规范之公式',{size:32,weight:700})+t(48,96,'科学计算的积木和里面的一切，看上去尽量像 LaTeX 印出来的，拿起来还是积木。积木栏里也这样。想看文字，在脚本的「视图」里换。',{size:18,fill:grey})+t(W-48,64,'Claude Code · 2026-12-31',{size:14,fill:'#8a8981',anchor:'end'});
const head=(x,y,s)=>t(x,y,s,{size:22,weight:700}),L=48,R=920;
o+=`<path d="M880 130V${H-60}" stroke="#d9d6cc"/>`;
// 样子
o+=head(L,150,'样子');
const quad=shade=>{const q=shade?layer:b=>b;return q(over(q(row(q(row(op('−'),v('b')),1),op('+'),q(root(q(row(power(v('b'),n('2',1)),op('−'),q(row(n('4'),q(row(v('a'),v('c')),0)),1)),0)),1)),0),q(row(n('2'),v('a')),0)),1)};
o+=paper(quad(true),L+8,228);
[['一种底色','不分来历，全用科学计算的灰。数字和名字没有框，也没有白底。'],['隔层深一点','一层照底色，一层深一成一，边上各露 2。深色只有一档，套多深都一样。次方、转置、共轭转置和逆不算一层，位置已经说清楚了。'],['哪些字斜','变量和哑变量用斜体，数字、函数名、单位用正体。没有名字的哑变量还是小动物。']].forEach(([a,b],i)=>{const y=[150,216,302][i];o+=t(330,y,a,{size:18,weight:700});
 const cut=31;for(let k=0;k*cut<b.length;k++)o+=t(330,y+23+k*20,b.slice(k*cut,(k+1)*cut),{size:15,fill:grey})});
assert.deepEqual([...FLAT],['op_power','op_transpose','op_adjoint','op_inverse']);
// 大小
o+=head(L,400,'大小');
const small={op_power:'指数',op_root:'根次',op_log:'底数',op_expm:'eᴬ 的 A',op_sum:'∑ 上下限',op_product:'∏ 上下限',op_integral:'∫ 上下限',op_derivative:'在哪一点求导',op_filled:'数表的尺寸',op_realharmonic:'球谐的 l、m',op_complexharmonic:'',op_spinharmonic:'自旋 s',op_reshape:'',op_tabulate:'',op_randomtable:''};
assert.deepEqual(Object.keys(SMALL).sort(),Object.keys(small).sort());
o+=paper(row(say('Ag')),L+8,440)+t(L+80,446,`平常 ${LETTER[0]}，一行高 ${LINE[0]}`,{size:17})+paper(row(say('Ag',{k:1})),L+8,488)+t(L+80,494,`小字 ${LETTER[1]}，一行高 ${LINE[1]}`,{size:17})+t(L+300,446,`写成小字的：${Object.values(small).slice(0,6).join('、')}、`,{size:17})+t(L+300,472,Object.values(small).slice(6).filter(Boolean).join('、')+'，连同它们里面的。',{size:17})+t(L+300,498,'小字里不再变小。',{size:17,fill:grey});
// 乘号
o+=head(L,570,'乘法不写叉');
[[row(n('4'),v('a'),v('c')),'数字接字母，字母接字母，直接挨着'],[row(round(row(v('x'),op('+'),n('1'))),round(row(n('3'),op('−'),v('x')))),'括号接什么都可以挨着'],[row(n('3'),say('·'),n('4')),'右边以数字开头，点一个点'],[row(v('速度'),say('·'),v('t')),'名字不止一个字，点一个点'],[row(n('2'),say('·'),over(n('1'),n('2'))),'右边是分数，点一个点，不然像带分数']].forEach(([b,s],i)=>{const m=608+i*50+(i===4?14:0);o+=paper(b,L+8,m)+t(L+250,m+6,s,{size:17})});
// 数学符号
o+=head(L,892,'谁有数学的写法');
{let x=L+8;const m=956;for(const b of [over(v('a'),v('b')),power(v('a'),v('b',1)),root(v('a')),row(limits(SUM,26,n('10',1),row(v('i',1),n('=',1),n('1',1))),power(v('i'),n('2',1))),row([30,28,28,(x,m)=>line(`M${x} ${m}${INTEGRAL}`)],v('x'),n('d'),v('x')),row(say('log'),move(n('2',1),13),n('8')),[24,14,14,(x,m)=>ANIMALS[0](x+12,m,C)]]){o+=paper(b,x,m);x+=b[0]+36}}
o+=t(L,1030,'论文课本本来就这么印的才换：分数、次方、根号、绝对值、取整、log 的底、∑ ∏ ∫ d/dx。',{size:16})+t(L,1056,'sin、ln、mod 这类照写名字，中文的块照写中文。',{size:16,fill:grey})+t(L,1096,'还没做：长公式折行，四舍五入和 exp 的写法。',{size:16,fill:grey});
// 数表和它的乘法
o+=head(L,1160,'矩阵的乘法照课本');
const cell=s=>{const b=n(s);return [44,b[1]+2,b[2]+2,(x,m)=>`<rect x="${x+1}" y="${m-14}" width="42" height="28" rx="8" fill="${dark}"/>`+b[3](x+(44-b[0])/2,m)]};
const grid=q=>{const w=q[0].length*44+10,h=q.length*30;return [w,h/2,h/2,(x,m)=>q.map((r,i)=>row(...r.map(cell))[3](x+5,m-h/2+15+i*30)).join('')+line(`M${x+4} ${m-h/2}H${x+1}V${m+h/2}H${x+4}M${x+w-4} ${m-h/2}H${x+w-1}V${m+h/2}H${x+w-4}`)]};
{const Y=grid([['0','−i'],['i','0']]);
[[row(Y,say(''),Y),'矩阵乘直接挨着','两边挨着的那条缝能点能拖。点乘另有写法，不用 ·'],[row(Y,op('⊙'),Y),'逐项乘写 ⊙','看得出是数表才写。一个数乘数表还是挨着']].forEach(([b,s,u],i)=>{const m=1216+i*84;o+=paper(b,L+8,m)+t(L+270,m-4,s,{size:18,weight:700})+t(L+270,m+20,u,{size:15,fill:grey})});}
o+=t(R,1186,'数表用方括号围起来，格子里不再加括号。点乘写 ⟨a|b⟩，叉乘写 ×。',{size:17})+t(R,1274,'Aᵀ、A†、A⁻¹、eᴬ、det、tr、‖A‖。克罗内克积写 ⊗，外积写 ∘，A x = b 的解写 A \\ b。',{size:17})+t(R,1300,'特征值、奇异值、辐角、换形状写名字。用哪种约定写在右下角，点它就能改。',{size:17})+t(R,1212,'矩阵乘和叉乘挨着逐项乘时加括号，不用记谁先算。',{size:17})+t(R,1326,'函数接到看得出的张量带点，写 sqrt.、exp.，是每格各算。整个矩阵的写 sqrtm、logm。',{size:17})+t(R,1248,'还没做：变量名看不出装的是不是矩阵，两个名字逐项乘仍照上面的规则挨着写。',{size:16,fill:grey});
// 括号
o+=head(R,150,'括号自己来');
o+=t(R,182,'看不见框以后，先算后算靠括号。松的放进紧的里就加，只在需要时加。',{size:17});
const names={0:'并且 或者 不成立 换一格',1:'= ≠ < ≤ > ≥ ≈',2:'加 减 负号 负数',3:'∑ ∏ ∫ d/dx','3.5':'矩阵乘 叉乘 ⊗ ∘ A \\ b',4:'乘 log det eigvals 等带名字的',5:'分数 每格的次方 .^',6:'次方 转置 逆 eᴬ',9:'根号 绝对值 取整 点乘 范数 数表 数字 名字'},levels=[...new Set(Object.values(HOLDS))].sort((a,b)=>a-b);
assert.deepEqual(levels,Object.keys(names).map(Number).sort((a,b)=>a-b));
levels.forEach((k,i)=>{o+=t(R,218+i*26,(i?i===levels.length-1?'紧':'':'松'),{size:16,weight:700,fill:grey})+t(R+44,218+i*26,names[k],{size:17})});
assert.equal(ASKS.op_subtract.B,3);
[[row(round(row(v('a'),op('+'),n('1'))),v('b')),'加法放进乘法'],[row(n('3'),op('−'),round(row(v('a'),op('+'),n('2')))),'减去一个和'],[power(round(over(n('3'),n('2'))),n('2',1)),'分数的次方'],[row(v('a'),op('+'),round(n('−1'))),'两个符号不连着']].forEach(([b,s],i)=>{const m=[218,270,336,402][i];o+=paper(b,R+390,m)+t(R+560,m+6,s,{size:17})});
// 手指
o+=head(R,480,'手指怎么拿');
o+=t(R,512,'按符号就是按那一层。拖是拿起来，点是出下拉。黄的是能按的地方。',{size:17});
{const m=590,x=R+8,b=over(row(v('a'),op('+'),n('1')),n('2'));o+=paper(b,x,m)+zone(x,m-7,b[0],14)+t(R+170,m-6,'分数线：整个分数',{size:17})+t(R+170,m+18,'线画得细，能按的有 14 高',{size:15,fill:grey});}
{const m=590,x=R+430,b=root(row(v('a'),op('+'),n('1')));o+=paper(b,x,m)+zone(x,m-b[1],15,b[1]+b[2])+t(R+560,m-6,'根号的钩：整个根式',{size:17})+t(R+560,m+18,'绝对值、取整按左边那一竖',{size:15,fill:grey});}
{const m=690,x=R+8,b=row(v('a'),v('c'));o+=paper(b,x,m)+zone(x+b[0]/2-4,m-13,8,26)+t(R+170,m-6,'挨着的乘法：中间那条缝',{size:17})+t(R+170,m+18,'缝比看上去宽，盖在两边的字上',{size:15,fill:grey});}
{const m=690,x=R+430,b=power(v('b'),n('2',1));o+=paper(b,x,m)+zone(x+b[0]-16,m-25,20,30)+t(R+560,m-6,'小字：上面多让出 7',{size:17})+t(R+560,m+18,'次方那一层按上标下面的空角',{size:15,fill:grey});}
{const m=782,x=R+8,b=round(row(v('a'),op('+'),n('1')));o+=paper(b,x,m)+zone(x,m-14,9,28)+zone(x+b[0]-9,m-14,9,28)+t(R+170,m-6,'括号：括号里那一整块',{size:17})+t(R+170,m+18,'＋ 也一样，拿起整个加法',{size:15,fill:grey});}
o+=t(R,848,'平时不画下拉的小三角。鼠标在符号上，或者选中了那一层，才出来。',{size:17})+t(R,876,'拖在手上时保持原来的样子，放下才变。',{size:17});
// 其中
o+=head(R,940,'代入');
{const m=988,tile=q=>{const w=Math.max(26,wide(q,0)+16);return [w,13,16,(x,y)=>`<rect x="${x}" y="${y-13+2.5}" width="${w}" height="26" rx="13" fill="${mixed(.44)}"/><rect x="${x}" y="${y-13}" width="${w}" height="26" rx="13" fill="${lookOf('dummy',C).face}" stroke="${lookOf('dummy',C).edge}"/>`+v(q)[3](x+(w-v(q)[0])/2,y)]},grip=[17,6,6,(x,y)=>`<path d="${GRIP}" transform="translate(${x+6} ${y})" fill="#fff" fill-opacity=".5"/>`],word=(q,box)=>{const w=q.length*16+(box?16:4);return [w,12,12,(x,y)=>(box?`<rect x="${x}" y="${y-12}" width="${w}" height="24" rx="12" fill="none" stroke="#fff" stroke-opacity=".75"/>`:'')+t(x+w/2,y+5.5,q,{size:16,fill:'#fff',weight:700,anchor:'middle'})]};
const press=q=>{const w=wide(q,0)+18;return [w+6,12,12,(x,y)=>`<rect x="${x+6}" y="${y-12}" width="${w}" height="24" rx="12" fill="none" stroke="#fff" stroke-opacity=".75"/>`+v('x')[3](x+14,y)+op('=')[3](x+14+v('x')[0],y)]};
o+=paper(row(word('代入'),power(v('a'),n('2',1)),v('b'),word('，'),grip,tile('a'),op('='),n('3'),word('，'),grip,tile('b'),op('='),n('5'),press('x =')),R+8,m);}
o+=t(R,1036,'最后的「x =」是按钮，点一下加一个名字。不用 ＋，会读成算式里的加。',{size:17})+t(R,1062,'名字是凸的，能拖进前面的式子。点它改名，空着就还叫原来的。三个点贴着自己管的名字。',{size:17})+t(R,1088,'平时都排在一行。抓三个点往下拖，另起一行。拖到积木栏上松手，这一条就删掉。',{size:17});
o+=t(R,1118,'积木规范里有名字的哑变量带一个点，公式里靠近 LaTeX 优先，不带。删掉以后，公式里还在用的显示「?」，撤销就回来。',{size:15,fill:grey});
// 单独放着和在算式里
o+=head(L,1386,'只有常量在外面写全');
{const m=1430,low=(a,b)=>row(v(a),move(n(b,1),7,-3));let x=L+8;for(const b of [say('气体常数 R J/(mol·K)'),row(v('R'),v('T')),row(low('N','A'),v('k'))]){o+=paper(b,x,m);x+=b[0]+36}
o+=t(R,1386,'常量单独放着写名字、字母、单位。进了算式只剩字母，点字母照样换。',{size:17});
x=R+8;for(const b of [row(say('sin'),v('x')),row(say('sin'),n('90'),move(say('°'),0,-5))]){o+=paper(b,x,m);x+=b[0]+36}
o+=t(x,m+6,'弧度不写，度要写。',{size:17});}
// 积木上只有主体
o+=head(L,1524,'积木上只有主体');
{const m=1576,low=(a,b)=>row(say(a),v('A'),move(n(b,1),7,-3));let x=L+8;for(const b of [row(say('eigvals'),v('A')),low('eigvals','↓')]){o+=paper(b,x,m);x+=b[0]+36}
o+=t(x,m+6,'默认的约定不写。改过的留一个字母，点开是全称。',{size:17});
o+=t(L,m+56,'矩阵只有一种大小，空格印淡的那个数，没露出来的部分用 ⋯ ⋮ ⋱。',{size:17});
o+=t(R,1524,'大小、约定、加轴减轴这些选项，选中积木以后才出现在旁边。',{size:17,weight:700})+t(R,1552,'它浮在上面，按手指的大小画，不跟着缩放。弹出、收起，积木都不动。',{size:17})+t(R,1580,'先放上面，压到别的积木就换到下、右、左。拖着的时候收起来。',{size:17})+t(R,1608,'别的方块以后也用这一套，在 src/options.ts 登记自己有哪些选项。',{size:17})+t(R,1636,'右键（手指长按）第一项「这是什么」说这块积木的名字和用处。',{size:17});}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Noto Sans CJK SC','PingFang SC','Microsoft YaHei',sans-serif">${o}</svg>\n`;
if(process.argv.includes('--check'))assert.ok(readFileSync(target,'utf8')===svg,'请重新生成第 07 页');else writeFileSync(target,svg);
console.log('UI规范之公式',process.argv.includes('--check')?'一致':'已生成',W+'×'+H);
