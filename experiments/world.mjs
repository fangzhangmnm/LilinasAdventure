// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
import { sceneJump } from "../test/scene-jump.mjs";
import { b, at, stack, get, set } from "./hand-over/work.mjs";

export const when = (COND, ...body) => b("control_if", { COND, DO: stack(...body) });
export const send = (type, args = {}) => b(type, { MESSAGE: b("la_message", {}, { MESSAGE: "land" }), ...args });
export const change = (key, VALUE = 1) => b("data_changecell", { CELL: get(key), VALUE });
export const pop = (p) => b("sound_play", { SOUND: b("la_sound", {}, { SOUND: p.sounds[0].id }) });
export const hat = () => b("event_received", {}, { MESSAGE: "land" });
export const enter = () => b("event_onstage");
export const go = (X, Y) => b("motion_goto", { X, Y });
export const touch = (s) => b("sensing_touching", {}, { TARGET: s.id });
export const board = (cells, shared = false, x = 580, y = 40) => at(x, y, b(shared ? "data_importboard" : "data_board", {}, shared ? {} : { TITLE: "" }, { cells }));
export const cell = (id, name, spriteId = null, value = 0, shown = false) => ({ id, name, spriteId, value, shown });
export function base() {
  const p = sceneJump(), [tile, layer, girl, hammer, title, round] = p.sprites;
  p.messages = [{ id: "land", name: "落地" }];
  for (const s of p.sprites) s.scripts.blocks = [];
  tile.soundIds = [p.sounds[0].id];
  girl.soundIds = [p.sounds[1].id];
  p.variables = [cell("score", "本局最高层", null, 0, true), cell("jumps", "起跳次数", null, 0, true)];
  return { p, tile, layer, girl, hammer, title, round };
}
// The platform rechecks contact after the sender has already changed size.
export function late(wait) {
  const { p, tile, layer, girl, hammer, round } = base();
  hammer.scripts.blocks = [at(40,40,stack(b("event_click"), b("scene_switch", {}, { TARGET: round.id })))];
  layer.scripts.blocks = [at(40,40,stack(enter(), ...[0,150].map(X => b("control_cloneabsolute",{ X,Y:-150 },{ TARGET:tile.id }))))];
  girl.scripts.blocks = [at(40,40,stack(enter(), go(0,-132), b("looks_setsize",{SIZE:100}), b("control_waitframes",{FRAMES:2}),
    when(touch(tile), change("jumps"), send(wait ? "event_broadcastwait" : "event_broadcast"), b("looks_setsize",{SIZE:5})))), board(["jumps"],true)];
  tile.scripts.blocks = [at(40,40,stack(hat(), b("control_waitframes",{FRAMES:1}), when(touch(girl),pop(p),change("score")))), board(["score"],true)];
  return p;
}

export function stopTrial(mode) {
  const { p, girl, tile, layer, round, title } = base();
  p.sprites=[girl,tile,layer,round,title,p.sprites.at(-1)];
  title.onStage=false; round.onStage=true;girl.x=girl.y=0;
  p.variables=[cell("roster","名单",girl.id,{items:[]})];
  const make=b("control_cloneabsolute",{X:178,Y:120},{TARGET:tile.id},{outs:{actor:"born"}});
  const add=b("list_add",{CELL:get("roster"),VALUE:mode==="apple"?"苹果":b("op_index",{},{},{index:"born"})});
  girl.scripts.blocks=[
    at(25,28,stack(enter(),b("control_repeat",{TIMES:320,DO:mode==="empty"?make:stack(make,add)},{PACE:"none"}))),
    at(25,260,stack(b("event_key",{},{KEY:"a"}),b("motion_changex",{DX:1}))),
    at(25,365,stack(b("event_click"),b("motion_changey",{DY:20}))),
    at(25,480,b("motion_move",{STEPS:10})),board(["roster"],false,370,340)
  ];
  return p;
}

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { freshSound, freshSprite } from "../src/starter.ts";
import { parseProject, writeProject } from "../src/project.ts";
import { gap, onStage, param, word } from "./hand-over/work.mjs";
import { piece, tell } from "./outputs/commands.mjs";
import { answer } from "./outputs/declarations.mjs";
import { reply, read } from "./outputs/replies.mjs";
const op = (type,A,B) => b("op_"+type,{A,B});
const say = TEXT => b("looks_say",{TEXT});
const key = KEY => b("event_key",{},{KEY});
const scene = s => b("scene_switch",{},{TARGET:s.id});
const me = () => b("actor_me");
const local = name => piece("message/"+name);
const wait = FRAMES => b("control_waitframes",{FRAMES});
const script = (x,y,...blocks) => at(x,y,stack(...blocks));
function boards(p) {
  for (const s of p.sprites) {
    const text=JSON.stringify(s.scripts.blocks);
    const own=p.variables.filter(v=>v.spriteId===s.id).map(v=>v.id);
    const shared=p.variables.filter(v=>v.spriteId===null && text.includes('"'+v.id+'"')).map(v=>v.id);
    if(own.length) s.scripts.blocks.push(board(own,false,735,32));
    if(shared.length) s.scripts.blocks.push(board(shared,true,735,255));
  }
  return p;
}

