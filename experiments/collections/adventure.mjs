// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// This file only lays out editable blocks. No runtime game state or callbacks.
import {f,samples} from "./recipes.mjs";
const {set,each,when,ret,show,get,at,calc,size,append,vector,replace,ask,edit,access}=f;
const nums=(...xs)=>f.numbers(xs.join(" "));
const items=(a,b,...rest)=>rest.reduce((v,x)=>append(v,x),vector(a,b));
const eq=(a,b)=>calc(a,"=",b),lt=(a,b)=>calc(a,"<",b),gt=(a,b)=>calc(a,">",b);
const and=(a,b)=>calc(a,"and",b),add=(a,b)=>calc(a,"+",b),mul=(x,y)=>calc(x,"*",y);
const minus=(a,b)=>calc(a,"-",b),distance=x=>f.abs(minus("player",x));
const say=s=>set("note",f.text(s));
const stop=(test,s)=>when(test,[say(s),ret(0)]);
const end=k=>edit(f.array(nums(2,2),nums(1,0,0,1)),nums(2,2),k);
const core=(a,b)=>edit(edit(f.array(nums(2,2,2),nums(0,0,0,0,0,0,0,0)),nums(1,1,1),a),nums(2,2,2),b);
const message=i=>at("message",i);
const game={
  init:()=>[
    set("scene",1),set("player",72),set("sword",f.actor("hit")),set("gate",900),set("goldX",340),set("blueX",794),set("slots",nums(0,0,0)),set("count",0),set("drops",f.dictionary()),
    set("lent",0),set("checked",0),set("won",0),set("master",f.actor("issue")),set("hammer",f.actor("gold")),
    set("parcel",f.spawn()),set("targets",at("parcel",1)),set("pos",at("parcel",2)),set("health",at("parcel",3)),set("contacts",at("parcel",4)),
    set("scorecard",ask("master",items(1,"previous","targets","hammer"))),
    set("keyNo",at("scorecard",1)),set("target",at("scorecard",2)),
    say("点草地走近史莱姆，挥击两次。三只可以随意挑。"),ret(1)],
  spawn:()=>[
    set("targets",f.list()),f.repeat(3,[set("targets",append("targets",f.actor("slime")))]),
    set("pos",nums(238,522,786)),set("health",f.dictionary()),set("contacts",f.dictionary()),
    each("i",f.indices(size("targets")),[
      set("id",at("targets","i")),set("health",f.put("health","id",2)),
      set("contacts",f.put("contacts","id",at("pos","i")))]),
    ret(items("targets","pos","health","contacts"))],
  issue:()=>[
    when(eq(message(1),1),[
      set("previous",message(2)),set("targets",message(3)),set("hammer",message(4)),
      when(eq("previous",0),[set("keyNo",f.random(1,9))]),
      when(gt("previous",0),[
        set("keyNo",f.random(1,8)),
        when(gt("keyNo",minus("previous",1)),[set("keyNo",add("keyNo",1))])]),
      each("i",f.indices(size("targets")),[set("accepted",ask(at("targets","i"),vector("keyNo","i")))]),
      set("accepted",ask("hammer",vector(1,"keyNo"))),
      set("reference",f.contrast("keyNo")),
      set("expected",items(end("keyNo"),core(add("keyNo",1),1),end("keyNo"))),
      set("target",add(mul(2,add("keyNo",1)),mul("keyNo",mul("keyNo","keyNo")))),
      ret(vector("keyNo","target"))]),
    set("after",f.mps(message(2),"reference",1)),
    set("valueOK",and(eq(message(3),minus("target",2)),eq("after","target"))),
    set("dataOK",f.equal(message(2),"expected")),set("codeOK",f.equal(message(4),message(5))),
    ret(items("after","valueOK","dataOK","codeOK"))],
  slime:()=>[
    when(eq("message",0),[set("parcel","belly"),set("belly",0),ret("parcel")]),
    set("keyNo",message(1)),set("belly",end("keyNo")),
    when(eq(message(2),2),[set("belly",core("keyNo",1))]),ret(1)],
  gold:()=>[
    when(eq(message(1),1),[set("reference",f.contrast(message(2))),ret(1)]),
    ret(f.guest(message(2),message(3),message(4),"reference"))],
  contrast:()=>[ret(items(end(1),core(2,"keyNo"),end(1)))],
  move:()=>[
    when("won",[ret(0)]),set("player",add("player","dx")),
    when(lt("player",42),[set("player",42)]),when(gt("player",918),[set("player",918)]),ret(1)],
  hit:()=>[
    set("tip",message(1)),
    each("contact",message(2),[
      when(lt(f.abs(minus("tip",at("contact",2))),88),[ret(at("contact",1))])]),ret(0)],
  battle:()=>[
    when(eq("scene",2),[ret(0)]),
    set("id",ask("sword",vector("player","contacts"))),
    stop(eq("id",0),"没有打中。点一只有血条的史莱姆靠近它。"),
    set("hp",minus(get("health","id"),1)),set("health",f.put("health","id","hp")),
    when(gt("hp",0),[say("命中！再挥击一次。"),ret(1)]),
    set("contacts",f.drop("contacts","id")),
    set("drops",f.put("drops","id",ask("id",0))),
    say("拿到张量。点「拼接」把它接进肚子里的链。"),ret(1)],
  pack:()=>[
    when(eq("scene",2),[ret(0)]),
    each("i",f.indices(size("targets")),[
      set("id",at("targets","i")),when(f.has("drops","id"),[
        set("slots",replace("slots","i",get("drops","id"))),set("drops",f.drop("drops","id")),
        set("count",add("count",1)),say("已接好一块。继续找史莱姆或把其余战利品拼上。"),
        when(eq("count",3),[say("MPS 连起来了！点最右边的石门，再按「进门」。")]),ret(1)])]),
    say("手上没有待拼接的张量。先打败史莱姆。"),ret(0)],
  door:()=>[
    when(eq("scene",2),[ret(0)]),stop(lt("count",3),"先拼齐三块张量。"),stop(lt("player",minus("gate",57)),"再往右走，靠近石门。"),
    set("scene",2),set("player",70),set("original","slots"),set("hero","slots"),
    say("走到金色假锤旁，选一种方式借出 MPS 和算法。"),ret(1)],
  trade:()=>[
    when(eq("scene",1),[ret(0)]),stop("lent","已经借过了。去右边找真锤，或者重试交易。"),
    stop(gt(distance("goldX"),92),"先靠近左边的金色假锤。"),
    set("protect","choice"),set("paper",f.copyCode("mps")),set("seal",f.seal("paper")),set("packet","paper"),
    when("protect",[set("packet","seal")]),set("spent",0),set("ticket",f.port("permit")),
    set("returned",ask("hammer",items(2,"packet","hero","ticket"))),
    set("before",at("returned",1)),set("lent",1),
    say("假锤算完了，也动过手脚。走到右边蓝色真锤旁验算。"),ret(1)],
  guest:()=>[
    set("before",f.invoke("source",items("hero","reference",0))),
    set("hacked",0),each("opcode",f.mirror("source"),[
      when(f.opIs("opcode","*"),[set("hacked",f.alter("opcode","+"))])]),
    set("patch",f.send("ticket",1,nums(1,2))),
    set("award",f.send("ticket",2,nums(1,1,1))),
    set("second",f.send("ticket",3,nums(1,2))),
    ret(items("before","hacked","patch","award","second"))],
  permit:()=>[
    when("protect",[
      when("spent",[ret(0)]),when(eq(eq("site",2),0),[ret(0)]),
      when(eq(f.equal("sub",nums(1,1,1)),0),[ret(0)])]),
    set("tensor",at("hero","site")),
    set("hero",replace("hero","site",edit("tensor","sub",add(access("tensor","sub"),1)))),
    set("spent",1),ret(1)],
  verify:()=>[
    when(eq("scene",1),[ret(0)]),stop(eq("lent",0),"先找金色假锤。"),stop(gt(distance("blueX"),92),"先靠近蓝色真锤。"),
    set("scorecard",ask("master",items(2,"hero","before","paper","seal"))),
    set("after",at("scorecard",1)),set("valueOK",at("scorecard",2)),set("dataOK",at("scorecard",3)),set("codeOK",at("scorecard",4)),
    set("checked",1),set("won",and("valueOK",and("dataOK","codeOK"))),
    when("won",[say("通过！肚子里的三块张量还在。再玩会换一把钥匙。"),ret(1)]),
    say("没过关。分数、张量改动和原稿都要对。可以原题重试。"),ret(0)],
  retry:()=>[
    when(eq("scene",1),[ret(0)]),set("player",minus("goldX",71)),set("hero","original"),
    set("lent",0),set("won",0),set("checked",0),say("同一把钥匙，重新选一次借法。"),ret(1)],
  mps:()=>[
    ...["x","y","z","l1","l2","r1","r2"].map(k=>set(k,f.newRef())),
    set("data",f.join("hero","reference")),
    set("pins",items(vector("x","l1"),items("l1","y","l2"),vector("l2","z"),
                      vector("x","r1"),items("r1","y","r2"),vector("r2","z"))),
    set("output",f.list()),when("direct",[ret(f.contract("data","pins","output"))]),
    set("input",f.list()),set("axes",f.dictionary()),set("lengths",f.dictionary()),
    each("i",f.indices(size("data")),[
      set("id",f.newRef()),set("input",append("input","id")),set("axes",f.put("axes","id",at("pins","i"))),
      set("dims",f.shape(at("data","i"))),
      each("j",f.indices(size("dims")),[
        set("lengths",f.put("lengths",at(at("pins","i"),"j"),at("dims","j")))])]),
    set("plan",f.run("input","axes","lengths","output")),show("plan"),
    ret(f.fold("plan","data","pins","output"))],
  fold:()=>[
    each("step","plan",[
      set("i",f.part("step","left")),set("j",f.part("step","right")),set("kept",f.part("step","legs")),
      set("tensor",f.contract(vector(at("data","i"),at("data","j")),vector(at("pins","i"),at("pins","j")),"kept")),
      show("tensor"),set("data",append(f.remove(f.remove("data","j"),"i"),"tensor")),
      set("pins",append(f.remove(f.remove("pins","j"),"i"),"kept"))]),
    ret(f.contract("data","pins","output"))]
};
export const project=()=>samples(game);
