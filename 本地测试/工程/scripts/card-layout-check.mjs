import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const output=path.resolve(process.env.AFTERGLOW_CHECK_OUTPUT||'verification/cards');
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const errors=[],report={};
const hash=async(page,id)=>page.locator(id).evaluate(c=>{let h=2166136261;for(const b of c.getContext('2d').getImageData(0,0,c.width,c.height).data)h=Math.imul(h^b,16777619);return h>>>0;});
try{
 for(const width of [1280,390,320]){
  const phone=width<500,page=await browser.newPage({viewport:{width,height:phone?844:720},isMobile:phone,hasTouch:phone});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error('CSS fallback')));
  await page.clock.install();await page.goto(process.env.AFTERGLOW_URL||'http://localhost:4173');
  await page.waitForFunction(()=>document.body.dataset.sceneState==='ready');await page.clock.runFor(1200);
  await page.locator('#detail').click();await page.waitForFunction(()=>document.querySelector('#partner-preview').dataset.ready==='true');
  // Both boxes share an entrance transform. Two sequential protocol calls
  // can sample different points of that transform on high refresh displays.
  const measure=()=>page.evaluate(()=>['#portrait-canvas','#partner-preview'].map(selector=>{
   const {y,height}=document.querySelector(selector).getBoundingClientRect();return {y,height};
  }));
  const [firstGirl,firstGuest]=await measure();
  assert(Math.abs(firstGirl.height-firstGuest.height)<.5&&Math.abs(firstGirl.y-firstGuest.y)<.5,'initial card alignment '+JSON.stringify([firstGirl,firstGuest]));
  await page.waitForFunction(()=>document.querySelector('#portrait-canvas').dataset.ready==='true');
  await page.clock.runFor(320);
  const [girl,partner]=await measure();
  assert(Math.abs(girl.height-partner.height)<.5&&Math.abs(girl.y-partner.y)<.5,'card portraits must have equal height and aligned tops');
  assert.equal(await page.locator('#partner-turn').count(),1,'partner must have its own turn control');
  const anchor=await page.locator('#lyrics-toggle').evaluate(e=>({card:!!e.closest('.companion-character'),top:e.offsetTop,left:e.offsetLeft,nestedButton:!!e.parentElement.closest('button')}));
  assert(anchor.card&&anchor.top<=12&&anchor.left<=12&&!anchor.nestedButton,'lyrics belongs at companion card top left with no nested buttons');
  const front=await hash(page,'#partner-preview'),girlFront=await hash(page,'#portrait-canvas');
  await page.locator('#partner-turn').click();await page.waitForFunction(()=>document.querySelector('#partner-preview').dataset.facing==='back');
  assert.notEqual(await hash(page,'#partner-preview'),front);assert.equal(await hash(page,'#portrait-canvas'),girlFront);
  assert.equal(await page.locator('#companion-toggle').getAttribute('aria-pressed'),'false','turn must not summon');
  await page.locator('#turn').click();assert.notEqual(await hash(page,'#portrait-canvas'),girlFront);
  await page.locator('#lyrics-toggle').click();assert.equal(await page.locator('#companion-toggle').getAttribute('aria-pressed'),'false','lyrics must not summon');
  for(let i=0;i<5;i++)await page.locator('#partner-turn').click();
  await page.waitForFunction(()=>document.querySelector('#partner-preview').dataset.facing==='front');assert.equal(await hash(page,'#partner-preview'),front);
  await page.locator('#companion-toggle').click();await page.waitForFunction(()=>document.body.dataset.companionVisible==='true');
  await page.screenshot({path:path.join(output,`cards-${width}.png`)});
  await page.locator('#close').click();await page.clock.runFor(900);assert.equal(await page.locator('#lyric-phrase').textContent(),'','do not sing at once');await page.clock.runFor(5350);assert(await page.locator('#lyric-phrase').textContent());
  if(phone){
   await page.locator('#four-view').click();await page.clock.runFor(3200);await page.locator('#detail').click();
   const box=await page.locator('#portrait').boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+.5&&box.y+box.height<=844.5);
   await page.locator('#partner-turn').click();await page.waitForFunction(()=>document.querySelector('#partner-preview').dataset.facing==='back');
   const back=await hash(page,'#partner-preview');
   await page.evaluate(()=>{for(const id of ['portrait-canvas','partner-preview']){const c=document.getElementById(id);c.width=c.width;}dispatchEvent(new Event('afterglow-surface-restored'));});
   await page.clock.runFor(600);assert.equal(await hash(page,'#partner-preview'),back,'restoration must preserve the displayed facing');
   await page.screenshot({path:path.join(output,`cards-rotated-${width}.png`)});await page.locator('#close').click();
  }
  report[width]={aligned:true,independentTurning:true,lyricsAtTopLeft:true,noUnwantedSummon:true};await page.close();
 }
 if(!String(process.env.AFTERGLOW_URL||'').startsWith('file:')){
  const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
  let requests=0,releaseFront,failedFront;const hold=new Promise(r=>releaseFront=r),failed=new Promise(r=>failedFront=r);
  await page.route('**/companion-front-ready.png',async route=>{requests++;if(requests===1){await hold;await route.abort('failed');failedFront();}else await route.continue();});
  await page.goto(process.env.AFTERGLOW_URL||'http://localhost:4173');await page.waitForFunction(()=>document.body.dataset.sceneState==='ready');
  await page.locator('#detail').click();await page.locator('#partner-turn').click();
  await page.waitForFunction(()=>document.querySelector('#partner-preview').dataset.facing==='back');
  releaseFront();await failed;await page.waitForTimeout(100);await page.locator('#partner-turn').click();
  await page.waitForFunction(()=>document.querySelector('#partner-preview').dataset.facing==='front',{},{timeout:2500});
  assert.equal(requests,2,'a stale failed preview must retry the first time its face is selected again');
  report.failedPreviewRetry=true;await page.close();
 }
 assert.deepEqual(errors,[]);report.errors=errors;report.passed=true;
 await fs.writeFile(path.join(output,'card-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
