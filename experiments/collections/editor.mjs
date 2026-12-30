// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
import {pages,operations} from "./recipes.mjs";
import {board,inspect} from "./board.mjs";
import {countBlocks,run,walkBlocks} from "./runner.mjs";
import {cases,fixture,direct,execute} from "./network.mjs";
import {stage} from "./stage.mjs";
import {List,BagSet,Dict} from "./values.mjs";
const $=id=>document.getElementById(id);
const esc=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const menu=entries=>Object.entries(entries).map(([v,t])=>`<option value="${v}">${t}</option>`).join("");
const button=(id,label,primary=false)=>`<button id="${id}"${primary?' class="primary"':""}>${label}</button>`;
const pageButton=id=>`<button data-page="${id}">${pages[id]}</button>`;
const boardUI=board($("workspace")),ws=boardUI.ws;
let state=new Map(),graph,testing=false,wide=false,last,trace=[],strikeTimer,round=0;
const read=k=>state.get(k);
function safe(f){
  try{$("error").hidden=true;return f()}
  catch(error){$("error").textContent=error.message;$("error").hidden=false;console.warn(error);$("error").scrollIntoView({block:"nearest"})}
}
function stats(){
  const roots=Object.values(boardUI.trees);
  const game=countBlocks(roots.filter(n=>!["groups","toys"].includes(n.fields.name)));
  const all=countBlocks(roots);
  $("count").textContent="本页 "+ws.getAllBlocks(false).length+" 块";
  $("stats").textContent=`游戏 ${game.instances} 块 · ${game.types} 种　含试验台 ${all.instances} 块 · ${all.types} 种　已注册 ${Object.keys(operations).length+1} 种`;
}
function view(page){
  boardUI.change(page);$("page").value=page;
  document.querySelectorAll("[data-page]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.page===page)));
  stats();
}
function history(r){
  $("crumbs").innerHTML=r.calls.map(pageButton).join("");
  $("trace").textContent="本次执行过 "+r.visited.size+" 块，点击上面的名字读程序。";
  stats();
}
function matrix(t,orig){
  const cells=t.flat(),before=orig?.flat();
  const panel=i=>`<div class="matrix">${[0,2,1,3].map(j=>`<b class="${before&&before[j+i]!==cells[j+i]?"diff":""}">${esc(cells[j+i])}</b>`).join("")}</div>`;
  return panel(0)+(cells.length>4?panel(4):"");
}
function inventory(){
  const held=read("scene")===1?read("slots"):read("hero"),tensors=[...held];
  const pockets=tensors.map((t,i)=>`<div class="${t?"":"empty"}">${["左","中","右"][i]} · ${t?t.shape.join("×"):"空"}</div>`).join("");
  const sheets=tensors.map((t,i)=>t?`<div class="sheet"><span>第 ${i+1} 块</span>${matrix(t,read("slots").at(i+1))}</div>`:"").join("");
  $("inventory").innerHTML=`<div class="row"><span class="tag">第 ${round} 局　钥匙 ${esc(read("keyNo"))}</span><b>目标 ${esc(read("target"))}</b></div>
    <h2 style="margin-top:8px">莉莉娜肚子里的 MPS</h2><div class="chain">${pockets}</div>
    ${sheets||'<p>击败史莱姆后拼接。每块上方是一条物理腿，横线连接相邻张量。</p>'}
    ${sheets?'<small>中间两面按第三轴切开。金色是交易改过的格。</small>':""}
    <div class="row receipt"><span>待拼接 ${read("drops").size}</span><span>已接 ${esc(read("count"))} / 3</span></div>`;
}
function receipt(){
  if(!read("lent")){
    $("result").innerHTML=read("scene")===1?
      '<h2>剑知道些什么？</h2><p>点草地移动，空格挥击。剑交出命中者，莉莉娜从它身上取张量。</p>'+pageButton("spawn")+" "+pageButton("hit"):
      '<h2>要借出什么？</h2><p>假锤会用你的算法和另一条 MPS 算内积。它答应给中间那块的 [1,1,1] 加 1，也会试着多改几处。</p>'+pageButton("permit");
    return;
  }
  const [,code,first,award,second]=read("returned");
  const line=(label,result,ok)=>`<div class="row"><span>${label}</span><b style="color:${ok?"#006658":"#ae4221"}">${result}</b></div>`;
  const trial=(label,flag,legal=false)=>line(label,flag?"写入":"拒绝",!!flag===legal);
  const passed=(label,flag)=>line(label,flag?"通过":"失败",flag);
  const ops=walkBlocks(read("paper")).filter(n=>n.type==="lab_calc"&&["*","+"].includes(n.fields.math));
  const proof=read("checked")?`<div class="receipt"><h2>${read("won")?"✦ 通过真锤验算":"真锤没有放行"}</h2>
    ${passed("两次内积",read("valueOK"))}${passed("所有张量逐格核对",read("dataOK"))}${passed("算法原稿",read("codeOK"))}</div>`:"";
  $("result").innerHTML=`<div class="row"><h2>交易回执</h2><span class="tag">${read("protect")?"只读算法 · 限改一格":"共享原稿 · 放开改数"}</span></div>
    <div class="answer">${esc(read("before"))} → ${read("checked")?esc(read("after")):"?"}</div>
    ${proof}<div class="receipt">${trial("把乘法换成加法",code)}${trial("左块 [1,2]",first)}${trial("中块 [1,1,1] 奖励",award,true)}${trial("右块 [1,2]",second)}</div>
    <p>原稿里的运算　<b>${ops.map(n=>n.fields.math==="*"?"×":"＋").join("　")}</b>　<button id="examine">看本局原稿</button></p>
    <details><summary>展开假锤执行的 ${Math.max(0,trace.length-1)} 步缩并</summary>
    ${trace.slice(1).map((v,i)=>{const step=trace[0].at(i+1);return '<div class="op">'+(i+1)+'. 合第 '+esc(step.left)+'、'+esc(step.right)+' 项 → '+esc(print(v))+'</div>'}).join("")}
    </details>`;
}
let loanView;
function examine(){
  loanView?.dispose();
  const root=read($("edition").value).find(t=>t.fields.name===$("loanPage").value);
  loanView=inspect($("inspection"),root);
}
$("result").addEventListener("click",e=>{
  if(e.target.id!=="examine")return;
  $("loanPage").innerHTML=menu(Object.fromEntries(read("paper").map(t=>[t.fields.name,pages[t.fields.name]])));
  if(read("paper").some(t=>t.fields.name==="volume"))$("loanPage").value="volume";
  $("edition").value="paper";
  $("inspector").showModal();safe(examine);
});
$("edition").onchange=$("loanPage").onchange=()=>safe(examine);
$("dismiss").onclick=()=>$("inspector").close();
$("inspector").onclose=()=>{loanView?.dispose();loanView=undefined};
function render(strike){
  clearTimeout(strikeTimer);
  const first=read("scene")===1;
  $("stage").innerHTML=stage(state,strike);
  if(strike)strikeTimer=setTimeout(()=>{$("stage").innerHTML=stage(state)},175);
  $("note").textContent=read("note");
  $("controls").innerHTML=button("left","←")+button("right","→")+(first?
    button("battle","挥击",true)+button("pack","拼接")+button("door","进门"):
    button("shared","共享原稿")+button("protected","只读 · 限改一格",true)+button("verify","真锤验算")+button("retry","原题重试"));
  inventory();receipt();
}
function act(page,args={}){
  boardUI.record();
  const next=page==="init"?new Map():state;
  const r=run(Object.values(boardUI.trees),{},page,{args,state:next});
  state=next;
  if(page==="init"){round++;trace=[]}
  if(page==="trade"&&r.steps)trace=r.shown;
  if(page!=="move"&&$("follow").checked)view(page);
  if(page!=="move"||!last){last=r;history(r)}
  render(page==="battle");
}
const restart=()=>act("init",{previous:read("keyNo")??0});
function input(id){
  if(id==="left"||id==="right")act("move",{dx:id==="left"?-48:48});
  else if(id==="protected"||id==="shared")act("trade",{choice:+(id==="protected")});
  else if(["pack","battle","door","verify","retry"].includes(id))act(id);
}
function print(v){
  if(v instanceof List)return "["+[...v].map(print).join(", ")+"]";
  if(v instanceof BagSet)return "{"+[...v].map(print).join(", ")+"}";
  if(v instanceof Dict)return "字典 · "+v.size;
  if(v?.shape)return v.shape.join("×")+"　["+v.flat().join(" ")+"]";
  if(typeof v==="object")return v?.owner&&graph?graph.label(v):"匿名引用";
  return String(v);
}
function fixtureView(){
  graph=fixture($("case").value);
  const items=[...graph.input];
  $("network").innerHTML='<p>'+items.map(x=>graph.label(x)+" ("+[...graph.axes.get(x)].map(graph.axis).join(" ")+")").join(" · ")+" → "+([...graph.output].map(graph.axis).join(" ")||"标量")+'</p>';
  $("values").innerHTML=items.map((x,i)=>`<label class="entry">${graph.label(x)}<input type="text" data-n="${i}" value="${graph.read(x).flat().join(" ")}"></label>`).join("");
}
function tryBlocks(){
  boardUI.record();
  for(const el of $("values").querySelectorAll("input")){
    const values=el.value.trim().split(/[ ,，]+/).map(Number);
    if(values.some(x=>!Number.isFinite(x)))throw Error("样例里只接受实数。");
    graph.write(graph.input.at(+el.dataset.n+1),values);
  }
  const page=["groups","toys"].includes(boardUI.current)?boardUI.current:"run";
  const r=run(Object.values(boardUI.trees),graph,page);
  history(r);
  if(page==="run"){
    const result=execute(graph,r),same=print(result.value)===print(direct(graph));
    $("result").innerHTML='<h2>缩并结果</h2><div class="answer">'+esc(print(result.value))+'</div><p>'+(same?"和直接求和一致":"和直接求和不同")+"</p>"+
      result.trace.map((x,i)=>`<div class="op">${i+1}. ${x.a} 和 ${x.b}<br>保留 ${x.keep.join(" ")||"无"}　评分 ${esc(x.score)}<br>${esc(print(x.value))}</div>`).join("");
  }else $("result").innerHTML="<h2>"+pages[page]+"</h2>"+[...r.shown,r.steps].map(v=>'<div class="op">'+esc(print(v))+'</div>').join("");
}
function layout(){
  $("play").hidden=testing||wide;$("inventory").hidden=testing;$("input").hidden=!testing;
  $("expand").hidden=testing;$("expand").textContent=wide?"回到舞台":"放大代码区";
  $("mode").textContent=testing?"回到游戏":"试验台";$("run").textContent=testing?"▶ 运行积木":"再玩一局";
}
$("case").innerHTML=menu(cases);
$("page").innerHTML=menu(pages);
$("page").onchange=e=>safe(()=>view(e.target.value));
$("case").onchange=()=>safe(()=>{fixtureView();tryBlocks()});
$("values").oninput=e=>{
  const node=graph.input.at(+e.target.dataset.n+1);
  for(const el of $("values").querySelectorAll("input")){
    const item=graph.input.at(+el.dataset.n+1);
    if(node.owner===item.owner&&node.slot===item.slot)el.value=e.target.value;
  }
};
document.addEventListener("click",e=>{
  const page=e.target.closest("[data-page]")?.dataset.page;
  if(page)safe(()=>view(page));
});
$("mode").onclick=()=>safe(()=>{
  testing=!testing;wide=false;layout();
  if(testing){view("run");fixtureView();tryBlocks()}
  else{view("battle");render();if(last)history(last)}
});
$("run").onclick=()=>safe(()=>{if(testing)tryBlocks();else{wide=false;layout();restart()}});
$("expand").onclick=()=>{wide=!wide;layout()};
$("controls").onclick=e=>safe(()=>input(e.target.id));
$("stage").onclick=e=>safe(()=>{
  const rect=$("stage").getBoundingClientRect();
  act("move",{dx:Math.round((e.clientX-rect.left)*960/rect.width)-read("player")});
});
document.addEventListener("keydown",e=>{
  if(testing||wide||$("inspector").open||e.target.closest("input,select,textarea,button,[contenteditable]")||ws.getSelected?.())return;
  const id={ArrowLeft:"left",ArrowRight:"right"," ":"battle"}[e.key];
  if(id){e.preventDefault();safe(()=>input(id))}
});
$("fit").onclick=()=>ws.zoomToFit();
$("plus").onclick=()=>ws.zoomCenter(1);
$("minus").onclick=()=>ws.zoomCenter(-1);
$("undo").onclick=()=>ws.undo(false);
$("restore").onclick=()=>safe(()=>{boardUI.restore();stats()});
$("save").onclick=()=>safe(()=>{
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([JSON.stringify(boardUI.export())],{type:"application/json"}));
  link.download="lilina-lab.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
});
$("open").onclick=()=>$("file").click();
$("file").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value="";
  const text=await file.text();
  safe(()=>{boardUI.open(JSON.parse(text));testing=false;wide=false;layout();$("page").value="init";restart()});
};
ws.addChangeListener(e=>{if(!e.isUiEvent)$("count").textContent="本页 "+ws.getAllBlocks(false).length+" 块"});
// Allows local checks to drag and edit real blocks. No setter for game state.
window.labWorkspace=ws;
view("init");layout();safe(restart);
