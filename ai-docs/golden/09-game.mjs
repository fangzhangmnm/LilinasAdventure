// GPT-6（小版本、变体未知）· Codex · 2026-12-31（美东）
// Behavioural cases use stage coordinates and actual VM ticks. No numerical-reference datasets.
import {makeMask,hit,overlaps,rayHit} from '../../src/geometry.ts';
import {Vm} from '../../src/vm.ts';
import {newProject} from '../../src/starter.ts';

const pose=(x=0,y=0,size=100)=>({x,y,size,direction:90,rotationStyle:'none'});
const mask=(pixels,shapes=[])=>makeMask(2,2,Uint8Array.from(pixels),1,shapes);
const box={category:'body',points:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}]};
const solid=mask([1,1,1,1]), framed=mask([0,0,0,0],[box]);
const checker=mask([0,1,1,0]);
function glide(){
  const project=newProject(), actor=project.sprites[0];
  project.framesPerSecond=4;
  Object.assign(actor,{x:0,y:0,visible:true});
  const vm=new Vm(project,new Map());
  const input=NUM=>({shadow:{type:'la_number',fields:{NUM}}});
  const wait={type:'control_wait',inputs:{SECS:input(.5)},next:{block:{type:'looks_hide'}}};
  vm.runLoose(actor.id,{type:'motion_glide',inputs:{X:input(8),Y:input(0),SECS:input(1)},next:{block:wait}});
  const positions=[],visible=[];
  for(let i=0;i<=6;i++){
    vm.tick();
    positions.push(vm.sprite(actor.id).x);
    visible.push(vm.sprite(actor.id).visible);
  }
  return {positions,visible};
}
export function checkGame(){
  const cases=[];
  const add=(name,input,want,got,probe=false)=>cases.push({name,input,want,got,probe});
  const p=pose(), tiny=pose(0,0,10);
  const cross=(other,dx,dy=0)=>overlaps(p,framed,pose(dx,dy),other);
  add('共边','边长 2 的方框，中心相距 2',false,cross(framed,2));
  add('角点接触','两个方框中心相差 (2, 2)',false,cross(framed,2,2));
  add('穿入','相距 1.75，重叠宽 0.25',true,cross(framed,1.75));
  add('交换角色','交换形状和像素，重叠宽 0.25',[true,true],
    [cross(solid,1.75),overlaps(pose(1.75),solid,p,framed)]);
  add('类别过滤','点选无框实心图，先不限类别，再指定 body',[true,false],[hit(p,solid,0,0),hit(p,solid,0,0,'body')]);
  add('框优先','透明图附 body 框，问 body 和未定义类别',[true,false],[hit(p,framed,0,0,'body'),hit(p,framed,0,0,'other')]);
  add('像素点选','[0,1;1,0] 缩至 10%，点 (0.05,0.05)',true,hit(tiny,checker,.05,.05));
  add('同位像素重叠','两张 [0,1;1,0] 同位，100% 与 10% 各试一次',[true,true],
    [overlaps(p,checker,p,checker),overlaps(tiny,checker,tiny,checker)],true);
  const ray=(x,y,length)=>[framed,solid].map(m=>rayHit({x,y,dx:1,dy:0,length},p,m));
  add('长度不足','从 (−3, 0) 向右，长 1.75',[null,null],ray(-3,0,1.75));
  add('恰好够到','从 (−3, 0) 向右，长 2',[2,2],ray(-3,0,2));
  add('沿边擦过','从 (−3, 1) 向右，长 5',[null,null],ray(-3,1,5));
  add('内部发射','从 (0, 0) 向右，长 1',[0,0],ray(0,0,1));
  const {positions,visible}=glide();
  add('滑行位置','4 帧/秒，从 x=0 滑到 8，耗时 1 秒',[0,2,4,6,8],positions.slice(0,5));
  add('等待结束','滑行后等 0.5 秒再隐藏，取第 4、5、6 帧可见性',[true,true,false],visible.slice(4));
  return cases;
}
