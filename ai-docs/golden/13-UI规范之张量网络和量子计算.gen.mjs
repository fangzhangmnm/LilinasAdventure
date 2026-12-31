// 画「UI规范之张量网络和量子计算」规范页。动物和点取程序的 src/dummy-looks.ts。积木还没做，别的画法都只在这一页。
// node ai-docs/golden/13-UI规范之张量网络和量子计算.gen.mjs。Claude Code · 2026-12-31（美东）
import { writeFileSync } from 'node:fs';
import { ANIMALS, SPOTS } from '../../src/dummy-looks.ts';
import { ORIGINS } from '../../src/origins.ts';
const grey='#6b6a64',ink='#33373d',soft='#4a4d52',PAPER='#fbfaf6',NOW='#3d7a4b',TRY='#8a5a14',OPEN='#a33b2e';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'),wd=(s,z)=>[...String(s)].reduce((a,c)=>a+(/[←-⇿⺀-￿]/.test(c)?z:z*.56),0);
const MATH=` font-style="italic" font-family="'Latin Modern Math','Cambria Math','Times New Roman',serif"`;
const t=(x,y,s,q={})=>`<text x="${x}" y="${y}" font-size="${q.z??16}" fill="${q.f??ink}" font-weight="${q.w??500}" text-anchor="${q.a??'start'}"${q.i?MATH:''}>${esc(s)}</text>`;
const tag=(x,y,s,c)=>`<rect x="${x}" y="${y-15}" width="${wd(s,13)+14}" height="21" rx="10" fill="none" stroke="${c}"/>`+t(x+7,y,s,{z:13,f:c,w:700});
const head=(x,y,s,k,c)=>t(x,y,s,{z:22,w:700})+(k?tag(x+wd(s,22)+14,y-2,k,c):'');
/** 一种材质：fill 底，edge 边，ring 里面那一圈，ink 字，line 线和动物 */
const SCIENCE={fill:ORIGINS.science.colour,edge:'#465068',ring:'#ffffff',ink:'#ffffff',line:'#465068'};
/** 量子用墨黑 */
const INK={fill:'#2b2f3a',edge:'#14161c',ring:'#ffffff',ink:'#ffffff',line:'#2b2f3a'};
/** 画在一种材质上的全部零件 */
const kit=m=>{
 const face=(d,e)=>`<path d="${d}" fill="${m.fill}" stroke="${m.edge}" stroke-width="1.4" stroke-linejoin="round"/>`+(m.over?m.over(d):'')+`<path d="${e}" fill="none" stroke="${m.ring}" stroke-width="${m.wide??1.7}" stroke-linejoin="round"/>`;
 const rr=(x,y,w,h,r)=>`M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} ${-r} ${r}h${2*r-w}q${-r} 0 ${-r} ${-r}v${2*r-h}q0 ${-r} ${r} ${-r}Z`;
 const box=(x,y,w,h,r=8)=>face(rr(x,y,w,h,r),rr(x+3.6,y+3.6,w-7.2,h-7.2,Math.max(2,r-3)));
 const wire=(d,w=3)=>`<path d="${d}" fill="none" stroke="${PAPER}" stroke-width="${w+4}"/><path d="${d}" fill="none" stroke="${m.line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const animal=(i,x,y,r=12)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${m.line}" stroke="#fff" stroke-width="1.4"/><g transform="translate(${x} ${y}) scale(${r*.068})">${ANIMALS[i](0,0,m.line)}</g>`;
 const node=(x,y,s,w=64,h=52)=>box(x-w/2,y-h/2,w,h,9)+t(x,y+7,s,{z:21,f:m.ink,a:'middle',i:1,w:m.bold??500});
 const end=(x,y,s,dx=0,dy=0)=>`<circle cx="${x}" cy="${y}" r="5" fill="${PAPER}" stroke="${m.line}" stroke-width="2.4"/>`+(s?t(x+dx,y+dy,s,{z:19,f:ink,a:'middle',i:1}):'');
 const tri=(a,y,s,l)=>face(`M${a-s*28} ${y-36}V${y+36}L${a+s*28} ${y}Z`,`M${a-s*23.5} ${y-28}V${y+28}L${a+s*19.5} ${y}Z`)+t(a-s*11,y+7,l,{z:18,f:m.ink,a:'middle',i:1,w:m.bold??500});
 /** 复制点：几条腿的下标都一样 */
 const copy=(x,y)=>`<circle cx="${x}" cy="${y}" r="7" fill="${m.line}" stroke="${PAPER}" stroke-width="1.5"/>`;
 const xor=(x,y,r=15)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${PAPER}" stroke="${m.line}" stroke-width="3"/><path d="M${x-r} ${y}H${x+r}M${x} ${y-r}V${y+r}" stroke="${m.line}" stroke-width="3"/>`;
 const gate=(x,y,s,w=46,h=46)=>box(x-w/2,y-h/2,w,h,7)+t(x,y+7,s,{z:20,f:m.ink,a:'middle',i:1,w:m.bold??500});
 const meter=(x,y)=>box(x-23,y-23,46,46,7)+`<path d="M${x-12} ${y+8}a12 12 0 0 1 24 0M${x} ${y+8}L${x+9} ${y-9}" fill="none" stroke="${m.ink}" stroke-width="2.4" stroke-linecap="round"/>`;
 const ket=(x,y,s)=>t(x,y+7,s,{z:21,f:ink,a:'end',i:1});
 const named=(x,y,s,i=0)=>{const w=wd(s,16)+38;return `<rect x="${x}" y="${y-15}" width="${w}" height="30" rx="15" fill="${m.line}" stroke="#fff"/>`+SPOTS[i](x+16,y)+t(x+28,y+6,s,{f:'#fff',w:700})};
 /** 收成一块，放进脚本里的一行：字、动物（数）、[白框]、{名字} */
 const block=(x,y,parts,h=44)=>{let cx=x+15,g='';const my=y+h/2+1;for(const p of parts){if(typeof p==='string'){g+=t(cx,my+6,p,{z:17,f:m.ink,w:700});cx+=wd(p,17)+9}else if(typeof p==='number'){g+=animal(p,cx+13,my,13);cx+=35}else if(Array.isArray(p)){const w=Math.max(34,wd(p[0],16)+18);g+=`<rect x="${cx}" y="${my-14}" width="${w}" height="28" rx="6" fill="#fff" stroke="${m.edge}"/>`+t(cx+w/2,my+6,p[0],{a:'middle'});cx+=w+9}else{g+=named(cx,my,p.name);cx+=wd(p.name,16)+47}}
  const w=cx-x+5,n=(a,b)=>`h${a}c3 0 4 2 5 3l4 4c1 1 2 2 4 2h12c2 0 3-1 4-2l4-4c1-1 2-3 5-3`,d=`M${x} ${y+5}q0-5 5-5${n(12)}H${x+w-5}q5 0 5 5V${y+h-5}q0 5-5 5H${x+55}c-3 0-4 2-5 3l-4 4c-1 1-2 2-4 2h-12c-2 0-3-1-4-2l-4-4c-1-1-2-3-5-3H${x+5}q-5 0-5-5Z`,e=`M${x+3.6} ${y+8.6}q0-5 5-5h9.4c3 0 4 2 5 3l4 4c1 1 2 2 4 2h16c2 0 3-1 4-2l4-4c1-1 2-3 5-3H${x+w-8.6}q5 0 5 5V${y+h-8.6}q0 5-5 5H${x+8.6}q-5 0-5-5Z`;return face(d,e)+g};
 return {box,wire,animal,node,end,tri,copy,xor,gate,meter,ket,named,block}};
