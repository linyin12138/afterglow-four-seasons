'use strict';
// Run after motion-lens.cjs, motion-gallery.cjs, lap-meter.cjs and slow-play.cjs
// with MOTION_PASS=final. The capture and player have independent clocks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../verification/motion'),pass=process.env.MOTION_PASS||'final';
const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file+'.json'),'utf8'));
const {reports,errors}=read('play-'+pass);
assert.deepEqual(errors,[]);
const keys='walk rest seat lean lap pounce balloon hair perch lotus pond lake wind autumn snow'.split(' ');
const takes={},metrics={clips:keys.length,total:0,decoded:0,skippedCallbacks:0,dropped:0};
const groups=(a,f)=>a.filter((x,i)=>!i||x[f]!==a[i-1][f]);
const peak=(a,f)=>Math.max(...a.map(r=>r[f]));
assert.equal(reports.length,keys.length);
for(const k of keys){
 const {id,total,all}=read('current/'+k),p=reports.find(r=>r.id===k);
 assert.equal(id,k);assert.equal(all.length,total);
 assert(all.every((r,i)=>i===r.i&&(!i||r.sad>0)),k+' missing time step or stale whole viewport');
 assert.equal(p.total,total);assert.equal(p.rate,.5);
 assert.equal(p.regressions,0);assert.equal(p.decoded,total);
 assert.equal(p.dropped,0,k+' player dropped frames');
 assert(Math.abs(p.duration-total/60)<.035);
 metrics.total+=total;metrics.decoded+=p.decoded;
 metrics.skippedCallbacks+=p.skipped;metrics.dropped+=p.dropped;
 takes[k]=all;
}
for(const k of ['walk','rest','seat','lean','lap']){
 const a=takes[k];
 assert(a.every(r=>r.lo<r.hi&&r.area>1400&&r.holes===0),k+' disconnected silhouette');
 if(k!=='lean')assert.equal(peak(a,'lean'),0);
 if(k==='seat'||k==='lean'){
  assert(a.some(r=>r.mode==='seated'));
  assert(a.every(r=>r.sit===0||r.x===658));assert.equal(a.at(-1).sit,0);
 }else assert(a.every(r=>r.hi===121),k+' changed foot contact');
}
assert(peak(takes.lean,'lean')>.91);
assert.equal(peak(takes.rest,'bend'),1);assert.equal(takes.rest.at(-1).bend,0);
assert(takes.walk.some(r=>r.heading===1)&&takes.walk.some(r=>r.heading===-1));
const a=takes.lap,ids=groups(a,'cel').map(r=>r.cel);
const forward=Array.from({length:16},(_,i)=>i);
assert.deepEqual(ids.slice(1,17),forward);assert.deepEqual(ids.slice(-17,-1),forward.reverse());
assert(!ids.join(',').includes('15,64,15'));assert(!ids.includes(99));
const actions=['nuzzle','cuddle','paw-touch','lap-nap','chin','lift'];
const changes=groups(a,'cat');
const played=changes.filter(r=>actions.includes(r.cat));
assert.equal(new Set(played.map(r=>r.cat)).size,6);assert.equal(played.length,6);
metrics.actions=played.map(r=>r.cat);metrics.pausesSeconds=[];
for(let i=1;i<played.length;i++){
 const j=changes.indexOf(played[i]),pause=changes[j-1];
 assert.equal(pause.cat,'lap-rest');
 const duration=(played[i].i-pause.i)/60;
 assert(duration>=1.5&&duration<=6.85);
 metrics.pausesSeconds.push(+duration.toFixed(3));
 assert(a.slice(pause.i-1,played[i].i+1).every(r=>r.cel===32),'changed pose while resting');
}
assert(a.every(r=>!r.atRest||r.cel===32));
const exit=changes.find(r=>r.cat==='lap-return');assert(exit&&exit.cel===32);
assert(a.slice(exit.i).every(r=>!actions.includes(r.cat)));
for(const [low,high] of [[48,55],[56,63],[33,38],[40,47],[84,91]]){
 const range=ids.filter(n=>n>=low&&n<=high);
 assert.equal(new Set(range).size,high-low+1);
 assert(range.every((v,i)=>!i||Math.abs(v-range[i-1])===1),'missing pose at '+low);
}
const jump=takes.pounce.filter(r=>r.cat==='pounce');
assert(jump.length>20&&jump.some(r=>r.catY< -8)&&takes.pounce.at(-1).catY===0);
const balloons=takes.balloon;
assert(balloons.some(r=>r.tied===8)&&balloons.some(r=>r.tied===7&&r.flight===1));
assert(balloons.some(r=>r.tied===0&&r.flight===8));
metrics.hair={};
for(const k of ['hair','perch']){
 const at=takes[k].filter(r=>r.hair==='hair');
 assert(at.length>=600&&at.length<=900&&at.at(-1).i-at[0].i===at.length-1);
 const twists=at.filter((r,i)=>i&&at[i-1].opening>=.85&&r.opening<.85).length;
 assert(twists>=1&&twists<=3);assert(at[0].opening>.94&&at.at(-1).opening>.94);
 metrics.hair[k]={seconds:at.length/60,twists};
}
let turn=0;
const pond=takes.pond;
for(let i=1;i<pond.length;i++){
 assert(pond[i].fish.length>=2&&pond[i].fish.length<=3);
 pond[i].fish.forEach(([x,y,h],j)=>{
  const [u,v,h0]=pond[i-1].fish[j];
  assert(Math.hypot(x-u,y-v)<2);
  turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(h-h0),Math.cos(h-h0))));
 });
}
assert(turn>0&&turn<.06);metrics.maxKoiTurnRadians=turn;
metrics.visibility=read('lap-metrics-'+pass).map(({width,hz,peak,blank})=>({width,hz,peak,blank}));
require('./check-visit-light.cjs');
fs.writeFileSync(path.join(dir,'review-summary.json'),JSON.stringify(metrics,null,2)+'\n');
console.log(JSON.stringify(metrics));
