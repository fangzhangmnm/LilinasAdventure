// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// Drive the same editor and controls as the player. No access to the interpreter or scene state.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const {chromium}=createRequire(new URL("../../../20260524 WeebPaint/package.json",import.meta.url))("playwright");
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:1350,height:954}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e));
  page.setDefaultTimeout(5000);
  await page.goto(new URL("../../tmp/lilina-collections.html",import.meta.url).href);
  const check=async()=>assert.ok(await page.locator("#error").isHidden(),await page.textContent("#error"));
  const click=async id=>{await page.click("#"+id);await check()};
  const move=async x=>{
    const rect=await page.locator("#stage").boundingBox();
    await page.mouse.click(rect.x+rect.width*x/960,rect.y+rect.height*.65);
    await check();
  };
  const key=async()=>(await page.innerText("#inventory")).match(/钥匙 (\d+)/)[1];
  const first=await key();
  for(const x of [786,238,522]){
    await move(x);await click("battle");await click("battle");await click("pack");
  }
  await move(910);await click("door");await move(340);
  await click("shared");await move(794);await click("verify");
  assert.match(await page.innerText("#result"),/真锤没有放行/);
  assert.equal(await page.locator(".matrix .diff").count(),3);
  await click("examine");
  const math=()=>page.locator("#inspection .blocklyBlockCanvas").textContent();
  assert.match(await math(),/＋/);
  await page.selectOption("#edition","seal");assert.match(await math(),/×/);await click("dismiss");
  await click("retry");await click("protected");await move(794);await click("verify");
  assert.match(await page.innerText("#result"),/通过真锤验算/);
  assert.equal(await page.locator(".matrix .diff").count(),1);
  assert.equal(await page.locator(".matrix b").count(),16);
  await click("run");assert.notEqual(await key(),first);
  await click("mode");
  for(const id of ["triple","chain","outer","inner","trace","order","keep","ring","same"]){
    await page.selectOption("#case",id);await check();
    assert.match(await page.innerText("#result"),/和直接求和一致/);
  }
  const names=await page.locator("#page option").evaluateAll(x=>x.map(t=>t.value));
  for(const id of names){await page.selectOption("#page",id);await check()}
  await click("run");await click("mode");
  // Look up the right field by its current coordinates. Type into it through Blockly.
  await page.selectOption("#page","battle");await click("expand");
  await page.waitForFunction(()=>document.getElementById("play").hidden);
  const loc=await page.evaluate(()=>{
    const sub=window.labWorkspace.getAllBlocks(false).find(x=>x.type==="lab_calc"&&x.getFieldValue("math")==="-");
    const field=sub.getInputTargetBlock("b").getField("num");
    const r=field.getSvgRoot().getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
  });
  await page.mouse.click(...loc);await page.keyboard.press("Control+a");
  await page.keyboard.type("2");await page.keyboard.press("Enter");
  await click("expand");await move(238);await click("battle");
  assert.match(await page.innerText("#inventory"),/待拼接 1/);
  const [d]=await Promise.all([page.waitForEvent("download"),click("save")]);
  await click("restore");
  await page.setInputFiles("#file",await d.path());
  await page.waitForFunction(()=>document.getElementById("page").value==="init");
  await check();await move(238);await click("battle");
  assert.match(await page.innerText("#inventory"),/待拼接 1/);
  assert.deepEqual(errors,[]);
  console.log("通过两条交易路线、逐格检查、查看运行中的改稿、换题、九张图、"+names.length+" 页、真编辑、保存与重开。");
}finally{await browser.close()}