// ==== 下面是规范页，上面的零件样张也用 ====
const W=1760,H=2280,K=kit(SCIENCE),Q=kit(INK);let o='',Y;
const lines=(x,y,all,d=24)=>all.map((s,i)=>t(x,y+i*d,s,{f:soft})).join(''),bar=(y,s,k,c)=>`<path d="M48 ${y-40}H${W-48}" stroke="#d3cfc2"/>`+t(48,y,s,{z:26,w:700})+(k?tag(48+wd(s,26)+16,y-3,k,c):'');
o+=`<rect width="${W}" height="${H}" fill="${PAPER}"/>`+t(48,64,'UI规范之张量网络和量子计算',{z:34,w:700})+`<g transform="rotate(-2 680 54)"><rect x="560" y="32" width="250" height="38" rx="6" fill="none" stroke="#c2412d" stroke-width="2.5"/>`+t(685,59,'第一版，积木还没做',{z:21,f:'#c2412d',w:700,a:'middle'})+'</g>'+t(48,104,'都是一条条线接着一块块东西。张量网络只管谁和谁接上，量子线路还管先后。张量网络就是线性代数，用科学计算的灰。量子用墨黑。',{z:18,f:grey})
 +`<g transform="translate(1180 118)">`+K.block(0,0,['矩阵、矢量、张量网络'])+Q.block(270,0,['量子态、门、线路、测量'])+'</g>'+tag(48,140,'定了',NOW)+t(100,140,'仓主说过',{z:15,f:grey})+tag(190,140,'先试着用',TRY)+t(272,140,'画出来看过，可以改',{z:15,f:grey})+tag(430,140,'没定',OPEN)+t(482,140,'只是提议',{z:15,f:grey});
