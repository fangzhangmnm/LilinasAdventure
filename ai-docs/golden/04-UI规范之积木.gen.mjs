// 画「UI规范之积木」规范页。底色取程序的 STANDS，控件的画法取 src/control-looks.ts，和程序是同一份。
// 运行：node ai-docs/golden/04-UI规范之积木.gen.mjs。Claude Code · 2026-12-29（美东）
import { writeFileSync } from 'node:fs';
import { ORIGINS } from '../../src/origins.ts';
import { STANDS } from '../../src/shelves.ts';
import { ANIMALS, SPOTS } from '../../src/dummy-looks.ts';
import { pictureOf } from '../../src/stand-looks.ts';
import { zh } from '../../src/words/zh.ts';
import { DASHES, FOLD, FOLDED, GRIP, PRESS_HIGH, RIM_HIGH, RING, TICK, iconPath, lookOf, roomOf, teeth } from '../../src/control-looks.ts';
const W=1760,H=1130,TALL=3136,C=STANDS.control,V=STANDS.state,I=STANDS.sensing,L=STANDS.looks,R=STANDS.custom;
const dark=(c,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const width=(s,size)=>[...s].reduce((w,c)=>w+(c.charCodeAt(0)>255||c==='×'?1:.56),0)*size;
const t=(x,y,s,{size=17,fill='#33373d',weight=400,anchor='start'}={})=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect=(x,y,w,h,r,fill,stroke='none',more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" ${more}/>`;
// 控件：x 是左边，m 是这一行的中线。返回 [图, 宽]
const word=(s)=>(x,m)=>[t(x,m+5.5,s,{size:16,fill:'#fff',weight:700}),width(s,16)];
const slot=(s,round=8)=>(x,m)=>{const w=Math.max(32,width(s,15)+20);return [rect(x,m-16,w,32,round,'#fff')+t(x+w/2,m+5.5,s,{size:15,fill:'#575e75',weight:600,anchor:'middle'}),w]};
/** 问句，或者（没有字）空的条件槽 */
const cond=(c,s='')=>(x,m)=>{const w=s?width(s,16)+20:38;return [rect(x,m-16,w,32,8,s?I:dark(c,.75),s?dark(I,.8):'none')+(s?word(s)(x+10,m)[0]:`<path d="M${x+19} ${m}${TICK}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),w]};
const menu=(c,s)=>(x,m)=>{const w=width(s,16)+26;return [rect(x,m-16,w,32,4,c,dark(c,.72))+t(x+9,m+5.5,s,{size:16,fill:'#fff',weight:700})+`<path d="M${x+w-11} ${m+12}h7v-7z" fill="#fff"/>`,w]};
const control=(kind,colour,s,{h=32,r=8,pad=20,ink='#fff'}={})=>(x,m)=>{const q=lookOf(kind,colour),w=Math.max(kind==='value'?44:24,[...s].length>1?width(s,16)+pad:0),box=(dy,fill,stroke,more)=>rect(x,m-h/2+dy,w,h,r,fill,stroke,more);
 return [(q.rim?box(RIM_HIGH,q.rim,q.rim,''):'')+box(0,q.face,q.edge,`fill-opacity="${q.faceOpacity}" stroke-opacity="${q.edgeOpacity}" stroke-dasharray="${q.dash}"`)+t(x+w/2,m+5.5,s,{size:16,fill:ink,weight:700,anchor:'middle'}),w]};
const button={h:PRESS_HIGH,r:PRESS_HIGH/2,pad:16};
const sign=s=>(x,m)=>[t(x+12,m+7,s,{size:20,fill:'#fff',weight:700,anchor:'middle'}),24],plus=sign('＋'),minus=sign('−'),press=s=>control('press',C,s,button);
const name=(c,s)=>control('piece',c,s),plate=s=>control('piece',R,s,{h:26,r:6,pad:10}),value=s=>control('value',V,s,{r:6,pad:18,ink:'#33373d'}),absent=s=>control('absent',STANDS.state,s);
const dots=(x,m)=>[`<path d="${GRIP}" transform="translate(${x+4} ${m})" fill="#fff" fill-opacity=".5"/>`,4];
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
let o='<defs>'+Object.entries(ORIGINS).filter(([,q])=>q.sheen).map(([n,{sheen:{stops,slant}}])=>`<linearGradient id="sheen-${n}" x1="0" y1="0" x2="${slant?1:0}" y2="${slant?.4:1}">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')+'</defs>'+rect(0,0,W,TALL,0,'#fbfaf6');
o+=t(48,64,'UI规范之积木',{size:32,weight:700})+t(48,96,'凸的能拿走，凹的能往里放，白的能改，白边的字和加减号点了会做事。',{size:18,fill:'#6b6a64'});
o+=t(W-48,64,'Claude Code 的方案 · 2026-12-29',{size:14,fill:'#8a8981',anchor:'end'});
const LX=48,A=300,B=640;
o+=t(LX,142,'样子',{size:15,fill:'#8a8981',weight:700})+t(A,142,'是什么',{size:15,fill:'#8a8981',weight:700})+t(B,142,'怎么画，点了会怎样',{size:15,fill:'#8a8981',weight:700});
const kinds=[
 ['填',C,[word('等'),slot('0.5'),word('秒')],'填值的槽','白底深字，没有边。','点了打字，也能放进一块积木。'],
 ['填',C,[word('如果'),cond(C)],'空的条件槽','凹下去：比积木深，没有边，淡印一个 ✓。','不能打字，等一个问句。'],
 ['填',V,[value('10')],'板上现在的值','白底，边是积木的深色。','点了改成别的值。'],
 ['挑',I,[word('按下'),menu(I,'空格'),word('键？')],'下拉','和积木同色，深边，右下角一个小三角。','点了从几样里挑一样。'],
 ['拿',V,[name(V,'血量')],'能拖下来的名字','凸起来：比积木亮，深边，底下露一条厚边。','拖走得到一块「血量」，原处还在。'],
 ['拿',R,[word('跳'),dots,word('高度')],'参数的名字','字是平的，前面三个点。抓点、抓字都行。','往下拖，另起一行。能增减的，拖到积木栏上就删掉。'],
 ['点',C,[press('改名')],'按钮','不填色，细白边，白字。画 24 高，能按到的是 32 高。','点了立刻做事。鼠标移上去微微变亮。'],
 ['点',C,[plus,minus],'加减','只有一个符号，不画圈也不画边。','加一行，或拿掉这一行，里面的积木放到旁边。'],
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
const grey='#6b6a64',S2=1196,VEND='#a0522d';
o+=rect(0,1130,W,TALL-1130,0,'#f3f1ea')+t(48,S2,'形状和颜色',{size:32,weight:700})+`<g transform="rotate(-2 372 ${S2-11})">`+rect(244,S2-34,236,38,6,'none','#c2412d','stroke-width="2.5"')+t(362,S2-8,'早期，会很快吃书',{size:21,fill:'#c2412d',weight:700,anchor:'middle'})+'</g>';
o+=t(48,S2+48,'语言里越严的规则，用越显眼的信道。',{size:22,weight:700})+t(436,S2+48,'颜色例外：图好认、好看，让它说来历。',{size:18,fill:grey});
// 小图标，18 × 18，左上角 (x, y)
const cell=(x,y,w,h,on=true)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${on?'#fff':'none'}" stroke="#fff" stroke-width="1.3"/>`;
const letter=(x,y,s,size=17,more='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="#fff" font-weight="700" text-anchor="middle" ${more}>${s}</text>`;
const tick=(x,y,k=1)=>`<path d="M${x} ${y+5*k}l${4*k} ${4*k} ${7*k} ${-9*k}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const SERIF='font-family="Georgia,serif" font-style="italic"';
/** 程序里有的，画法从程序里取 */
const ours=name=>(x,y)=>[`<path transform="translate(${x} ${y})" ${Object.entries(iconPath(name)).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`,roomOf(name)-2];
const icon=(of,dims)=>(x,y)=>{
 if(!dims)return of==='复数'?[letter(x+7,y+15,'i',20,SERIF),14]:ours({数:'number',真假:'boolean',文字:'text'}[of])(x,y);
 let g='',w=dims===1?21:18;
 if(dims===1)for(let i=0;i<3;i++)g+=cell(x+1+i*6.5,y+6,4.6,6.5);
 else if(dims==='列')return ours('list')(x,y);
 else{if(dims===3){g+=`<path d="M${x+5} ${y+1}H${x+18}V${y+13}" fill="none" stroke="#fff" stroke-width="1.5"/>`}
  const a=dims===3?x:x+1.5,b=dims===3?y+4:y+2;for(let i=0;i<2;i++)for(let j=0;j<2;j++)g+=cell(a+1+i*7,b+1+j*7,5,5)}
 if(of==='复数'){g+=letter(x+w+5,y+17,'i',15,SERIF);w+=9}else if(of==='真假'){g+=tick(x+w+1,y+7,.8);w+=11}
 return [g,w]};
let rings=0;
/** 沿着轮廓往里 3 描一圈白：两道描边都裁在轮廓里面 */
const ring=(d,c)=>{const id=`r${rings++}`;return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="#fff" stroke-width="${2*RING.to}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${2*RING.from}"/></g>`};
const lock=ours('lock');
/** 一块变量：whose = 哑 / 自己 / 全局 / 外来。哑变量是长圆，有名字的带第 o 种点，没有名字的是第 o 只动物；全局和外来的是邮票，外来的里面描一圈白。返回 [图, 宽] */
const variable=(whose,origin,s,ic,o=0)=>(x,m)=>{
 const mute=whose==='哑',colour=mute?lookOf('dummy',origin).face:origin,in1=whose==='外来',stamp=in1||whose==='全局',h=mute?30:32,l=mute?(s||ic?24:15):in1?14:10,rr=mute?(s||ic?11:15):in1?14:10,[ig,iw]=ic?ic(x+l,m-9):['',0],iw2=ic?iw+(s?6:0):0,w=Math.max(mute?30:28,l+iw2+width(s,16)+rr),a=m-h/2,b=m+h/2,r=mute?15:8;
 const c=(dx,dy)=>`a${r} ${r} 0 0 1 ${dx*r} ${dy*r}`,d=stamp?`M${x} ${a}h${w}${teeth(32,true)}h${-w}${teeth(32,false)}Z`:`M${x+r} ${a}H${x+w-r}${c(1,1)}V${b-r}${c(-1,1)}H${x+r}${c(-1,-1)}V${a+r}${c(1,-1)}Z`;
 return [`<path d="${d}" fill="${colour}" stroke="${dark(/^#/.test(colour)?colour:'#7a4a9a',.68)}" stroke-width="1.2"/>`+(in1?ring(d,colour):'')+(!mute?'':s?SPOTS[o](x+14,m):ANIMALS[o](x+15,m,colour))+ig+t(x+l+iw2+(w-l-rr-iw2-width(s,16))/2,m+5.5,s,{size:16,fill:'#fff',weight:700}),w]};
/** 一块指令，外来的里面描一圈白 */
const order=(c,s,foreign,ic)=>(x,m)=>{const iw=ic?26:0,w=width(s,16)+28+iw,d=`M${x} ${m-19}q0 -4 4 -4${NOTCH}H${x+w-4}q4 0 4 4V${m+17}q0 4 -4 4H${x+4}q-4 0 -4 -4Z`;return [`<path d="${d}" fill="${c}" stroke="${dark(/^#/.test(c)?c:'#7a4a9a',.78)}"/>`+(foreign?ring(d,c):'')+(ic?ic(x+14,m+5):'')+t(x+14+iw,m+10.5,s,{size:16,fill:'#fff',weight:700}),w]};
const at=(p,x,m)=>p(x,m)[0];
// Scratch 3 的配色，运算改成青绿（Scratch 是 #59c059），对话、镜头、文字、生命周期另配
const Q=Object.fromEntries(Object.entries(ORIGINS).map(([k,v])=>[k,v.colour])),SC={调试:Q.debug,动作:Q.motion,外观:Q.looks,声音:Q.sound,事件:Q.event,控制:Q.control,侦测:Q.sensing,运算:Q.operator,变量:Q.variable,自制积木:Q.custom,对话:Q.talk,镜头:Q.camera,文字:Q.words,生命周期:Q.event},OWN=SC.变量,ALL=Q.shared,MINE=SC.自制积木,SCI=Q.science;
const tag=(x,y,s,c)=>rect(x,y-15,width(s,13)+14,21,10,'none',c)+t(x+7,y,s,{size:13,fill:c,weight:700});
const NOW='#3d7a4b',PLAN='#8a5a14',SX=48;
// ---- 总原则：信道从显眼到不显眼，规则从严到松
{const top=S2+72,rowsP=[
 [(x,m)=>rect(x,m-19,64,38,4,SC.外观,dark(SC.外观,.78))+`<path d="M${x+8} ${m-19}c2 0 3 1 4 2l4 4c1 1 2 2 4 2h8c2 0 3-1 4-2l4-4c1-1 2-2 4-2z" fill="#f3f1ea" stroke="${dark(SC.外观,.78)}"/>`+at(slot('0.5'),x+80,m),'缺口和槽','是动作还是值，能插在哪','插不上'],
 [(x,m)=>{let g='';for(const [w0,q] of [['哑',''],['自己','甲'],['全局','甲'],['外来','甲']]){const [h,w]=variable(w0,'#85837b',q)(x,m);g+=h;x+=w+10}return g},'轮廓','在哪里算数','插得上，出了范围当 0 算，柚月提醒'],
 [(x,m)=>[SC.动作,SC.控制,OWN,ALL,MINE,SCI].map((c,i)=>rect(x+i*34,m-13,26,26,6,c,dark(c,.78))).join(''),'颜色','来历：我们的哪一类，或者哪一家的','不管，只为好认、好看'],
 [(x,m)=>rect(x,m-17,150,34,8,'#85837b')+icon('数',0)(x+18,m-9)[0]+icon('数',2)(x+46,m-9)[0]+icon('复数',2)(x+76,m-9)[0]+icon('真假',0)(x+120,m-9)[0],'小图标','装的是什么','平时不管，算的时候才换，换不了当 0']];
 [['从显眼到不显眼',0],['信道',1],['说什么',2],['语言现在有多严',3]].forEach(([h,i])=>{o+=t([48,300,470,860][i],top+18,h,{size:15,fill:'#8a8981',weight:700})});
 rowsP.forEach(([g,n,w,h],k)=>{const m=top+56+k*52;o+=`<path d="M48 ${m-26}H1230" stroke="#dcd8cc"/>`+g(48,m)+t(300,m+6,n,{size:19,weight:700})+t(470,m+6,w,{size:17})+t(860,m+6,h,{size:17})});}
// ---- 谁的
let y=S2+380;
o+=t(SX,y,'轮廓：在哪里算数',{size:24,weight:700})+tag(SX+208,y-2,'做了',NOW);
[[['哑',SCI,''],['哑',MINE,'高度']],[['自己',OWN,'血量'],['自己',OWN,'x'],['自己',OWN,'重力',lock]],[['全局',ALL,'最高分'],['全局',ALL,'难度']],[['外来',VEND,'温度'],['外来',SCI,'泡利 y']]].forEach((two,k)=>{
 const top=y+24+k*88,m=top+43;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`;let x=SX;for(const q of two){const [g,w]=variable(...q)(x,m);o+=g;x+=w+10}
 const [a,b,c]=[['哑变量：圆的，没名字的是小动物，有名字的带点','只在发它的那块积木里算数。','同一只就是同一个来源。'],['莉莉娜自己的：圆角小块','变量板上的，每个克隆各有一份。','常量也是橙色，前面加一把小锁：不能改。'],['全局的：邮票，深红','只有一份，改了大家都看得见。',''],['外来的：邮票，里面描一圈白','先导入才用得了。颜色由那一家自己定。','']][k];
 o+=t(270,m-14,a,{size:19,weight:700})+t(270,m+9,b,{size:16})+t(270,m+31,c,{size:16,fill:grey})});
{const top=y+24+352,m=top+36;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`+t(SX,m+6,'去掉颜色也要分得出',{size:16,fill:grey});let x=270;for(const [w0,q] of [['哑',''],['自己','x'],['全局','x'],['外来','x'],['哑','变量'],['自己','变量'],['全局','变量'],['外来','变量']]){const [g,w]=variable(w0,'#85837b',q)(x,m);o+=g;x+=w+12}}
{const top=y+24+424,m=top+40,empty=(x)=>rect(x,m-16,38,32,8,dark(SC.控制,.75))+`<path d="M${x+19} ${m}${TICK}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`+rect(SX,m-16,76,32,8,SC.侦测,dark(SC.侦测,.78))+t(SX+38,m+5.5,'碰到墙',{size:16,fill:'#fff',weight:700,anchor:'middle'})+empty(SX+86)+t(270,m-6,'问句不另做形状，和普通的值一样',{size:19,weight:700})+t(270,m+18,'空的条件槽淡印一个 ✓。和 Scratch 的六角不一样。',{size:16});}
// ---- 装什么
const TX=900,cw=112;
o+=`<path d="M868 ${y-20}V${y+508}" stroke="#d3cfc2"/>`+t(TX,y,'小图标：装什么',{size:24,weight:700})+tag(TX+184,y-2,'数、真假、文字和名单已做，见页底',NOW);
o+=t(TX,y+32,'变量平时什么都能装，不带图标。说好只装一种的，名字前面才有。',{size:16,fill:grey});
const heads=['一个','一排','一张表','更多维'],rowsOf=['数','复数','真假','文字'];
heads.forEach((h,i)=>{o+=t(TX+130+i*cw,y+70,h,{size:15,fill:'#8a8981',weight:700,anchor:'middle'})});
rowsOf.forEach((r,k)=>{const m=y+104+k*48;o+=t(TX,m+6,r,{size:18,weight:700});
 heads.forEach((_,i)=>{const cx=TX+130+i*cw;if(r==='文字'&&i){if(i===1)o+=t(cx-cw/2+18,m+6,'文字不进数表，放进列表',{size:15,fill:grey});return}
  const [,w]=icon(r,i)(0,0);o+=rect(cx-w/2-10,m-17,w+20,34,8,OWN,dark(OWN,.68))+icon(r,i)(cx-w/2,m-9)[0]})});
{const m=y+104,cx=TX+130+4*cw+30;o+=t(cx+18,y+70,'列表',{size:15,fill:'#8a8981',weight:700,anchor:'middle'})+rect(cx-1,m-17,38,34,8,OWN,dark(OWN,.68))+icon('',"列")(cx+9,m-9)[0]+t(cx-18,m+44,'每一项可以',{size:14,fill:grey})+t(cx-18,m+64,'不一样',{size:14,fill:grey});}
{const m=y+318;o+=`<path d="M${TX} ${m-32}H1712" stroke="#dcd8cc"/>`+t(TX,m+6,'合起来看',{size:16,fill:grey});let x=TX+92;
 for(const [q,why] of [[variable('哑',MINE,'角度',icon('数',0)),'参数，一个数'],[variable('自己',OWN,'地图',icon('数',2)),'自己的，一张表'],[variable('外来',SCI,'泡利 y',icon('复数',2)),'科学计算的，复矩阵'],[variable('自己',OWN,'背包',icon('','列')),'自己的，列表']]){const [g,w]=q(x,m);o+=g+t(x,m+38,why,{size:14,fill:grey});x+=Math.max(w,width(why,14))+34}}
['数表图标表示维度和元素类型。没有角标的格子就是数。','大小（[3, 4]）和精度（float32、int8）不画，点「看这块」时用字写出来。','要某种类型的槽，空着时在槽里淡淡地印同一个图标。','暂定：在板上点变量的名字来说。装错了照样装，柚月提一句。'].forEach((s,i)=>{o+=`<circle cx="${TX+5}" cy="${y+396+i*28}" r="3.5" fill="${OWN}"/>`+t(TX+20,y+402+i*28,s,{size:16})});
// ---- 哑变量的小动物
y+=574;
const big=(parts,outer=false)=>(x,m)=>{const [g,end]=row(x+40,m,parts,7),w=end-x+12,k=outer?25:18,d=`M${x+8} ${m-k}h${w-16}q8 0 8 8v${2*k-16}q0 8 -8 8h${16-w}q-8 0 -8 -8v${16-2*k}q0 -8 8 -8Z`;return [`<path d="${d}" fill="${SCI}" stroke="${dark(SCI,.72)}"/>`+(outer?ring(d,SCI):'')+t(x+24,m+9,'Σ',{size:26,fill:'#fff',weight:700,anchor:'middle'})+g,w]};
const D=(o,q='i')=>variable('哑',SCI,q,null,o);
o+=`<path d="M48 ${y-40}H${W-48}" stroke="#d3cfc2"/>`+t(SX,y,'哑变量的小动物',{size:24,weight:700})+tag(SX+184,y-2,'做了',NOW);
const OPS=SC.运算,op=(...parts)=>(x,m)=>{const [g,e]=row(x+10,m,parts,7),w=e-x+10,k=18;return [rect(x,m-k,w,2*k,8,OPS,dark(OPS,.72))+g,w]};
const nest=(a,b)=>big([D(a[0],a[1]),op(D(a[0],a[1]),word('×'),big([D(b[0],b[1]),D(b[0],b[1])]))],true);
o+=nest([0,''],[1,''])(SX,y+48)[0]+t(SX,y+100,'没名字：小动物。同一只就是同一个来源。',{size:16});
o+=nest([0,'i'],[1,'i'])(400,y+48)[0]+t(400,y+100,'有名字：点加名字。重名又套着，里面的换一种点。',{size:16});
SPOTS.forEach((_,i)=>{o+=D(i,'i')(850+i*54,y+32)[0]});
o+=t(1072,y+38,'从外往里依次用，第四种以后不再变',{size:16});
ANIMALS.slice(0,12).forEach((_,i)=>{o+=variable('哑',SCI,'',null,i)(850+i*36,y+72)[0]});
o+=t(1294,y+78,`这是前 12 只，一共 ${ANIMALS.length} 只，发完从头来`,{size:16});
o+=t(850,y+111,'动物全白，颜色留给来历。名字由做那块积木的人起，软件不替人起。求和、循环出厂没有名字，用的人点一下可以写。',{size:16,fill:grey})
 +t(850,y+137,`作品只记第几个，不记是哪只，动物以后增删重排都打得开。超过 ${ANIMALS.length} 个，柚月提一句起名。暂定。`,{size:16,fill:grey});
// ---- 颜色
y+=198;
o+=`<path d="M48 ${y-40}H${W-48}" stroke="#d3cfc2"/>`+t(SX,y,'颜色：来历',{size:24,weight:700})+tag(SX+136,y-2,'做了',NOW);
o+=t(SX,y+44,'自家的：一个颜色一个类，积木栏里就叫这个名字',{size:18,weight:700});
[['动作','motion',''],['控制','control',''],['对话','talk','原来和外观同色'],['变量','state',''],['外观','looks',''],['运算','logic','和科学计算靠近'],['镜头','camera','原来和外观同色'],['文字','words','原来和运算同色'],['声音','sound',''],['自制积木','custom',''],['调试','debug','便签：批注，不是作品的一部分'],['侦测','sensing','碰撞、输入'],['生命周期','lifecycle','和事件同色，照 Scratch'],['全局',null,'只有变量，不是一类'],['事件','message','积木栏里叫协程和消息']].forEach(([n,k,note],i)=>{
 const c=SC[n]??ALL,{light,note:slip}=ORIGINS[Object.keys(Q).find(k=>Q[k]===c)],x=SX+(i%2)*400,m=y+82+Math.floor(i/2)*45;if(k&&n!=='事件'&&zh.stands[k]!==n)throw new Error(n+'：和积木栏的名字不一样');o+=(slip?`<path d="M${x+6} ${m-18}H${x+112-FOLD}l${FOLD} ${FOLD}V${m+12}q0 6 -6 6H${x+6}q-6 0 -6 -6V${m-12}q0 -6 6 -6Z" fill="${c}" stroke="${light.edge}" stroke-width="1.5" stroke-dasharray="${DASHES}"/><path d="M${x+112-FOLD} ${m-18}${FOLDED}" fill="#e6e1c8" stroke="${light.edge}"/>`:rect(x,m-18,112,36,6,c,light?.edge??dark(c,.78)))+t(x+56,m+5.5,n,{size:16,fill:light?.ink??'#fff',weight:700,anchor:'middle'})+t(x+128,m+6,note,{size:16,fill:grey})});
o+=t(SX,y+440,'自家的有两家：二维舞台、基本语言。',{size:16,fill:grey})+t(SX,y+466,'积木栏的字：供应商 18，类 15，类里的小标题 13。上一层总比下一层大。',{size:16,fill:grey})+t(SX,y+492,'调试是贴在旁边的便签：虚线边，折一个角。浅色的块上，字、钮、小图都用深色。',{size:16,fill:grey});
const cube=(x,m)=>`<path d="M${x+9} ${m-9}l8 4.5v9l-8 4.5l-8 -4.5v-9ZM${x+1} ${m-4.5}l8 4.5l8 -4.5M${x+9} ${m}v9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>`;
/** 一家外来的一块，样子全取自 src/origins.ts：渐变、描边、圈和字的颜色 */
const from=(name,q,does,pic)=>(x,m)=>{const g=ORIGINS[name],fill=g.sheen?`url(#sheen-${name})`:g.colour,edge=g.light?.edge??dark(g.colour,.72),ink=g.light?.ink??'#fff',iw=pic?30:0,w=width(q,16)+26+iw,d=does?`M${x} ${m-15}q0 -4 4 -4${NOTCH}H${x+w-4}q4 0 4 4V${m+15}q0 4 -4 4H${x+4}q-4 0 -4 -4Z`:`M${x+8} ${m-17}h${w-16}q8 0 8 8v18q0 8 -8 8h${16-w}q-8 0 -8 -8v-18q0 -8 8 -8Z`,id=`r${rings++}`;
 return [`<path d="${d}" fill="${fill}" stroke="${edge}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="${g.ring}" stroke-width="${2*RING.to}"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${2*RING.from}"/></g>`+(pic?`<g transform="translate(${x+12} ${m-13})">${pictureOf(name==='embedded'?'microbit':name,g.colour).replace('<svg ','<svg width="26" height="26" ')}</g>`:'')+t(x+13+iw,m+6,q,{size:16,fill:ink,weight:700}),w]};
const KX=930,valueOf=(c,q)=>(x,m)=>{const w=width(q,16)+24,d=`M${x+8} ${m-16}h${w-16}q8 0 8 8v16q0 8 -8 8h${16-w}q-8 0 -8 -8v-16q0 -8 8 -8Z`;return [`<path d="${d}" fill="${c}" stroke="${dark(c,.72)}"/>`+ring(d,c)+t(x+12,m+5.5,q,{size:16,fill:'#fff',weight:700}),w]};
o+=`<path d="M900 ${y-12}V${y+546}" stroke="#d3cfc2"/>`+t(KX,y+44,'外来的：里面描一圈，样子由那一家自己挑',{size:18,weight:700});
[[valueOf(SCI,'算术平均'),variable('外来',SCI,'泡利 y'),'科学计算算外来的，各科一种颜色，不带图标'],[from('learning','训练一步',true),from('learning','ReLU'),'机器学习：银白，圈是浅蓝，字是深蓝。块数多，所以干净'],[from('information','生成密钥',true),from('information','摘要'),'信息科学：白底，蓝圈蓝字。和机器学习、AI 是亲戚'],[from('graphics','数表变成图片'),from('graphics','噪声'),'图形学：着色器第一课的渐变，暖色的圈。多是大的调用，可以花'],[from('ai','问大模型',true,true),from('ai','回答'),'AI：镭射贴纸，带大白。块数少，可以花'],[from('embedded','引脚输出',true,true),from('embedded','温度'),'嵌入式：草绿，带小芯片，右边有金手指（没画）。还没有积木']].forEach(([a,b,why],i)=>{const m=y+82+i*42;const [g,w]=a(KX,m);o+=g+at(b,KX+w+10,m)+t(KX+262,m+6,why,{size:16})});
{const m=y+356;o+=`<path d="M${KX} ${m-38}H1712" stroke="#dcd8cc"/>`+t(KX,m,'2D 和 3D 都是接上来的引擎：同色，各带图标',{size:18,weight:700})+tag(KX+400,m-1,'2D 的做了',NOW);const flat=(x,m)=>ours('flat')(x,m-9)[0];let x=KX;for(const p of [order(SC.动作,'移动 10 步',false,flat),order(SC.动作,'移动 10 步',false,cube),order(SC.事件,'等待 1 秒',false,(x,m)=>ours('clock')(x,m-9)[0]),order(SC.控制,'重复执行')]){const [g,w]=p(x,m+38);o+=g;x+=w+12}o+=t(x+2,m+48,'语言自己的不带引擎图标',{size:16});}
o+=t(KX,y+442,'声音和侦测也归二维舞台，同样带风筝。3D 引擎有自己的输入系统。',{size:16})+t(KX,y+476,'小钟表：脚本会在这一块停下来等',{size:18,weight:700})+tag(KX+290,y+475,'做了',NOW)+t(KX,y+504,'一律站在积木最前面，有引擎图标就排在它后面。没有钟的都不占时间，循环选「不等」就没有钟。',{size:16})+t(KX,y+530,'它说的是积木做什么，不是来历，所以不跟着「引擎图标」的开关一起藏。',{size:16,fill:grey});
// GPT-6（小版本、变体未知）· Codex · 2027-01-01 美东。自制积木的小图标也取自画法表。
{
 const top=2912;
 o+=`<path d="M48 ${top-19}H1712" stroke="#d3cfc2"/>`+t(48,top+20,'自制积木的类型标注',{size:25,weight:700})+tag(337,top+17,'已实现',NOW);
 o+=t(48,top+61,'声明、调用、点名、跳转、返回和「做」共用这套图标。文字用「あ」和「文」合成一个图标，和字符串内容分开。类型全名留在菜单、提示和诊断里。',{size:18});
 for(const [i,kind] of ['number','text','boolean','actor','list','dict','value'].entries()){
   const left=48+236*i,m=top+114,sign=kind==='value'?undefined:ours(kind);
   const [g,w]=variable('哑',MINE,['秒数','日期','找到','对方','候选','时区','内容'][i],sign)(left,m);
   o+=g+t(left+w+10,m+6,zh.portKinds[kind],{size:16,weight:700});
 }
 o+=t(48,top+176,'输入槽旁标所需的类型。输出插排、拖下来的小片和返回槽沿用声明的图标。任意值不画。关掉供应商图标，类型图标仍显示。',{size:17,fill:grey});
}
writeFileSync(new URL('./04-UI规范之积木.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${TALL}" width="${W}" height="${TALL}" font-family="'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">\n<title>UI规范之积木</title>\n${o}\n</svg>\n`);
