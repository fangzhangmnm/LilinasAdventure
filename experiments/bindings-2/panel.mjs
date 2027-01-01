// GPT-6（小版本、变体未知）· Codex · 2027-01-01（美东）
import { writeProject } from "../../src/project.ts";
import { outline, rangeOf } from "../../src/scope.ts";
import { STARTER_ART } from "../../src/starter-art.ts";
import { bench, example } from "./meter.mjs";

const file = writeProject(example());
const $ = selector => document.querySelector(selector);
const art = i => STARTER_ART[i].costumes[0].image;
$("#slime").src = art(3);
$("#download").href = URL.createObjectURL(new Blob([file], { type: "application/json" }));

const steps = [
  ["递出去", 2, "在甲，史莱姆把金币递给莉莉娜", "一次读数和只读口起初都给 10。试着给甲加一枚，看哪几路跟着变。", () => {}],
  ["改名改值", 2, "甲把金币改名为金库，再添 3 枚", "看格号。名字变了，史莱姆交出的读口仍指向原来那一格。", lab => { lab.rename(); lab.add("甲", 3); }],
  ["移到乙", 3, "把这台示波器交给乙的莉莉娜", "本机输入改读乙。试着给甲、乙分别加一枚，看第 2、3 路各跟谁走。", lab => lab.move("乙")],
  ["移除史莱姆", 4, "从甲移除递出金币的史莱姆", "甲的私房钱随它消失。合计缺了右边的数，左边的金库还能读。", lab => lab.remove()],
  ["甲再加钱", 2, "史莱姆已经不在了，甲再添 8 枚", "第 2 路仍在更新。采样由实验台驱动，甲的史莱姆不用在场。", lab => lab.add("甲", 8)],
  ["删金库", 2, "把图带回甲，再从 VM 删掉金库", "从这里起绕过编辑器的导入保护。旧读口断开，甲的读块报警并返回 0。", lab => { lab.move("甲"); lab.drop(); }],
  ["同名新 ID", 2, "甲另建一个也叫金库的变量", "名字仍是金库，ID 换成 new-coins。甲的读块仍在找 coins，旧读口也没有改接。", lab => lab.rebuild()],
  ["复用 ID", 2, "甲换上一份新声明，沿用 coins", "对照第 2、3 路。甲的读块已经读到新格，原读口仍然断着。", lab => lab.reuseId()],
  ["放回原件", 2, "把当初的声明对象原样放回甲", "连原来的数也回来了，但格号又换了。旧读口没有复活。编辑器撤销的规则待定。", lab => lab.restore()],
];
const tracks = [
  ["一次读数", "#ffd271", "#895408"],
  ["甲的读口", "#ff977c", "#a93a21"],
  ["本机导入板", "#6be3bb", "#006b5c"],
  ["金币＋私房钱", "#c3b7ff", "#5a47a5"],
];
let lab, current, selected, row;
steps.forEach(([name], i) => {
  const button = document.createElement("button");
  button.innerHTML = `<b>${i + 1}</b>${name}`;
  button.onclick = () => restart(i);
  $("#steps").append(button);
});
tracks.forEach(([name, color], i) => {
  const button = document.createElement("button");
  button.className = "track";
  button.style.setProperty("--light", color);
  button.innerHTML = `<em>0${i + 1}</em><b>${name}</b><svg viewBox="0 0 220 40" preserveAspectRatio="none" aria-hidden="true"></svg><strong></strong>`;
  button.onclick = () => { selected = i + 1; inspect(); };
  $("#tracks").append(button);
});