// ---- 一、张量网络
Y=220;o+=bar(Y,'一　张量网络：腿接上，就对它求和','定了：不写 einsum，直接画图',NOW);
{const y=Y+110,L=(a,b,c,d,w)=>K.wire(`M${a} ${b}L${c} ${d}`,w),T=(x,s)=>head(x,Y+48,s,'没定',OPEN);let x=130;
 o+=T(48,'一个张量')+L(x,y+20,x-76,y+20)+L(x,y+20,x+76,y+20)+L(x,y,x,y-32)+K.node(x,y+20,'A')+K.end(x-80,y+20,'l',0,-13)+K.end(x+80,y+20,'r',0,-13)+K.end(x,y-36,'s',18,5)+lines(48,y+94,['一条轴一条腿。空着的腿','留个小圈，写轴的名字。']);
 x=420;o+=T(330,'接上')+L(x-66,y+20,x+226,y+20)+K.node(x,y+20,'A')+K.node(x+160,y+20,'B')+K.animal(2,x+80,y+20)+K.end(x-70,y+20,'i',0,-13)+K.end(x+230,y+20,'k',0,-13)+t(x+80,y-10,'Σ',{z:19,f:grey,a:'middle'})+lines(330,y+94,['接上的那条指标求和以后就没了，是哑变量，','所以坐一只动物。空着的 i、k 是结果的轴。']);
 x=800;o+=T(760,'一串')+L(x,y+8,x+368,y+8);for(let i=0;i<5;i++)o+=L(x+i*92,y+8,x+i*92,y+58)+K.node(x+i*92,y+8,'A',52,48)+K.end(x+i*92,y+62);for(let i=0;i<4;i++)o+=K.animal(i,x+46+i*92,y+8,11);o+=lines(760,y+94,['MPS。同一个 A 用了五次，每条中间的线各是各的动物。','下面五条空腿的先后，照从左到右读。']);
 x=1350;const q=y+14,l=x+176,r=x+304;o+=T(1290,'拆开');for(const a of [-1,1])for(const b of [-1,1])o+=L(x,q,x+a*50,q+b*42)+K.end(x+a*53,q+b*45);o+=K.node(x,q,'T',56,50)+t(x+90,q+7,'→',{z:24,f:grey,a:'middle'});for(const b of [-1,1])o+=L(l-16,q+b*20,l-46,q+b*42)+K.end(l-49,q+b*45)+L(r+16,q+b*20,r+46,q+b*42)+K.end(r+49,q+b*45);o+=L(l,q,r,q,6)+K.tri(l,q,1,'U')+K.tri(r,q,-1,'V')+K.animal(6,(l+r)/2,q)+t((l+r)/2,q-20,'χ',{z:18,a:'middle',i:1})+lines(1290,y+94,['TRG 里的一步。三角的尖朝着新长出来的线，','线越粗，留下的 χ 越大。']);
}
{const q=Y+342,row=(x,s,sit)=>{o+=t(x,Y+300,s,{z:17,w:700})+K.wire(`M${x+8} ${q}H${x+352}`);['A','B','C'].forEach((n,i)=>{const a=x+70+i*110;o+=K.wire(`M${a} ${q}V${q+44}`)+K.node(a,q,n,52,46)+K.end(a,q+48)});o+=K.end(x+4,q)+K.end(x+356,q)+sit(0,x+125,q)+sit(1,x+235,q)};
 o+=head(48,Y+270,'接上的腿坐什么','先试着用：默认小动物，可以换成空心圆点',TRY);
 row(48,'小动物（默认）',(i,x,y)=>K.animal(i,x,y,11));row(520,'空心圆点',(i,x,y)=>`<circle cx="${x}" cy="${y}" r="8" fill="${PAPER}" stroke="${SCIENCE.line}" stroke-width="2.6"/>`);
 o+=lines(990,Y+300,['小动物提醒人：每条腿是一个不同的希尔伯特空间。','空心圆点干净，和书上的图接近。','只换样子，算的东西不变。线路当张量网络读时也用这个选项。','空腿的小圈在线头，接上的圆点在线中间，也大一点。']);}
