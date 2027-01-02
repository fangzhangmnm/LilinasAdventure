// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { contacts, followPress, onDrag } from "../src/input.ts";

function device() {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  const captured = new Set();
  const host = Object.assign(new EventTarget(), {
    isConnected: true,
    setPointerCapture: id => captured.add(id),
    releasePointerCapture: id => captured.delete(id),
    hasPointerCapture: id => captured.has(id),
  });
  function send(to,type,pointerId=1,clientX=10,clientY=20,pointerType="touch") {
    const e = Object.assign(new Event(type,{cancelable:true}),{pointerId,clientX,clientY,pointerType,button:0,isPrimary:true});
    to.dispatchEvent(e);
    return e;
  }
  return {send,host,captured};
}

test("releasing after a fast drag uses the final point, even without an intermediate move",()=>{
  const {send,host} = device(), calls=[];
  onDrag(host,()=>({move:p=>calls.push(p),end:(p,moved)=>calls.push([p,moved])}));
  send(host,"pointerdown");
  send(window,"pointerup",2,40,50);
  assert.deepEqual(calls,[]);
  send(window,"pointerup",1,100,50);
  assert.deepEqual(calls,[{x:100,y:50},[{x:100,y:50},true]]);
  send(host,"pointerdown");
  send(window,"pointerup",1,11,21);
  assert.deepEqual(calls.at(-1),[{x:11,y:21},false]);
});

test("a scrollable strip can yield to a drag, then cancellation restores control once",()=>{
  const {send,host,captured} = device(), calls=[];
  const strip={scrollHeight:800,clientHeight:120,scrollTop:4};
  const destination={getBoundingClientRect:()=>({left:0,right:90,top:-100,bottom:-40})};
  onDrag(host,()=>({
    scroll:{strip,destination,axis:"y"},move:p=>calls.push(p),end:p=>calls.push(p),
  }));
  send(host,"pointerdown");
  send(window,"pointermove",1,10,0);
  assert.equal(strip.scrollTop,24);
  assert.deepEqual(calls,[]);
  send(window,"pointermove",1,10,-50);
  assert.equal(strip.scrollTop,4);
  send(window,"blur");send(window,"pointercancel");send(window,"pointerup");
  assert.equal(captured.size,0);
  assert.deepEqual(calls,[{x:10,y:-50},null]);
});

test("two contacts remain independent, capture loss and a hidden window release the remaining presses",()=>{
  const {send,host} = device(), calls=[];
  contacts(host,(what,e,n)=>calls.push([what,e.pointerId,n]));
  send(host,"pointerdown",1);send(host,"pointerdown",2);
  send(host,"lostpointercapture",1);send(host,"pointerup",1);
  document.hidden=true;
  send(document,"visibilitychange");send(window,"blur");send(host,"pointercancel",2);
  assert.deepEqual(calls,[["down",1,1],["down",2,2],["cancel",1,1],["cancel",2,0]]);
});

test("a shared drag that passes ownership on cannot also receive the drop",()=>{
  const {send,host}=device(), calls=[];
  followPress(send(host,"pointerdown"),{move(){calls.push("handoff");return false;},end(){calls.push("drop");}});
  send(window,"pointermove",1,42);send(window,"pointerup",1,42);
  assert.deepEqual(calls,["handoff"]);
});

test("the input module owns capture and cancellation and knows no application controls",()=>{
  const root=new URL("../src/",import.meta.url);
  for(const f of readdirSync(root,{recursive:true}).filter(f=>f.endsWith(".ts"))){
    const source=readFileSync(new URL(f,root),"utf8");
    if(f==="input.ts" || f==="input-motion.ts")
      assert.doesNotMatch(source,/^import (?!.*from "\.\/input-motion\.ts")|querySelector|getElementById/m);
    else assert.doesNotMatch(source,/\b(?:setPointerCapture|releasePointerCapture|lostpointercapture|pointercancel)\b/,f);
  }
});
