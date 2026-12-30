// 画「UI规范之积木」规范页。底色取程序的 STANDS，控件的画法取 src/control-looks.ts，和程序是同一份。
// 运行：node ai-docs/golden/04-UI规范之积木.gen.mjs。Claude Code · 2026-12-29（美东）
import { writeFileSync } from 'node:fs';
import { ORIGINS } from '../../src/origins.ts';
import { STANDS } from '../../src/shelves.ts';
import { zh } from '../../src/words/zh.ts';
import { LOCK, PRESS_HIGH, RIM_HIGH, RING, TICK, lookOf, teeth } from '../../src/control-looks.ts';
const W=1760,H=1130,TALL=2756,C=STANDS.control,V=STANDS.state,I=STANDS.input,L=STANDS.looks,R=STANDS.custom;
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
let o='<defs><linearGradient id="rainbow"><stop offset="0" stop-color="#ff5fa2"/><stop offset=".35" stop-color="#c77dff"/><stop offset=".7" stop-color="#5b8def"/><stop offset="1" stop-color="#2bb8a3"/></linearGradient></defs>'+rect(0,0,W,TALL,0,'#fbfaf6');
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
 ['拿',R,[word('跳'),plate('高度')],'参数的名字','同上，也是凸的，矮一点。','拖它，这个参数另起一行。'],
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
const icon=(of,dims)=>(x,y)=>{
 if(!dims)return [of==='数'?letter(x+7,y+15,'#',18):of==='复数'?letter(x+7,y+15,'i',20,SERIF):of==='真假'?tick(x+1,y+5):letter(x+8,y+15.5,'文',16),of==='文字'?17:14];
 let g='',w=dims===1?21:18;
 if(dims===1)for(let i=0;i<3;i++)g+=cell(x+1+i*6.5,y+6,4.6,6.5);
 else if(dims==='列'){for(let i=0;i<3;i++)g+=`<circle cx="${x+3}" cy="${y+4+i*5.5}" r="1.7" fill="#fff"/><path d="M${x+7} ${y+4+i*5.5}h${[10,6,8][i]}" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`}
 else{if(dims===3){g+=`<path d="M${x+5} ${y+1}H${x+18}V${y+13}" fill="none" stroke="#fff" stroke-width="1.5"/>`}
  const a=dims===3?x:x+1.5,b=dims===3?y+4:y+2;for(let i=0;i<2;i++)for(let j=0;j<2;j++)g+=cell(a+1+i*7,b+1+j*7,5,5)}
 if(of==='复数'){g+=letter(x+w+5,y+17,'i',15,SERIF);w+=9}else if(of==='真假'){g+=tick(x+w+1,y+7,.8);w+=11}
 return [g,w]};
