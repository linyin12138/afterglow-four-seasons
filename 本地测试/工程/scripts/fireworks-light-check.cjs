'use strict';
// Compare identical instants with and without illumination. Measure only
// the game buffers, leaving screenshot/UI colours and normal play intact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const dest=path.join(__dirname,'../verification/fireworks');
const target=process.env.AFTERGLOW_URL||pathToFileURL(path.join(__dirname,'../余晖-离线预览.html')).href;
fs.mkdirSync(dest,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(target.startsWith('file:'))await p.context().setOffline(true);
 await p.clock.setFixedTime(new Date(2026,2,12,18));
 await p.goto(target);await p.waitForSelector('body[data-scene-state="ready"]');
 assert.equal(await p.evaluate(()=>LakeFireworks.duration),76);
 await p.locator('#seat-action').click();
 await p.waitForSelector('body[data-action="seated"]');
 await p.waitForTimeout(570);
 const {result,marks}=await p.evaluate(async()=>{
  const F=window.LakeFireworks,P=F.prototype,step=P.step,finish=P.finishForeground,start=P.start;
  const frames=[],ready=[],tmp=document.createElement('canvas'),stage=document.createElement('canvas');
  const probe=tmp.getContext('2d',{willReadFrequently:true}),sink=stage.getContext('2d');
  let seek=0,armed=false;
  P.start=function(){window.fireworkProbe=this;return start.call(this,2529)};
  P.step=function(dt,eye){return step.call(this,Math.max(0,seek-this.elapsed),eye)};
  P.finishForeground=function(g){
   if(!armed)return finish.call(this,g);
   armed=false;
   const actor=this.actors,{width:w,height:h}=actor.canvas;
   if(tmp.width!==w||tmp.height!==h){tmp.width=w;tmp.height=h}
   const clone=()=>{probe.clearRect(0,0,w,h);probe.drawImage(actor.canvas,0,0);return probe.getImageData(0,0,w,h)};
   const raw=clone(),lights=this.lights,view=this.view;
   this.lights=[];
   finish.call(this,sink);
   const dark=clone().data;
   actor.putImageData(raw,0,0);this.lights=lights;
   finish.call(this,g);
   const bright=clone().data;
   let spill=0,count=0,figure=0,bench=0,nf=0,nb=0,peak=0;
   for(let i=0;i<bright.length;i+=4){
    if(!raw.data[i+3]&&bright[i+3])spill++;
    if(raw.data[i+3]<192)continue;
    const lift=(bright[i]-dark[i]+bright[i+1]-dark[i+1]+bright[i+2]-dark[i+2])/3;
    if(!Number.isFinite(lift))throw Error('invalid brightness');
    peak=Math.max(peak,lift);
    const x=((i/4%w)/this.res-view.ox)/view.s,y=((Math.floor(i/4/w)+this.stripY)/this.res-view.oy)/view.s;
    if(Math.abs(x-658)<17&&y<467&&y>402){figure+=lift;nf++}
    if(Math.abs(x-680)<51&&y>=468&&y<484){bench+=lift;nb++}
    count++;
   }
   // Read the projected light before drawing the actual water and weather.
   const light=this.light;
   let water=0,waterX=0,waterY=0,sky=0,lit=0,peakWhite=0;
   for(let i=0;i<light.length;i+=4){
    const k=i/4,b=(light[i]+light[i+1]+light[i+2])/3;
    if(k<344*960){
     sky+=b;
     if(b>10)lit++;
     if(b>249)peakWhite++;
    }else{
     water+=b;waterX+=b*(k%960);waterY+=b*(Math.floor(k/960)-344);
    }
   }
   const r=v=>+(v||0).toFixed(3);
   frames.push({t:r(this.elapsed),dim:r(this.dim),lights:lights.length,spill,count,figure:r(figure/nf),bench:r(bench/nb),
    nf,nb,peak:r(peak),level:r(this.sampleLight(658).level),water:r(water),waterX:r(waterX/water),
    waterY:r(waterY/water),sky:r(sky),lit,peakWhite,range:lights.map(l=>r(l.z))});
   ready.shift()?.();
  };
  document.querySelector('#more-tools').click();document.querySelector('#fireworks').click();
  const m=window.fireworkProbe;
  const cue=t=>m.shots.find(s=>s.cue===t),[first,returning]=m.shots.filter(s=>s.solo);
  const last=m.shots.find(s=>s.last),after=(s,age)=>+(s.at+age*s.stretch).toFixed(3);
  const marks={flash:after(first,.33),bloom:after(first,.66),trail:after(first,2.67),
   splits:after(cue(11.85),.92),ring:after(cue(21.39),.25),afterRing:after(cue(21.39),.83),
   group:cue(40.88).at,returning:after(returning,.33),
   finale:after(last,.91),end:F.duration-.008};
  // Sample the same local ages after each break. The launch itself does not
  // stretch. Keep the old cutoff as a separate negative probe.
  const times=[0,.41,.76,1.25,1.92,2.52,...[.07,.18,.33,.66,1.22,1.97,2.67].map(age=>after(first,age)),
   after(cue(7.13),.32),after(cue(8.54),.10),cue(8.91).at,after(cue(8.91),.61),
   marks.splits,after(cue(11.85),1.30),after(cue(15.74),.10),after(cue(16.65),1.21),cue(18.87).at-.31,
   after(cue(20.43),.39),27.95,28,29,30,31,31.999,32.25,33.5,34.49,34.5,35,35.5,36,36.499,
   36.58,marks.ring,after(cue(21.39),.56),marks.afterRing,after(cue(26.75),.24),48,after(cue(31.72),.11),
   cue(36.81).at-.04,after(cue(37.33),.53),marks.group,after(cue(41.64),.08),
   returning.at-.04,marks.returning,after(returning,1.22),64,after(returning,2.67),
   marks.finale,after(last,2.14),after(last,4),marks.end];
  for(const t of times){
   if(t<seek||t>=F.duration)throw Error('invalid light probe '+t+' following '+seek);
   await new Promise(resolve=>{seek=t;armed=true;ready.push(resolve)});
  }
  // Freeze after a stop, before the first scheduled launch. A scheduled
  // cue that becomes due during the fade must not reach the water.
  if(!step.call(m,.02,480))throw Error('expected a completed show');
  start.call(m,2529);seek=.48;
  await new Promise(resolve=>{armed=true;ready.push(resolve)});
  m.stop();seek=.99;
  await new Promise(resolve=>{armed=true;ready.push(resolve)});
  if(!step.call(m,.26,480))throw Error('stop should complete');
  start.call(m,2000);seek=0;
  await new Promise(resolve=>{armed=true;ready.push(resolve)});
  seek=2.51;
  await new Promise(resolve=>{armed=true;ready.push(resolve)});
  m.stop();seek=2.84;
  await new Promise(resolve=>{armed=true;ready.push(resolve)});
  return {result:frames,marks};
 });
 fs.writeFileSync(path.join(dest,'illumination.json'),JSON.stringify({errors,marks,result},null,2));
 assert.deepEqual(errors,[]);
 const at=t=>result.find(f=>f.t===t);
 for(const f of result){
  assert(!f.spill,'light outside the visible silhouette at t='+f.t);
  assert(f.nf>60&&f.nb>300&&f.count>1000);
  assert(f.peakWhite<Math.max(30,f.lit*.14),'clipped highlights at t='+f.t);
  assert(f.peak<118&&f.level<=1);
 }
 assert(at(0).sky===0&&at(0).water===0&&at(.41).lights===0);
 assert(at(.76).water>0&&at(.76).sky>0);
 const flash=at(marks.flash),bloom=at(marks.bloom),group=at(marks.group);
 assert(flash.level>at(2.52).level*2&&flash.figure>20&&flash.bench>17);
 assert(bloom.water>at(marks.trail).water&&bloom.waterY>at(.76).waterY);
 assert(Math.abs(bloom.waterX-960*.442)<32);
 assert(at(marks.splits).lights>1&&group.range.some(n=>n>1.65)&&group.range.some(n=>n<1.2));
 for(const t of [48,64])assert(at(t).dim>.5,'premature daylight at '+t);
 assert(at(33.5).sky>0&&at(33.5).water>0,'isolated ascent did not illuminate the lake');
 for(const t of [28,29,30,31,31.999,34.5,35,35.5,36,36.499]){
  const frame=at(t);
  assert(!frame.lights&&!frame.sky&&!frame.water&&!frame.level&&!frame.figure&&!frame.bench,
   'illumination survived the blackout at '+t);
 }
 assert(at(36.58).lit>0&&at(36.58).water>0,'slow or missing ignition after hold');
 for(const t of [marks.ring,marks.afterRing]){
  const frame=at(t);
  assert(frame.lit>100&&frame.water>0&&frame.figure>0&&frame.bench>0,'featured burst did not light the foreground at '+t);
 }
 for(const t of [marks.returning,marks.finale]){
  const frame=at(t);
  assert(frame.lights>0&&frame.water>0&&frame.sky>0&&frame.figure>0&&frame.bench>0,'unlit late shell at '+t);
 }
 assert(at(marks.end).dim<.01);
 assert.deepEqual(result.slice(-5).map(f=>f.t),[.48,.99,0,2.51,2.84]);
 for(const f of result.slice(-5,-2))assert(f.lights===0&&f.sky===0&&f.water===0);
 assert(at(.99).dim<at(.48).dim);
 assert(at(2.84).level<at(2.51).level&&at(2.84).lit<flash.lit*.1);
 console.log('PASS',result.length,'optical samples / zero silhouette leaks / foreground response, water, split, stop, restart');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,750));process.exitCode=1});
