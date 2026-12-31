'use strict';
// Exercise native touch events, not dispatched input values. In a CSS-rotated
// viewport a range moves down the screen while the thumb moves right in scene.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=process.env.AFTERGLOW_URL||pathToFileURL(path.resolve(__dirname,'../余晖-离线预览.html')).href;
const offline=url.startsWith('file:');
const out=process.env.AFTERGLOW_CHECK_OUTPUT||path.resolve(__dirname,'../verification/fireworks',offline?'offline':'local');
const rows=[];
async function swipe(page,selector,from,to){
 const track=await page.evaluate(selector=>{
  const el=document.querySelector(selector),r=el.getBoundingClientRect();
  if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==el)throw Error('Obstructed '+selector);
  return {x:r.x,y:r.y,w:r.width,h:r.height,turned:getComputedStyle(document.querySelector('#stage')).transform!=='none'};
 },selector);
 const {x,y,w,h,turned}=track,cdp=await page.context().newCDPSession(page);
 try{
  for(let i=0;i<=8;i++){
   const f=from+(to-from)*i/8;
   await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
    touchPoints:[{id:1,x:x+w*(turned?.5:f),y:y+h*(turned?f:.5)}]});
   await page.waitForTimeout(20);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }finally{await cdp.detach()}
 return Number(await page.inputValue(selector));
}
// A void-returning WebKit request can complete after the show was cancelled.
function fullscreenModel(mode){
 const value=(object,key,value)=>Object.defineProperty(object,key,{configurable:true,value});
 value(Element.prototype,'requestFullscreen',undefined);
 value(Element.prototype,'webkitRequestFullscreen',undefined);
 if(!mode)return;
 let active=null;
 window.log=[];
 Object.defineProperty(document,'webkitFullscreenElement',{configurable:true,get:()=>active});
 const change=el=>{active=el;document.dispatchEvent(new Event('webkitfullscreenchange'))};
 value(document,'exitFullscreen',undefined);
 value(document,'webkitExitFullscreen',()=>{log.push('exit');change(null)});
 value(Element.prototype,'webkitRequestFullscreen',function(){
  log.push('request');
  window.enter=()=>{log.push('enter');change(this)};
  if(mode!=='cancel')setTimeout(enter,55);
 });
 value(screen.orientation,'lock',async key=>{
  log.push(active?key:'premature lock');if(!active)throw Error('not in fullscreen');
 });
 value(screen.orientation,'unlock',()=>log.push('unlock'));
}
async function check(browser,width,height,mode=''){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const row={width,height,mode:mode||'css',errors:[]};rows.push(row);
 p.setDefaultTimeout(9000);p.on('pageerror',e=>row.errors.push(e.message.slice(0,180)));
 const tap=id=>p.locator('#'+id).tap(),more=async id=>{await tap('more-tools');await tap(id)};
 const wait=fn=>p.waitForFunction(fn);
 try{
  if(offline)await p.context().setOffline(true);
  await p.addInitScript(fullscreenModel,mode);
  await p.goto(url);await wait(()=>document.body.dataset.sceneState==='ready'&&!document.querySelector('#loading'));
  if(mode==='portrait'){await more('fullscreen');await wait(()=>log.includes('portrait'))}
  await more('fireworks');await wait(()=>document.body.classList.contains('sky-show'));
  if(!mode){
   const rotated=width<=height;
   row.layout=await p.getAttribute('body','data-screen-layout');
   assert.equal(row.layout,rotated?'landscape-css':'landscape');
   const r=await p.locator('#scene').boundingBox();
   await p.touchscreen.tap(r.x+r.width*(rotated?.28:.3),r.y+r.height*(rotated?.30:.72));
   row.ripples=await p.evaluate(()=>SceneEvents.controller.m.waterTouch.points.length);
   assert.equal(row.ripples,1,'water touch in rotated coordinates');
   row.spring=await swipe(p,'#season-range',.93,.05);
   row.winter=await swipe(p,'#season-range',.05,.98);
   assert(row.spring<16&&row.winter>284,'season drag did not follow the finger');
   await more('local-debug-launch');await p.waitForTimeout(290);
   await p.locator('#debug-fish-height').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   row.fish=await swipe(p,'#debug-fish-height',.20,.96);
   assert.equal(row.fish,35);assert.equal(await p.textContent('#debug-fish-value'),'35');
   await tap('local-debug-close');await tap('detail');await p.waitForTimeout(280);
   row.clipped=await p.evaluate(()=>[...document.querySelectorAll('#portrait button')]
    .filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)).map(e=>e.id));
   assert.deepEqual(row.clipped,[],'clipped character controls');
   await tap('close');
  }else if(mode!=='cancel')await wait(()=>log.includes('landscape'));
  await more('fireworks');await wait(()=>!document.body.classList.contains('sky-show'));
  if(mode==='cancel')await p.evaluate(()=>enter());
  if(mode){
   if(mode==='portrait'){
    await wait(()=>log.at(-1)==='portrait'&&log.includes('landscape'));
    assert(await p.evaluate(()=>!!document.webkitFullscreenElement));
    await more('fullscreen');
   }
   await wait(()=>!document.webkitFullscreenElement&&log.includes('exit'));
   row.events=await p.evaluate(()=>log);
   assert(!row.events.includes('premature lock'));
   assert.equal(row.events.filter(x=>x==='exit').length,1);
   if(mode==='cancel')assert.deepEqual(row.events,['request','enter','exit']);
  }
  assert.equal(await p.getAttribute('body','data-screen-layout'),'single');
  assert.equal(await p.getAttribute('body','data-mobile-view'),'portrait');
  assert.deepEqual(row.errors,[]);row.passed=true;console.log(width,height,row.mode,'PASS');
 }catch(e){row.failure=e.message.slice(0,360);throw e}finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
 try{
  for(const size of [[390,844],[320,568],[540,540],[844,390],[568,320]])await check(browser,...size);
  for(const mode of ['async','cancel','portrait'])await check(browser,390,844,mode);
 }finally{
  await browser.close();fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'touch.json'),JSON.stringify(rows,null,2)+'\n');
 }
})().catch(e=>{console.error(e.stack?.slice(0,680));process.exitCode=1});
