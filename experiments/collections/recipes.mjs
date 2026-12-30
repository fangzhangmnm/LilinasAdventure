// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// These constructors produce ordinary nested Lilina block states. No evaluation here.
export const names = {
  choice:"这次选的借法",contact:"碰撞对象和位置",
  previous:"上一把钥匙",keyNo:"本局钥匙",master:"真锤子",hammer:"假锤子",message:"来信",scorecard:"验算单",parcel:"包裹",round:"局数",
  contacts:"碰撞对象与位置",hp:"剩余生命",
  sword:"剑",tip:"剑尖",goldX:"假锤位置",blueX:"真锤位置",gate:"石门位置",
  scene:"场景", player:"莉莉娜的位置", dx:"步长", slots:"拼好的位置", targets:"敌人", drops:"掉落",
  health:"生命", belly:"肚子", pos:"位置", id:"这只", count:"已连接", idx:"选中位置", leftSite:"端点",
  note:"台词", hero:"携带的 MPS", original:"借出前的 MPS", won:"通关", lent:"已借出", checked:"已验算",
  paper:"原稿", seal:"留底", protect:"限定权限", spent:"已用过", ticket:"请求口", packet:"交给金锤的积木",
  site:"第几块", sub:"下标", allowed:"允许坐标", returned:"回执", before:"交易数值", after:"验算结果",
  patch:"越权改数", hacked:"改掉乘法", award:"奖励", second:"再次改数", opcode:"当前积木", accepted:"接受",
  source:"借来的算法", valueOK:"分数达标", dataOK:"数值合规", codeOK:"原稿完好",expected:"允许的结果",
  x:"α", y:"β", z:"γ", l1:"左链一", l2:"左链二", r1:"右链一", r2:"右链二",
  reference:"对照 MPS", data:"各项数值", pins:"各项轴序", tensor:"数表", dims:"尺寸", direct:"直接验算",
  abc:"三项", result:"结果", state:"操作", target:"目标分",copy:"测试副本",
  live:"当前各项", input:"输入各项", axes:"每项的腿", lengths:"各指标长度", output:"最终输出",
  plan:"步骤", i:"第 i 项", j:"第 j 项", k:"第 k 项", u:"左项", v:"右项", t:"这项",
  a:"左边的腿", b:"右边的腿", kept:"保留指标", needed:"外面要用", both:"相连",
  best:"最优候选", score:"评分", winner:"已有相连", first:"首个候选", next:"新结果",
  span:"指标组", total:"元素数", leg:"这一腿", pair:"候选", step:"这步",
  sets:"各组的指标", groups:"已分的组", group:"这一组", key:"指标集合", seen:"已找到",where:"找到的位置",
  scratch:"临时值", book:"字典", seq:"列表", grid:"数组", other:"另一个值",
};
export const pages = {
  init:"开局",spawn:"草地 · 刷怪",issue:"真锤 · 出题与验算",slime:"史莱姆 · 收信",gold:"假锤 · 收信",contrast:"对照链",move:"走路",battle:"莉莉娜 · 挥击",hit:"剑 · 交出命中者",pack:"拼接 MPS",door:"过门",trade:"借给金锤",guest:"金锤的动作",permit:"改数的约定",verify:"真锤验关",retry:"重试交易",
  mps:"两条 MPS",fold:"按顺序缩并",run:"选缩并顺序", evaluate:"试合两项", volume:"求元素数", groups:"按指标分组",toys:"容器试验"};