/** Both versions use the actual collision branch. With reply the platform knows its floor, with broadcast it recognises its own number. */
export function jump({direct=true,overlap=false,early=false,retire=false}={}) {
  const {p,tile,layer,girl,hammer,title,round}=base();
  p.sounds[0]=freshSound(0);tile.soundIds=[p.sounds[0].id];
  p.sprites=[hammer,girl,tile,layer,title,round,p.sprites.at(-1)];
  p.messages[0].params=[gap("platform","哪块平台","actor"),...(direct?[gap("floor","层号","number")]:[])];
  p.variables.push(cell("record","纪录",null,0,true),cell("speed","竖直速度",girl.id),cell("number","我的层号",tile.id),
    cell("pops","啵",null,0,true),cell("count","已记层",null,0,true));
  const reset=["jumps","pops","score","count"].map(id=>set(id,0));
  hammer.scripts.blocks=[
    script(24,32,enter(),say(op("join","点锤子开局 · 纪录 ",get("record")))),
    script(24,178,b("event_click"),scene(round)),script(24,308,key("space"),scene(round))];
  const make=(Y,n)=>b("control_cloneabsolute",{X:0,Y,GIVE_start:n},{TARGET:tile.id,LIFE:"scene"});
  const tally=()=>[change("count"),when(op("gt",direct?local("floor"):get("number"),get("score")),set("score",direct?local("floor"):get("number")))];
  layer.scripts.blocks=[script(24,32,enter(),...reset,make(-150,1),make(overlap?-150:-70,2))];
  if(direct) layer.scripts.blocks.push(script(24,485,hat(),...tally()));
  const sound=()=>[pop(p),change("pops")];
  tile.scripts.blocks=[
    script(24,32,onStage({start:"层号"}),set("number",piece("start"))),
    direct ? at(24,176,reply("step",[word("踩到"),gap("jumper","谁踩的","actor")],[gap("height","层号","number")],
      ...sound(),answer("step",{height:get("number")}))) :
      script(24,176,hat(),when(op("equals",me(),local("platform")),...sound(),...tally()))];
  if(retire) tile.scripts.blocks.push(script(24,520,hat(),when(op("equals",me(),local("platform")),b("scene_leave",{},{TARGET:"_self_"}))));
  const ask=tell("step",piece("touched"),{jumper:me()});
  const emit=send("event_broadcast",{ARG_platform:piece("touched"),...(direct?{ARG_floor:read(ask,"height")}:{})});
  const size=SIZE=>b("looks_setsize",{SIZE});
  const animate=[size(55),b("motion_turnright",{DEGREES:180}),say("啵！")];
  const landed=stack(set("speed",15),change("jumps"),...(early?animate:[]),...(direct?[ask]:[]),emit,...(early?[]:animate),wait(1),size(100),say(""));
  const hit=b("control_iftouch",{DO:landed},{TARGET:tile.id,MINE:"any",THEIRS:"any"},{index:"touched"});
  const steer=(KEY,DX)=>when(b("sensing_key",{},{KEY}),b("motion_changex",{DX}));
  const fall=when(op("lt",b("motion_y"),-200),when(op("gt",get("score"),get("record")),set("record",get("score"))),scene(title));
  girl.scripts.blocks=[
    script(24,32,enter(),go(0,-112),set("speed",0),size(100),wait(2),
      b("control_forever",{DO:stack(change("speed",-1),b("motion_changey",{DY:get("speed")}),
        steer("left",-6),steer("right",6),when(op("lt",get("speed"),0),hit),fall)},{PACE:"frame"})),
    script(720,625,b("event_click"),b("motion_changey",{DY:36}))];
  return boards(p);
}

function save(name,p) {
  const file=writeProject(p);
  parseProject(file);
  writeFileSync(new URL("outputs/"+name+".json",import.meta.url),file);
}
if(import.meta.url===pathToFileURL(process.argv[1]??"").href) save("world-jump",jump());

import { STARTER_ART } from "../src/starter-art.ts";
import { freshHolder, blankCostume, newProject } from "../src/starter.ts";

