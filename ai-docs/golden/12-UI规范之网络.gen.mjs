// 画「UI规范之网络」规范页：机器学习的网络和张量网络。动物和点取程序的 src/dummy-looks.ts。积木还没做，别的画法都只在这一页。
// node ai-docs/golden/12-UI规范之网络.gen.mjs。Claude Code · 2026-12-31（美东）
import { writeFileSync } from 'node:fs';
import { ANIMALS, SPOTS } from '../../src/dummy-looks.ts';
const W=1760,H=1960,grey='#6b6a64',ink='#33373d',BLUE='#3d5fd9',DEEP='#2c3c78',EDGE='#8390b0',RING='#7f95e6',PAPER='#fbfaf6',NOW='#3d7a4b',TRY='#8a5a14',OPEN='#a33b2e';let o='';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'),wd=(s,z)=>[...String(s)].reduce((a,c)=>a+(/[←-⇿⺀-￿]/.test(c)?z:z*.56),0);
const t=(x,y,s,q={})=>`<text x="${x}" y="${y}" font-size="${q.z??16}" fill="${q.f??ink}" font-weight="${q.w??500}" text-anchor="${q.a??'start'}"${q.i?' font-style="italic" font-family="\'Latin Modern Math\',\'Cambria Math\',\'Times New Roman\',serif"':''}>${esc(s)}</text>`;
const tag=(x,y,s,c)=>`<rect x="${x}" y="${y-15}" width="${wd(s,13)+14}" height="21" rx="10" fill="none" stroke="${c}"/>`+t(x+7,y,s,{z:13,f:c,w:700});
const head=(x,y,s,k,c)=>t(x,y,s,{z:22,w:700})+(k?tag(x+wd(s,22)+14,y-2,k,c):'');
const animal=(i,x,y,r=13)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${BLUE}" stroke="#fff" stroke-width="1.4"/><g transform="translate(${x} ${y}) scale(${r*.068})">${ANIMALS[i](0,0,BLUE)}</g>`;
const wire=(d,c=BLUE,w=3)=>`<path d="${d}" fill="none" stroke="${PAPER}" stroke-width="${w+4}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const plus=(x,y)=>`<circle cx="${x}" cy="${y}" r="16" fill="#2fae93" stroke="#1f7663"/><path d="M${x-7} ${y}H${x+7}M${x} ${y-7}V${y+7}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
/** 维度多大，边多宽：翻一倍宽一格 */
const wide=n=>Math.min(260,90+Math.log2(n)*30);
/** 一层：上边是进来的维度，下边是出去的。上下一样宽就是长方块 */
function layer(c,y,p,q,h,s){const a=wide(p),b=wide(q),r=6,k=(b-a)/2*r/h,d=`M${c-a/2+r} ${y}H${c+a/2-r}Q${c+a/2} ${y} ${c+a/2+k} ${y+r}L${c+b/2-k} ${y+h-r}Q${c+b/2} ${y+h} ${c+b/2-r} ${y+h}H${c-b/2+r}Q${c-b/2} ${y+h} ${c-b/2+k} ${y+h-r}L${c-a/2-k} ${y+r}Q${c-a/2} ${y} ${c-a/2+r} ${y}Z`;return `<path d="${d}" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.4"/>`+t(c,y+h/2+6,s,{z:17,f:DEEP,w:700,a:'middle'})}
/** 收住一张网络的外框，外来的那一圈描在这里，里面的层不再描 */
const frame=(x,y,w,ih,name,h=42)=>`<rect x="${x}" y="${y}" width="${w}" height="${ih+2*h}" rx="8" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.4"/><rect x="${x+4}" y="${y+4}" width="${w-8}" height="${ih+2*h-8}" rx="5" fill="none" stroke="${RING}" stroke-width="1.7"/><rect x="${x+12}" y="${y+h}" width="${w-24}" height="${ih}" rx="6" fill="${PAPER}" stroke="${EDGE}"/>`+t(x+18,y+27,name,{z:18,f:DEEP,w:700})+t(x+18,y+h+ih+27,'交出',{z:17,f:DEEP,w:700});