// 哑变量的小动物，白脸，眼睛是底色 c，中心 (x, m)
const eyes=(x,m,c)=>`<circle cx="${x-2.6}" cy="${m+.6}" r="1.1" fill="${c}"/><circle cx="${x+2.6}" cy="${m+.6}" r="1.1" fill="${c}"/><circle cx="${x}" cy="${m+3}" r="1" fill="${c}"/>`;
const W1='fill="#fff"',BEAR=(x,m,c)=>`<circle cx="${x-5.4}" cy="${m-5}" r="3.2" ${W1}/><circle cx="${x+5.4}" cy="${m-5}" r="3.2" ${W1}/><circle cx="${x}" cy="${m+1}" r="7.4" ${W1}/>`+eyes(x,m,c),
CAT=(x,m,c)=>`<path d="M${x-7.4} ${m-9}l6 3h2.8l6 -3v10a7.4 6.6 0 0 1 -14.8 0Z" ${W1}/>`+eyes(x,m,c),
BUNNY=(x,m,c)=>`<ellipse cx="${x-3.2}" cy="${m-6.4}" rx="2.2" ry="5" ${W1}/><ellipse cx="${x+3.2}" cy="${m-6.4}" rx="2.2" ry="5" ${W1}/><circle cx="${x}" cy="${m+2.6}" r="6.6" ${W1}/>`+eyes(x,m+1.6,c),
DUCK=(x,m,c)=>`<circle cx="${x-1}" cy="${m}" r="7" ${W1}/><path d="M${x+5} ${m-1}l6 2.5 -6 2.5Z" ${W1}/><circle cx="${x+1}" cy="${m-1.6}" r="1.2" fill="${c}"/>`,
FROG=(x,m,c)=>`<circle cx="${x-4.4}" cy="${m-4.6}" r="3.4" ${W1}/><circle cx="${x+4.4}" cy="${m-4.6}" r="3.4" ${W1}/><ellipse cx="${x}" cy="${m+2}" rx="8.4" ry="6" ${W1}/><circle cx="${x-4.4}" cy="${m-4.6}" r="1.3" fill="${c}"/><circle cx="${x+4.4}" cy="${m-4.6}" r="1.3" fill="${c}"/><path d="M${x-3.6} ${m+3}q3.6 2.6 7.2 0" stroke="${c}" stroke-width="1.2" fill="none"/>`,
FISH=(x,m,c)=>`<ellipse cx="${x-1.6}" cy="${m}" rx="7.4" ry="5.6" ${W1}/><path d="M${x+3.6} ${m}l6.4 -5.4v10.8Z" ${W1}/><circle cx="${x-5}" cy="${m-1}" r="1.2" fill="${c}"/>`,
SNAIL=(x,m,c)=>`<path d="M${x-9.5} ${m+7.5}H${x+5}q4 0 4 -4V${m-3}" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x+8} ${m-4}l-2 -4.5M${x+9.6} ${m-4}l1.6 -4.5" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="${x-2}" cy="${m-.6}" r="6.6" fill="#fff"/><path d="M${x-2} ${m-.6}a1.6 1.6 0 0 1 2.4 1.6a3 3 0 0 1 -5.6 .2a4 4 0 0 1 4 -5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
ELEPHANT=(x,m,c)=>`<ellipse cx="${x-6.6}" cy="${m-2}" rx="4.8" ry="6" ${W1}/><ellipse cx="${x+6.6}" cy="${m-2}" rx="4.8" ry="6" ${W1}/><path d="M${x-5} ${m-4}a5 5 0 0 1 10 0q0 4.4 -2.4 5.6V${m+7}q0 1.4 1.8 1.2v2.6q-5.6 .6 -5.6 -3.4V${m+1.6}q-3.8 -1.2 -3.8 -5.6Z" fill="#fff" stroke="${c}" stroke-width="1.3"/><circle cx="${x-2.3}" cy="${m-3.4}" r="1.1" fill="${c}"/><circle cx="${x+2.3}" cy="${m-3.4}" r="1.1" fill="${c}"/>`;
// 有名字的哑变量的点：实心、空心、带圈实心、带圈空心
const spot=(rings,full)=>(x,m)=>{const core=rings?3:4.8;return (full?`<circle cx="${x}" cy="${m}" r="${core}" fill="#fff"/>`:`<circle cx="${x}" cy="${m}" r="${core-.4}" fill="none" stroke="#fff" stroke-width="${rings?1.6:2.2}"/>`)+(rings?`<circle cx="${x}" cy="${m}" r="7" fill="none" stroke="#fff" stroke-width="1.6"/>`:'')};
const SPOTS=[spot(0,true),spot(0,false),spot(1,true),spot(1,false)];
const PIG=(x,m,c)=>`<path d="M${x-8.4} ${m-8.6}l6.6 1.6 -4.8 5ZM${x+8.4} ${m-8.6}l-6.6 1.6 4.8 5Z" fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="${x}" cy="${m+1}" rx="8.2" ry="7.4" ${W1}/><ellipse cx="${x}" cy="${m+3.4}" rx="4.2" ry="2.9" fill="none" stroke="${c}" stroke-width="1.3"/><circle cx="${x-1.5}" cy="${m+3.4}" r=".9" fill="${c}"/><circle cx="${x+1.5}" cy="${m+3.4}" r=".9" fill="${c}"/><circle cx="${x-3.6}" cy="${m-1.8}" r="1.1" fill="${c}"/><circle cx="${x+3.6}" cy="${m-1.8}" r="1.1" fill="${c}"/>`,
TURTLE=(x,m,c)=>`<path d="M${x-9} ${m+3}a7.4 8 0 0 1 14.8 0Z" ${W1}/><path d="M${x-6.6} ${m+4}v3.4M${x+2.6} ${m+4}v3.4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M${x+4} ${m+2.4}h3" stroke="#fff" stroke-width="3"/><circle cx="${x+8.4}" cy="${m}" r="3" ${W1}/><circle cx="${x+9.2}" cy="${m-.6}" r=".9" fill="${c}"/><path d="M${x-5.4} ${m+2.6}l2 -4h3.6l2 4M${x-3.4} ${m-1.4}l-1 -2M${x+.2} ${m-1.4}l1 -2" stroke="${c}" stroke-width="1.1" fill="none"/>`,
WHALE=(x,m,c)=>`<path d="M${x-9.5} ${m+1.5}a6.6 6.2 0 0 1 12.4 -1.4q1.4 2.6 3.6 1.4v-3l-2.6 -2.6q2.6 -.6 3.8 1q1.2 -1.6 3.6 -1l-2.4 2.8v3.6q-.6 6 -8 6h-4q-6.4 0 -6.4 -6.8Z" ${W1}/><circle cx="${x-5.6}" cy="${m+1.4}" r="1.1" fill="${c}"/><path d="M${x-3.6} ${m-6}v-2.4M${x-3.6} ${m-8.2}q-.4 -2.4 -2.8 -1.8M${x-3.6} ${m-8.2}q.4 -2.4 2.8 -1.8" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
CRAB=(x,m,c)=>`<ellipse cx="${x}" cy="${m+2.6}" rx="6.6" ry="4.6" ${W1}/><path d="M${x-5.6} ${m+.6}l-3 -3M${x+5.6} ${m+.6}l3 -3M${x-5.6} ${m+5}l-3.2 2.4M${x+5.6} ${m+5}l3.2 2.4M${x-3.4} ${m+6.6}l-1.8 2.6M${x+3.4} ${m+6.6}l1.8 2.6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><path d="M${x-8.4} ${m-5}m-3 -1.6a3.3 3.3 0 1 0 4.6 -1.6l-1.4 2.6ZM${x+8.4} ${m-5}m3 -1.6a3.3 3.3 0 1 1 -4.6 -1.6l1.4 2.6Z" ${W1}/><circle cx="${x-2.4}" cy="${m+1.6}" r="1.1" fill="${c}"/><circle cx="${x+2.4}" cy="${m+1.6}" r="1.1" fill="${c}"/>`;
const ANIMALS=[BEAR,CAT,BUNNY,DUCK,FROG,FISH,SNAIL,ELEPHANT,PIG,TURTLE,WHALE,CRAB];
let rings=0;
/** 沿着轮廓往里 3 描一圈白：两道描边都裁在轮廓里面 */
const ring=(d,c)=>{const id=`r${rings++}`;return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="#fff" stroke-width="${2*RING.to}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${2*RING.from}"/></g>`};
const lock=(x,y)=>[`<path transform="translate(${x} ${y})" d="${LOCK}" fill="#fff"/>`,14];
/** 一块变量：whose = 哑 / 自己 / 全局 / 外来。哑变量是长圆，有名字的带第 o 种点，没有名字的是第 o 只动物；全局和外来的是邮票，外来的里面描一圈白。返回 [图, 宽] */
const variable=(whose,colour,s,ic,o=0)=>(x,m)=>{
 const mute=whose==='哑',in1=whose==='外来',stamp=in1||whose==='全局',h=mute?30:32,l=mute?(s||ic?24:15):in1?14:10,rr=mute?(s||ic?11:15):in1?14:10,[ig,iw]=ic?ic(x+l,m-9):['',0],iw2=ic?iw+(s?6:0):0,w=Math.max(mute?30:28,l+iw2+width(s,16)+rr),a=m-h/2,b=m+h/2,r=mute?15:8;
 const c=(dx,dy)=>`a${r} ${r} 0 0 1 ${dx*r} ${dy*r}`,d=stamp?`M${x} ${a}h${w}${teeth(32,true)}h${-w}${teeth(32,false)}Z`:`M${x+r} ${a}H${x+w-r}${c(1,1)}V${b-r}${c(-1,1)}H${x+r}${c(-1,-1)}V${a+r}${c(1,-1)}Z`;
 return [`<path d="${d}" fill="${colour}" stroke="${dark(/^#/.test(colour)?colour:'#7a4a9a',.68)}" stroke-width="1.2"/>`+(in1?ring(d,colour):'')+(!mute?'':s?SPOTS[o](x+14,m):ANIMALS[o](x+15,m,colour))+ig+t(x+l+iw2+(w-l-rr-iw2-width(s,16))/2,m+5.5,s,{size:16,fill:'#fff',weight:700}),w]};
/** 一块指令，外来的里面描一圈白 */
const order=(c,s,foreign,ic)=>(x,m)=>{const iw=ic?26:0,w=width(s,16)+28+iw,d=`M${x} ${m-19}q0 -4 4 -4${NOTCH}H${x+w-4}q4 0 4 4V${m+17}q0 4 -4 4H${x+4}q-4 0 -4 -4Z`;return [`<path d="${d}" fill="${c}" stroke="${dark(/^#/.test(c)?c:'#7a4a9a',.78)}"/>`+(foreign?ring(d,c):'')+(ic?ic(x+14,m+5):'')+t(x+14+iw,m+10.5,s,{size:16,fill:'#fff',weight:700}),w]};
const at=(p,x,m)=>p(x,m)[0];
// Scratch 3 的配色，只有运算改成青绿（Scratch 是 #59c059）
const Q=Object.fromEntries(Object.entries(ORIGINS).map(([k,v])=>[k,v.colour])),SC={动作:Q.motion,外观:Q.looks,声音:Q.sound,事件:Q.event,控制:Q.control,侦测:Q.sensing,运算:Q.operator,变量:Q.variable,自制积木:Q.custom},OWN=SC.变量,ALL=Q.shared,MINE=SC.自制积木,SCI=Q.science;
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
o+=t(SX,y,'轮廓：在哪里算数',{size:24,weight:700})+tag(SX+208,y-2,'哑变量还没改，别的做了',NOW);
[[['哑',SCI,''],['哑',MINE,'高度']],[['自己',OWN,'血量'],['自己',OWN,'x'],['自己',OWN,'重力',lock]],[['全局',ALL,'最高分'],['全局',ALL,'难度']],[['外来',VEND,'温度'],['外来',SCI,'泡利 y']]].forEach((two,k)=>{
 const top=y+24+k*88,m=top+43;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`;let x=SX;for(const q of two){const [g,w]=variable(...q)(x,m);o+=g;x+=w+10}
 const [a,b,c]=[['哑变量：圆的，没名字的是小动物，有名字的带点','只在发它的那块积木里算数。','同一只就是同一个来源。'],['莉莉娜自己的：圆角小块','变量板上的，每个克隆各有一份。','常量也是橙色，前面加一把小锁：不能改。'],['全局的：邮票，深红','只有一份，改了大家都看得见。',''],['外来的：邮票，里面描一圈白','先导入才用得了。颜色由那一家自己定。','']][k];
 o+=t(270,m-14,a,{size:19,weight:700})+t(270,m+9,b,{size:16})+t(270,m+31,c,{size:16,fill:grey})});
{const top=y+24+352,m=top+36;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`+t(SX,m+6,'去掉颜色也要分得出',{size:16,fill:grey});let x=270;for(const [w0,q] of [['哑',''],['自己','x'],['全局','x'],['外来','x'],['哑','变量'],['自己','变量'],['全局','变量'],['外来','变量']]){const [g,w]=variable(w0,'#85837b',q)(x,m);o+=g;x+=w+12}}
{const top=y+24+424,m=top+40,empty=(x)=>rect(x,m-16,38,32,8,dark(SC.控制,.75))+`<path d="M${x+19} ${m}${TICK}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;o+=`<path d="M${SX} ${top}H840" stroke="#dcd8cc"/>`+rect(SX,m-16,76,32,8,SC.侦测,dark(SC.侦测,.78))+t(SX+38,m+5.5,'碰到墙',{size:16,fill:'#fff',weight:700,anchor:'middle'})+empty(SX+86)+t(270,m-6,'问句不另做形状，和普通的值一样',{size:19,weight:700})+t(270,m+18,'空的条件槽淡印一个 ✓。和 Scratch 的六角不一样。',{size:16});}
// ---- 装什么
const TX=900,cw=112;
o+=`<path d="M868 ${y-20}V${y+508}" stroke="#d3cfc2"/>`+t(TX,y,'小图标：装什么',{size:24,weight:700})+tag(TX+184,y-2,'同意了，等类型谈定再做',NOW);
o+=t(TX,y+32,'变量平时什么都能装，不带图标。说好只装一种的，名字前面才有。',{size:16,fill:grey});
const heads=['一个','一排','一张表','更多维'],rowsOf=['数','复数','真假','文字'];
heads.forEach((h,i)=>{o+=t(TX+130+i*cw,y+70,h,{size:15,fill:'#8a8981',weight:700,anchor:'middle'})});
rowsOf.forEach((r,k)=>{const m=y+104+k*48;o+=t(TX,m+6,r,{size:18,weight:700});
 heads.forEach((_,i)=>{const cx=TX+130+i*cw;if(r==='文字'&&i){if(i===1)o+=t(cx-cw/2+18,m+6,'文字不进数表，放进列表',{size:15,fill:grey});return}
  const [,w]=icon(r,i)(0,0);o+=rect(cx-w/2-10,m-17,w+20,34,8,OWN,dark(OWN,.68))+icon(r,i)(cx-w/2,m-9)[0]})});
{const m=y+104,cx=TX+130+4*cw+30;o+=t(cx+18,y+70,'列表',{size:15,fill:'#8a8981',weight:700,anchor:'middle'})+rect(cx-1,m-17,38,34,8,OWN,dark(OWN,.68))+icon('',"列")(cx+9,m-9)[0]+t(cx-18,m+44,'每一项可以',{size:14,fill:grey})+t(cx-18,m+64,'不一样',{size:14,fill:grey});}
{const m=y+318;o+=`<path d="M${TX} ${m-32}H1712" stroke="#dcd8cc"/>`+t(TX,m+6,'合起来看',{size:16,fill:grey});let x=TX+92;
 for(const [q,why] of [[variable('哑',MINE,'角度',icon('数',0)),'参数，一个数'],[variable('自己',OWN,'地图',icon('数',2)),'自己的，一张表'],[variable('外来',SCI,'泡利 y',icon('复数',2)),'科学计算的，复矩阵'],[variable('自己',OWN,'背包',icon('','列')),'自己的，列表']]){const [g,w]=q(x,m);o+=g+t(x,m+38,why,{size:14,fill:grey});x+=Math.max(w,width(why,14))+34}}
['图标只说两件事：有几维，格子里是数、复数还是真假。没有角标的格子就是数。','大小（[3, 4]）和精度（float32、int8）不画，点「看这块」时用字写出来。','要某种类型的槽，空着时在槽里淡淡地印同一个图标。','没定：声明写在板上还是别处；装错了是拦住、转换，还是由柚月提醒。'].forEach((s,i)=>{o+=`<circle cx="${TX+5}" cy="${y+396+i*28}" r="3.5" fill="${OWN}"/>`+t(TX+20,y+402+i*28,s,{size:16})});
// ---- 哑变量的小动物
y+=574;
const big=(parts,outer=false)=>(x,m)=>{const [g,end]=row(x+40,m,parts,7),w=end-x+12,k=outer?25:18,d=`M${x+8} ${m-k}h${w-16}q8 0 8 8v${2*k-16}q0 8 -8 8h${16-w}q-8 0 -8 -8v${16-2*k}q0 -8 8 -8Z`;return [`<path d="${d}" fill="${SCI}" stroke="${dark(SCI,.72)}"/>`+(outer?ring(d,SCI):'')+t(x+24,m+9,'Σ',{size:26,fill:'#fff',weight:700,anchor:'middle'})+g,w]};
const D=(o,q='i')=>variable('哑',dark(SCI,.82),q,null,o);
o+=`<path d="M48 ${y-40}H${W-48}" stroke="#d3cfc2"/>`+t(SX,y,'哑变量的小动物',{size:24,weight:700})+tag(SX+184,y-2,'程序还没改',PLAN);
const OPS=SC.运算,op=(...parts)=>(x,m)=>{const [g,e]=row(x+10,m,parts,7),w=e-x+10,k=18;return [rect(x,m-k,w,2*k,8,OPS,dark(OPS,.72))+g,w]};
const nest=(a,b)=>big([D(a[0],a[1]),op(D(a[0],a[1]),word('×'),big([D(b[0],b[1]),D(b[0],b[1])]))],true);
o+=nest([0,''],[1,''])(SX,y+48)[0]+t(SX,y+100,'没名字：小动物。同一只就是同一个来源。',{size:16});
o+=nest([0,'i'],[1,'i'])(400,y+48)[0]+t(400,y+100,'有名字：点加名字。重名又套着，里面的换一种点。',{size:16});
SPOTS.forEach((_,i)=>{o+=D(i,'i')(850+i*54,y+32)[0]});
o+=t(1072,y+38,'从外往里依次用，第四种以后不再变',{size:16});
ANIMALS.forEach((_,i)=>{o+=variable('哑',dark(SCI,.82),'',null,i)(850+i*36,y+72)[0]});
o+=t(1294,y+78,'发编号，避开还没用完的。第 13 号又从熊开始',{size:16});
o+=t(850,y+111,'动物全白，颜色留给来历。名字由做那块积木的人起，软件不替人起。求和、循环出厂没有名字，用的人点一下可以写。',{size:16,fill:grey})
 +t(850,y+137,'同时用着的超过 12 个，柚月提一句「给它起个名字吧」。暂定，以后可以改。',{size:16,fill:grey});
// ---- 颜色
y+=198;
o+=`<path d="M48 ${y-40}H${W-48}" stroke="#d3cfc2"/>`+t(SX,y,'颜色：来历',{size:24,weight:700})+tag(SX+136,y-2,'颜色和白圈做了，图标还没做',NOW);
const stand=(k)=>zh.stands[k];
o+=t(SX,y+44,'第一方：照 Scratch 的九种，运算改青绿，加一种全局的深红',{size:18,weight:700});
[['动作',['motion']],['外观',['looks','talk','camera']],['声音',['sound']],['事件',['message']],['控制',['control','life']],['侦测',['input','touch']],['运算',['logic','words']],['变量',['state']],['自制积木',['custom']],['全局',null]].forEach(([n,ks],i)=>{
 const c=SC[n]??ALL,x=SX+(i%2)*400,m=y+84+Math.floor(i/2)*50;o+=rect(x,m-18,112,36,6,c,dark(c,.78))+t(x+56,m+5.5,n,{size:16,fill:'#fff',weight:700,anchor:'middle'})+t(x+128,m+6,ks?ks.map(stand).join('、')+(n==='声音'?'、震动':''):'全局变量',{size:16,fill:grey})});
o+=t(SX,y+348,'灰字是现在的展位。展位还是分开的，只合并颜色。',{size:16,fill:grey});
const cube=(x,m)=>`<path d="M${x+9} ${m-9}l8 4.5v9l-8 4.5l-8 -4.5v-9ZM${x+1} ${m-4.5}l8 4.5l8 -4.5M${x+9} ${m}v9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>`,leaf=(x,m)=>`<path d="M${x+2} ${m+8}C${x} ${m-6} ${x+8} ${m-9} ${x+18} ${m-8}C${x+18} ${m+3} ${x+12} ${m+8} ${x+2} ${m+8}L${x+11} ${m-2}" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>`;
const KX=930,valueOf=(c,q)=>(x,m)=>{const w=width(q,16)+24,d=`M${x+8} ${m-16}h${w-16}q8 0 8 8v16q0 8 -8 8h${16-w}q-8 0 -8 -8v-16q0 -8 8 -8Z`;return [`<path d="${d}" fill="${c}" stroke="${dark(c,.72)}"/>`+ring(d,c)+t(x+12,m+5.5,q,{size:16,fill:'#fff',weight:700}),w]};
o+=`<path d="M900 ${y-12}V${y+368}" stroke="#d3cfc2"/>`+t(KX,y+44,'外来的：里面描一圈白，颜色随那一家',{size:18,weight:700});
[[valueOf(SCI,'算术平均'),variable('外来',SCI,'泡利 y'),'科学计算算外来的，十一个展位一种颜色，不带图标'],[order(VEND,'点亮小灯',true,leaf),variable('外来',VEND,'温度',(x,y)=>[leaf(x,y+9),18]),'指令和变量可以带自家的图标，也可以不带'],[order('url(#rainbow)','撒星星',true),variable('外来','url(#rainbow)','魔力'),'有白圈就不怕撞色，彩虹也行。同一家套在一起，只描最外面一圈']].forEach(([a,b,why],i)=>{const m=y+84+i*54;const [g,w]=a(KX,m);o+=g+at(b,KX+w+10,m)+t(KX+262,m+6,why,{size:16})});
{const m=y+262;o+=`<path d="M${KX} ${m-38}H1712" stroke="#dcd8cc"/>`+t(KX,m,'2D 和 3D 都是接上来的引擎：同色，各带图标',{size:18,weight:700});const flat=(x,m)=>`<rect x="${x+1.5}" y="${m-7}" width="15" height="14" rx="1.5" fill="none" stroke="#fff" stroke-width="1.9"/>`;let x=KX;for(const p of [order(SC.动作,'移动 10 步',false,flat),order(SC.动作,'移动 10 步',false,cube),order(SC.控制,'等 1 秒')]){const [g,w]=p(x,m+38);o+=g;x+=w+12}o+=t(x+6,m+48,'语言自己的不带图标',{size:16});}
o+=t(KX,y+362,'没定：输入和声音两个引擎共用，要不要图标。',{size:16,fill:'#8a5a14'});
writeFileSync(new URL('./04-UI规范之积木.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${TALL}" width="${W}" height="${TALL}" font-family="'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">\n<title>UI规范之积木</title>\n${o}\n</svg>\n`);
