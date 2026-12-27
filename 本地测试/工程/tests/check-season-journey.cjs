'use strict';
const assert=require('node:assert/strict');
const Clock=require('../dist/season-cycle');
const {SeasonJourney}=require('../dist/scene-music');
const {SeasonGrowth}=require('../dist/season-growth');
class AudioStub extends EventTarget{
 constructor(){super();this.paused=true;this.currentTime=0;this.ended=false;this.src='';this.count=0;this.pending=[];}
 play(){this.paused=false;this.ended=false;this.count++;return new Promise((resolve,reject)=>this.pending.push({resolve,reject}));}
 pause(){this.paused=true;this.dispatchEvent(new Event('pause'));}
 begins(){this.dispatchEvent(new Event('playing'));this.pending.at(-1).resolve();}
 finish(){this.ended=true;this.currentTime=129.88;this.pause();this.dispatchEvent(new Event('ended'));}
}
(async()=>{
 const c=new Clock(3),a=new AudioStub();
 let interrupt=0,errors=[];
 const tour=new SeasonJourney(c,{makeAudio:()=>a,src:'song.mp3',onError:m=>errors.push(m),silence:()=>interrupt++});
 assert.equal(tour.audio,null);assert(!c.auto);
 tour.toggle();assert(a.src.endsWith('mp3'));assert.equal(a.loop,false);assert.equal(a.count,1);
 assert.equal(c.phase,3,'loading never resets a scene');
 tour.toggle();a.pending[0].reject(Error('cancel'));await new Promise(r=>setImmediate(r));assert.equal(errors.length,0);
 assert.equal(c.phase,3);assert(!c.auto);
 tour.toggle();a.begins();assert(c.auto);assert.equal(c.phase,0);
 assert(c.weights[3]>.98,'protect previous palette at click');
 const g=new SeasonGrowth(208);const marks=[];
 const tick=dt=>{tour.sync();c.step(dt);g.step(dt,c.weights,c.snow,c.ice,()=>{},c.touring);};
 for(let i=1;i<=1290;i++){
  a.currentTime=i*.1;tick(.1);
  if([10,15,30,60,90,115,129].includes(a.currentTime))marks.push({at:a.currentTime,phase:c.phase,flowers:g.meadow.filter(f=>f.birth+f.duration<g.ages[0]).length,...g.stats,heads:g.meadow.filter(f=>f.birth+.6*f.duration<g.ages[0]).length});
  assert(Math.abs(c.phase-Math.min(3,a.currentTime/30))<1e-8);
  if(i===300)assert(g.stats.lotus>0&&g.stats.leaves>10,'the musical summer needs a lotus in bloom');
  if(i===470){const phase=c.phase;for(let n=0;n<20;n++)tick(.1);assert.equal(c.phase,phase,'buffering does not move the season slider');}
  if(i===610){
   tour.toggle();assert(a.paused&&!c.auto);
   const phase=c.phase;for(let n=0;n<20;n++)tick(.1);assert.equal(c.phase,phase);
   tour.toggle();a.begins();assert.equal(c.phase,phase);assert(c.auto);
  }
 }
 assert(marks[1].heads>=140);assert(c.snow>.93);
 a.finish();assert.equal(tour.state,'finished');assert(!c.auto);assert.equal(c.phase,3);
 for(let n=0;n<600;n++)tick(.1);assert.equal(c.phase,3);
 tour.toggle();assert.equal(a.currentTime,0);a.begins();assert.equal(c.phase,0);
 a.currentTime=40;tick(.1);tour.cancel();c.select(2);assert(!c.auto&&a.paused);
 for(let n=0;n<200;n++)tick(.1);
 assert.equal(c.index,2);
 tour.toggle();a.pending.at(-1).reject(new Error('unavailable'));await new Promise(r=>setImmediate(r));
 assert.equal(errors.length,1);assert(!c.auto);assert.equal(c.index,2);assert(interrupt>=2);
 tour.toggle();a.begins();a.currentTime=30;tick(.1);assert.equal(c.phase,1);
 a.pause();assert(!c.auto);assert.equal(tour.state,'paused');
 tour.toggle();a.begins();a.currentTime=34;tick(.1);tour.cancel();
 assert.equal(a.currentTime,0);assert(!c.touring);
 console.log({marks,errors:errors.length,plays:a.count});
})().catch(e=>{console.error(e);process.exitCode=1});