o+=`<rect width="${W}" height="${H}" fill="${PAPER}"/>`+t(48,64,'UI规范之网络',{z:34,w:700})+`<g transform="rotate(-2 430 54)"><rect x="300" y="32" width="250" height="38" rx="6" fill="none" stroke="#c2412d" stroke-width="2.5"/>`+t(425,59,'第一版，积木还没做',{z:21,f:'#c2412d',w:700,a:'middle'})+'</g>'+t(48,104,'机器学习的网络和张量网络。平常纸上怎么画，积木就怎么摆，不左对齐。',{z:18,f:grey})
 +tag(48,140,'定了',NOW)+t(100,140,'仓主说过',{z:15,f:grey})+tag(190,140,'先试着用',TRY)+t(272,140,'画出来看过，可以改',{z:15,f:grey})+tag(430,140,'没定',OPEN)+t(482,140,'只是提议',{z:15,f:grey});

// ---- 一、机器学习
let Y=205;o+=`<path d="M48 ${Y-34}H${W-48}" stroke="#d3cfc2"/>`+t(48,Y,'一　机器学习：值从上往下走',{z:26,w:700});
{ // 整张网络
 const x=48,y=235,w=430,c=x+w/2,h=44,g=8;let q=y+42+28,z='';const seam=[];const put=(a,b,s,d)=>{z+=layer(c,q,a,b,h,s)+(d?t(c+138,q+28,d,{z:14,f:grey}):'');q+=h+g;seam.push(q-g/2)};
 put(1,16,'全连接','1 → 16');put(16,16,'tanh');put(16,16,'全连接','16 → 16');put(16,16,'tanh');const p=q+30;q=p+36;z+=layer(c,q,16,1,h,'全连接')+t(c+138,q+28,'16 → 1',{z:14,f:grey});const ih=q+h+26-(y+42),end=y+42+ih+20;
 o+=frame(x,y,w,ih,'小网络')+wire(`M${c} ${y+26}V${y+76}`)+wire(`M${c} ${seam[3]}V${q+4}`)+wire(`M${c} ${q+h-2}V${end}`)+wire(`M${c} ${seam[1]}H${c-132}q-14 0-14 14V${p-14}q0 14 14 14H${c}`)+z+animal(0,c,y+24)+seam.map((v,i)=>animal(i+1,c,v,12)).join('')+plus(c,p)+animal(8,c,end);
 // 编号对着右边的规则
 [[c+wide(16)/2-4,y+92,'1'],[c+26,seam[0]+1,'2'],[c-146,(seam[1]+p)/2,'3'],[x+w-26,y+24,'4']].forEach(([a,b,n])=>{o+=`<circle cx="${a}" cy="${b}" r="11" fill="#33373d" stroke="#fff" stroke-width="1.5"/>`+t(a,b+5,n,{z:14,f:'#fff',w:700,a:'middle'})});
}
const rules=(x,y,all,w)=>all.forEach(([n,h,k,c,...more],i)=>{const yy=y+i*w;o+=(n?`<circle cx="${x+11}" cy="${yy-6}" r="11" fill="#33373d"/>`+t(x+11,yy-1,n,{z:14,f:'#fff',w:700,a:'middle'}):'')+t(x+32,yy,h,{z:18,w:700})+tag(x+32+wd(h,18)+12,yy-1,k,c);more.forEach((s,j)=>{o+=t(x+32,yy+26+j*23,s,{f:'#4a4d52'})})});
rules(520,262,[
 ['1','上边是进来的维度，下边是出去的','先试着用',TRY,'张开、收拢、不变，一眼看出来。维度翻一倍，边宽一格，','旁边小字写准确的数。激活不改维度，所以是长方块。'],
 ['2','动物坐在接缝上','定了',NOW,'单进单出的 x 没有语义，不写名字。上一层交出的就是下一层','拿到的，两层共用一只。有好几个出口、或者名字有意思的，才带点写名字。'],
 ['3','残差从旁边绕','先试着用',TRY,'要用第二次的那一份，从它的接缝拉一根线，走空的一侧，','到加号汇合。加号是基本语言的运算，还是青绿色。'],
 ['4','收成一块','先试着用',TRY,'外框上面写名字、放进来的，下面放交出的。外来的那一圈','只描在外框上，里面的层不描。收起来就是脚本里的一行。'],
 ['','往上画也行','没定',OPEN,'仓主从上往下、从下往上都喜欢。这一页先画从上往下。'],
],102);
{ // 材质和收起
 const x=1120;o+=head(x,262,'材质','银白定了，平的先试',TRY)+t(x,290,'银白，很轻的渐变，不做凹凸和影子。字、动物、线用深蓝。',{f:'#4a4d52'});
 const chipRow=(y,parts)=>{let cx=x+16,g='';for(const p of parts){if(typeof p==='string'){g+=t(cx,y+28,p,{z:17,f:DEEP,w:700});cx+=wd(p,17)+9}else if(typeof p==='number'){g+=animal(p,cx+13,y+22);cx+=35}else{const [s,v]=p,ww=Math.max(34,wd(s,16)+18);g+=v?`<rect x="${cx}" y="${y+7}" width="${ww}" height="30" fill="#b8324a" stroke="#7d2232"/>`+t(cx+ww/2,y+28,s,{f:'#fff',w:700,a:'middle'}):`<rect x="${cx}" y="${y+8}" width="${ww}" height="28" rx="6" fill="#fff" stroke="${EDGE}" stroke-width="1.4"/>`+t(cx+ww/2,y+28,s,{a:'middle'});cx+=ww+9}}
  const w=cx-x+6;o+=`<rect x="${x}" y="${y}" width="${w}" height="44" rx="6" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.3"/><rect x="${x+3.6}" y="${y+3.6}" width="${w-7.2}" height="36.8" rx="4" fill="none" stroke="${RING}" stroke-width="1.7"/>`+g};
 chipRow(312,['小网络 进',['target X',1],'出',8]);chipRow(362,['训练一步',8,'目标',['target Y',1],'学习率',['0.035']]);
 o+=t(x,434,'白的输入框在银白上不显，边用深一档的灰蓝。',{f:'#4a4d52'})+t(x,458,'外来的那一圈平常是白的，在银白上看不见，换成浅蓝。',{f:'#4a4d52'})+tag(x+wd('外来的那一圈平常是白的，在银白上看不见，换成浅蓝。',16)+10,457,'先试着用',TRY);
 o+=head(x,516,'归谁','定了',NOW)+t(x,544,'自己搭的归这里。拿大人做好的现成的来用，归 AI。',{f:'#4a4d52'})+t(x,568,'以后的 CV 也在机器学习里。',{f:'#4a4d52'});
 o+=head(x,626,'怎么拖','没定',OPEN)+t(x,654,'把一层拖到接缝上就插进去，动物重新发。',{f:'#4a4d52'})+t(x,678,'从接缝上的动物往外拉，是再用一次那一份，就成了残差。',{f:'#4a4d52'})+t(x,702,'维度接不上时，两条边一宽一窄，自己就看得出来。',{f:'#4a4d52'});
}
// ---- CV
Y=780;o+=head(48,Y,'卷积：画成一摞图','先试着用',TRY)+t(48,Y+30,'每一张的边长看图多大，张数看有几个通道。越往下图越小、张数越多，和论文里的画法一样。横着放只是为了省版面。',{f:'#4a4d52'});
{const cy=Y+128;let x=70;const st=(s,n,name,d,i)=>{const w=s+(n-1)*7;let g='';for(let k=n-1;k>=0;k--)g+=`<rect x="${x+k*7}" y="${cy-s/2-k*5+8}" width="${s}" height="${s}" rx="4" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.3"/>`;o+=g+t(x+s/2,cy+14,name,{z:s<70?14:16,f:DEEP,w:700,a:'middle'})+t(x+w/2,cy+s/2+32,d,{z:14,f:grey,a:'middle'});const e=x+w;if(i!=null){o+=wire(`M${e+5} ${cy+8}H${e+61}`)+animal(i,e+33,cy+8,12)}x=e+66};
 st(112,1,'图','28 × 28，1 张',0);st(112,4,'卷积','28 × 28，8 张',1);st(76,4,'缩小一半','14 × 14，8 张',2);st(76,7,'卷积','14 × 14，16 张',3);st(52,7,'减半','7 × 7，16 张',4);
 o+=`<path d="M${x} ${cy-52}L${x+104} ${cy-20}V${cy+36}L${x} ${cy+68}Z" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.4" stroke-linejoin="round"/>`+t(x+50,cy+14,'全连接',{f:DEEP,w:700,a:'middle'})+t(x+52,cy+96,'784 → 10',{z:14,f:grey,a:'middle'})+wire(`M${x+109} ${cy+8}H${x+165}`)+animal(5,x+137,cy+8,12)+t(x+176,cy+14,'十个数各有几分像',{f:'#4a4d52'})}

