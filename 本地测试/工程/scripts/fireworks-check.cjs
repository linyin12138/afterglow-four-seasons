'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const target=process.env.AFTERGLOW_URL||'http://127.0.0.1:7786/';
const out=process.env.AFTERGLOW_FIREWORKS_DIR||path.join(__dirname,'../verification/fireworks',target.startsWith('file:')?'offline':'local');
fs.mkdirSync(out,{recursive:true});
async function run(b,width,height,mobile,month,reduced=false){
 const name=width+'x'+height+(reduced?'-reduced':'');
 const p=await b.newPage({viewport:{width,height},acceptDownloads:true,isMobile:mobile,hasTouch:mobile,
  deviceScaleFactor:mobile?2:1,reducedMotion:reduced?'reduce':'no-preference'});
 const errors=[],network=[],log={name,errors,network};
 p.on('pageerror',e=>errors.push(String(e.message).slice(0,280)));
 p.on('request',r=>{if(/^https?:/.test(r.url())&&(!target.startsWith('http')||new URL(target).origin!==new URL(r.url()).origin))network.push(new URL(r.url()).origin)});
 p.setDefaultTimeout(8500);
 const hit=id=>p.locator('#'+id)[mobile?'tap':'click']();
 const wait=fn=>p.waitForFunction(fn);
 const menu=async id=>{await hit('more-tools');await hit(id)};
 const snap=async label=>p.screenshot({path:path.join(out,name+'-'+label+'.png'),scale:'css'});
 const advance=async t=>{
  await p.evaluate(t=>{const s=window.show;window.jump=t;window.lastSky=-1;if(t<s.elapsed)throw Error('backwards time '+s.elapsed+' -> '+t)},t);
  await wait(()=>window.lastSky>=window.jump-.001);
 };
 try{
  await p.clock.setFixedTime(new Date(2026,month-1,10,18));
  await p.goto(target,{waitUntil:'load'});await wait(()=>document.body.dataset.sceneState==='ready');
  await p.waitForTimeout(410);
  log.season=await p.getAttribute('body','data-season');
  assert.equal(log.season,'春夏秋冬'[Math.floor(month/3)-1]);
  assert.equal(await p.getAttribute('#fireworks','aria-pressed'),'false');
  assert(!await p.locator('#fireworks').isVisible());
  assert.equal(await p.locator('.top button:visible').count(),4);
  await p.evaluate(()=>{
   const proto=LakeFireworks.prototype,start=proto.start,step=proto.step,sky=proto.sky;
   window.jump=0;window.lastSky=-1;window.bad=0;window.checks=0;window.peak=0;
   proto.start=function(){window.show=this;return start.call(this,2529)};
   proto.step=function(dt,cx){return step.call(this,window.jump>0&&!this.stopping?Math.max(0,window.jump-this.elapsed):dt,cx)};
   proto.sky=function(...args){
    sky.apply(this,args);
    window.checks++;
    if(!Number.isFinite(this.dim)||!Number.isFinite(this.mix)||this.lights.some(l=>!Number.isFinite(l.x+l.y+l.strength+l.depth)))window.bad++;
    window.peak=Math.max(window.peak,this.lights.length);
    window.lastSky=this.elapsed;
   };
  });
  if(width===1280){
   await hit('seat-action');await wait(()=>document.body.dataset.action==='seated');
   await hit('detail');await hit('mystery-toggle');await hit('song-toggle');
   await wait(()=>document.getElementById('scene-music').currentTime>.12);
   await p.keyboard.press('Escape');await wait(()=>document.body.dataset.companionId==='mystery');
   await p.locator('#more-tools').focus();await p.keyboard.press('ArrowDown');
   await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.id),'fireworks');
   await snap('menu');await p.keyboard.press('Enter');
  }else{
   await hit('more-tools');await p.waitForTimeout(260);await snap('menu');await hit('fireworks');
  }
  await wait(()=>window.show?.active&&window.show.elapsed>.1);
  assert.equal(await p.getAttribute('#fireworks','aria-pressed'),'true');
  assert.equal(await p.getAttribute('#more-tools','aria-expanded'),'false');
  const score=await p.evaluate(()=>({
   duration:LakeFireworks.duration,
   fans:show.jets.map(f=>f.start),
   shots:show.shots.map(({cue,at,start,stretch,up,wait,r,solo,type,last})=>({cue,at,start,stretch,up,wait,r,solo,type,last}))
  }));
  assert.equal(score.duration,76);
  const shots=score.shots,solos=shots.filter(s=>s.solo),finale=shots.find(s=>s.last);
  assert.deepEqual(solos.map(s=>[s.at,s.stretch]),[[2.56,1.36],[62.12,1.36]]);
  assert.equal(finale.at,68.6);assert.equal(finale.cue,41.91);
  assert(!finale.solo&&shots.every(s=>s.start<s.at&&s.at<score.duration&&s.stretch>0));
  const cue=t=>shots.find(s=>s.cue===t);
  const after=(s,age)=>+(s.at+age*s.stretch).toFixed(4);
  const ring=cue(21.39),early=shots.filter(s=>s.at<28),late=shots.filter(s=>s.at>36.5);
  assert.deepEqual([ring.start,ring.up,ring.wait,ring.at],[32,2.5,2,36.5]);
  assert(ring.r>136,'featured shell is still the old small ring');
  assert(early.length>22&&late.length>42,'missing extra bursts before or after the pause');
  assert(shots.every(s=>s.at<28||s.at>=36.5),'a break interrupted the pause');
  assert(shots.every(s=>s.start<28||s===ring||s.start>=36.5),'an extra lift interrupted the solo');
  assert(score.fans.every(t=>t<28||t>=36.5),'a bank fan interrupted the pause');
  const shifted=t=>+(t+1.75+.1*(t-7.13)+(t>=23.46?12:0)).toFixed(3);
  for(const t of [7.13,8.91,11.85,18.87,20.43,23.46,26.75,31.72,37.33,40.88,41.64]){
   assert(Math.abs(cue(t).at-shifted(t))<1e-6,'unshifted cue '+t);
  }
  for(const t of [23.82,29.92,31.53,28.77,34.39,35.02,37.25,38.12,40.91,41.27,42.31]){
   assert(score.fans.some(start=>Math.abs(start-shifted(t))<1e-6),'unshifted bank fan '+t);
  }
  assert.notEqual(cue(37.33).type,solos[0].type,'the late group reused the opening flower');
  log.timeline={duration:score.duration,solos,ring,finale,shots:shots.length,early:early.length,late:late.length,fans:score.fans.length};
  await advance(after(solos[0],.79));await snap('first');
  log.first=await p.evaluate(()=>{
   const s=window.show,v=s.view,geo=LakeFireworks.geometry(s.shots[0],v);
   const icons=['detail','hide','four-view','more-tools','season-range','season-auto','left','right'];
   return {inside:(v.ox+geo.x*v.s)/v.W,height:(v.oy+geo.y*v.s)/v.H,
    launched:s.shots.filter(q=>q.start<=s.elapsed).map(q=>q.type),
    fans:s.jets.filter(q=>q.start<=s.elapsed).length,lights:s.lights.length,glow:s.refill.length,
    dim:s.dim,reduced:s.reduced,
    audio:document.querySelector('#scene-music').paused,
    blocked:icons.filter(id=>{
     const n=document.getElementById(id),r=n.getBoundingClientRect();
     return r.width&&r.height&&!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })};
  });
  assert.deepEqual(log.first.blocked,[]);assert.equal(log.first.reduced,reduced);
  assert.equal(log.first.audio,width!==1280);
  // The luminous grains have their own measured source. One shell
  // contributes a direct flash and a moving return from the sparks.
  assert.deepEqual(log.first.launched,['crown'],'the first break must be a solo');
  assert.equal(log.first.fans,0);assert.equal(log.first.glow,1);assert.equal(log.first.lights,2);
  assert(log.first.inside>.25&&log.first.inside<.65);
  if(width===1280){
   const download=p.waitForEvent('download');
   await menu('photo');const file=await download;
   await file.saveAs(path.join(out,name+'-camera.png'));
   assert.equal(await file.failure(),null);
   assert(fs.statSync(path.join(out,name+'-camera.png')).size>10000);
   await hit('detail');
   await wait(()=>document.getElementById('portrait').open);
   const paused=await p.evaluate(()=>show.elapsed);
   await p.waitForTimeout(270);
   assert.equal(await p.evaluate(()=>show.elapsed),paused);
   await hit('song-toggle');await hit('close');
   await p.evaluate(()=>{window.jump=0});await p.waitForFunction(t=>show.elapsed>t&&!document.querySelector('#portrait').open,paused);
   await wait(()=>document.querySelector('#scene-music').paused);
   assert.equal(await p.getAttribute('body','data-companion-id'),'mystery');
   await hit('seat-action');await wait(()=>document.body.dataset.action!=='seated');
  }
  await hit('hide');assert(await p.locator('#ui').evaluate(n=>n.classList.contains('quiet')));
  await hit('wake');await wait(()=>!document.querySelector('#ui').classList.contains('quiet'));
  await p.locator('#season-range').fill('100');
  await wait(()=>document.body.dataset.season==='夏');
  await advance(after(cue(11.85),1.13));assert(await p.evaluate(()=>show.lights.length>1));
  await snap('splits');
  if(width===390||width===1280){
   const flipped=width===390?{width:844,height:390}:{width:365,height:800};
   await p.setViewportSize(flipped);
   await p.waitForTimeout(570);
   log.reframe=await p.evaluate(()=>{
    const v=show.view,sh=show.shots.find(s=>s.type==='stars'),geo=LakeFireworks.geometry(sh,v);
    return (geo.x*v.s+v.ox)/v.W;
   });assert(log.reframe>.38&&log.reframe<.61);
   await snap('rotated');await p.setViewportSize({width,height});await p.waitForTimeout(380);
  }
  await hit('four-view');await wait(()=>document.querySelector('#four-view').ariaPressed==='true');
  await p.waitForTimeout(640);
  await advance(31.99);
  assert(await p.evaluate(()=>show.active&&show.shots.find(s=>s.cue===21.39).camera===null));
  await advance(33.75);
  assert(await p.evaluate(()=>show.lights.length>0),'the isolated lift is missing');
  if(width===1280)await snap('lift');
  await advance(36.49);
  assert(await p.evaluate(()=>show.active&&!show.lights.length&&!show.refill.length),'light leaked into the hold');
  if(width===1280)await snap('hold');
  await advance(after(ring,.56));await snap('four');
  assert(await p.evaluate(()=>show.lights.length>0&&show.refill.length>0),'featured shell failed to break');
  assert.equal(await p.getAttribute('#fireworks','aria-pressed'),'true');
  await advance(48);
  assert(await p.evaluate(()=>show.active&&show.dim>.5&&document.body.classList.contains('sky-show')));
  await advance(after(cue(31.72),.18));
  await p.evaluate(()=>document.getElementById('scene').dispatchEvent(new Event('contextlost',{cancelable:true})));
  await p.waitForTimeout(100);
  await p.evaluate(()=>document.getElementById('scene').dispatchEvent(new Event('contextrestored')));
  await wait(()=>document.body.dataset.sceneState==='ready'&&show.active&&!!show.layer);
  await hit('four-view');await wait(()=>document.querySelector('#four-view').ariaPressed==='false');
  await p.waitForTimeout(400);
  if(mobile){
   assert.equal(await p.getAttribute('body','data-mobile-view'),'landscape-single');
   assert(await p.evaluate(()=>document.getElementById('stage').clientWidth>document.getElementById('stage').clientHeight));
  }
  await advance(after(cue(41.64),.09));await snap('group');
  await advance(after(solos[1],.79));
  log.reprise=await p.evaluate(()=>{
   const s=show.shots.find(s=>s.solo&&s.at>10);
   return {at:s.at,stars:s.stars?.length,lights:show.lights.length,glow:show.refill.length,
    next:show.shots.filter(s=>s.start>show.elapsed).map(s=>s.at)};
  });
  assert(log.reprise.stars>0&&log.reprise.lights>0&&log.reprise.glow>0);
  assert.deepEqual(log.reprise.next,[finale.at]);
  await snap('reprise');
  // The old ending must not close the scene, dim the phone or stop a replay.
  await advance(64);
  assert(await p.evaluate(()=>show.active&&show.dim>.5&&document.body.classList.contains('sky-show')&&
   document.querySelector('#fireworks').ariaPressed==='true'));
  await advance(after(finale,.61));await snap('finale');
  assert(await p.evaluate(()=>show.shots.some(s=>s.last&&s.stars?.length)&&show.lights.length>0));
  await advance(score.duration-.39);
  assert(await p.evaluate(()=>show.active&&show.dim<.1));
  await p.evaluate(()=>{window.jump=0});
  await wait(()=>!show.active&&!document.body.classList.contains('sky-show'));
  assert.equal(await p.getAttribute('#fireworks','aria-pressed'),'false');
  assert(await p.evaluate(()=>!show.shots.length&&!show.jets.length&&!show.lights.length&&show.elapsed===0));
  await menu('fireworks');
  await wait(()=>show.active&&show.elapsed>.12);
  await menu('fireworks');await wait(()=>!show.active);
  assert.equal(await p.getAttribute('#fireworks','aria-pressed'),'false');
  await p.evaluate(()=>{
   const n=document.getElementById('fireworks');
   for(let i=0;i<31;i++)n.click();
   window.jump=2.81;
  });await wait(()=>show.active&&show.elapsed>=2.8);
  await p.evaluate(()=>{window.jump=0;document.getElementById('fireworks').click()});
  await wait(()=>!show.active&&!document.body.classList.contains('sky-show'));
  Object.assign(log,await p.evaluate(()=>({frames:window.checks,peak:window.peak,bad:window.bad,scene:document.body.dataset.sceneState,
   width:document.getElementById('stage').clientWidth,musicStopped:document.querySelector('#scene-music').paused})));
  assert.equal(log.bad,0);assert.equal(log.scene,'ready');assert.equal(log.musicStopped,true);
  assert.equal(log.width,width);assert(!network.length);assert(!errors.length);
  console.log(name,log.season,'PASS',log.frames,'frames',log.peak,'lights');
  fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(log,null,2));
 }catch(e){
  console.error(name,JSON.stringify(log).slice(0,600));
  await snap('failed').catch(()=>{});throw e;
 }finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
 try{
  for(const args of [[1280,720,false,3],[390,844,true,6],[320,568,true,9,true],[844,390,true,12],[1720,465,false,12]]){
   if(!process.env.FIREWORKS_SIZE||process.env.FIREWORKS_SIZE.includes(String(args[0])))await run(b,...args);
  }
 }finally{await b.close()}
})().catch(e=>{console.error((e.stack||String(e)).slice(0,850));process.exitCode=1});
