import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),out=path.resolve(process.env.AFTERGLOW_CHECK_OUTPUT||'verification/playback-performance');await fs.mkdir(out,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined}),errors=[];
try{const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{const old=document.createElement.bind(document);window.__canvases=0;document.createElement=function(tag,...a){if(tag.toLowerCase()==='canvas')window.__canvases++;return old(tag,...a);};});if(process.env.AFTERGLOW_BASELINE_APP)await p.route('**/app.js',async r=>r.fulfill({contentType:'text/javascript',body:await fs.readFile(process.env.AFTERGLOW_BASELINE_APP,'utf8')}));await p.goto(process.env.AFTERGLOW_URL||'http://localhost:4173');await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');await p.locator('#detail').click();
 for(const [button,id] of [['#gem-toggle','gem'],['#companion-toggle','xue'],['#mystery-toggle','mystery']]){await p.locator(button).click();await p.waitForFunction(id=>document.body.dataset.companionId===id,id);}
 await p.locator('#song-toggle').click();await p.waitForFunction(()=>{const a=document.querySelector('#scene-music');return a.readyState>=3&&!a.paused;});await p.locator('#close').click();await p.locator('#seat-action').click();await p.waitForFunction(()=>document.body.dataset.action==='seated'&&Number(document.body.dataset.headLean)>.96);await p.locator('#four-view').click();await p.waitForFunction(()=>document.body.dataset.seasonReveal==='1.000');
 if(process.env.AFTERGLOW_BALLOONS_STRESS==='1'){
  await p.evaluate(()=>{const step=CoupleMoment.prototype.step;CoupleMoment.prototype.step=function(...a){window.__stressMoment=this;return step.apply(this,a);};});await p.waitForTimeout(100);
  await p.evaluate(()=>{const c=window.__stressMoment,v={present:true,seated:true,bench:678,sunX:610};c.random=()=>0;c.tethered.length=c.flying.length=0;c.spawnBalloons(v);c.releaseWait=0;c.step(.016,v);c.random=()=>.5;});
  await p.waitForFunction(()=>document.body.dataset.balloonsTied==='7'&&document.body.dataset.balloonsFlying==='1');
 }
 // SeasonWorld only creates the pool once the summer lilies have had
 // four active seconds. Observe the first allocation and then require
 // that both the canvas and the number allocated stay fixed throughout.
 const warmup=await p.evaluate(async()=>{
  const original=SeasonWorld.prototype.drawKoi;
  const start=window.__canvases;
  const result=await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('No live summer pool')),20000);
   SeasonWorld.prototype.drawKoi=function(...args){
    const value=original.apply(this,args);
    const pond=this.ecology?.pond;
    if(pond&&!window.__observedPond){
     clearTimeout(timeout);
     window.__observedPond=pond.canvas;
     window.__pondGeneration=SceneSurface.generation;
     window.__koiPasses=0;
     window.__koiChanged=false;
     resolve({allocated:window.__canvases-start,w:pond.canvas.width,h:pond.canvas.height});
    }
    if(pond){window.__koiPasses++;if(pond.canvas!==window.__observedPond||SceneSurface.generation!==window.__pondGeneration)window.__koiChanged=true;}
    return value;
   };
  });
  return result;
 });
 assert.equal(warmup.w,336);assert.equal(warmup.h,144);assert(warmup.allocated<=1);
 const before=await p.evaluate(()=>({canvases:window.__canvases,nodes:document.querySelectorAll('*').length,audio:document.querySelectorAll('audio').length}));for(let n=0;n<20;n++)await p.evaluate(()=>{for(let i=0;i<20;i++)document.querySelector('#four-view').click();});await p.waitForTimeout(400);assert.deepEqual(await p.evaluate(()=>({canvases:window.__canvases,nodes:document.querySelectorAll('*').length,audio:document.querySelectorAll('audio').length})),before);
 await p.evaluate(()=>{const old=RenderBudget.prototype.record;window.__renderStats={frames:0,total:0,max:0};RenderBudget.prototype.record=function(ms,...a){const s=window.__renderStats;s.frames++;s.total+=ms;s.max=Math.max(s.max,ms);return old.call(this,ms,...a);};window.__mediaStalls=0;const audio=document.querySelector('#scene-music');audio.addEventListener('stalled',()=>window.__mediaStalls++);});
 const start=await p.evaluate(()=>({wall:performance.now(),audio:document.querySelector('#scene-music').currentTime}));await p.waitForTimeout(10000);const end=await p.evaluate(()=>({wall:performance.now(),audio:document.querySelector('#scene-music').currentTime,paused:document.querySelector('#scene-music').paused,error:document.querySelector('#scene-music').error?.code||0,stalls:window.__mediaStalls,stats:window.__renderStats,canvases:window.__canvases}));const seconds=(end.wall-start.wall)/1000,advance=end.audio-start.audio;assert(!end.paused&&end.error===0);assert(advance>=seconds*.8,'music must advance continuously under Canvas workload');assert.equal(end.canvases,before.canvases);assert(end.stats.frames>seconds*15,'scene must keep rendering');
 const koi=await p.evaluate(()=>({frames:window.__koiPasses,changed:window.__koiChanged}));
 console.log('Before loss',koi);assert(!koi.changed&&koi.frames>60,'summer pool must be reused');
 // A context restore must be allowed to rebuild the pool. It must settle
 // to a single canvas again, without carrying the lost graphics resource.
 // Fence the last old frame and the restore signal in the same event-loop turn.
 const previousGeneration=await p.evaluate(()=>{
  const before=SceneSurface.generation;
  window.__oldPond=window.__observedPond;
  window.__koiPasses=0;
  window.__observedPond=null;
  dispatchEvent(new Event('afterglow-surface-restored'));
  return before;
 });await p.waitForTimeout(500);assert.equal(await p.locator('body').getAttribute('data-scene-state'),'ready');assert.equal(await p.locator('body').getAttribute('data-companion-id'),'mystery');assert(await p.locator('#scene-music').evaluate(a=>!a.paused));await p.screenshot({path:path.join(out,'playing-four-seasons.png')});
 await p.waitForFunction(()=>window.__koiPasses>=8,null,{timeout:16000});
 const restoredPool=await p.evaluate(()=>({frames:__koiPasses,changed:__koiChanged,first:__pondGeneration,last:SceneSurface.generation,rebuilt:__observedPond!==__oldPond}));
 console.log('After recovery',restoredPool);assert(!restoredPool.changed);
 assert.equal(restoredPool.first,previousGeneration+1);
 assert.equal(restoredPool.last,restoredPool.first);
 assert(restoredPool.rebuilt,'restored surface must own its own pond');
 const report={warmup,koi,restoredPool,toggleCount:400,stableResources:before,realTimeSeconds:seconds,audioAdvanceSeconds:advance,mediaStalls:end.stalls,observedFramesPerSecond:end.stats.frames/seconds,meanPaintMilliseconds:end.stats.total/end.stats.frames,maxPaintMilliseconds:end.stats.max,graphicsRecovery:true,errors};assert.deepEqual(errors,[]);report.passed=true;await fs.writeFile(path.join(out,'playback-performance-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
