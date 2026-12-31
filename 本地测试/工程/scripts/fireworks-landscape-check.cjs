'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=process.env.AFTERGLOW_URL||pathToFileURL(path.resolve(__dirname,'../余晖-离线预览.html')).href;
const offline=url.startsWith('file:'),out=path.resolve(__dirname,'../verification/fireworks',offline?'offline':'local');
fs.mkdirSync(out,{recursive:true});
async function run(browser,scenario,w,h){
 const mobile=scenario!=='desktop',key='landscape-'+scenario;
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
 const errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,160)));p.setDefaultTimeout(6800);
 const hit=id=>p.locator('#'+id)[mobile?'tap':'click']();
 const more=async id=>{await hit('more-tools');await hit(id)};
 const wait=fn=>p.waitForFunction(fn);
 if(offline)await p.context().setOffline(true);
 try{
  await p.addInitScript(kind=>{
   let active=null;
   window.records={entered:0,exited:0,locked:[],unlocked:0};
   const model=(o,k,value)=>Object.defineProperty(o,k,{configurable:true,value});
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>active});
   const set=value=>{active=value;document.dispatchEvent(new Event('fullscreenchange'))};
   model(Element.prototype,'webkitRequestFullscreen',undefined);
   model(Element.prototype,'requestFullscreen',kind==='none'?undefined:async()=>{
    records.entered++;
    if(kind==='rejected')throw Error('denied');
    if(kind==='late')await new Promise(r=>window.finishLate=r);
    set(document.documentElement);
   });
   model(document,'exitFullscreen',async()=>{records.exited++;set(null)});
   model(screen.orientation,'lock',async mode=>{
    records.locked.push(mode);
    if(kind==='unlockable')throw Error('locked by OS');
    if(kind==='lateLock')await new Promise(r=>window.finishLate=r);
   });
   model(screen.orientation,'unlock',()=>{records.unlocked++});
  },scenario);
  await p.goto(url);await wait(()=>document.body.dataset.sceneState==='ready');
  assert.equal(await p.evaluate(()=>LakeFireworks.duration),76);
  await p.evaluate(()=>{
   const proto=LakeFireworks.prototype,start=proto.start,step=proto.step,sky=proto.sky;
   const size=()=>{const stage=document.querySelector('#stage');return [stage.clientWidth,stage.clientHeight,document.body.dataset.screenLayout]};
   window.frames=[];window.started=[];window.presentations=[];
   proto.start=function(){window.show=this;started.push(size());return start.call(this,2529)};
   proto.step=function(dt,camera){if(dt>0&&!this.stopping)frames.push([this.elapsed,...size(),performance.now()]);return step.call(this,dt,camera)};
   proto.sky=function(...args){if(this.elapsed>0)presentations.push([this.elapsed,...size()]);return sky.apply(this,args)};
  });
  await p.waitForTimeout(345);
  if(scenario==='portrait'){
   await more('fullscreen');await wait(()=>records.locked.includes('portrait'));
  }
  if(scenario==='quad'||scenario==='single'){
   await hit('four-view');await wait(()=>document.body.dataset.mobileView==='four-seasons');
   if(scenario==='single')await hit('four-view');
  }
  const before=await p.evaluate(()=>[document.body.dataset.season,document.body.dataset.mobileView,!!document.fullscreenElement]);
  await hit('more-tools');
  await p.evaluate(()=>window.clickTime=performance.now());await hit('fireworks');
  if(scenario==='cancel'||scenario==='beforeFuse'){
   // A second tap can land inside the rotation gate, on its release
   // frame, or just after it. Exercise the last case deterministically.
   if(scenario==='beforeFuse')await wait(()=>window.show?.elapsed>.055);
   const status=await p.evaluate(()=>{
    const time=show.elapsed,ignition=show.shots[0].start;
    document.querySelector('#fireworks').click();
    return {time,ignition,active:show.active,pressed:document.querySelector('#fireworks').ariaPressed};
   });
   assert(status.time<status.ignition,scenario+' did not reach the pre-ignition window');
   assert.equal(status.active,false,'a cancelled launch is still borrowing fullscreen');
   assert.equal(status.pressed,'false');
   assert.deepEqual(await p.evaluate(start=>presentations.filter(x=>x[0]>=start),status.ignition),[]);
  } else {
   await wait(()=>window.show?.elapsed>.14);
   const [sw,sh]=await p.evaluate(()=>started[0]);
   if(mobile)assert(sw>sh,scenario+' began before landscape: '+sw+'×'+sh);
   else assert(sw===w&&sh===h);
   assert.equal(await p.getAttribute('body','data-season'),before[0]);
   const timeline=await p.evaluate(()=>[frames[0][4]-clickTime,frames.length]);
   if(mobile)assert(timeline[0]>=75,'must not start in first unstable frame');
   if(['native','horizontal','rejected','none'].includes(scenario)){
    await p.setViewportSize({width:h,height:w});await p.waitForTimeout(260);
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(320);
   }
   if(['none','native','quad','single','keepQuad'].includes(scenario)){
    const original=await p.getAttribute('#four-view','aria-pressed');
    await hit('four-view');await p.waitForTimeout(215);
    assert.notEqual(await p.getAttribute('#four-view','aria-pressed'),original);
    if(scenario!=='keepQuad'){await hit('four-view');await p.waitForTimeout(280);assert.equal(await p.getAttribute('#four-view','aria-pressed'),original)}
    assert(await p.evaluate(()=>document.body.classList.contains('landscape')));
   }
   if(['native','none','horizontal'].includes(scenario)){
    await p.evaluate(()=>{const sh=show.shots[0];show.elapsed=sh.at+1.34*sh.stretch});await p.waitForTimeout(260);
    await p.screenshot({path:path.join(out,key+'.png'),scale:'css'});
   }
   if(['native','portrait','keepQuad','single'].includes(scenario)){
    const locked=await p.evaluate(()=>[document.body.dataset.mobileView,records.exited,records.unlocked]);
    for(const t of [29,35,48,64]){
     await p.evaluate(t=>{show.elapsed=t},t);
     await p.waitForFunction(t=>presentations.some(f=>f[0]>t),t);
     assert.deepEqual(await p.evaluate(()=>[document.body.dataset.mobileView,records.exited,records.unlocked]),locked,
      'landscape was released early at '+t);
     assert(await p.evaluate(()=>show.active&&document.body.classList.contains('landscape')&&document.fullscreenElement!==null));
    }
    await p.evaluate(()=>{show.elapsed=LakeFireworks.duration-.08});
   }else await more('fireworks');
   await wait(()=>!show.active);
  }
  if(['late','lateLock'].includes(scenario))await p.evaluate(()=>finishLate());
  await p.waitForTimeout(440);
  const r=await p.evaluate(()=>({started:started[0],first:frames[0]?.slice(1),samples:presentations.length,frameCount:frames.length,
   firstMs:Math.round((frames[0]?.[4]||clickTime)-clickTime),badFrames:presentations.filter(f=>f[1]<f[2]).length,records,
   after:[document.body.dataset.season,document.body.dataset.mobileView,!!document.fullscreenElement],
   forced:document.body.classList.contains('landscape'),ready:document.body.dataset.sceneState,
   showOn:document.body.classList.contains('sky-show'),pressed:document.querySelector('#fireworks').ariaPressed}));
  assert.deepEqual(errors,[]);assert.equal(r.ready,'ready');assert.equal(r.showOn,false);assert.equal(r.pressed,'false');
  if(mobile)assert.equal(r.badFrames,0,scenario);
  if(scenario==='keepQuad'){assert.equal(r.after[1],'four-seasons');assert(r.forced)}
  else{
   assert.deepEqual(r.after,before,scenario+' must restore each previous mode');
   assert.equal(r.forced,['single','quad'].includes(scenario));
  }
  if(scenario==='native'){assert.deepEqual(r.records.locked,['landscape']);assert.equal(r.records.unlocked,1);assert.equal(r.records.exited,1)}
  if(scenario==='portrait'){assert.equal(r.records.locked.at(-1),'portrait');assert.equal(r.records.exited,0)}
  if(scenario==='desktop')assert.equal(r.records.entered,0);
  if(['late','lateLock'].includes(scenario))assert.equal(r.records.exited,1);
  if(scenario==='lateLock')assert(r.records.unlocked);
  console.log(scenario,r.started,r.firstMs+'ms',r.after,'PASS');return {...r,scenario};
 }catch(e){
  await p.screenshot({path:path.join(out,key+'-failed.png'),scale:'css'}).catch(()=>{});
  console.error(scenario,errors);throw e;
 }finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
 const report=[];
 try{
  for(const [scenario,w=390,h=844] of [['none',320,568],['native'],['rejected'],['unlockable'],['horizontal',844,390],['quad'],['single'],['keepQuad'],['portrait'],['late'],['lateLock'],['cancel'],['beforeFuse'],['desktop',500,702]]){
   if(!process.env.FW_MOBILE_CASES||process.env.FW_MOBILE_CASES.split(',').includes(scenario))report.push(await run(b,scenario,w,h));
  }
  fs.writeFileSync(path.join(out,'landscape.json'),JSON.stringify(report,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1});
