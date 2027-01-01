// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
// bindings-1 · 两台 VM 各开同一份作品。三路并排、跨机递口和编辑断线是图示试案。
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { importsOf, parseProject, writeProject } from '../../src/project.ts';
import { newProject } from '../../src/starter.ts';
import { STARTER_ART } from '../../src/starter-art.ts';
import { Vm } from '../../src/vm.ts';

const by = 'GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）';
const project = newProject(), [lilina] = project.sprites;
const coins = { id: 'coins', name: '金币', value: 10, spriteId: null, shown: true };
project.variables.push(coins);
lilina.scripts.blocks = [
  { type: 'data_importboard', id: 'board', extraState: { cells: [coins.id] } },
  { type: 'signal_scope', id: 'scope', extraState: { plot: 'plot', number: 1 },
    inputs: { CH_1: { block: { type: 'data_get', id: 'get', fields: { VAR: { id: coins.id } } } } } },
];
const file = writeProject(project);
function openMachine() {
  const p = parseProject(file);
  const [id] = importsOf(p.sprites[0].scripts.blocks);
  assert.equal(id, coins.id);
  const vm = new Vm(p, new Map()), who = vm.sprite(lilina.id);
  return {
    balance: () => vm.valueOf(vm.variables.get(id)),
    socket: () => vm.readSocket(who, 'scope', 'CH_1'),
    capture: () => vm.captureCell(who, id),
    set: n => vm.setValueIn(who, vm.variables.get(id), n),
  };
}

// 读数只取一次。两路活线分别读固定的口和所选机器的示波器输入。
const a = openMachine(), once = a.socket(), port = a.capture();
const sample = machine => [once, port.read(), machine.socket()];
const before = sample(a);
assert.deepEqual(before, [10, 10, 10]);
assert.equal(port, a.capture());
const b = openMachine();
assert.notEqual(port, b.capture());
a.set(21);
b.set(99);
const balances = [a.balance(), b.balance()];
const after = sample(b);
assert.deepEqual(balances, [21, 99]);
assert.equal(a.socket(), port.read());
assert.deepEqual(after, [10, 21, 99]);
a.set(30);
b.set(30);
const equal = sample(b);
a.set(31);
const changed = sample(b);
assert.deepEqual(equal, [10, 30, 30]);
assert.deepEqual(changed, [10, 31, 30]);

