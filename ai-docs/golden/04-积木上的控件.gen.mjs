// 画「积木上的控件」规范页。底色取程序的 STANDS，控件的画法取 src/control-looks.ts，和程序是同一份。
// 运行：node ai-docs/golden/04-积木上的控件.gen.mjs。Claude Code · 2026-12-29（美东）
import { writeFileSync } from 'node:fs';
import { STANDS } from '../../src/shelves.ts';
import { PRESS_HIGH, RIM_HIGH, lookOf } from '../../src/control-looks.ts';
const W=1760,H=1130,C=STANDS.control,V=STANDS.state,I=STANDS.input,L=STANDS.looks,R=STANDS.custom;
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
let o=rect(0,0,W,H,0,'#fbfaf6');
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
writeFileSync(new URL('./04-积木上的控件.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">\n<title>积木上的控件</title>\n${o}\n</svg>\n`);