function chairArt(id,name,fabric) {
  return {id,name,shapes:[],pixelated:false,unitsPerPixel:1,image:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 90">
  <g stroke="#4b2933" stroke-width="3" stroke-linejoin="round">
  <path d="M10 12Q10 1 30 4L54 8Q61 9 61 17L58 68H51V42H17V68H10Z" fill="#d28348"/>
  <path d="M17 16Q17 10 24 11L50 15Q55 16 54 22L53 37L17 34Z" fill="${fabric}"/>
  <path d="M9 49L63 53L65 84H56L53 65L16 62L14 82H5Z" fill="#a15b3c"/>
  <path d="M9 42L56 45L66 53Q69 61 62 62L11 58Q2 57 5 50Z" fill="${fabric}"/>
  <path d="M13 49L57 52M23 18L30 19" fill="none" stroke="#fff2c7" stroke-linecap="round"/>
  </g></svg>`};
}
export function house() {
  const p=newProject(),[girl,hammer,home,app]=p.sprites;
  Object.assign(home,{name:"小屋",colour:"#f9dc9e"});
  Object.assign(girl,{x:-138,y:0});
  Object.assign(hammer,{name:"去森林",x:175,y:65});
  const oak=chairArt("oak","蜂蜜黄","#ffc654"),pine=chairArt("pine","湖水蓝","#44b9c0");
  const chair=freshSprite("木椅",home.id,[oak.id,pine.id],[],{onStage:false});
  const blank=blankCostume("林中"),forest=freshHolder("scene","森林",blank,"#7fc7a8");forest.onStage=false;
  const art=STARTER_ART.find(a=>a.name==="史莱姆").costumes;
  const slime=freshSprite("史莱姆",forest.id,art.map(a=>a.id),[],{onStage:false});
  const friend=freshSprite("回家",forest.id,hammer.costumeIds,[],{x:175,y:65});
  p.costumes.push(oak,pine,blank,...art);
  p.sprites=[girl,chair,hammer,friend,slime,home,forest,app];
  p.instances=[oak,pine].map(({id:costumeId},i)=>({
    actor:crypto.randomUUID(),id:chair.id,parentId:home.id,x:i?94:-28,y:-42,volume:100,onStage:true,visible:true,direction:90,rotationStyle:"left-right",size:100,costumeId,own:{cushions:1+i}
  }));
  p.variables=[
    cell("cushions","软垫",chair.id,1),cell("chairs","椅子名单",null,{items:p.instances.map(q=>({actor:q.actor,of:q.id}))}),
    cell("last","右椅回答",null,0,true), cell("loot","拿回的奶酪",null,0,true),cell("cheese","藏的奶酪",slime.id,7),
    cell("visitor","森林来客"),{...cell("fruit","本次采摘",forest.id,0,true),initial:0}
  ];
  const ask=()=>tell("sit",b("list_item",{LIST:get("chairs"),INDEX:1}),{amount:1});
  const sit=(event,y)=>{
    const q=ask();return script(22,y,event,q,set("last",read(q,"total")),say(op("join","右椅软垫 × ",get("last"))));
  };
  girl.scripts.blocks=[script(22,32,enter(),say("点我给右椅加垫，点锤子出门")),sit(key("a"),180),sit(b("event_click"),458)];
  chair.scripts.blocks=[at(22,32,reply("sit",[word("加软垫"),gap("amount","几张","number")],[gap("total","现在有几张","number")],
    change("cushions",param("amount")),say(get("cushions")),answer("sit",{total:get("cushions")}))),
    script(22,330,b("event_click"),say(get("cushions")))];
  for(const [s,to,k,label] of [[hammer,forest,"f","F · 去森林"],[friend,home,"h","H · 回家"]]){
    s.scripts.blocks=[script(24,32,enter(),say(label)),script(24,174,key(k),scene(to)),script(24,298,b("event_click"),scene(to))];
  }
  forest.scripts.blocks=[script(24,32,enter(),change("fruit"),b("control_cloneabsolute",{X:0,Y:0},{TARGET:slime.id,LIFE:"scene"},{outs:{actor:"newcomer"}}),set("visitor",piece("newcomer")))];
  const steal=event=>stack(event,set("loot",get("cheese")),b("scene_leave",{},{TARGET:"_self_"}));
  slime.scripts.blocks=[script(24,32,enter(),say("点我拿走奶酪")),at(24,178,steal(key("s"))),at(24,380,steal(b("event_click")))];
  return boards(p);
}
if(import.meta.url===pathToFileURL(process.argv[1]??"").href) save("world-house",house());