// ---- 二、张量网络
Y=1080;o+=`<path d="M48 ${Y-40}H${W-48}" stroke="#d3cfc2"/>`+t(48,Y,'二　张量网络：腿接上，就对它求和',{z:26,w:700})+tag(48+wd('二　张量网络：腿接上，就对它求和',26)+16,Y-3,'定了：不写 einsum，直接画图',NOW);
const node=(x,y,s,w=64,h=52)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="9" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.4"/>`+t(x,y+7,s,{z:21,f:DEEP,a:'middle',i:1});
const leg=(x1,y1,x2,y2)=>wire(`M${x1} ${y1}L${x2} ${y2}`),end=(x,y,s,dx=0,dy=0)=>`<circle cx="${x}" cy="${y}" r="5" fill="${PAPER}" stroke="${BLUE}" stroke-width="2.4"/>`+(s?t(x+dx,y+dy,s,{z:19,f:DEEP,a:'middle',i:1}):'');
{const y=Y+110;
 // 一个张量
 o+=head(48,Y+44,'一个张量','先试着用',TRY);let x=130;o+=leg(x-32,y+20,x-76,y+20)+leg(x+32,y+20,x+76,y+20)+leg(x,y-6,x,y-36)+node(x,y+20,'A')+end(x-80,y+20,'l',0,-13)+end(x+80,y+20,'r',0,-13)+end(x,y-40,'s',18,5)+t(48,y+92,'一条轴一条腿。空着的腿',{f:'#4a4d52'})+t(48,y+115,'留个小圈，写轴的名字。',{f:'#4a4d52'});
 // 缩并
 o+=head(330,Y+44,'接上','先试着用',TRY);x=420;o+=leg(x+32,y+20,x+128,y+20)+leg(x-32,y+20,x-66,y+20)+leg(x+192,y+20,x+226,y+20)+node(x,y+20,'A')+node(x+160,y+20,'B')+animal(2,x+80,y+20,12)+end(x-70,y+20,'i',0,-13)+end(x+230,y+20,'k',0,-13)+t(330,y+92,'接上的那条指标求和以后就没了，是哑变量，',{f:'#4a4d52'})+t(330,y+115,'所以也坐一只动物。空着的 i、k 是结果的轴。',{f:'#4a4d52'})+t(x+80,y-26,'Σ',{z:19,f:grey,a:'middle'});
 // MPS
 x=800;o+=head(760,Y+44,'一串','先试着用',TRY);const n=5;for(let i=0;i<n-1;i++)o+=leg(x+i*92+26,y+4,x+(i+1)*92-26,y+4);for(let i=0;i<n;i++)o+=leg(x+i*92,y+30,x+i*92,y+56)+node(x+i*92,y+4,'A',52,48)+end(x+i*92,y+60);for(let i=0;i<n-1;i++)o+=animal(i,x+46+i*92,y+4,11);o+=t(760,y+92,'MPS。同一个 A 用了五次，每条中间的线各是各的动物。',{f:'#4a4d52'})+t(760,y+115,'下面五条空腿的先后，照从左到右读。',{f:'#4a4d52'});
 // SVD
 x=1360;o+=head(1290,Y+44,'拆开','先试着用',TRY);const yy=y+12;for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])o+=leg(x+a*22,yy+b*18,x+a*50,yy+b*44)+end(x+a*53,yy+b*47);o+=node(x,yy,'T',56,50)+t(x+90,yy+7,'→',{z:24,f:grey,a:'middle'});
 const tri=(a,s,l)=>`<path d="M${a-s*26} ${yy-32}V${yy+32}L${a+s*24} ${yy}Z" fill="url(#sil)" stroke="${EDGE}" stroke-width="1.4" stroke-linejoin="round"/>`+t(a-s*11,yy+7,l,{z:18,f:DEEP,a:'middle',i:1});const l=x+176,r=x+304;for(const b of [-1,1])o+=leg(l-26,yy+b*24,l-44,yy+b*44)+end(l-46,yy+b*47)+leg(r+26,yy+b*24,r+44,yy+b*44)+end(r+46,yy+b*47);o+=wire(`M${l+24} ${yy}H${r-24}`,BLUE,6)+tri(l,1,'U')+tri(r,-1,'V')+animal(6,(l+r)/2,yy,12)+t((l+r)/2,yy-24,'χ',{z:18,f:DEEP,a:'middle',i:1})+t(1290,y+92,'TRG 里的一步。三角的尖朝着新长出来的那条线，',{f:'#4a4d52'})+t(1290,y+115,'线越粗，留下的 χ 越大。',{f:'#4a4d52'});
}
// ---- 三、两种线
Y=1410;o+=`<path d="M48 ${Y-40}H${W-48}" stroke="#d3cfc2"/>`+t(48,Y,'三　两种线，长得像，意思不一样',{z:26,w:700});
{const X=[48,250,760,1270],row=(y,c,b)=>c.forEach((s,i)=>{o+=t(X[i],y,s,{z:i?16:17,w:b||!i?700:500,f:b?'#8a8981':ink})});
 row(Y+40,['','机器学习的网络','张量网络'],1);
 [['线是什么','一份算好的值，往下传','一条指标，对它求和'],['有没有方向','有，从上往下','没有，转过来还是同一张图'],['能不能分叉','能，残差就是用两次','不能，一条线只有两头'],['空着的口','缺一个输入，还不能算','结果多一条轴'],['动物代表','这一份 x','求和用的 i、j、k'],['挪动位置','先后变了，算的就变了','随便挪，接法没变就一样']].forEach((r,i)=>{const y=Y+78+i*37;o+=`<path d="M48 ${y-25}H1180" stroke="#e4e0d4"/>`;row(y,r)});
 o+=head(X[3],Y+40,'积木上显示的就是原稿','定了',NOW)+['画线本身不说明是哪一种。同一张图交给谁读，','谁说线是什么意思。所以两种图共用积木、动物','和线的画法，靠外框上写的名字分。'].map((s,i)=>t(X[3],Y+70+i*24,s,{f:'#4a4d52'})).join('')
  +head(X[3],Y+176,'还没定的','没定',OPEN)+['两种图能不能互相套：张量网络当一层用。','空腿的先后怎么给人改。','块面上要不要直接露出像素图。','张量网络用银白，还是跟科学计算的灰。'].map((s,i)=>t(X[3],Y+206+i*24,s,{f:'#4a4d52'})).join('')}