const W = 1600, H = 1080;
const ink = '#162d41', dim = '#496073', rule = '#cad8e0', paper = '#f4f7f8', white = '#fff';
const amber = '#86500a', coral = '#b43e2b', teal = '#00695d';
const channels = [
  { name: '一次读数', color: amber, tint: '#fff1cf', light: '#ffcf69' },
  { name: '指定的格', color: coral, tint: '#ffe9e2', light: '#ff9987' },
  { name: '本机金币', color: teal, tint: '#dcf5ec', light: '#66e3c2' },
];
const out = [];
const put = s => out.push(s);
function rect(x, y, w, h, fill, r = 0, stroke = 'none', sw = 1.5) {
  put(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`);
}
function label(x, y, value, size, fill = ink, bold = 500, align = 'start') {
  put(`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${bold}" text-anchor="${align}">${value}</text>`);
}
function center(x, y, value, size, fill, bold) {
  label(x, y, value, size, fill, bold, 'middle');
}
function path(d, stroke, sw = 2, fill = 'none', attrs = '') {
  put(`<path d="${d}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"${attrs}/>`);
}
function dot(x, y, r, fill) {
  put(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`);
}
function arrow(x, y, end, color, dashed = false) {
  path(`M${x} ${y}H${end-5}`, color, 3, 'none', dashed ? ' stroke-dasharray="6 7"' : '');
  path(`M${end-10} ${y-6}l10 6-10 6z`, color, 1, color);
}
function art(i, x, y, size) {
  put(`<image x="${x}" y="${y}" width="${size}" height="${size}" style="image-rendering:pixelated" xlink:href="${STARTER_ART[i].costumes[0].image}"/>`);
}
// 静态图直接印答案。离线页用同一组标记遮住两题的读数。
function answer(quiz, x, y, value, size, color) {
  put(`<g class="answer-${quiz}">`);
  center(x, y, value, size, color, 800);
  put('</g>');
  put(`<g class="question-${quiz}" display="none">`);
  center(x, y, '？', size, color, 800);
  put('</g>');
}

put(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" lang="zh-CN" font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif" aria-labelledby="title desc" role="img">
<title id="title">两台街机的金币 · 目标试案</title>
<desc id="desc">先在甲取一次数，记住甲的金币格，再从本机的导入板读金币。换到乙，沿三条线分别找出下一次读数。下方对照实例化、递仪器和搬源码。</desc>
<!-- ${by} · 由 15-两台街机的金币.gen.mjs 生成 -->`);
rect(0, 0, W, H, paper);
art(0, 36, 26, 74);
label(126, 62, '乙的示波器，读的是谁的金币？', 40, ink, 800);
label(128, 103, '一块积木放在哪里，和它引用谁，是两件独立的事情。', 22, dim);
label(1564, 52, '莉莉娜的语言手册　／　15', 20, dim, 650, 'end');
rect(1432, 70, 132, 38, '#ffdf94', 6);
center(1498, 97, '目标试案', 21, ink, 750);

// 甲的两个口从同一格分出。乙这边把来源拆成两格，保留通道的次序。
function cabinet(x, y, owner, n, h) {
  const top = y - h/2;
  rect(x, top, 148, h, ink, 11);
  rect(x+6, top+6, 136, h-12, '#28465a', 7);
  if (h > 90) {
    center(x+74, top+33, owner+'的金币格', 20, white, 700);
    rect(x+15, top+45, 118, 55, '#0c2130', 6);
    art(4, x+24, top+55, 36);
    center(x+94, top+86, n, 36, '#ffdf85', 800);
    path(`M${x+30} ${top+114}v9`, white, 4);
    dot(x+30, top+112, 6, '#ff9987');
    dot(x+99, top+116, 5, '#ffdf85');
    dot(x+116, top+116, 5, '#66e3c2');
  } else {
    center(x+31, y+8, owner, 23, white, 750);
    rect(x+54, y-22, 84, 44, '#0c2130', 5);
    art(4, x+57, y-12, 24);
    center(x+107, y+10, n, 29, '#ffdf85', 800);
  }
}
function diagram(x, second) {
  const readings = second ? after : before;
  const owner = second ? '乙' : '甲';
  rect(x, 134, 752, 404, white, 16, rule);
  dot(x+46, 175, 21, ink);
  center(x+46, 183, second ? '2' : '1', 24, white, 750);
  label(x+83, 185, second ? '照甲再摆一台乙' : '在甲接好三路', 28, ink, 750);
  if (second) {
    put('<g class="print-note">');
    label(x+724, 182, '先猜三路各读几枚', 20, dim, 650, 'end');
    put('</g>');
  }
  label(x+26, 225, second
    ? '把甲的读数和只读口交给乙，第三路按本机找。甲改成 21，乙设成 99。'
    : '游戏里声明了共享变量「金币」。甲有 10 枚时，两根活线接到同一格。', 20, dim);
  const screen = x+440;
  rect(screen, 246, 286, 268, ink, 14);
  rect(screen+8, 254, 270, 252, '#0e2334', 9);
  label(screen+23, 284, owner+'的示波器', 21, white, 650);
  path(`M${screen+186} 276h19l6-10 8 20 6-10h33`, '#91c2d1', 2.5);
  const routes = ['只存这个数', '甲的只读口', owner+'的导入板'];
  const ys = [326, 396, 466];
  const left = x+26, edge = left+148, fork = x+196;
  // 纸条与活线分开，虚线只传一份数。
  rect(left, 300, 148, 52, '#fff2d2', 5, '#deb360');
  for (const xx of [left, edge]) dot(xx, 326, 6, white);
  center(left+74, 334, '甲当时的 '+once, 20, amber, 700);
  path(`M${left+15} 308v36`, '#deb360', 1.6, 'none', ' stroke-dasharray="3 4"');
  if (second) {
    cabinet(left, ys[1], '甲', balances[0], 64);
    cabinet(left, ys[2], '乙', balances[1], 64);
  } else {
    cabinet(left, 431, '甲', once, 134);
    path(`M${edge} 431H${fork}M${fork} 396V466`, ink, 3.5);
    dot(fork, 431, 5.5, ink);
  }
  for (const [i, ch] of channels.entries()) {
    const y = ys[i];
    const start = second || !i ? edge : fork;
    path(`M${start} ${y}H${x+225}`, ch.color, 3, 'none', i ? '' : ' stroke-dasharray="5 7"');
    rect(x+225, y-23, 162, 46, ch.tint, i ? 8 : 23);
    center(x+306, y+8, routes[i], 21, ch.color, 700);
    arrow(x+387, y, screen-4, ch.color, !i);
    if (i) path(`M${screen+22} ${y-35}h242`, '#324555', 1.5);
    dot(screen+28, y, 5, ch.light);
    label(screen+48, y+8, ch.name, 22, white, 550);
    if (second) answer('main', screen+222, y+13, readings[i], 36, ch.light);
    else center(screen+222, y+13, readings[i], 36, ch.light, 800);
  }
}
diagram(36, false);
diagram(812, true);

label(38, 590, '放到乙的，究竟是什么？', 29, ink, 750);
label(1562, 588, '导入可以在实例化时接好。只有显式问「当前祖先」才沿父链找。', 20, dim, 500, 'end');
function operation(x, title, desc, note, i) {
  rect(x, 614, 496, 198, white, 12, rule);
  label(x+22, 653, title, 24, ink, 750);
  label(x+22, 688, desc, 19.5, dim);
  label(x+22, 788, note, 19.5, dim);
  const y = 733;
  if (i) {
    const { color, tint } = channels[i];
    const route = i === 2 ? ['本机金币', '乙的导入板', '乙格'] : ['仪器在乙', '原只读口', '甲格'];
    for (const [j, left, w] of [[0,22,105],[1,159,123],[2,314,65]]) {
      rect(x+left, y-22, w, 44, tint, 6);
      center(x+left+w/2, y+7, route[j], 20, color, 700);
      arrow(x+left+w+5, y, x+left+w+27, color);
    }
    answer('main', x+444, y+10, after[i], 29, color);
  } else {
    rect(x+22, y-23, 158, 46, '#e6eef4', 8);
    center(x+101, y+8, '金币 ＋ 1', 21, ink, 700);
    arrow(x+193, y, x+285, dim);
    rect(x+298, y-23, 176, 46, '#e6eef4', 8);
    rect(x+309, y-16, 82, 32, white, 5, dim);
    center(x+350, y+6, '空槽', 17, dim);
    center(x+432, y+8, '＋ 1', 21, ink, 700);
  }
}
operation(36, '用同一份定义新建乙', '甲、乙共用一项声明，各有一格金币。', '在乙找「本机金币」，每次采样就读乙那一格。', 2);
operation(552, '只把接好线的示波器递给乙', '递出时，读口已经选定了甲的金币格。', '即使仪器在乙，采样时也读甲此刻的金币数。', 1);
operation(1068, '在编辑器搬一段源码', '搬到用不了原声明的地方，只断金币这根线。', '同名也不自动接。加法和其余有效线都保留。', 0);

// 反例让两格相等，再只动其中一格。第二道题独立揭晓。
rect(36, 834, 1528, 116, ink, 12);
label(62, 879, '再猜一次　哪一路会跟着变？', 25, white, 700);
label(62, 919, '甲、乙各有 30 枚。现在只给甲添 1 枚。', 20, '#d9e6ed');
path('M532 853v78', '#52687a', 1.5);
for (const [i, ch] of channels.entries()) {
  const x = 680 + 246*i;
  center(x, 874, ch.name, 20, white, 550);
  center(x-57, 921, equal[i], 28, ch.light, 750);
  arrow(x-18, 911, x+17, '#98adbc');
  answer('equal', x+56, 921, changed[i], 28, ch.light);
}
path('M1307 853v78', '#52687a', 1.5);
put('<g class="print-note">');
center(1436, 886, '同一个数，', 21, white, 600);
center(1436, 918, '可以来自两格。', 21, white, 600);
put('</g>');
label(39, 994, '现在能搭', 20, teal, 750);
label(145, 994, '在一份作品里导入共享变量，把读数积木接到示波器。', 20);
label(39, 1031, '目标试案', 20, coral, 750);
label(145, 1031, '同一游戏摆两份，跨机递只读口。编辑断线是设计规则，尚未全面实现。', 20);
label(1563, 994, '虚线传一次数　／　实线每次采样再读', 19, dim, 550, 'end');
label(1563, 1031, by, 17, dim, 500, 'end');
put('</svg>');
const svg = out.join('\n') + '\n';

const html = `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>两台街机的金币 · 莉莉娜的语言手册</title>
<!-- ${by} · 由 15-两台街机的金币.gen.mjs 生成 -->
<style>
body{margin:0;background:#e0e8ed;font-family:"Noto Sans CJK SC","Microsoft YaHei",sans-serif}
main{position:relative;margin:auto;width:min(100%,1600px,max(1160px,148.14vh));min-width:1000px;container-type:inline-size}
svg{display:block;width:100%;height:auto}
button{display:none;position:absolute;width:13%;min-height:3.25cqw;align-items:center;justify-content:center;
  border:0;border-radius:.6cqw;background:${ink};color:white;cursor:pointer;
  font-family:inherit;font-size:1.4cqw;font-weight:700;line-height:1.3}
#main{right:4%;top:13.5%;min-height:2.95cqw}
#equal{right:3.8%;top:80.2%;background:#ffdf94;color:${ink}}
button:focus-visible{outline:3px solid #329bdd;outline-offset:3px}
button:hover{filter:brightness(1.13)}
button:active{transform:translateY(1px)}
output{position:absolute;clip-path:inset(100%);height:1px;width:1px;overflow:hidden}
@media screen{
  .active button{display:flex}
  .active .print-note,.hide-main .answer-main,.hide-equal .answer-equal{display:none}
  .hide-main .question-main,.hide-equal .question-equal{display:inline}
}
@page{size:A4 landscape;margin:6mm}
@media print{main{min-width:0;width:100%}body{background:white;print-color-adjust:exact}}
</style>
<main>
${svg}
<button id="main" aria-expanded="false">揭开三路读数</button>
<button id="equal" aria-expanded="false">看谁变了</button>
<output aria-live="polite"></output>
</main>
<script>
const sheet = document.querySelector('main');
const answers = {main:'${after.join('、')}', equal:'${changed.join('、')}'};
for (const button of document.querySelectorAll('button')) {
  const label = button.textContent, flag = 'hide-' + button.id;
  sheet.classList.add(flag);
  button.onclick = () => {
    const hidden = sheet.classList.toggle(flag);
    button.setAttribute('aria-expanded', String(!hidden));
    button.textContent = hidden ? label : (button.id === 'main' ? '盖住三路读数' : '盖住第二题');
    document.querySelector('output').textContent = hidden ? '已盖住' :
      '一次读数、指定的格、本机金币依次为 ' + answers[button.id];
  };
}
sheet.classList.add('active');
</script>
</html>
`;
for (const [ext, body] of Object.entries({svg, html})) {
  const url = new URL(`./15-两台街机的金币.${ext}`, import.meta.url);
  if (process.argv.includes('--check')) assert.ok(readFileSync(url, 'utf8') === body, '需重画 ' + url.pathname);
  else writeFileSync(url, body);
}
console.log('两台街机的金币 · 甲、乙、同值、只改甲', before, after, equal, changed);
