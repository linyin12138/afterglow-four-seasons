'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const dir=path.resolve(__dirname,'../verification/waterlife/stance');fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const metrics=[];
 try{for(const mobile of [false,true]){
  const viewport=mobile?{width:390,height:844}:{width:1440,height:810};
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AFTERGLOW_URL);await p.waitForSelector('body[data-scene-state="ready"][data-quality="detail"]');
  await p.waitForTimeout(800);
  const data=await p.evaluate(async()=>{
   const rest=LocalDebug.controller.m.rest;
   const rig=PixelRig.prototype,draw=rig.foldDown,work=[],timestamps=[],slow=[],restFrames=[],upFrames=[],downFrames=[];
   rig.foldDown=function(g,pose){
    const start=performance.now();const result=draw.apply(this,arguments);
    const took=performance.now()-start;
    if(!pose.bend)return result;
    if(took>6)slow.push({time:+rest.time.toFixed(3),took});
    work.push(took);
    return result;
   };
   const started=performance.now();
   LocalDebug.controller.crouch(5,'累了');
   await new Promise((resolve,reject)=>{
    let prev=0;
    function onFrame(ts){
     if(!rest.action){resolve();return;}
     if(ts-started>11000){reject(Error('long rest'));return;}
     if(prev&&rest.bend>0)(rest.bend===1?restFrames:rest.rise>0?upFrames:downFrames).push(ts-prev);
     timestamps.push(ts);prev=ts;requestAnimationFrame(onFrame);
    }
    requestAnimationFrame(onFrame);
   });
   const measure=xs=>{
    xs.sort((u,v)=>u-v);
    const mean=xs.reduce((a,v)=>a+v,0)/xs.length;
    return {n:xs.length,avg:+mean.toFixed(3),p95:+xs[Math.floor(xs.length*.95)].toFixed(3),max:+xs.at(-1).toFixed(3)};
   };
   return {canvas:[scene.width,scene.height],duration:+(timestamps.at(-1)-timestamps[0]).toFixed(3),work:measure(work),down:measure(downFrames),pause:measure(restFrames),up:measure(upFrames),slow:slow.slice(0,6)};
  });
  assert.deepEqual(errors,[]);assert(data.work.n>30&&data.work.avg<6&&data.duration>7050&&data.duration<8200);
  metrics.push({viewport,...data,errors});console.log(viewport,data);await p.close();
 }}finally{await browser.close();fs.writeFileSync(path.join(dir,'runtime.json'),JSON.stringify(metrics,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1});
