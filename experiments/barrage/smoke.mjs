// GPT-6 (minor version and variant unknown) · Codex · 2026-12-31 ET
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const {chromium}=createRequire(new URL("../../../20260524 WeebPaint/package.json",import.meta.url))("playwright");
const browser=await chromium.launch({headless:true});
try {
  for(const [width,height] of [[1360,920],[820,1090],[390,845]]){
    const p=await browser.newPage({viewport:{width,height}});
    p.setDefaultTimeout(3000);
    const errors=[];
    p.on("pageerror",e=>{console.log(e.message);errors.push(e)});
    await p.goto(new URL("../../tmp/莉莉娜·弹幕实验.html",import.meta.url).href);
    const click=async sel=>{await p.click(sel);await p.waitForTimeout(65)};
    const group=()=>p.locator("#members .list").first().innerText();
    const ink=()=>p.locator("#actors tr").first().locator("td").nth(1).innerText();
    await p.waitForTimeout(160);
    assert.match(await group(),/弹幕 · 3/);
    await click("#step");assert.match(await group(),/弹幕 · 2/);
    assert.equal(await ink(),"0");
    const log=await p.innerText("#log");
    assert.match(log,/刺一下，回答是.*\[0, 0\]/s);
    assert.match(log,/升高，回答否.*\[0, 6\]/s);
    assert.match(await p.innerText("#log"),/刺一下 从弹幕表移除/);
    await p.screenshot({path:"tmp/barrage-"+width+".png",fullPage:true});
    for(const id of ["dust","spike","ink","S"]){
      await click('[data-page="'+id+'"]');
      const rect=await p.locator(".blocklyBlockCanvas").first().boundingBox();
      const field=await p.locator("#space").boundingBox();
      assert(rect.width>60 && rect.height>25);
      assert(rect.x+rect.width<=field.x+field.width+3 && rect.y+rect.height<=field.y+field.height+3,JSON.stringify({id,rect,field}));
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
      if(id==="spike")await p.screenshot({path:"tmp/spike-"+width+".png",fullPage:true});
    }
    await click("#fast");await click("#step");assert.equal(await ink(),"5");
    await click("#swap");await click("#step");assert.match(await group(),/弹幕 · 3/);
    await click("#spawn");assert.equal(await p.locator("#actors tr").nth(1).locator("td").nth(1).innerText(),"-2");
    await click("#step");assert.equal(await p.locator("#actors tr").nth(1).locator("td").nth(1).innerText(),"0");
    await click("#reset");assert.equal(await ink(),"-2");
    assert.deepEqual(errors,[]);
    console.log(width,"ok");
    await p.close();
  }
} finally { await browser.close() }