// ---- 二、量子线路
Y=680;o+=bar(Y,'二　量子线路：从左往右走','没定',OPEN);
{const y1=Y+80,y2=Y+150,x=110;o+=Q.ket(x,y1,'|0⟩')+Q.ket(x,y2,'|0⟩')+Q.wire(`M${x+10} ${y1}H${x+320}`)+Q.wire(`M${x+10} ${y2}H${x+320}`)+Q.wire(`M${x+200} ${y1}V${y2}`)+Q.gate(x+90,y1,'H')+Q.copy(x+200,y1)+Q.xor(x+200,y2);
 for(const [y,n] of [[y1,'甲'],[y2,'乙']])o+=Q.meter(x+300,y)+`<path d="M${x+323} ${y-3}H${x+350}M${x+323} ${y+3}H${x+350}" stroke="${INK.line}" stroke-width="2"/>`+Q.named(x+352,y,n);
 o+=lines(48,Y+212,['制备一对纠缠的比特再测。测出来的是普通的数，换成双线，','口上写名字，后面的积木就能用。跑一次给一次结果。']);
 const all=[['一个比特的门',(a,b)=>Q.wire(`M${a-44} ${b}H${a+44}`)+Q.gate(a,b,'X')],['带角度的门',(a,b)=>Q.wire(`M${a-66} ${b}H${a+66}`)+Q.box(a-50,b-23,100,46,7)+t(a-40,b+7,'Rz',{z:20,f:INK.ink,i:1})+`<rect x="${a-8}" y="${b-14}" width="48" height="28" rx="6" fill="#fff"/>`+t(a+16,b+6,'90°',{a:'middle'})],
  ['控制非 CNOT',(a,b)=>Q.wire(`M${a-44} ${b-24}H${a+44}`)+Q.wire(`M${a-44} ${b+24}H${a+44}`)+Q.wire(`M${a} ${b-24}V${b+24}`)+Q.copy(a,b-24)+Q.xor(a,b+24,13)],['控制 Z',(a,b)=>Q.wire(`M${a-44} ${b-24}H${a+44}`)+Q.wire(`M${a-44} ${b+24}H${a+44}`)+Q.wire(`M${a} ${b-24}V${b+24}`)+Q.copy(a,b-24)+Q.copy(a,b+24)],
  ['交换',(a,b)=>Q.wire(`M${a-44} ${b-24}H${a-20}C${a} ${b-24} ${a} ${b+24} ${a+20} ${b+24}H${a+44}`)+Q.wire(`M${a-44} ${b+24}H${a-20}C${a} ${b+24} ${a} ${b-24} ${a+20} ${b-24}H${a+44}`)],['自己搭的门',(a,b)=>Q.wire(`M${a-50} ${b-24}H${a+50}`)+Q.wire(`M${a-50} ${b+24}H${a+50}`)+Q.gate(a,b,'U',60,84)]];
 all.forEach(([n,f],i)=>{const a=640+(i%3)*190,b=Y+76+Math.floor(i/3)*130;o+=f(a,b)+t(a,b+66-(i<2?16:0),n,{f:grey,a:'middle',z:15})});
 rules(1230,Y+48,[['一条线是一个比特','从头到尾是同一个，名字写在最左边，线上不坐动物。'],['几条线进，几条线出','门不会让比特变多变少，也不能复制。'],['照书上的样子画','控制是实心点，异或是圈加十字，和课本一样。'],['竖着画','脚本从上往下，线路从左往右。要不要也能竖过来，没定。']]);}
