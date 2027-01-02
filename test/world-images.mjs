// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
import {createRequire} from "node:module";
import {execFileSync} from "node:child_process";
import {serve} from "./server.mjs";
const {chromium}=createRequire(new URL("../../20260524 WeebPaint/package.json",import.meta.url))("playwright");
const server=await serve();
const browser=await chromium.launch({args:["--mute-audio"]});
try {
  const path="tmp/world-measure.js";
  execFileSync("tools/esbuild/esbuild",["--bundle","--loader=js","--outfile="+path],{input:`
    import {imageOf} from "./src/pictures.ts";
    import {pictured} from "./src/table-picture.ts";
    import {newProject} from "./src/starter.ts";
    import {parseProject,writeProject} from "./src/project.ts";
    const bytes=p=>new TextEncoder().encode(writeProject(p,imageOf)).length;
    let x=20270102;
    const byte=()=> (x=Math.imul(1664525,x)+1013904223>>>0)>>>24;
    window.sizes=["blank","dots","noise"].map(mode=>{
      const p=newProject(), before=bytes(p), width=480,height=360,data=new Uint8ClampedArray(width*height*4);
      if(mode==="dots")for(let i=0;i<1000;i++)data.set([byte(),byte(),byte(),255],4*((i*73939)%(width*height)));
      if(mode==="noise")for(let i=0;i<data.length;i++)data[i]=byte();
      const pic=pictured({width,height,data});
      const s=p.sprites[0], c={...p.costumes.find(c=>c.id===s.costumeId),id:"kept",name:"选中",image:imageOf(pic),shapes:[]};
      p.costumes.push(c);s.costumeIds.push(c.id);
      const saved=parseProject(writeProject(p,imageOf));
      if(saved.costumes.at(-1).image!==c.image)throw Error("lost");
      return [mode,bytes(saved)-before];
    });
  `});
  server.newer.set("world.html","<!doctype html><script src='"+path+"'></script>");
  const page=await browser.newPage(); page.on("pageerror",console.error);
  await page.goto(server.url+"world.html");
  const result=await page.evaluate(()=>window.sizes);
  if(result?.length!==3)throw Error("no image sizes");
  console.log(browser.version(), result);
} finally {await browser.close();server.close();}