// Call blocks are generated from signatures. All the bodies are editable.
export const signatures={
  spawn:[],contrast:["keyNo"],guest:["source","hero","ticket","reference"],
  mps:["hero","reference","direct"],fold:["plan","data","pins","output"],
  run:["input","axes","lengths","output"],evaluate:["i","j","live","axes","output","lengths"],volume:["span","lengths"]
};
export const operations = {
  actor:["生成角色 · %1","role","loan"],ask:["点名 %1 递交 %2","a b","loan"],
  random:["随机整数 %1 到 %2","a b","data"],
  numbers:["数字列 %1","literal","list"],text:["文字 %1","literal","data"],abs:["绝对值 %1","a","data"],
  equal:["%1 和 %2 内容相同","a b","data"],join:["拼接 %1 与 %2","a b","list"],
  contract:["缩并 值 %1 轴 %2 输出 %3","a b c","array"],
  copyCode:["取一份积木 · %1","method","loan"],seal:["只读副本 %1","a","loan"],
  mirror:["遍历积木 %1","a","loan"],opIs:["%1 的运算是 %2","a arithmetic","loan"],
  alter:["尝试把 %1 的运算换成 %2","a arithmetic","loan"],
  port:["借出请求口 %1","receiver","loan"],send:["请求 %1 参数 %2 和 %3","a b c","loan"],
  invoke:["调用 %1 传入 %2","a b","loan"],
  set:["把 %1 设为 %2","var a","flow"], each:["逐个取 %1 来自 %2 %3","var a body","flow"],
  repeat:["重复 %1 次 %2","a body","flow"], when:["如果 %1 %2","a body","flow"],
  ret:["交出 %1","a","flow"], show:["查看 %1","a","flow"], read:["%1","var","data"],
  number:["%1","num","data"], calc:["%1 %2 %3","a math b","data"],
  list:["空列表","","list"], setOf:["转为集合 %1","a","sets"], size:["个数 %1","a","list"],
  append:["%1 末尾加 %2","a b","list"], remove:["%1 去掉第 %2 项","a b","list"],
  at:["%1 第 %2 项","a b","list"], replace:["%1 第 %2 项换成 %3","a b c","list"],
  indices:["从 1 到 %1","a","list"], combine:["%1 %2 %3","a op b","sets"],
  has:["%1 有 %2 吗","a b","sets"], dictionary:["空字典","","dict"],
  equalSet:["%1 和 %2 同一集合","a b","sets"],
  put:["%1 里 %2 对应 %3","a b c","dict"], get:["查 %1 的 %2","a b","dict"], drop:["%1 去掉键 %2","a b","dict"],
  newRef:["新身份","","dict"], proposal:["组合 左 %1 右 %2 保留 %3 分数 %4","a b c d","call"],
  part:["%1 的 %2","a part","call"], array:["数表 形状 %1 数值 %2","a b","array"],
  reshape:["%1 换形状 %2","a b","array"], permute:["%1 换轴序 %2","a b","array"],
  broad:["逐项 %1 %2 %3","a arithmetic b","array"], access:["取 %1 下标 %2","a b","array"],
  edit:["%1 下标 %2 换成 %3","a b c","array"], vector:["列表 %1 和 %2","a b","list"],
  window:["窗口 %1 从 %2 大小 %3","a b c","array"], shape:["形状 %1","a","array"], elements:["依次取出 %1","a","array"],
};
for(const [page,args] of Object.entries(signatures)){
  operations[page]=[pages[page]+args.map((v,i)=>" "+names[v]+" %"+(i+1)).join(""),args.map((_,i)=>"v"+i).join(" "),"call"];
}
export const receivers={permit:["site","sub"]};
export const fields={role:{hit:pages.hit,slime:pages.slime,gold:pages.gold,issue:pages.issue},method:Object.fromEntries(Object.keys(signatures).map(k=>[k,pages[k]])),receiver:{permit:"改数的约定"},var:names,math:{"+":"＋","-":"−","*":"×","=":"＝","<":"＜",">":"＞",and:"且",or:"或"},
  arithmetic:{"+":"＋","-":"−","*":"×"},op:{union:"并",intersect:"交",difference:"差"},
  part:{left:"左项",right:"右项",legs:"保留指标",score:"评分"}};
