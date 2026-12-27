'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.AFTERGLOW_URL,results={};
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  for(const mode of ['video','interactive','fallback','rejected','cancelled']){
   const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
   p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(mode=>{
    const capture=HTMLCanvasElement.prototype.captureStream;
    window.testTracks=[];
    HTMLCanvasElement.prototype.captureStream=function(...args){const stream=capture.apply(this,args);testTracks.push(...stream.getTracks());return stream;};
    if(mode==='fallback'){
     Object.defineProperty(document,'pictureInPictureEnabled',{value:false});
     Object.defineProperty(window,'documentPictureInPicture',{value:undefined});
    }
    if(mode==='rejected')HTMLVideoElement.prototype.requestPictureInPicture=()=>Promise.reject(new DOMException('Permission denied','NotAllowedError'));
    if(mode==='cancelled')HTMLVideoElement.prototype.requestPictureInPicture=()=>new Promise(r=>window.simulateLate=r);
   },mode);
   await p.goto(base);await p.waitForSelector('body[data-scene-state="ready"]');
   await p.click('#detail');await p.click('#song-toggle');await p.waitForFunction(()=>document.querySelector('audio').currentTime>0);await p.click('#close');
   await p.evaluate(()=>{window.ticks=0;const old=RenderBudget.prototype.record;RenderBudget.prototype.record=function(...args){ticks++;return old.apply(this,args)};});
   const open=async()=>{await p.click('#more-tools');await p.click('#floating-view',{modifiers:mode==='interactive'?['Shift']:[]});};
   const popup=['interactive','fallback'].includes(mode)?p.waitForEvent('popup'):null;
   await open();
   if(mode==='video'){
    await p.waitForFunction(()=>document.pictureInPictureElement&&document.body.dataset.floatingState==='video');
    assert.equal(await p.evaluate(()=>document.pictureInPictureElement.srcObject.getAudioTracks().length),0);
    const read=()=>p.evaluate(()=>({pos:document.querySelector('audio').currentTime,ticks,hidden:document.hidden,v:document.pictureInPictureElement?.currentTime,decoded:document.pictureInPictureElement?.getVideoPlaybackQuality().totalVideoFrames}));
    const start=await read();await p.waitForTimeout(1600);const end=await read();assert(end.pos>start.pos+1&&end.ticks>start.ticks+60&&end.decoded>start.decoded+20);
    const cdp=await p.context().newCDPSession(p);await cdp.send('Page.enable');
    await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
    const hidden=await read();await p.waitForTimeout(1300);const resumed=await read();
    assert(resumed.ticks>hidden.ticks+20&&resumed.decoded>hidden.decoded+10);
    await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
    await p.evaluate(()=>document.exitPictureInPicture());await p.waitForFunction(()=>document.body.dataset.floatingState==='closed');
    await open();await p.waitForFunction(()=>document.pictureInPictureElement);await open();
    await p.waitForFunction(()=>!document.pictureInPictureElement&&document.body.dataset.floatingState==='closed');
    results[mode]={start,end,hidden,resumed};
   }else if(popup){
    const child=await popup;await child.waitForSelector('canvas');await child.waitForTimeout(100);
    const kind=await p.getAttribute('body','data-floating-state');assert.equal(kind,mode==='interactive'?'picture-in-picture':'popup');
    const x=await p.getAttribute('body','data-player-x');await child.keyboard.down('ArrowLeft');await child.waitForTimeout(480);await child.keyboard.up('ArrowLeft');assert(+await p.getAttribute('body','data-player-x')<+x-1);
    const count=await child.locator('audio').count();assert.equal(count,0);
    await child.close();await p.waitForFunction(()=>document.body.dataset.floatingState==='closed');results[mode]={kind,count};
   }else if(mode==='cancelled'){
    await p.waitForFunction(()=>typeof simulateLate==='function');await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));simulateLate({});window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
    await p.waitForTimeout(550);assert(await p.isEnabled('#floating-view'));results[mode]='No orphan';
   }else{
    await p.waitForFunction(()=>!document.querySelector('#floating-view').disabled&&testTracks.length===1);
    assert.equal(await p.getAttribute('#floating-view','aria-pressed'),'false');results[mode]='Denied without freeze';
   }
   assert(await p.evaluate(()=>testTracks.every(t=>t.readyState==='ended')&&!document.querySelector('audio').paused&&document.body.dataset.sceneState==='ready'));
   assert.deepEqual(errors,[]);await p.close();console.log(mode,results[mode]);
  }
  fs.writeFileSync('verification/local-20261218/windows.json',JSON.stringify(results,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

