import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),url=process.env.AFTERGLOW_URL||'http://localhost:4173',out=path.resolve(process.env.AFTERGLOW_CHECK_OUTPUT||'verification/gem');await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined}),errors=[],report={};
try{
 for(const width of [1280,390,320]){
  const phone=width<500,p=await browser.newPage({viewport:{width,height:phone?844:720},isMobile:phone,hasTouch:phone}),requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.addInitScript(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error('CSS fallback'));const old=document.createElement.bind(document);window.__canvasCount=0;document.createElement=function(tag,...args){if(tag.toLowerCase()==='canvas')window.__canvasCount++;return old(tag,...args);};});
  await p.clock.install();await p.goto(url);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');await p.clock.runFor(1200);
  await p.locator('#detail').click();assert.equal(await p.locator('.character-card').count(),4);await p.waitForFunction(()=>document.querySelector('#gem-preview').dataset.ready==='true');
  assert(!requests.some(u=>u.endsWith('/gem-seated-ready.png')),'seated asset loads only on summon');
  const hash=()=>p.locator('#gem-preview').evaluate(c=>{let h=0;for(const v of c.getContext('2d').getImageData(0,0,c.width,c.height).data)h=Math.imul(h,31)+v|0;return h;});const front=await hash();
  await p.locator('#gem-turn').click();await p.waitForFunction(()=>document.querySelector('#gem-preview').dataset.facing==='back');assert.notEqual(await hash(),front);assert.equal(await p.locator('#gem-toggle').getAttribute('aria-pressed'),'false');
  await p.locator('#gem-turn').click();await p.waitForFunction(()=>document.querySelector('#gem-preview').dataset.facing==='front');
  const anchor=await p.locator('#gem-lyrics-toggle').evaluate(e=>({top:e.offsetTop,left:e.offsetLeft,nested:!!e.parentElement.closest('button')}));assert(anchor.top<=12&&anchor.left<=12&&!anchor.nested);
  await p.locator('#gem-lyrics-toggle').click();await p.locator('#gem-toggle').click();await p.waitForFunction(()=>document.body.dataset.companionId==='gem');assert.equal(await p.locator('#companion-toggle').getAttribute('aria-pressed'),'false');
  await p.screenshot({path:path.join(out,`cards-${width}.png`)});await p.locator('#close').click();await p.clock.runFor(900);assert(await p.locator('#lyric-phrase').textContent());assert(await p.evaluate(()=>LyricCompanion.gemLines.includes(document.querySelector('#lyric-phrase').textContent)));
  await p.locator('#seat-action').click();await p.clock.runFor(6500);assert.equal(await p.locator('body').getAttribute('data-action'),'seated');await p.screenshot({path:path.join(out,`seated-${width}.png`)});
  await p.evaluate(()=>{const old=LyricCompanion.prototype.step;LyricCompanion.prototype.step=function(...a){window.__gemLyrics=this;return old.apply(this,a);};});await p.clock.runFor(60);
  const phrases=new Set();for(let i=0;i<4;i++){await p.evaluate(v=>{Object.assign(window.__gemLyrics,{text:'',last:-1,wait:0,random:()=>v});},(i+.1)/4);await p.clock.runFor(60);phrases.add(await p.locator('#lyric-phrase').textContent());}assert.equal(phrases.size,4);
  await p.locator('#detail').click();await p.locator('#companion-toggle').click();await p.waitForFunction(()=>document.body.dataset.companionId==='xue');assert.equal(await p.locator('#gem-toggle').getAttribute('aria-pressed'),'false');
  await p.locator('#lyrics-toggle').click();assert.equal(await p.locator('#gem-lyrics-toggle').getAttribute('aria-pressed'),'false');assert.equal(await p.locator('#lyric-phrase').textContent(),'');
  const before=await p.evaluate(()=>window.__canvasCount);for(let i=0;i<20;i++){await p.locator('#gem-toggle').click();await p.locator('#companion-toggle').click();}assert.equal(await p.evaluate(()=>window.__canvasCount),before,'cached artist switching must not create canvases');
  await p.locator('#gem-toggle').click();await p.locator('#gem-lyrics-toggle').click();await p.locator('#close').click();await p.clock.runFor(900);
  if(phone){await p.locator('#four-view').click();await p.clock.runFor(3200);}
  await p.locator('#detail').click();await p.locator('#gem-turn').click();await p.waitForFunction(()=>document.querySelector('#gem-preview').dataset.facing==='back');
  await p.evaluate(()=>{for(const id of ['portrait-canvas','partner-preview','gem-preview']){const c=document.getElementById(id);c.width=c.width;}dispatchEvent(new Event('afterglow-surface-restored'));});await p.clock.runFor(600);
  assert.equal(await p.locator('body').getAttribute('data-companion-id'),'gem');assert.equal(await p.locator('#gem-preview').getAttribute('data-facing'),'back');assert(await p.locator('#gem-preview').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));
  const box=await p.locator('#portrait').boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+.5&&box.y+box.height<=(phone?844:720)+.5);
  await p.screenshot({path:path.join(out,`restored-${width}.png`)});await p.locator('#gem-lyrics-toggle').click();assert.equal(await p.locator('#lyric-phrase').textContent(),'');await p.locator('#close').click();await p.clock.runFor(120);await p.screenshot({path:path.join(out,`final-${width}.png`)});
  report[width]={cardTurn:true,fourPhrases:true,exclusiveSeat:true,lyricSwitch:true,cachedSwitches:40,graphicsRestore:true};await p.close();
 }
 if(!url.startsWith('file:')){
  const p=await browser.newPage();let release,done;const hold=new Promise(r=>release=r),finished=new Promise(r=>done=r);await p.route('**/gem-seated-ready.png',async route=>{await hold;await route.continue();done();});
  await p.goto(url);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');await p.locator('#detail').click();await p.locator('#gem-toggle').click();await p.locator('#companion-toggle').click();await p.waitForFunction(()=>document.body.dataset.companionId==='xue');release();await finished;await p.waitForTimeout(250);assert.equal(await p.locator('body').getAttribute('data-companion-id'),'xue','late GEM load must not replace current artist');await p.close();report.cancelledLoad=true;
 }
 assert.deepEqual(errors,[]);report.errors=errors;report.passed=true;await fs.writeFile(path.join(out,'gem-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