const make=(name,...args)=>{
  const b={type:"lab_"+name};
  const keys=operations[name][1].split(" ").filter(Boolean);
  if(keys.length!==args.length)throw Error(name);
  keys.forEach((k,i)=>{
    let x=args[i];
    if(k==="body")(b.inputs??={})[k]={block:stack(x)};
    else if(fields[k]||k==="num"||k==="literal")(b.fields??={})[k]=x;
    else (b.inputs??={})[k]={block:typeof x==="string"?make("read",x):typeof x==="number"?make("number",x):x};
  });
  return b;
};
function stack(lines){
  let rest;
  for(const b of lines.slice().reverse())rest=rest?{...b,next:{block:rest}}:b;
  return rest;
}
export const f=Object.fromEntries(Object.keys(operations).map(k=>[k,(...args)=>make(k,...args)]));
const {set,each,when,ret,show,get,at,calc,size,part,combine,setOf,append,volume,vector}=f;
const minus=(x,y)=>calc(x,"-",y);
const use=(s,k)=>part(s,k);
const axesAt=k=>get("axes",at("live",k));
const both=x=>calc(x,">",0);
const winner=p=>use("best",p);
function chooseBetter(){
  return calc("first","or",calc(
    calc("both","and",calc("winner","=",0)),"or",
    calc(calc("both","=","winner"),"and",calc(use("pair","score"),"<",winner("score")))));
}
function run(){
  return [
    set("live","input"),set("plan",f.list()),
    f.repeat(minus(size("live"),1),[
      set("first",1),set("winner",0),
      each("i",f.indices(size("live")),[
        each("j",f.indices(size("live")),[
          when(calc("i","<","j"),[
            set("pair",f.evaluate("i","j","live","axes","output","lengths")),
            set("both",both(size(combine(setOf(axesAt("i")),"intersect",setOf(axesAt("j")))))),
            when(chooseBetter(),[set("best","pair"),set("first",0),set("winner","both")])
          ])
        ])
      ]),
      set("plan",append("plan","best")),
      set("next",f.newRef()),
      set("axes",f.put("axes","next",winner("legs"))),
      set("live",append(f.remove(f.remove("live",winner("right")),winner("left")),"next"))
    ]),ret("plan")
  ];
}
function evaluate(){
  const notChosen=calc(calc("k","=","i"),"or",calc("k","=","j"));
  return [
    set("a",setOf(axesAt("i"))),set("b",setOf(axesAt("j"))),
    set("needed",setOf("output")),
    each("k",f.indices(size("live")),[
      when(calc(notChosen,"=",0),[set("needed",combine("needed","union",setOf(axesAt("k"))))])
    ]),
    set("kept",combine(combine("a","union","b"),"intersect","needed")),
    set("score",minus(minus(volume("kept","lengths"),volume("a","lengths")),volume("b","lengths"))),
    ret(f.proposal("i","j","kept","score"))
  ];
}
function product(){
  return [set("total",1),each("leg","span",[set("total",calc("total","*",get("lengths","leg")))]),ret("total")];
}
function groups(){
  const empty=()=>f.list();
  return [set("sets",empty()),set("groups",empty()),
    each("t","input",[
      set("key",setOf(get("axes","t"))),set("where",0),
      each("i",f.indices(size("sets")),[
        when(f.equalSet(at("sets","i"),"key"),[set("where","i")])
      ]),
      when(calc("where","=",0),[
        set("sets",append("sets","key")),set("groups",append("groups",empty())),
        set("where",size("sets"))
      ]),
      set("group",append(at("groups","where"),"t")),
      set("groups",f.replace("groups","where","group"))
    ]),ret("groups")];
}
function toys(){
  return [
    set("seq",vector(1,2)),set("other",append("seq",2)),
    show("seq"),show("other"),show(setOf("other")),
    set("book",f.put(f.dictionary(),at("input",1),"other")),show(get("book",at("input",1))),
    each("pair","book",[show(at("pair",1)),show(at("pair",2))]),
    set("grid",f.array(vector(2,2),append(append("seq",3),4))),show("grid"),
    show(f.elements(f.reshape("grid",append(f.list(),4)))),
    show(f.broad("grid","+",f.array(append(f.list(),2),vector(10,20)))),
    show(f.permute("grid",vector(2,1))),show(f.edit("grid",vector(1,2),99)),show(f.window("grid",vector(1,2),vector(2,1))),ret("grid")
  ];
}
export function samples(extra={}){
  return Object.fromEntries(Object.entries({...extra,run,evaluate,volume:product,groups,toys}).map(([name,build])=>[name,
    {type:"lab_root",x:22,y:17,fields:{name},next:{block:stack(build())}}]));
}
