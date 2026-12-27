'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const errors=[];
  for(const [width,height] of [[390,844],[320,568]]){
   for(const roll of [1,0]){
    const mobile=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.addInitScript(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error('native fullscreen unavailable'))});
    await mobile.clock.install();await mobile.goto(process.env.AFTERGLOW_URL);
    await mobile.waitForFunction(()=>document.body.dataset.sceneState==='ready');
    await mobile.evaluate(roll=>{window.SceneEvents.controller.m.rest.random=()=>roll},roll);
    await mobile.clock.runFor(1500);
    await mobile.locator('#four-view').click();await mobile.clock.runFor(3200);
    const read=()=>mobile.evaluate(()=>{const data=document.body.dataset;return {view:data.view,x:+data.playerX,rest:data.restAction,action:data.action,rising:data.restRecovering}});
    const before=await read();
    assert.equal(before.view,'four-seasons');
    const right=await mobile.locator('#right').boundingBox();
    await mobile.mouse.move(right.x+right.width/2,right.y+right.height/2);await mobile.mouse.down();await mobile.clock.runFor(800);
    const early=await read();
    await mobile.clock.runFor(1000);
    const late=await read();await mobile.mouse.up();
    console.log(width,roll,before.rest,early.action,early.rising,late.action,late.x-before.x);
    assert.equal(before.rest,roll?'none':'crouch');
    if(roll)assert(early.action==='walking'&&early.x>before.x);
    else assert(early.rising==='true'||early.action==='walking');
    assert.equal(late.action,'walking');assert(late.x>before.x&&late.rest==='none');
    await mobile.close();
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
