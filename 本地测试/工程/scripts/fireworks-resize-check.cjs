'use strict';
// Exercise the delivered bundle, including when focus remains on the season slider.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const url=process.env.AFTERGLOW_URL||'http://127.0.0.1:7786/';
const out=path.join(__dirname,'../verification/fireworks',process.env.STAGE?.startsWith('fw-ember-')?'ember':'wake');
async function run(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
 const errors=[],log={mobile,errors,targets:[],keys:[]};
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>errors.push(e.message));
 try{
 await p.addInitScript(()=>{
  for(const prop of ['requestFullscreen','webkitRequestFullscreen'])Object.defineProperty(Element.prototype,prop,{value:undefined});
 });
 await p.goto(url);await p.waitForSelector('body[data-scene-state=ready]');await p.waitForTimeout(500);
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']();
 const launch=async()=>{await press('more-tools');await press('fireworks');await p.waitForFunction(()=>window.fx?.elapsed>1.07&&!fx.stopping)};
 await p.evaluate(()=>{const P=LakeFireworks.prototype,f=P.start;P.start=function(...args){window.fx=this;return f.apply(this,args)}});
 if(!mobile){
  // On a narrow desktop the cat can lie beyond the camera. Its invisible
  // hot spot must not steal keyboard focus or scroll the whole stage.
  await p.waitForFunction(()=>!document.querySelector('#cat-interact').hidden);
  log.cat=[];
  for(const [width,height] of [[320,900],[560,650],[1280,720]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(425);
   log.cat.push(await p.evaluate(()=>{
    const cat=document.querySelector('#cat-interact'),stage=document.querySelector('#stage');
    const b=cat.getBoundingClientRect(),s=stage.getBoundingClientRect();
    cat.focus({preventScroll:true});
    const focused=document.activeElement===cat;
    const hit=cat.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
    const inside=b.left>=s.left-.1&&b.right<=s.right+.1;
    const result={width:innerWidth,focused,inside,hit,x:b.left};
    cat.blur();return result;
   }));
  }
  await press('four-view');await p.waitForTimeout(1250);
 }
 await launch();
 if(mobile){
  for(const [width,height] of [[375,375],[325,353],[394,420],[432,369],[390,844],[844,390],[320,568],[390,844]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(235);
   const blocked=await p.evaluate(()=>{
    const bad=[];
    for(const n of document.querySelectorAll('.top button,#season-range,#left,#right,#seat-action,#cat-interact')){
     if(!n.offsetWidth||n.closest('[inert]')||getComputedStyle(n).visibility==='hidden')continue;
     const b=n.getBoundingClientRect(),el=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
     if(!n.contains(el))bad.push([n.id,el?.id]);
    }
    return bad;
   });
   log.targets.push({width,height,blocked});
  }
 }
 await press('more-tools');await p.keyboard.press('Escape');
 log.drawerOnly=await p.evaluate(()=>fx.active&&!fx.stopping&&document.querySelector('#tool-drawer').hidden);
 for(const id of ['season-range','scene']){
  await p.locator('#'+id).focus();await p.keyboard.press('Escape');
  const state=await p.evaluate(()=>{
   const b=document.querySelector('#show-audio'),menu=document.querySelector('#more-tools');
   menu.click();const audible=!!b.offsetWidth&&!b.disabled;menu.click();
   return {stopped:!fx.active||fx.stopping,audible,quad:document.body.classList.contains('quad')};
  });
  log.keys.push({id,...state});
  if(!state.stopped)await p.evaluate(()=>document.querySelector('#fireworks').click());
  await p.waitForFunction(()=>!fx.active);
  if(id==='season-range')await launch();
 }
 log.recovered=await p.evaluate(()=>document.body.dataset.sceneState==='ready'&&!document.body.classList.contains('sky-show'));
 return log;
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 const records=[await run(browser,true),await run(browser,false)];
 fs.mkdirSync(out,{recursive:true});
 const label=url.startsWith('file:')?'offline':'local';
 fs.writeFileSync(path.join(out,label+'-resize.json'),JSON.stringify(records,null,2));
 console.log(JSON.stringify(records));
 for(const r of records){
  if(!r.mobile){
   assert(!r.cat[0].focused&&!r.cat[0].hit,'offstage cat received focus');
   assert(r.cat.slice(1).every(c=>c.inside&&c.focused&&c.hit),'cat target clipped or lost after resize');
  }
  assert(!r.errors.length&&r.drawerOnly&&r.recovered);
  assert(r.keys.every(k=>k.stopped&&!k.audible&&k.quad===!r.mobile));
  assert(r.targets.every(t=>t.blocked.length===0));
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
