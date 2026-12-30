// 画「积木上的控件」规范页。底色取程序的 STANDS，控件的画法取 src/control-looks.ts，和程序是同一份。
// 运行：node ai-docs/golden/04-积木上的控件.gen.mjs。Claude Code · 2026-12-29（美东）
import { writeFileSync } from 'node:fs';
import { STANDS, SUPPLIERS } from '../../src/shelves.ts';
import { zh } from '../../src/words/zh.ts';
import { PRESS_HIGH, RIM_HIGH, lookOf } from '../../src/control-looks.ts';
const W=1760,H=1130,TALL=2730,C=STANDS.control,V=STANDS.state,I=STANDS.input,L=STANDS.looks,R=STANDS.custom;
const dark=(c,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const width=(s,size)=>[...s].reduce((w,c)=>w+(c.charCodeAt(0)>255?1:.56),0)*size;
const t=(x,y,s,{size=17,fill='#33373d',weight=400,anchor='start'}={})=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect=(x,y,w,h,r,fill,stroke='none',more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" ${more}/>`;
// 控件：x 是左边，m 是这一行的中线。返回 [图, 宽]
const word=(s)=>(x,m)=>[t(x,m+5.5,s,{size:16,fill:'#fff',weight:700}),width(s,16)];
const slot=(s,round=8)=>(x,m)=>{const w=Math.max(32,width(s,15)+20);return [rect(x,m-16,w,32,round,'#fff')+t(x+w/2,m+5.5,s,{size:15,fill:'#575e75',weight:600,anchor:'middle'}),w]};
const cond=(c,s='')=>(x,m)=>{const w=s?width(s,16)+36:36;return [`<path d="M${x+12} ${m-16}H${x+w-12}L${x+w} ${m}L${x+w-12} ${m+16}H${x+12}L${x} ${m}Z" fill="${s?I:dark(c,.75)}" ${s?`stroke="${dark(I,.8)}"`:''}/>`+(s?word(s)(x+18,m)[0]:''),w]};
const menu=(c,s)=>(x,m)=>{const w=width(s,16)+26;return [rect(x,m-16,w,32,4,c,dark(c,.72))+t(x+9,m+5.5,s,{size:16,fill:'#fff',weight:700})+`<path d="M${x+w-11} ${m+12}h7v-7z" fill="#fff"/>`,w]};
const control=(kind,colour,s,{h=32,r=8,pad=20,ink='#fff'}={})=>(x,m)=>{const q=lookOf(kind,colour),w=Math.max(kind==='value'?44:24,[...s].length>1?width(s,16)+pad:0),box=(dy,fill,stroke,more)=>rect(x,m-h/2+dy,w,h,r,fill,stroke,more);
 return [(q.rim?box(RIM_HIGH,q.rim,q.rim,''):'')+box(0,q.face,q.edge,`fill-opacity="${q.faceOpacity}" stroke-opacity="${q.edgeOpacity}" stroke-dasharray="${q.dash}"`)+t(x+w/2,m+5.5,s,{size:16,fill:ink,weight:700,anchor:'middle'}),w]};
const button={h:PRESS_HIGH,r:PRESS_HIGH/2,pad:16};
const plus=control('press',C,'＋',button),press=s=>control('press',C,s,button),minus=control('minus',C,'−',button);
const name=(c,s)=>control('piece',c,s),plate=s=>control('piece',R,s,{h:26,r:6,pad:10}),value=s=>control('value',V,s,{r:6,pad:18,ink:'#33373d'}),absent=s=>control('absent',STANDS.state,s);
const row=(x,m,parts,gap=8)=>{let out='';for(const p of parts){const [g,w]=p(x,m);out+=g;x+=w+gap}return [out,x-gap]};
const NOTCH='h10c2 0 3 1 4 2l4 4c1 1 2 2 4 2h12c2 0 3-1 4-2l4-4c1-1 2-2 4-2';
/** 一块积木，heads 是各支的头，under 是头下面那张嘴里的高度（0 = 内容在右边，不留嘴）。 */
const block=(x,y,w,c,heads)=>{
 let d=`M${x} ${y+4}q0 -4 4 -4${NOTCH}H${x+w-4}q4 0 4 4`,at=y;const mids=[];
 heads.forEach((h,i)=>{mids.push(at+20);at+=h.line??40;d+=`V${at-(h.under?4:0)}`;
  if(h.under){d+=`q0 4 -4 4H${x+68}c-2 0 -3 1 -4 2l-4 4c-1 1 -2 2 -4 2h-12c-2 0 -3 -1 -4 -2l-4 -4c-1 -1 -2 -2 -4 -2h-6q-4 0 -4 4V${at+h.under-4}q0 4 4 4`;at+=h.under;
   d+=i<heads.length-1?`H${x+w-4}q4 0 4 4`:`H${x+16}`}});
 d+=`H${x+4}q-4 0 -4 -4Z`;return [`<path d="${d}" fill="${c}" stroke="${dark(c,.78)}"/>`,mids,at]};
const chip=(x,m,s,c=L)=>{const w=width(s,16)+20;return rect(x,m-19,w,38,4,c,dark(c,.78))+t(x+w/2,m+5.5,s,{size:16,fill:'#fff',weight:700,anchor:'middle'})};
let o=rect(0,0,W,TALL,0,'#fbfaf6');
o+=t(48,64,'积木上的控件',{size:32,weight:700})+t(48,96,'凸的能拿走，凹的能往里放，白的能改，只有白边的点了会做事。',{size:18,fill:'#6b6a64'});
o+=t(W-48,64,'Claude Code 的方案 · 2026-12-29',{size:14,fill:'#8a8981',anchor:'end'});
const LX=48,A=300,B=640;
o+=t(LX,142,'样子',{size:15,fill:'#8a8981',weight:700})+t(A,142,'是什么',{size:15,fill:'#8a8981',weight:700})+t(B,142,'怎么画，点了会怎样',{size:15,fill:'#8a8981',weight:700});
const kinds=[
 ['填',C,[word('等'),slot('0.5'),word('秒')],'填值的槽','白底深字，没有边。','点了打字，也能放进一块积木。'],
 ['填',C,[word('如果'),cond(C)],'空的条件槽','凹下去：比积木深的六角，没有边。','不能打字，只接条件。'],
 ['填',V,[value('10')],'板上现在的值','白底，边是积木的深色。','点了改成别的值。'],
 ['挑',I,[word('按下'),menu(I,'空格'),word('键？')],'下拉','和积木同色，深边，右下角一个小三角。','点了从几样里挑一样。'],
 ['拿',V,[name(V,'血量')],'能拖下来的名字','凸起来：比积木亮，深边，底下露一条厚边。','拖走得到一块「血量」，原处还在。'],
 ['拿',R,[word('跳'),plate('高度')],'参数的名字','同上，也是凸的，矮一点。','拖它，这个参数另起一行。'],
 ['点',C,[plus,press('改名')],'按钮','不填色，细白边，白字。画 24 高，能按到的是 32 高。','点了立刻做事。鼠标移上去微微变亮。'],
 ['点',C,[minus],'拿掉这一行','只有一个「−」，没有边。','点了拿掉它所在的那一行，里面的积木放在旁边。'],
 ['没',null,'foreach 逐个取','还没做，或还没导入','灰底虚线边。','积木栏里的点不动。板上还没导入的，点了去导入。'],
];
kinds.forEach(([,c,parts,what,look,does],i)=>{const y=160+i*88,m=y+44;
 o+=`<path d="M${LX} ${y}H1090" stroke="#e4e1d8"/>`;
 if(c){const [,end]=row(0,0,parts);o+=rect(LX,m-20,end+24,40,4,c,dark(c,.78))+row(LX+12,m,parts)[0]}
 else o+=rect(LX,m-18,width(parts,15)+24,36,4,'#e9e7e0','#aaa79c','stroke-dasharray="4 3"')+t(LX+12,m+5,parts,{size:15,fill:'#77756d',weight:700});
 o+=t(A,m+6,what,{size:19,weight:700})+t(B,m-5,look,{size:16})+t(B,m+20,does,{size:16,fill:'#6b6a64'});
});
o+=`<path d="M1126 120V${H-150}" stroke="#d9d6cc"/>`;
const X=1170;
o+=t(X,142,'带好几张嘴的积木怎么排',{size:22,weight:700});
const guide=(x,a,b,s)=>`<path d="M${x} ${a}V${b}" stroke="#2f6fd0" stroke-dasharray="3 4"/>`+t(x,a-6,s,{size:13,fill:'#2f6fd0',anchor:'middle'});
{ // 内容在下面
 const [g,m]=block(X,196,250,C,[{under:28},{under:28},{under:32}]);o+=g;
 const cs=[X+88,X+214];
 o+=guide(X+12,190,404,'词')+guide(cs[0],190,404,'问什么')+guide(cs[1]+12,190,404,'加减');
 o+=word('如果')(X+12,m[0])[0]+cond(C,'碰到墙')(cs[0],m[0])[0]+plus(cs[1],m[0])[0]+word('否则如果')(X+12,m[1])[0]+cond(C)(cs[0],m[1])[0]+minus(cs[1],m[1])[0]+word('否则')(X+12,m[2])[0]+minus(cs[1],m[2])[0];
}
{ // 内容在右边
 const y=462,[g,m]=block(X,y,466,C,[{},{},{}]);o+=g;const cs=[X+88,X+214,X+254];
 o+=guide(cs[2],y-6,y+126,'做什么');
 o+=word('如果')(X+12,m[0])[0]+cond(C,'碰到墙')(cs[0],m[0])[0]+plus(cs[1],m[0])[0]+chip(cs[2],m[0],'向右转 90 度',STANDS.motion)+word('否则如果')(X+12,m[1])[0]+cond(C)(cs[0],m[1])[0]+minus(cs[1],m[1])[0]+chip(cs[2],m[1],'下一个造型')+word('否则')(X+12,m[2])[0]+minus(cs[1],m[2])[0]+chip(cs[2],m[2],'显示')+chip(cs[2]+52,m[2],'隐藏');
 o+=t(X,y-22,'短的可以放在右边',{size:16,fill:'#6b6a64'});
}
{ // switch
 const y=646,[g,m]=block(X,y,190,C,[{line:36},{under:24},{under:24},{under:28}]);o+=g;const cs=[X+52,X+124];
 o+=word('看')(X+12,m[0])[0]+slot('状态')(cs[0],m[0])[0]+plus(cs[1],m[0])[0];
 for(const [i,s] of [[1,'走'],[2,'跳']])o+=word('是')(X+12,m[i])[0]+slot(s)(cs[0],m[i])[0]+minus(cs[1],m[i])[0];
 o+=word('否则')(X+12,m[3])[0]+minus(cs[1],m[3])[0];
 o+=t(X+226,y+24,'看一个值，挑相同的那一支',{size:16,fill:'#6b6a64'})+t(X+226,y+48,'和「如果」同一套排法',{size:16,fill:'#6b6a64'});
}
const rules=['一行只放一个加减号，竖着排在同一列。','「＋」只在第一行，加一支时它自己不挪。','不为按钮单占一行。','每一支的内容可以在下面，也可以在右边。右边的也对齐。'];
rules.forEach((s,i)=>{o+=`<circle cx="${X+5}" cy="${908+i*30}" r="3.5" fill="${C}"/>`+t(X+20,914+i*30,s,{size:17})});
o+=`<path d="M48 ${H-104}H${W-48}" stroke="#d9d6cc"/>`+t(48,H-66,'新加一种控件之前',{size:18,weight:700})+t(230,H-66,'先看它属于填、挑、拿、点里的哪一种，用那一种已有的画法。按钮不用白底：白底看上去像可以打字。',{size:17})+t(48,H-34,'颜色都从积木的底色算：凸的亮一档，凹的深一档，边再深一档。没有渐变，没有虚影。',{size:17,fill:'#6b6a64'});

// ==== 下半页：形状、类型图标、颜色。早期，会很快吃书 ====
const grey='#6b6a64',S2=1196,SHARED='#a3542a';
o+=rect(0,1130,W,TALL-1130,0,'#f3f1ea')+t(48,S2,'形状和颜色',{size:32,weight:700})+`<g transform="rotate(-2 372 ${S2-11})">`+rect(244,S2-34,236,38,6,'none','#c2412d','stroke-width="2.5"')+t(362,S2-8,'早期，会很快吃书',{size:21,fill:'#c2412d',weight:700,anchor:'middle'})+'</g>';
o+=t(48,S2+48,'语言里越严的规则，用越显眼的信道。',{size:22,weight:700})+t(436,S2+48,'一条信道只说一件事。',{size:18,fill:grey});
// 小图标，18 × 18，左上角 (x, y)
const cell=(x,y,w,h,on=true)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${on?'#fff':'none'}" stroke="#fff" stroke-width="1.3"/>`;
const letter=(x,y,s,size=17,more='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="#fff" font-weight="700" text-anchor="middle" ${more}>${s}</text>`;
const tick=(x,y,k=1)=>`<path d="M${x} ${y+5*k}l${4*k} ${4*k} ${7*k} ${-9*k}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const SERIF='font-family="Georgia,serif" font-style="italic"';
const icon=(of,dims)=>(x,y)=>{
 if(!dims)return [of==='数'?letter(x+7,y+15,'#',18):of==='复数'?letter(x+7,y+15,'i',20,SERIF):of==='真假'?tick(x+1,y+5):letter(x+8,y+15.5,'文',16),of==='文字'?17:14];
 let g='',w=dims===1?21:18;
 if(dims===1)for(let i=0;i<3;i++)g+=cell(x+1+i*6.5,y+6,4.6,6.5);
 else if(dims==='列'){for(let i=0;i<3;i++)g+=`<circle cx="${x+3}" cy="${y+4+i*5.5}" r="1.7" fill="#fff"/><path d="M${x+7} ${y+4+i*5.5}h${[10,6,8][i]}" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`}
 else{if(dims===3){g+=`<path d="M${x+5} ${y+1}H${x+18}V${y+13}" fill="none" stroke="#fff" stroke-width="1.5"/>`}
  const a=dims===3?x:x+1.5,b=dims===3?y+4:y+2;for(let i=0;i<2;i++)for(let j=0;j<2;j++)g+=cell(a+1+i*7,b+1+j*7,5,5)}
 if(of==='复数'){g+=letter(x+w+5,y+17,'i',15,SERIF);w+=9}else if(of==='真假'){g+=tick(x+w+1,y+7,.8);w+=11}
 return [g,w]};
/** 一块变量：whose = 哑 / 自己 / 外面。返回 [图, 宽] */
const variable=(whose,colour,s,ic)=>(x,m)=>{
 const l=whose==='哑'?17:whose==='外面'?15:10,rr=whose==='自己'?10:14,[ig,iw]=ic?ic(x+l,m-9):['',0],iw2=ic?iw+6:0,w=l+iw2+width(s,16)+rr,a=m-16,b=m+16,e=dark(colour,.68);
 const d=whose==='自己'?`M${x+8} ${a}H${x+w-8}q8 0 8 8V${b-8}q0 8 -8 8H${x+8}q-8 0 -8 -8V${a+8}q0 -8 8 -8Z`
  :whose==='外面'?`M${x+4} ${a}H${x+w-4}q4 0 4 4V${m-6}a6 6 0 0 0 0 12V${b-4}q0 4 -4 4H${x+4}q-4 0 -4 -4V${m+6}a6 6 0 0 0 0 -12V${a+4}q0 -4 4 -4Z`
  :`M${x+11} ${a}H${x+w-16}a16 16 0 0 1 0 32H${x+11}q-4 0 -4 -4V${m+10}h-5q-2 0 -2 -2v-2q0 -2 2 -2h5V${m-4}h-5q-2 0 -2 -2v-2q0 -2 2 -2h5V${a+4}q0 -4 4 -4Z`;
 return [`<path d="${d}" fill="${colour}" stroke="${e}" stroke-width="1.2"/>`+ig+t(x+l+iw2,m+5.5,s,{size:16,fill:'#fff',weight:700}),w]};
const at=(p,x,m)=>p(x,m)[0];
const tag=(x,y,s,c)=>rect(x,y-15,width(s,13)+14,21,10,'none',c)+t(x+7,y,s,{size:13,fill:c,weight:700});
const NOW='#3d7a4b',PLAN='#8a5a14',CALC=STANDS.calculus,SX=48;
// ---- 总原则：信道从显眼到不显眼，规则从严到松
{const top=S2+72,X4=[48,330,800,1290],rowsP=[
 [(x,m)=>rect(x,m-19,64,38,4,L,dark(L,.78))+`<path d="M${x+8} ${m-19}c2 0 3 1 4 2l4 4c1 1 2 2 4 2h8c2 0 3-1 4-2l4-4c1-1 2-2 4-2z" fill="#f3f1ea" stroke="${dark(L,.78)}"/>`+at(slot('0.5'),x+80,m),'缺口和槽','这是动作还是值，能插在哪','插都插不上'],
 [(x,m)=>{let g='';for(const [w0,s] of [['哑','甲'],['自己','甲'],['外面','甲']]){const [h,w]=variable(w0,'#85837b',s)(x,m);g+=h;x+=w+10}return g},'轮廓','变量是谁的，在哪里算数','插得上，出了门当 0 算，柚月提醒'],
 [(x,m)=>[C,V,L,R,I].map((c,i)=>rect(x+i*34,m-13,26,26,6,c,dark(c,.78))).join(''),'颜色','现在说从哪个展位来','没有约束，只是方便找'],
 [(x,m)=>rect(x,m-17,150,34,8,'#85837b')+icon('数',0)(x+14,m-9)[0]+icon('数',2)(x+44,m-9)[0]+icon('复数',2)(x+76,m-9)[0]+icon('真假',0)(x+122,m-9)[0],'小图标','装的是什么','平时不管，算的时候才换，换不了当 0']];
 [['从显眼到不显眼',0],['信道',1],['说什么',2],['语言现在有多严',3]].forEach(([h,i])=>{o+=t([48,300,470,860][i],top+18,h,{size:15,fill:'#8a8981',weight:700})});
 rowsP.forEach(([g,n,w,h],k)=>{const m=top+56+k*52;o+=`<path d="M48 ${m-26}H1230" stroke="#dcd8cc"/>`+g(48,m)+t(300,m+6,n,{size:19,weight:700})+t(470,m+6,w,{size:17})+t(860,m+6,h,{size:17,fill:k===2?'#c2412d':'#33373d',weight:k===2?700:400})});
 ['颜色比图标显眼得多，','却给了最松的规则。','所以颜色可以重新分，','见最下面。'].forEach((q,i)=>{o+=t(1290,top+148+i*26,q,{size:17,fill:'#c2412d'})});}
// ---- 谁的
let y=S2+380;
o+=t(SX,y,'形状：是谁的',{size:24,weight:700})+tag(SX+160,y-2,'提案，程序还没改',PLAN);
[[['哑',CALC,'i'],['哑',R,'高度']],[['自己',V,'血量'],['自己',V,'速度']],[['外面',SHARED,'最高分'],['外面',SHARED,'难度']]].forEach((two,k)=>{
 const top=y+24+k*96,m=top+46;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`;let x=SX;for(const q of two){const [g,w]=variable(...q)(x,m);o+=g;x+=w+12}
 const [a,b,c]=[['哑变量：插头','求和的 i、参数、循环里的「这一项」。','从哪块积木上拔下来的，就只在那块里面有用。'],['莉莉娜自己的：圆角小块','变量板上的。最常用，所以最省地方。','每个克隆各有一份。'],['全局的、外面来的：两边带缺口的票','先在导入板上导入，才用得了。','只有一份，改了大家都看得见。']][k];
 o+=t(270,m-16,a,{size:19,weight:700})+t(270,m+8,b,{size:16})+t(270,m+31,c,{size:16,fill:grey})});
{const top=y+24+288,m=top+46;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`+at(cond(I,'碰到墙'),SX,m)+cond(C)(SX+104,m)[0]+t(270,m-16,'六角：问句，和要真假的槽',{size:19,weight:700})+t(270,m+8,'六角说的是「这里要一个真假」，不说变量是谁的。',{size:16})+t(270,m+31,'装着真假的变量还是上面三种形状，照样能塞进六角槽。',{size:16,fill:grey});}
{const top=y+24+384,m=top+44;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`+t(SX,m+6,'去掉颜色也要分得出',{size:16,fill:grey});let x=270;for(const [w0,s] of [['哑','甲'],['自己','甲'],['外面','甲'],['哑','变量'],['自己','变量'],['外面','变量']]){const [g,w]=variable(w0,'#85837b',s)(x,m);o+=g;x+=w+14}}
// ---- 装什么
const TX=900,cw=112;
o+=`<path d="M868 ${y-20}V${y+490}" stroke="#d3cfc2"/>`+t(TX,y,'小图标：装什么',{size:24,weight:700})+tag(TX+184,y-2,'提案，等类型谈定',PLAN);
o+=t(TX,y+32,'变量平时什么都能装，不带图标。说好只装一种的，名字前面才有。',{size:16,fill:grey});
const heads=['一个','一排','一张表','更多维'],rowsOf=['数','复数','真假','文字'];
heads.forEach((h,i)=>{o+=t(TX+130+i*cw,y+70,h,{size:15,fill:'#8a8981',weight:700,anchor:'middle'})});
rowsOf.forEach((r,k)=>{const m=y+104+k*48;o+=t(TX,m+6,r,{size:18,weight:700});
 heads.forEach((_,i)=>{const cx=TX+130+i*cw;if(r==='文字'&&i){if(i===1)o+=t(cx-cw/2+18,m+6,'文字不进数表，放进列表',{size:15,fill:grey});return}
  const [,w]=icon(r,i)(0,0);o+=rect(cx-w/2-10,m-17,w+20,34,8,V,dark(V,.68))+icon(r,i)(cx-w/2,m-9)[0]})});
{const m=y+104,cx=TX+130+4*cw+30;o+=t(cx+18,y+70,'列表',{size:15,fill:'#8a8981',weight:700,anchor:'middle'})+rect(cx-1,m-17,38,34,8,V,dark(V,.68))+icon('',"列")(cx+9,m-9)[0]+t(cx-18,m+44,'每一项可以',{size:14,fill:grey})+t(cx-18,m+64,'不一样',{size:14,fill:grey});}
{const m=y+318;o+=`<path d="M${TX} ${m-32}H1712" stroke="#dcd8cc"/>`+t(TX,m+6,'合起来看',{size:16,fill:grey});let x=TX+92;
 for(const [q,why] of [[variable('哑',CALC,'θ',icon('数',0)),'参数，一个数'],[variable('自己',V,'地图',icon('数',2)),'自己的，一张表'],[variable('外面',SHARED,'泡利 y',icon('复数',2)),'外面的，复矩阵'],[variable('自己',V,'背包',icon('','列')),'自己的，列表']]){const [g,w]=q(x,m);o+=g+t(x,m+38,why,{size:14,fill:grey});x+=Math.max(w,width(why,14))+34}}
['图标只说两件事：有几维，格子里是数、复数还是真假。没有角标的格子就是数。','大小（[3, 4]）和精度（float32、int8）不画，点「看这块」时用字写出来。','要某种类型的槽，空着时在槽里淡淡地印同一个图标。','没定：声明写在板上还是别处；装错了是拦住、转换，还是由柚月提醒。'].forEach((s,i)=>{o+=`<circle cx="${TX+5}" cy="${y+396+i*28}" r="3.5" fill="${V}"/>`+t(TX+20,y+402+i*28,s,{size:16})});
// ---- 颜色
y+=552;
o+=`<path d="M48 ${y-40}H${W-48}" stroke="#d3cfc2"/>`+t(SX,y,'颜色：从哪一摊来',{size:24,weight:700})+tag(SX+208,y-2,'程序现在是这样，可以重分',NOW);
let cy=y+22;
for(const sup of SUPPLIERS){let x=SX+172;o+=t(SX,cy+25,zh.suppliers[sup.key],{size:16,weight:700});
 for(const {key} of sup.stands){const s=zh.stands[key],w=width(s,15)+24;if(x+w>1130){x=SX+172;cy+=42}
  o+=rect(x,cy+3,w,34,6,STANDS[key],dark(STANDS[key],.78))+t(x+w/2,cy+25.5,s,{size:15,fill:'#fff',weight:700,anchor:'middle'});x+=w+8}
 cy+=48}
const KX=1180;
o+=`<path d="M1152 ${y-12}V${y+318}" stroke="#d3cfc2"/>`;
[['变量的颜色',null],[variable('自己',V,'血量'),'自己的：和变量板一样'],[variable('外面',SHARED,'难度'),'外面的：和导入板一样'],[variable('自己','#6b7a90','重力'),'常量：和常量板一样'],[variable('哑',R,'高度'),'哑变量：跟着发它的那块积木']].forEach(([p,s],i)=>{const m=y+4+i*46;if(!s){o+=t(KX,m,p,{size:18,weight:700});return}
 o+=at(p,KX,m)+t(KX+110,m+6,s,{size:16})});
o+=t(KX,y+248,'这里颜色和轮廓说的是同一件事，',{size:16,fill:grey})+t(KX,y+272,'轮廓分开以后，变量的颜色就空出来了。',{size:16,fill:grey});
// ---- 颜色怎么重分
y+=362;
o+=`<path d="M48 ${y-36}H${W-48}" stroke="#d3cfc2"/>`+t(SX,y+4,'变量的颜色怎么分',{size:24,weight:700})+tag(SX+208,y+2,'没定，两种都能走',PLAN);
const MIXED='#8b877c',TYPE={数:'#3f7fc4',复数:'#7b5cc9',真假:'#3f9b55',文字:'#1f9483',列表:'#b8742a'};
const line=(m,name0,list,why)=>{o+=t(SX,m+6,name0,{size:18,weight:700});let x=330;for(const q of list){const [g,w]=q(x,m);o+=g;x+=w+12}why.forEach((q,i)=>{o+=t(1090,m-5+i*24,q,{size:16,fill:i?grey:'#33373d'})})};
line(y+56,'甲　照现在，说是谁的',[variable('哑',R,'角度',icon('数',0)),variable('自己',V,'血量'),variable('自己',V,'地图',icon('数',2)),variable('自己',V,'活着',icon('真假',0)),variable('外面',SHARED,'泡利 y',icon('复数',2))],['轮廓和颜色说同一件事，远看也分得出。','类型松的时候合适。']);
line(y+128,'乙　改成说装什么',[variable('哑',TYPE.数,'角度',icon('数',0)),variable('自己',MIXED,'血量'),variable('自己',TYPE.数,'地图',icon('数',2)),variable('自己',TYPE.真假,'活着',icon('真假',0)),variable('外面',TYPE.复数,'泡利 y',icon('复数',2))],['轮廓说谁的，颜色说装什么；没说好装什么的是灰的。','类型变严、装错就插不上的那天，换成这种。']);
o+=t(SX,y+190,'两种分法只管变量。动作积木的颜色照旧跟着展位。乙的颜色会和展位的颜色撞，真要换时一起重挑。',{size:16,fill:grey});
writeFileSync(new URL('./04-积木上的控件.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${TALL}" width="${W}" height="${TALL}" font-family="'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">\n<title>积木上的控件</title>\n${o}\n</svg>\n`);