function rules(x,y,all){all.forEach(([h,s],i)=>{o+=t(x,y+i*56,h,{z:17,w:700})+t(x,y+24+i*56,s,{f:soft})})}
// ---- 三、和矩阵反着读
Y=1032;o+=bar(Y,'三　线路从左往右，矩阵从右往左','定了：所以颜色要分开',NOW);
{const q=Y+88,M=(x,s,v)=>{o+=t(x,q+7,s,{z:21,i:1})+`<path d="M${x+118} ${q-30}h-8v60h8M${x+198} ${q-30}h8v60h-8" fill="none" stroke="${ink}" stroke-width="2"/>`;v.forEach((n,i)=>o+=t(x+138+(i%2)*40,q-6+Math.floor(i/2)*28,n,{z:18,a:'middle'}))};
 o+=t(48,Y+40,'先做 H，再做 X',{z:18,w:700})+Q.ket(100,q,'ψ')+Q.wire(`M112 ${q}H380`)+Q.gate(180,q,'H')+Q.gate(300,q,'X')+t(180,q+48,'先',{f:grey,a:'middle'})+t(300,q+48,'后',{f:grey,a:'middle'})+t(425,q+8,'＝',{z:28,f:grey,a:'middle'})
 +t(480,Y+40,'写成矩阵乘',{z:18,w:700})+K.node(510,q,'X',52,46)+K.node(580,q,'H',52,46)+t(625,q+7,'ψ',{z:21,i:1})+t(510,q+48,'后',{f:grey,a:'middle'})+t(580,q+48,'先',{f:grey,a:'middle'});
 o+=t(740,Y+40,'反了就不是同一个',{z:18,w:700});M(740,'XH = 1/√2',['1','−1','1','1']);M(975,'HX = 1/√2',['1','1','−1','1']);
 o+=head(1230,Y+42,'撞名')+lines(1230,Y+72,['X、Y、Z、H、S、T 都有别的意思：坐标、哈密顿量、','熵、温度。墨黑的一片是门，灰的一块是矩阵。'])+head(1230,Y+134,'哪个比特写在前面','没定',OPEN)+lines(1230,Y+162,['书上和各家软件不一样，做之前要先选一种。']);}
// ---- 四、同一张图两种读法
Y=1262;o+=bar(Y,'四　线路就是一张张量网络','没定',OPEN);
{const y1=Y+90,y2=Y+170;let x=90;o+=t(48,Y+44,'当线路读',{z:18,w:700})+Q.ket(x+6,y1,'|0⟩')+Q.ket(x+6,y2,'|0⟩')+Q.wire(`M${x+16} ${y1}H${x+250}`)+Q.wire(`M${x+16} ${y2}H${x+250}`)+Q.wire(`M${x+190} ${y1}V${y2}`)+Q.gate(x+95,y1,'H')+Q.copy(x+190,y1)+Q.xor(x+190,y2);
 o+=t(385,(y1+y2)/2+8,'＝',{z:28,f:grey,a:'middle'});x=440;o+=t(x,Y+44,'当张量网络读',{z:18,w:700});const cap=(a,b)=>K.tri(a,b,1,'0');o+=K.wire(`M${x+30} ${y1}H${x+440}`)+K.wire(`M${x+30} ${y2}H${x+440}`)+K.wire(`M${x+340} ${y1}V${y2}`)+cap(x+30,y1)+cap(x+30,y2)+K.node(x+170,y1,'H',56,48)+K.copy(x+340,y1)+K.xor(x+340,y2)+K.animal(0,x+100,y1)+K.animal(1,x+262,y1)+K.animal(2,x+340,(y1+y2)/2)+K.animal(3,x+185,y2)+K.end(x+444,y1,'a',16,-8)+K.end(x+444,y2,'b',16,-8);
 o+=lines(48,Y+242,['接法没变，只是不再管先后。中间的线都求和，坐上动物。空着的 a、b 是两个比特，读出来是一张 2 × 2 的数表，','对角线上两个 1/√2，另外两格是 0。']);
 const X=1010;o+=t(X,Y+44,'两种点',{z:18,w:700});const c=(a,b,f,h,s)=>{o+=K.wire(`M${a-46} ${b}H${a+46}`)+K.wire(`M${a} ${b}V${b+44}`)+f(a,b)+t(a+70,b+2,h,{z:17,w:700})+t(a+70,b+27,s,{f:soft})};c(X+50,Y+84,K.copy,'复制点','几条腿的下标都相同才是 1，不然是 0。');c(X+50,Y+166,(a,b)=>K.xor(a,b,13),'异或点','三条腿的下标加起来是偶数才是 1。');
 o+=lines(X,Y+242,['一个复制点和一个异或点接一条线，就是控制非。','两个复制点中间夹一个 H，再乘 √2，就是控制 Z。']);
 const V=1440;o+=t(V,Y+44,'期望值',{z:18,w:700})+K.wire(`M${V+30} ${y1+36}H${V+240}`)+K.tri(V+34,y1+36,1,'ψ')+K.node(V+135,y1+36,'Z',52,48)+K.tri(V+236,y1+36,-1,'ψ')+K.animal(4,V+86,y1+36,11)+K.animal(5,V+185,y1+36,11)+lines(V,y1+116,['没有空腿，得到一个数。左边那个','ψ 转置再取共轭。'].slice(0,2));}
