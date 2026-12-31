'use strict';
// Run with node tests/check-fireworks.cjs. Only pure scene state is needed.
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks.js');
const {SeasonPanorama,SceneProjection}=require('../dist/season-panorama.js');
global.SeasonPanorama=SeasonPanorama;
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' != '+b);
const rng=FX.random(72035);
const fx=new FX();
const view=(width,center)=>Object.assign(new SceneProjection(width,540,center),{W:width,H:540});
const colour=n=>({clock:{weights:[0,1,2,3].map(i=>+(i===n))}});
assert.equal(fx.active,false);
fx.start(2104);
assert.equal(FX.duration,76);
// These are the original break times, in seconds. Track all of them
// independently of the runtime's score and its launch-order sort.
const cues=[
 2.56,7.13,7.48,7.72,8.01,8.27,8.54,8.91,11.85,14.56,14.89,15.15,15.74,16.11,16.38,16.39,
 16.65,18.87,19.45,19.83,20.23,20.43,21.39,23.46,23.72,24.02,25.15,25.54,25.87,26.18,26.75,27.34,
 27.86,29.79,30.14,30.49,30.91,31.17,31.72,32.16,35.49,35.78,36.11,36.43,36.81,37.33,37.92,38.08,
 38.52,38.83,39.04,39.23,39.72,39.99,40.15,40.30,40.57,40.66,40.88,41.12,41.28,41.57,41.64,41.91
];
const fanCues=[9.87,13.74,17.8,18.48,20.67,23.82,28.77,29.92,31.53,34.39,35.02,37.25,38.12,40.91,41.27,42.31];
const retime=t=>Math.round((8.88+(t-7.13)*1.10+(t>=23.46?12:0))*1000)/1000;
const original=fx.shots.filter(s=>!s.extra&&s.cue!==50.12).sort((a,b)=>a.at-b.at);
assert.deepEqual(original.map(s=>s.cue),cues);
assert.deepEqual(original.map(s=>s.at),cues.map(t=>t===2.56?t:t===21.39?36.5:t===41.91?68.6:retime(t)));
for(const t of fanCues)assert(fx.jets.some(j=>j.start===retime(t)),'missing shore fan at cue '+t);
const solos=fx.shots.filter(s=>s.solo);
assert.deepEqual(solos.map(s=>s.at),[2.56,62.12]);
assert.deepEqual(solos.map(s=>s.cue),[2.56,50.12]);
assert.deepEqual(fx.shots.filter(s=>s.type==='crown').map(s=>s.at),[2.56,62.12]);
assert.deepEqual(fx.shots.filter(s=>s.last).map(s=>s.at),[68.6]);
assert.equal(fx.shots.at(-1).type,'willow');
const held=original.find(s=>s.cue===21.39);
assert.deepEqual([held.start,held.up,held.wait,held.at],[32,2.5,2,36.5]);
assert(held.type==='ring'&&held.r>136,'the delayed shell should be a larger ring');
assert.equal(original.find(s=>s.cue===37.33).type,'tide');
assert(fx.shots.every(s=>s.at<28||s.at>=36.5));
for(const s of [...fx.shots,...fx.jets]){
 assert(s.start<28||s.start>=36.5||s===held,'unplanned ignition in the pause at '+s.start);
}
const before=fx.shots.filter(s=>s.at<=28);
const after=fx.shots.filter(s=>s.at>=36.5&&s.at<62.12);
const added=fx.shots.filter(s=>s.extra);
assert(added.every(s=>s.cue===s.at));
assert.equal(added.length,FX.volleys.reduce((sum,[,n])=>sum+n,0));
const earlyExtras=before.filter(s=>s.extra).length,lateExtras=after.filter(s=>s.extra).length;
assert(earlyExtras>0&&lateExtras>earlyExtras,'both sections should gain new shells, especially the second');
assert(after.length/(62.12-36.5)>before.length/(28-2.56),'second section should have a higher break rate');
for(const s of fx.shots){
 assert(s.up>0&&s.start>=0&&s.stretch>=1&&s.life>0);
 assert.equal(s.wait,s===held?2:0);
 near(s.at-s.start,s.up+s.wait);
 near(s.duration,s.life*s.stretch);
 const fibres=FX.stars(s).filter(p=>p.fibre);
 if(s.solo){
  near(s.stretch,1.36);near(s.life,5.66);
  assert(fibres.length>=157,'missing long gold trails at '+s.at);
 }else assert.equal(fibres.length,0,'opening trails repeated at '+s.at);
}
assert.equal(fx.shots[0].type,'crown');
assert(fx.shots[1].start>fx.shots[0].at+2.5);
assert(new Set(fx.shots.map(s=>s.type)).size>=8);
assert(new Set(fx.jets.map(s=>s.mode)).size>=3);
assert(fx.shots.every((s,i,list)=>(!i||s.start>list[i-1].start)&&s.at+s.duration<FX.duration));
assert(fx.jets.every(s=>s.start>fx.shots[0].at&&s.start+5.72<FX.duration+.1));
for(const invalid of [NaN,Infinity,undefined,-1])assert.equal(fx.step(invalid,480),false);
assert.equal(fx.elapsed,0);
for(const fps of [15,24,30,50,60,90,120,144]){
 const m=new FX();
 m.start(9382916);let ended=0;
 const started=new Set(),released=new Set();
 for(let i=1;i<=FX.duration*fps;i++){
  if(m.step(1/fps,480))ended++;
  for(const s of m.shots){
   const end=s.at+s.duration;
   if(i/fps<s.start-1e-7)assert.equal(s.stars,null);
   if(i/fps>s.start+1e-7&&i/fps<end-1e-7){
    assert(s.stars?.length,'missing active shell at '+s.at+' on frame '+i+'/'+fps);
    started.add(s);
   }
   if(i/fps>end+1e-7&&!released.has(s)){
    for(const key of ['stars','splits','pistils','metals'])assert.equal(s[key],null,'retained '+key+' at '+s.at);
    released.add(s);
   }
  }
  if(i===Math.round(15.25*fps)){
   const running=m.shots.filter(s=>s.stars);
   assert.deepEqual(running.filter(s=>!s.extra&&s.cue>=11.85).map(s=>s.type),['stars','peony']);
   const cluster=running.find(s=>!s.extra&&s.cue===11.85);
   assert.deepEqual(cluster.stars,FX.stars(cluster));
  }
  if(i<FX.duration*fps)assert(m.active);
 }
 assert.equal(started.size,fx.shots.length);
 assert.equal(released.size,fx.shots.length);
 assert.equal(ended,1);assert(!m.active);assert.equal(m.shots.length+m.jets.length,0);
 assert.equal(m.step(1/fps,480),false);
}
// Keep the real sky dispatcher and replace only drawing. Both crowns
// must rise at normal speed, then keep their individual clocks through
// the overlap with the next launch. The lake stays dark through the encore.
{
 const show=new FX(),v=view(960,480),world=colour(0);
 const noop=()=>{},g={save:noop,restore:noop,translate:noop,scale:noop,getTransform:()=>({a:1})};
 for(const key of ['prepare','materials','film','dusk','extinction','fans','smoke','fuseMist','illuminate','occlude','pondReceiver'])show[key]=noop;
 for(const key of ['words','field','cloudLight','incident'])show[key]=new Float32Array(1);
 const active=new Map(),bursts=new Map();
 show.source=(g,s,geo,age)=>active.set(s,age);
 show.launch=noop;
 show.burst=(g,s,geo,age)=>bursts.set(s,age);
 show.start(2529);
 const sample=t=>{
  active.clear();bursts.clear();
  assert(!show.step(t-show.elapsed,480));
  show.sky(g,v,world,null);
  if(t>=28&&t<32||t>=34.5&&t<36.5){
   assert.equal(active.size,0,'light dispatched during the pause at '+t);
   assert.equal(bursts.size,0,'break dispatched during the pause at '+t);
   return;
  }
  for(const s of show.shots){
   const dt=t-s.at;
   if(t<s.start||dt>s.duration){
    assert(!active.has(s)&&!bursts.has(s));
    continue;
   }
   if(s.wait&&dt<0){
    near(active.get(s),t-s.start-s.up);
    assert(!bursts.has(s));
    continue;
   }
   near(active.get(s),dt<0?dt:dt/s.stretch);
   if(dt>0)near(bursts.get(s),dt/s.stretch);
   else assert(!bursts.has(s));
  }
 };
 for(const t of [2.31,3.92,8.50,10.26,15.25,28,28.01,31.99,32.1,34.4,34.5,34.501,35,36.499,36.51,48,61.87,63.48,68.35,69.48,72]){
  sample(t);
  assert(show.dim>.9,'night ended too early at '+t);
  if(t<28||t>=36.5)assert(show.intensity>.9,'show faded too early at '+t);
 }
 sample(75.999);
 assert(show.dim<.01&&show.intensity<.01);
 assert(show.step(.001,480));
}
for(let m=0;m<128;m++){
 const s=new FX(!!(m%2));
 s.start(m*1793);
 const width=[160,205,249,310,506,756,960,1169,1274][m%9];
 const half=Math.min(480,width/2),cx=half+rng()*(960-2*half);
 const v=view(width,cx);
 for(const sh of s.shots){
  const geo=FX.geometry(sh,v);
  const {r,x,y,top,scale,base}=geo;
  assert(r>0&&scale*geo.z<=1+1e-9&&y>top&&y<geo.bank);
  const px=v.worldToScreen(x,y),pad=sh.type==='crown'?r*v.s:0;
  assert(px.x-pad>=0&&px.x+pad<=width&&px.y-pad>=0);
  const first=FX.ascent(sh,geo,0);near(first.y,geo.bank);near(first.x,base);
  near((geo.bank-FX.horizon)*geo.z,FX.bankY-FX.horizon);
  let prev=first.y;
  for(let i=1;i<=48;i++){
   const point=FX.ascent(sh,geo,i*sh.up/48);
   assert(point.y<prev);prev=point.y;
   if(i===48){near(point.x,x);near(point.y,y)}
  }
  if(sh.type==='stars'){
   for(const pt of FX.stars(sh)){
    const p=FX.splitPoint(pt,geo,pt.split,s.wind);
    const q=1/(1-p.parent.z/840);
    near(p.cx,x+q*p.parent.x);near(p.cy,y+q*p.parent.y);
    near(p.flash,0);
    assert(pt.branches.every(child=>child.life+pt.split<=pt.lifetime));
    const b=FX.splitPoint(pt,geo,pt.split+.0001,s.wind);
    assert(Math.hypot(b.cx-p.cx,b.cy-p.cy)<.04);
   }
  }
 }
 for(const jet of s.jets){
  const x=Array.from({length:jet.n},(_,i)=>FX.bankJet(jet,v,i,1).x);
  assert(x.every((a,i)=>a>=v.left&&a<=v.left+v.visibleWidth&&(!i||a>x[i-1])));
 }
 const dt=rng()*(FX.duration-1.1);s.step(dt,cx);s.stop();s.step(.21,cx);
 const mid=s.mix;assert(mid>0&&mid<1);
 s.start(m);s.step(.12,cx);assert(s.mix>mid);near(s.elapsed,dt+.33);
 s.stop();assert(s.step(.72,cx));assert(!s.active);
 s.start(m);assert(!s.stopping&&s.elapsed===0&&s.mix===1&&s.shots.every(a=>!a.stars));
}
for(let i=0;i<1500;i++){
 const x=(rng()-.5)*260,y=(rng()-.5)*190,z=(rng()-.5)*180,t=.001+rng()*4;
 const k=.75+rng()*2.3,g=9+rng()*62,wind=rng()*16-8,h=.00001;
 const at=u=>FX.flight(x,y,z,u,k,g,wind);
 const start=at(0),left=at(t-h),right=at(t+h),cur=at(t),end=at(40);
 for(const axis of ['x','y','z']){
  near(start[axis],0);
  near((right[axis]-left[axis])/(2*h),cur['v'+axis],.0001);
 }
 near(end.vx,wind);near(end.vy,g);near(end.vz,0);
}
const zones=new Set();
for(let i=0;i<4;i++){
 const tone=FX.tone(colour(i),480,0);zones.add(tone.join(','));
 const world={base:colour((i+2)%4),worlds:[],left:240,width:420,amount:1};
 assert.deepEqual(FX.tone(world,world.left+world.width*(i+.5)/4,0),tone);
}
assert.equal(zones.size,4);
for(let i=0;i<=400;i++){
 const w={base:colour(i%4),worlds:[],left:100,width:760,amount:rng()};
 for(const c of [-2,-1,0,1,2,3])assert(FX.tone(w,i*2.4,c).every(v=>v>=0&&v<256));
}
// The same shell at twice the distance subtends half the angle and shows
// half the apparent sideways motion. It must not simply change colour.
const ref={...fx.shots[0],camera:508,x:.52};
const proj=(distance,cam)=>FX.geometry({...ref,...FX.plane(distance)},view(450,cam));
const nearGeo=proj(1,508),farGeo=proj(2,508);
near(nearGeo.r,2*farGeo.r);
near(nearGeo.bank-nearGeo.y,2*(farGeo.bank-farGeo.y));
near(proj(2,608).x-farGeo.x,50);
near(proj(1,608).x-nearGeo.x,0);
assert(farGeo.air<nearGeo.air*.5);
const mist=new FX();
mist.opticalDepth=new Float32Array(160*58*3);
mist.skyline=new Float32Array(960).fill(303);
mist.canopy=new Float32Array(960).fill(323);
mist.setPlane(farGeo);
assert.equal(mist.transmission(488,316),0);
mist.wind=3;mist.extinction([{sh:ref,geo:nearGeo,age:1.4}]);
assert(mist.transmission(nearGeo.x,nearGeo.y)<farGeo.air*.83);
mist.setPlane(nearGeo);assert.equal(mist.transmission(488,316),1);
const localMist=mist.transmission(nearGeo.x,nearGeo.y);
assert(localMist>.8&&localMist<1);
for(const t of [.7,1.9,3.33]){
 mist.extinction([{sh:ref,geo:nearGeo,age:t}]);
 const passes=[1,1.35,2].map(z=>{
  mist.setPlane(proj(z,508));
  return mist.transmission(nearGeo.x,nearGeo.y)/mist.air;
 });
 assert(passes.every(n=>Number.isFinite(n)&&n>0));
 assert(passes[0]>passes[1]&&passes[1]>passes[2]);
}
// At the old 36 s cue the outside daughter stars exited a portrait
// display. Exercise the actual projected tips, not just the carrier centre.
let tips=0;
for(const width of [160,202,249,362,480,844,960,1169,1274]){
 const v=view(width,Math.min(650,960-Math.min(width,960)/2));
 const s=new FX();
 s.dot=s.halo=s.deposit=()=>{};
 s.star=(x,y,r,g,b)=>{
  if(Math.max(r,g,b)<47)return;
  const out=v.worldToScreen(x,y);tips++;
  assert(out.x>=0&&out.x<width&&out.y>=0&&y<=343,`clipped bright tip at ${width} / ${x},${y}`);
 };
 for(const seed of [2529,798177,1723118,87890,277]){
  s.start(seed);
  for(const sh of s.shots.filter(x=>x.type==='stars')){
   const geo=FX.geometry(sh,v);sh.stars=FX.stars(sh);
   const projected=FX.emission(sh,geo,0,s.wind);
   near(projected.x,geo.x);near(projected.y,geo.y);
   for(let i=8;i<=41;i++){
    s.burst(null,sh,geo,i/16,FX.gold,FX.gold);
   }
  }
  s.stop();s.step(1,480);
 }
}
assert(tips>100000);
const willow=fx.shots.at(-1),willowGeo=FX.geometry(willow,view(960,480));
willow.stars=FX.stars(willow);
const early=FX.emission(willow,willowGeo,.66,fx.wind);
const later=FX.emission(willow,willowGeo,3.23,fx.wind);
assert(early.y<willowGeo.y&&later.y>willowGeo.y&&later.y-early.y>45);
// Direction, falloff, exposure and energy conservation are independently checked.
fx.dim=1;
assert.equal(fx.shadowX(430,598),598);
fx.lights=[{x:480,y:147,depth:454,radius:321,color:[255,63,18],strength:.9}];
assert(fx.sampleLight(480).level>fx.sampleLight(300).level);
near(fx.sampleLight(240).level,fx.sampleLight(720).level);
assert(fx.sampleLight(300).x>0&&fx.sampleLight(720).x<0);
assert(fx.shadowX(340,340)>340&&fx.shadowX(700,700)<700);
fx.lights[0].depth*=2;assert(fx.sampleLight(480).level<.46);
fx.lights.push(...Array(270).fill(fx.lights[0]));
assert(fx.sampleLight(480).level<=1);
fx.radiance=new Float32Array(960*344*3);fx.field=new Float32Array(256*48*3);
fx.x0=960;fx.x1=-1;
for(let i=0;i<500;i++)fx.star(2+rng()*954,3+rng()*335,210,102,71);
let total=0;for(let j=0;j<fx.field.length;j+=3)total+=fx.field[j];
near(total,500*210,.1);
for(const a of [FX.capillaries(),fx.radiance,fx.field])assert(a.every(Number.isFinite));
fx.resetSurfaces();assert.equal(fx.layer,null);assert.equal(fx.lights.length,0);
console.log('Fireworks '+FX.duration+' s, '+fx.shots.length+' shells ('+earlyExtras+' + '+lateExtras+' added), 8 frame rates, 128 seeded viewports, '+tips+' daughter tips, 1500 flight derivatives, 4 palettes, projection, secondary light and fade invariants passed.');
