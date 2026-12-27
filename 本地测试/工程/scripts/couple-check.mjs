import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(process.env.AFTERGLOW_CHECK_OUTPUT||'verification/couple');await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});const report={};
try{
 for(const [width,height] of [[1280,720],[390,844],[320,568],[844,390]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.clock.install();
  await p.goto(process.env.AFTERGLOW_URL||'http://localhost:4207/');await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');
  await p.evaluate(()=>{const original=CoupleMoment.prototype.step;CoupleMoment.prototype.step=function(...a){window.__moment=this;return original.apply(this,a);};const catStep=CatLife.prototype.step;CatLife.prototype.step=function(...a){window.__cat=this;this.random=()=>.5;return catStep.apply(this,a);};});await p.clock.runFor(200);
  await p.locator('#detail').click();await p.locator('#mystery-toggle').click();await p.waitForFunction(()=>document.body.dataset.companionId==='mystery');await p.locator('#close').click();
  await p.evaluate(()=>{window.__moment.spawnWait=0;window.__moment.random=()=>0;});await p.clock.runFor(2500);
  assert.equal(await p.locator('body').getAttribute('data-couple-embrace'),'0.000','no hug before girl is seated');assert.equal(await p.locator('body').getAttribute('data-balloons-tied'),'8');
  await p.evaluate(()=>{window.__moment.random=()=>.5;});await p.locator('#seat-action').click();await p.clock.runFor(10000);assert.equal(await p.locator('body').getAttribute('data-action'),'seated');assert(Number(await p.locator('body').getAttribute('data-couple-embrace'))>.96);
  await p.screenshot({path:path.join(out,`embrace-balloons-${width}.png`)});
  if(width===1280){const clip=await p.evaluate(()=>{const c=document.querySelector('#scene'),r=c.getBoundingClientRect(),v=new SceneProjection(c.width,c.height,Number(document.body.dataset.cameraX)),q=v.worldToScreen(620,390);return{x:r.x+q.x/c.width*r.width,y:r.y+q.y/c.height*r.height,width:145*v.s/c.width*r.width,height:126*v.s/c.height*r.height};});await p.screenshot({path:path.join(out,'embrace-close.png'),clip});}
  await p.evaluate(()=>{window.__moment.random=()=>0;window.__moment.releaseWait=0;});await p.clock.runFor(100);assert.equal(await p.locator('body').getAttribute('data-balloons-flying'),'1');
  const flight=await p.evaluate(()=>window.__moment.sample(window.__moment.flying[0]));await p.clock.runFor(7000);const later=await p.evaluate(()=>window.__moment.sample(window.__moment.flying[0]));assert(later.y<flight.y&&Math.abs(later.x-610)<Math.abs(flight.x-610)&&later.scale<flight.scale);
  await p.screenshot({path:path.join(out,`sunset-flight-${width}.png`)});
  await p.evaluate(()=>dispatchEvent(new Event('afterglow-surface-restored')));await p.clock.runFor(100);assert.equal(await p.locator('body').getAttribute('data-scene-state'),'ready');assert(Number(await p.locator('body').getAttribute('data-couple-embrace'))>.95);assert.equal(await p.locator('body').getAttribute('data-balloons-flying'),'1');
  await p.evaluate(()=>window.__cat.start('jump-up',{outerPerch:true,snow:0}));await p.clock.runFor(1600);assert.equal(await p.locator('body').getAttribute('data-balloons-tied'),'0');assert.equal(await p.locator('body').getAttribute('data-balloons-flying'),'8');await p.clock.runFor(3500);await p.screenshot({path:path.join(out,`cat-scatter-${width}.png`)});
  await p.locator('#scene').focus();await p.keyboard.down('ArrowLeft');await p.clock.runFor(1500);await p.keyboard.up('ArrowLeft');assert.equal(await p.locator('body').getAttribute('data-couple-embrace'),'0.000');assert.equal(await p.locator('body').getAttribute('data-action'),'walking');
  await p.locator('#detail').click();await p.locator('#mystery-toggle').click();await p.locator('#close').click();await p.clock.runFor(2500);assert.equal(await p.locator('body').getAttribute('data-balloons-tied'),'0');
  for(const id of ['companion','gem','jj']){await p.locator('#detail').click();await p.locator(`#${id}-toggle`).click();await p.waitForFunction(()=>document.body.dataset.companionId!=='');await p.locator('#close').click();await p.locator('#seat-action').click();await p.clock.runFor(8000);assert.equal(await p.locator('body').getAttribute('data-couple-embrace'),'0.000');}
  assert.deepEqual(errors,[]);report[`${width}x${height}`]={exclusiveHug:true,tiedBalloons:8,releaseContinuous:true,sunsetFlight:true,catCutsAll:true,recovery:true,moveReleases:true,errors};await p.close();
 }
 report.passed=true;await fs.writeFile(path.join(out,'couple-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