function sparkline(channel) {
  const to = lab.trace.count, from = Math.max(0, to - 12);
  const points = lab.trace.values(String(channel), { from, to });
  const [lo, hi] = rangeOf(points), x = i => 4 + i * 212 / 11, y = i => 35 - 30 * (points[i] - lo) / (hi - lo);
  const d = outline(x, y, points.length, false);
  return `<path d="M${x(points.length - 1)} 0v40" stroke="currentColor" opacity=".4"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>` +
    points.map((v, i) => Number.isFinite(v) ? `<circle cx="${x(i)}" cy="${y(i)}" r="3" fill="currentColor"/>` : "").join("");
}
function inspect() {
  Array.from($("#tracks").children).forEach((b, i) => b.setAttribute("aria-pressed", i + 1 === selected));
  const { direct, pocket, local, values } = row;
  const path = (via, end, lost = false) => `<div class="path${lost ? " lost" : ""}"><span>${via}</span><b>${end}</b></div>`;
  const wire = (via, reader, who) => {
    const lost = reader.value === undefined;
    return path(`${via}　→　读口 · 格 ${reader.cell}`,
      `${reader.machine} · ${who} / ${reader.name}　${lost ? "已断开" : "= " + reader.value}　<small>${reader.id}</small>`, lost);
  };
  const coin = via => wire(via, direct, "作品共享");
  let body;
  switch (selected) {
    case 1:
      body = path("第 1 拍 · 甲的史莱姆 → 导入板 → 金币（coins）", `存下数字 ${values[0]}，当时来自格 ${direct.cell}`) +
        "交来的是一个数。此后采样只重复这个数，不再找变量。";
      break;
    case 2:
      body = coin("接线时 · 甲的史莱姆导入板") + (direct.value === undefined ?
        "这格已经消失。哪怕甲的读块重新找到了同名同 ID 的变量，这根线也只认原来那格。" :
        "史莱姆只在递出时帮忙选格。采样时从只读口直达甲的共享变量。");
      break;
    case 3:
      if (local.warning) {
        body = path(`${local.machine} · 莉莉娜 → 导入板 → ${local.id}`, "声明缺失，读块报警并返回 0", true) +
          "读块按 ID 找不到来源。这个 0 是 VM 的回退值，不能据此判断金库里有多少钱。";
        break;
      }
      body = path(`${local.machine} · 莉莉娜 → 导入板 → ${local.id}`,
        `${local.machine} · 作品共享 / ${local.name}　格 ${local.cell} = ${local.value}`) +
        "读块在当前这台街机里按声明 ID 取值。换到另一台，同样的 ID 能找到另一格。";
      break;
    case 4:
      body = coin("加号左边 · 导入板") + wire("加号右边 · 我的变量板", pocket, `史莱姆本尊 (${pocket.owner})`) +
        (row.lost.length ? "合计没有样本。断开的输入留空，不补 0。" : `两格分别取数，再算 ${direct.value} ＋ ${pocket.value} = ${values[3]}。`);
      break;
  }
  $("#route").style.setProperty("--dark", tracks[selected - 1][2]);
  $("#route").innerHTML = `<h2>追来源　0${selected} · ${tracks[selected - 1][0]}</h2><div>${body}</div>`;
}

const boards = [4, 4, 3].map((image, i) => {
  const b = document.createElement("div");
  b.className = "board";
  b.innerHTML = `<img src="${art(image)}" alt=""><div><b></b><small></small></div><button aria-label="${["甲的共享变量", "乙的共享变量", "甲的私房钱"][i]}加一">＋1</button>`;
  b.querySelector("button").onclick = () => {
    if (i === 2) lab.addPocket(); else lab.add(i ? "乙" : "甲", 1);
    sample();
  };
  $(".boards").append(b);
  return (title, subtitle, disabled) => {
    b.querySelector("b").textContent = title;
    b.querySelector("small").textContent = subtitle;
    b.querySelector("button").disabled = disabled;
  };
});

function sample() {
  row = lab.pulse();
  const { frame, home, away, local, values, pocket, source, sender } = row;
  $("#where").textContent = `示波器在${local.machine} · 莉莉娜`;
  $("#clock").textContent = `实验台独立采样　${frame + 1} 拍`;
  Array.from($("#tracks").children).forEach((b, i) => {
    b.querySelector("strong").textContent = Number.isNaN(values[i]) ? "断" : i === 2 && local.warning ? "0 ⚠" : values[i];
    b.querySelector("svg").innerHTML = sparkline(i + 1);
  });
  for (const [i, target, v] of [[0, home, source], [1, away, away]]) {
    const title = v ? `${target.machine} · ${v.name} ${v.value}　格 ${v.cell}` : "甲 · 金库已删除";
    boards[i](title, `莉莉娜的读块　${target.value}${target.warning ? " ⚠ 找不到 coins" : ""}`, !v);
  }
  boards[2](sender === null ? "甲 · 史莱姆已移除" : `甲 · 私房钱 ${pocket.value}　格 ${pocket.cell}`,
    sender === null ? "原来的图已随角色移除" : `史莱姆的合计读块　${sender}`, sender === null);
  inspect();
}
function advance() {
  const [, channel, title, story, act] = steps[++current];
  act(lab);
  selected = channel;
  $("#title").textContent = title;
  $("#story").textContent = story;
  Array.from($("#steps").children).forEach((b, i) => b.setAttribute("aria-current", i === current ? "step" : "false"));
  $("#next").textContent = steps[current + 1] ? "下一步 · " + steps[current + 1][0] + " →" : "再做一次 ↺";
  sample();
}
function restart(to = 0) {
  lab = bench(file);
  current = -1;
  while (current < to) advance();
}
$("#next").onclick = () => current + 1 < steps.length ? advance() : restart();
$("#reset").onclick = () => restart();
$("#pulse").onclick = sample;
restart();