// ---- 五、线
Y=1618;o+=bar(Y,'五　三种线，长得像，意思不一样');
{const X=[48,220,640,1060],row=(y,c,b)=>c.forEach((s,i)=>{o+=t(X[i],y,s,{z:i?16:17,w:b||!i?700:500,f:b?'#8a8981':ink})});row(Y+42,['','机器学习的网络（第 12 页）','张量网络','量子线路'],1);
 [['线是什么','一份算好的值，往下传','一条指标，对它求和','一个量子比特，往后走'],['有没有方向','有，从上往下','没有，转过来还是同一张图','有，从左往右'],['能不能分叉','能，残差就是用两次','不能，要分叉就放复制点','不能，比特不能复制'],['空着的口','缺一个输入，还不能算','结果多一条轴','左边要给初态，右边还没测'],['动物代表','这一份 x','求和用的 i、j、k','不坐动物，线有名字'],['挪动位置','先后变了，算的就变了','随便挪，接法没变就一样','两个门没有共同的线，就能换先后']].forEach((r,i)=>{const y=Y+80+i*37;o+=`<path d="M48 ${y-25}H1380" stroke="#e4e0d4"/>`;row(y,r)});
 o+=head(1430,Y+42,'原稿','定了',NOW)+lines(1430,Y+72,['积木上显示的就是原稿。','交给谁读，谁说线是什么','意思。'])+head(1430,Y+176,'先后','没定',OPEN)+lines(1430,Y+206,['空腿的先后怎么给人看、','怎么给人改。']);}
// ---- 六、脚本
Y=1990;o+=bar(Y,'六　收成一块，放进脚本','没定',OPEN);
{let y=Y+34;o+=K.block(48,y,['缩并','一串 A','→',2]);y+=44;o+=K.block(48,y,['拆开',2,'留下 χ',['16'],'→',{name:'左'},{name:'右'}]);
 o+=Q.block(640,Y+34,['跑线路','纠缠一对','→',{name:'甲'},{name:'乙'}])+Q.block(640,Y+78,['期望值','纠缠一对','Z ⊗ Z','→',4]);
 o+=lines(48,Y+162,['画好的图起个名字，脚本里就是一行。一个出口、','没有名字的用动物。'])+lines(640,Y+162,['跑线路给一次随机的结果，每次可能不同。','期望值直接算，每次一样。'])+head(1180,Y+52,'还没定的','没定',OPEN)+lines(1180,Y+84,['块面上要不要直接露出像素图，颜色照相位来。','张量网络能不能当成一层，放进机器学习的网络。','一维和二维的格子，要不要给现成的摆法。']);}
o+=t(48,H-28,'出处：ai-docs/talk/20261229-types.md「直接画张量网络」、20261230-tensor-ux.md、20261229-palette.md「机器学习自成一家」。Claude Code · 2026-12-31（美东）',{z:14,f:'#8a8981'});
writeFileSync(new URL('./13-UI规范之张量网络和量子计算.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">\n<title>UI规范之张量网络和量子计算</title>\n${o}\n</svg>\n`);