Y=1760;o+=`<path d="M48 ${Y-40}H${W-48}" stroke="#d3cfc2"/>`+t(48,Y,'四　点和动物是两套，不互相替补',{z:26,w:700})+tag(48+wd('四　点和动物是两套，不互相替补',26)+16,Y-3,'定了',NOW);
const named=(i,x,y,s)=>{const w=wd(s,17)+40;return `<rect x="${x}" y="${y-16}" width="${w}" height="32" rx="16" fill="${BLUE}" stroke="#fff"/>`+SPOTS[i](x+17,y)+t(x+30,y+6,s,{z:17,f:'#fff',w:700})};
o+=t(48,Y+38,'有名字的：同心圆点加名字',{z:18,w:700});['x','x','x','x'].forEach((n,i)=>{o+=named(i,48+i*62,Y+72,n)});o+=named(0,330,Y+72,'损失')+named(0,420,Y+72,'回答')
 +t(48,Y+116,'同名的换一圈，四种。名字不同的不用换。',{f:'#4a4d52'})
 +t(700,Y+38,'没名字的：动物',{z:18,w:700});for(let i=0;i<12;i++)o+=animal(i,717+i*46,Y+72,16);
o+=t(700,Y+116,'十二只，先发没在用的，用完从头轮。网络里的层默认没有名字，所以都是动物。',{f:'#4a4d52'})+t(48,H-52,'出处：ai-docs/talk/20261229-palette.md「机器学习自成一家」、20261230-tensor-ux.md、20261229-types.md「直接画张量网络」。Claude Code · 2026-12-31（美东）',{z:14,f:'#8a8981'});
writeFileSync(new URL('./12-UI规范之网络.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Noto Sans CJK SC','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">\n<title>UI规范之网络</title>\n<defs><linearGradient id="sil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafd"/><stop offset="1" stop-color="#d9e0ed"/></linearGradient></defs>\n${o}\n</svg>\n`);
