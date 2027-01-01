// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// 顺序表来自两次独立运行。候选开关只切换已经重读并核对过的实验结果。
import { STARTER_ART } from "../../src/starter-art.ts";

export function report(headers, current, trial) {
  const sprite = name => STARTER_ART.find(a => a.name === name).costumes[0].image;
  const highlight = v => String(v).replaceAll("nil", "<strong>nil</strong>");
  function group(kind, title, first, rows) {
    return `<tbody class="${kind}">${rows.map(([op, ...data], i) =>
      `<tr>${i ? "" : `<th scope="rowgroup" rowspan="${rows.length}">${title}</th>`}
<th scope="row"><small>${first + i}</small>${op}</th>${data.map(v => `<td>${highlight(v)}</td>`).join("")}</tr>`).join("\n")}</tbody>`;
  }
  function choice(id, title, column, names, notes) {
    return `<section><h2>${title}</h2><fieldset aria-label="${title}">${names.map((name, i) =>
      `<label><input type="radio" name="${id}" ${i ? "" : "checked"}>${name}</label>`).join("")}</fieldset>
${notes.map((note, i) => `<p><b>${highlight(trial.options[i][column])}</b>　${note}</p>`).join("")}</section>`;
  }
  return `<!doctype html>
<!-- GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东） · 用 cheese.mjs --write 生成 -->
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>奶酪还在，主人呢？ · 莉莉娜 bindings-4</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:light;--ink:#142f41;--muted:#466174;--green:#006956;--red:#a33625;--line:#d4dee2}
body{margin:0;background:#f4f7f8;color:var(--ink);font:16px/1.55 system-ui,"Microsoft YaHei",sans-serif}
main{max-width:1200px;margin:auto;padding:28px 28px 22px}
header,footer,.pair,figure{display:flex;align-items:center;justify-content:space-between;gap:20px}
figure{margin:0 12px;gap:10px}
figure img{width:64px;image-rendering:pixelated}
figure svg{width:60px}
h1,h2,p{margin:0}
h1{font-size:clamp(28px,4vw,40px);letter-spacing:.02em}
header b{font-size:14px;letter-spacing:.09em;color:var(--green)}
h2{font-size:18px}
p{margin-top:6px}
.scroll{overflow:auto;margin:19px 0 9px;border:1px solid var(--line);border-radius:12px}
table{width:100%;border-collapse:collapse;white-space:nowrap;background:white;font-variant-numeric:tabular-nums}
td,th{padding:8px 10px;text-align:center}
thead{background:var(--ink);color:white;font-size:14px}
tbody th[scope=row],thead th:nth-child(2){text-align:left}
tbody th[scope=row]{font-weight:500}
tbody th[scope=rowgroup]{width:6em;font-size:15px;background:#e7edf1}
tbody.live th[scope=rowgroup]{background:#d7f3e9;color:var(--green)}
tbody.trial th[scope=rowgroup]{background:#ffe3d8;color:var(--red)}
tr+tr,tbody+tbody{border-top:1px solid var(--line)}
td:nth-last-child(3){color:var(--green);background:#effaf6;font-weight:bold}
td:nth-last-child(2){background:#fff6ef}
small{display:inline-block;color:var(--muted);margin-right:10px;font-variant-numeric:tabular-nums}
strong{font:bold 1em ui-monospace,monospace;color:var(--red)}
.note,footer,.hint{font-size:14px;color:var(--muted)}
.hint{display:none}
.pair{align-items:stretch;margin:18px 0}
section{flex:1;background:white;border:1px solid var(--line);border-radius:12px;padding:14px 18px}
fieldset{border:0;display:flex;gap:18px;margin:6px 0;padding:0}
input{margin:0 6px 0 0;accent-color:var(--green)}
label{cursor:pointer}
label:has(:checked){color:var(--green);font-weight:bold}
@media screen{
section:has(label:first-child :checked) p:last-child,section:has(label:last-child :checked) p:first-of-type{display:none}
}
aside{padding-left:15px;border-left:4px solid #dc9851;font-size:15px}
footer{margin-top:18px;border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap}
@media screen and (max-width:960px){
 .hint{display:block;margin-top:12px}.scroll{margin-top:4px}
}
@media screen and (max-width:800px){
 main{padding:16px}.pair{flex-direction:column;gap:10px}figure{display:none}footer{gap:3px}
 td,th{padding:7px}table{font-size:14px}
}
@page{size:A4 landscape;margin:9mm}
@media print{
 *{print-color-adjust:exact}
 body{background:white;font-size:10pt}main{padding:0}h1{font-size:22pt}h2{font-size:11pt}
 td,th{padding:4px 5px}.scroll{overflow:visible;margin:10px 0 5px}
 .pair{margin:9px 0}section{padding:7px 12px}fieldset{display:none}aside,.note,footer{font-size:9.5pt}
 footer{margin-top:8px;padding-top:5px}
}
</style>
</head>
<body><main>
<header>
<div><b>莉莉娜的语言实验　/　BINDINGS 04</b>
<h1>奶酪还在，主人呢？</h1></div>
<figure aria-hidden="true"><img src="${sprite("史莱姆")}" alt="">
<svg viewBox="0 0 60 52"><path d="M4 25 40 6Q53 10 56 23L4 29Z" fill="#ffe792"/><path d="M4 25 56 22V43L4 46Z" fill="#efaf35"/><g fill="#c47517"><circle cx="16" cy="36" r="4"/><circle cx="34" cy="30" r="3"/><circle cx="46" cy="36" r="5"/></g></svg>
<img src="${sprite("莉莉娜")}" alt=""></figure>
</header>
<p>莉莉娜拿走了 7 号史莱姆的奶酪，还把它的主人传给一个要等六帧的积木。<b>醒来时，她还能认出原来那只吗？</b> 两轮都从第 1 步开始。</p>
<p class="hint">左右滑动表格，看名单、参数和金币的变化 →</p>
<div class="scroll" tabindex="0" role="region" aria-label="两次运行的逐步读数">
<table aria-label="第一轮普通退场，第二轮强删"><thead><tr><th>路径</th>${headers.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead>
${group("start","共同起点",1,current.rows.slice(0,2))}
${group("live","现版<br>普通退场",3,current.rows.slice(2))}
${group("trial","试案<br>强删",3,trial.rows.slice(2))}
</table></div>
<p class="note">史 = 原来那只史莱姆　莉 = 莉莉娜　0 是主动填入的数。编号和金币都是开头抄下的。释放次数只数原来那只。</p>
<p><b>两条查金币的路。</b> 奶酪直接记住了甲街机的金币格，所以两轮都读到 21。改走「主人 → 导演 → 金币」，强删后第一步就读到 <strong>nil</strong>。乙有 99 枚，两条路都没改接乙。</p>
<div class="pair">
${choice("list","强删后，名单怎么排？",0,["保留位置","移除条目"],["莉莉娜仍在下标 1。","莉莉娜移到下标 0。"])}
${choice("action","接收者没了，还留下动作吗？",1,["整个动作归空","保留动作名"],["拿着它的人读到空值。","看得见名字，无法调用。"])}
</div>
<aside>
<p><b>谁继续执行？</b> 两轮里，VM 都结束了史莱姆的「走一步」，莉莉娜从调用后面继续。她另一个等六帧的积木也能醒来。红停会结束全部脚本。</p>
<p><b>保存再读。</b> 现版写入断掉的身份，重开显示「${current.lost}」，两份旧引用仍相等。上面两组选项来自实验 JSON 重读的结果，尚未写入作品格式。</p>
</aside>
<footer><span>node experiments/bindings-4/cheese.mjs --check</span><span>GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）</span></footer>
</main></body></html>
`;
}
