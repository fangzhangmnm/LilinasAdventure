// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
import {readFileSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import assert from 'node:assert/strict';
import {checkGame} from './09-game.mjs';

const game=[
  ['宿主时钟','单次计入 0…100 ms，提前量 2 ms。模型用的帧间隔与随机数列入 08b。','game-host.ts · frame'],
  ['等待、滑行与反弹','等待和滑行按秒数乘帧率取最近整数，至少一帧。滑行线性插值，反弹法向分量绝对值下限 0.2。','vm.ts · motion_glide / bounce'],
  ['图像到碰撞掩码','等比缩至舞台内，α ≥128 算实。长边 ≤64 时每像素 3 单位，否则 120/长边取三位小数。','pictures.ts · 1397634'],
  ['姿态、点选与边界','反投影像素向下取整，凸形看叉积符号。触边取掩码包围框四角变换后的轴对齐外框。','geometry.ts · fd71601'],
  ['形状与像素重叠','凸形分离轴容差 1e−9·(|nₓ|+|nᵧ|)。像素取网格中心，步距目标 clamp(小像素边长/2, 0.5, 2)。','geometry.ts · overlaps'],
  ['射线','凸形半平面裁剪，像素按网格穿越。SLACK=1e−9，近乎平行时按速度缩放。脚本射线最长 1e6。','geometry.ts · fd71601'],
];
const display=[
  ['示波器绘图','1、2、5 乘十的幂取刻度，边界修正 1e−9。同列可只留极值和末值，坐标舍入到 0.1。','scope.ts · marks / rangeOf / outline'],
  ['手册曲线','区间等距取 601 点绘图。曲线函数、有效数字和矩阵读数见 08b。','neurons.js · 563f520'],
  ['色相和亮度','色相取整度，饱和度以 0.2126R+0.7152G+0.0722B 为轴，色相矩阵另用三位系数。写回 8 位钳位。','looks.ts · 注明 WeebPaint HSB'],
  ['变形与动画','旋涡和鱼眼反查后向下取整。像素化和拼贴按 α 加权。拉伸用 2 的幂，动作按帧采样。','looks.ts · fc8390f'],
  ['音频采样与平滑','48 kHz 解码，速率 2^(pitch/120)。音量声像时间常数 6.25 ms，停播 5 ms，25 ms 切断。','audio.ts · Web Audio'],
  ['录像和 GIF','录像短边 720、长边 1280 取小倍率，尺寸取偶。GIF 长边 480，最多 16 帧估色板，时标 10 ms。','record.ts / gif.ts · gifenc'],
  ['GIF 颜色量化','默认 63 色，RGB565 分桶，PNN 合并，保留一项作未变像素。','vendor/gifenc · pnnquant2.js'],
];

const ink='#172e44',mid='#38546b',blue='#205795',teal='#006b62',rust='#974218';
const out=[];
let y=12;
function box(x,w,h,c){
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
}
function text(x,width,s,size=18,c=mid,bold=500,dy=26){
  const value=s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  out.push(`<text x="${x}" y="${y+dy}" data-width="${width}" font-size="${size}" fill="${c}" font-weight="${bold}">${value}</text>`);
}
function note(s){text(28,1924,s);y+=36;}
function band(s){box(28,1924,40,ink);text(42,1896,s,20,'white',700,28);y+=40;}
function row(cols,values,i,status){
  const header=i===-1;
  const warn=status && status!=='符合';
  box(28,1924,38,header?'#dbe7ef':warn?'#fae9da':i%2?'#edf2f6':'white');
  values.forEach((s,j)=>{
    const left=cols[j],end=cols[j+1]??1952;
    let color=ink;
    if(header) color=blue;
    else if(status && j===4) color=warn?rust:teal;
    text(left+12,end-left-24,s,18,color,header||j===0||j===4?650:500);
    if(j)box(left,1,38,'#cfdae3');
  });
  y+=38;
}
function format(x){
  if(Array.isArray(x))return x.map(format).join('  /  ');
  if(x===null)return '未命中';
  if(typeof x==='boolean')return x?'是':'否';
  return String(x);
}
text(28,1100,'游戏行为检查表',34,ink,800,42);
text(1569,315,'莉莉娜    /    游戏行为现状',21,mid,650,40);
text(1890,65,'09',31,blue,800,42);
y+=60;box(28,1924,2,ink);y+=10;
note('范围    直接调用 geometry.ts 与 Vm.tick。按碰撞结果、命中距离、逐帧位置和可见性核对。下方登记的其余算法未在本表逐项实测。');
note('条件    造型 2 × 2，每像素 1 舞台单位，默认大小 100%，无旋转。射线两项依次为方框和实心图，中心在原点。脚本从首次执行记为第 0 帧。');
const cols=[28,273,1020,1390,1760];
band('01    游戏行为    /    引擎第 7、11、13 刀');
row(cols,['项目','输入与顺序','预期','实测','结果'],-1);
checkGame().forEach(({name,input,want,got,probe},i)=>{
  let status='符合';
  if(!isDeepStrictEqual(want,got))status=probe?'待核':'不符';
  row(cols,[name,input,format(want),format(got),status],i,status);
});
note('同位像素重叠    10% 时两块实心像素的重叠面积合计 0.02。相交框 0.2 × 0.2，按现有步距只取中心，中心落在透明像素。该例单列观察。');
for(const [label,items] of [['02    游戏判定与时序    /    实现登记',game],['附录    显示、音频与导出    /    仅备查',display]]){
  const fields=[28,313,1500];
  band(label);
  row(fields,['项目','方法与阈值','本仓入口或参考来源'],-1);
  items.forEach((item,i)=>row(fields,item,i));
}
y+=10;box(28,1924,2,ink);y+=6;
note('实测    ai-docs/golden/09-game.mjs          回归    test/game-accuracy.test.mjs          科学计算、模型采样与测量    08、08b、08c');
const h=y+12;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title" width="1980" height="${h}" viewBox="0 0 1980 ${h}" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif">
<title id="title">游戏行为检查表</title>
<!-- GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东） -->
<rect width="1980" height="${h}" fill="#f8faf9"/>
${out.join('\n')}
</svg>\n`;
const path=new URL('09-游戏行为检查表.svg',import.meta.url);
if(process.argv.includes('--check'))assert.ok(readFileSync(path,'utf8')===svg,'09 与游戏行为实测或登记不同');
else writeFileSync(path,svg);
console.log('游戏行为检查表',1980,h);
