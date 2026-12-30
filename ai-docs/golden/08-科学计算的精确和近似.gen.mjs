// Claude Code · 2026-12-30（美东）。只有头，正文没做，见张量单第 5 刀。画法照第 05 页。单独生成，不进手册 HTML。
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const target = new URL('./08-科学计算的精确和近似.svg', import.meta.url);
const title = '科学计算的精确和近似';
const author = 'Claude Code · 2026-12-30（美东）';
const W=1620, H=150;
const ink='#192e43', mid='#40566b', teal='#08685e', blue='#215b99', ochre='#924708';
const paper='#fafbf9', light='#edf3f7', ice='#e6f0fd', mint='#dbf2eb', sand='#fff0dc';
const out=[];
const add=s=>out.push(s);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function box(x,y,w,h,c,r=0){add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`)}
function txt(x,y,s,size=19,c=ink,bold=500,anchor='start'){add(`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${bold}" text-anchor="${anchor}">${esc(s)}</text>`)}
function pad(x,y,s,w,c,bg){box(x,y,w,27,bg,3);txt(x+w/2,y+20,s,16,c,700,'middle')}

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<title id="title">${title}</title><desc id="desc">哪些计算给出精确的结果，哪些是近似的。目前只有页头，正文没做。</desc>
<!-- ${author} · 修改同名 .gen.mjs 后重新生成 -->`);
box(0,0,W,H,paper);
txt(22,43,title,33,ink,700);
txt(611,41,'莉莉娜    /    科学计算',19,mid,600);
pad(1070,19,'精确',122,teal,mint);
pad(1204,19,'近似',122,blue,ice);
pad(1338,19,'未定',122,ochre,sand);
txt(1598,43,'08',30,blue,700,'end');
add(`<path d="M22 61H1598" fill="none" stroke="${ink}" stroke-width="2"/>`);

box(22,77,1576,36,light);
txt(36,102,'只有页头，正文没做。留到以后一口气审查。',18,mid,600);
txt(22,138,'参照  03 边界情况  ·  05 复数、矢量、矩阵和张量规则  ·  张量单第 5 刀',16,mid);
txt(1598,138,author,15,mid,500,'end');

const svg=out.join('\n')+'\n</svg>\n';
if(process.argv.includes('--check'))assert.ok(readFileSync(target,'utf8')===svg,'请重新生成第 08 页');
else writeFileSync(target,svg);
console.log(title,process.argv.includes('--check')?'一致':'已生成',W+'×'+H);
