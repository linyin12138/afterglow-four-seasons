'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE);
const dir='verification/local-20261218/frames',path=require('node:path');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),results=[];
 try{
 for(const phone of [false,true])for(const version of process.env.AFTERGLOW_BASELINE?['old','new']:['new']){
  const width=phone?390:1280,height=phone?844:720;
  const p=await b.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.addInitScript(()=>{Math.random=()=>.5;HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error('Use CSS landscape'));});
  if(version==='old')await p.route('**/*',async r=>{
   const u=new URL(r.request().url()),name=decodeURIComponent(u.pathname).slice(1)||'index.html',target=path.resolve(process.env.AFTERGLOW_BASELINE,name);
   if(!target.startsWith(path.resolve(process.env.AFTERGLOW_BASELINE)+path.sep)||!fs.existsSync(target))return r.abort();
   return r.fulfill({path:target,contentType:name.endsWith('m4a')?'audio/mp4':name.endsWith('js')?'application/javascript':name.endsWith('png')?'image/png':'text/html'});
  });
  // Match the old fixed autumn without installing a virtual animation clock.
  await p.addInitScript(()=>{Date.prototype.getMonth=()=>9;});
  await p.goto(version==='old'?'https://baseline.invalid/':process.env.AFTERGLOW_URL);
  await p.waitForSelector('body[data-scene-state="ready"]');
  assert(await p.evaluate(()=>String(requestAnimationFrame).includes('[native code]')),'benchmark requires a native RAF');
  await p.click('#detail');await p.click('#song-toggle');await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);await p.click('#close');
  await p.evaluate(()=>{window.frameProbe={times:[],costs:[],stalls:0};const rec=RenderBudget.prototype.record;RenderBudget.prototype.record=function(ms,dt){frameProbe.times.push(performance.now());frameProbe.costs.push(ms);return rec.call(this,ms,dt)};document.querySelector('audio').addEventListener('stalled',()=>frameProbe.stalls++);});
  for(const four of [false,true]){
   if(four){await p.click('#four-view');await p.waitForFunction(()=>document.body.dataset.seasonReveal==='1.000');}
   await p.waitForTimeout(600);
   const begin=await p.evaluate(()=>{frameProbe.times.length=frameProbe.costs.length=0;return {time:performance.now(),pos:document.querySelector('audio').currentTime};});
   for(const key of ['ArrowLeft','ArrowRight','ArrowLeft','ArrowRight']){await p.keyboard.down(key);await p.waitForTimeout(1080);await p.keyboard.up(key);}
   const data=await p.evaluate(start=>{const a=document.querySelector('audio'),c=document.querySelector('#scene'),s=frameProbe,elapsed=(performance.now()-start.time)/1000,delta=s.times.slice(1).map((t,i)=>t-s.times[i]),q=(arr,frac)=>+arr.sort((a,b)=>a-b)[Math.floor(arr.length*frac)].toFixed(2);return {fps:+(s.times.length/elapsed).toFixed(2),frames:s.times.length,p95Interval:q(delta,.95),p95Draw:q(s.costs,.95),stalls:s.stalls,seconds:+elapsed.toFixed(2),music:+(a.currentTime-start.pos).toFixed(2),backing:[c.width,c.height],season:document.body.dataset.season};},begin);
   console.log('native clock',version,width,four,data.seconds,data.music,data.stalls);
   assert.equal(data.season,'秋');assert.equal(data.stalls,0);assert(Math.abs(data.seconds-data.music)<.25);assert(data.frames>60);assert.deepEqual(errors,[]);
   results.push({version,width,height,four,...data,errors});console.log(version,width,four?'four':'one',data.fps,data.p95Interval,data.stalls);
   if(version==='new')await p.screenshot({path:dir+'/'+width+'-'+(four?'panorama':'single')+'.png',scale:'css'});
  }
  await p.close();
 }
 fs.writeFileSync(dir+'/comparison.json',JSON.stringify(results,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
