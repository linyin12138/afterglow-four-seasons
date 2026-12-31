'use strict';
const FX=require('../dist/fireworks.js');
const {SceneProjection}=require('../dist/season-panorama.js');
const assert=require('node:assert/strict');
// The luminous tips of split shells and their trailing grains are emitted
// by different routines. Probe both directly, before renderer clipping.
const failures=new Map();
let total=0;
for(const w of [160,205,249,340,480,700,960,1169,1274]){
 const c=Math.min(650,960-Math.min(w,960)/2);
 const v=Object.assign(new SceneProjection(w,540,c),{W:w,H:540});
 const s=new FX();
 let shot,age;
 s.filmScale=2;s.fine=true;
 s.halo=s.deposit=()=>{};
 s.star=s.dot=(x,y,r,g,b)=>{
  if(Math.max(r,g,b)<56)return;
  total++;
  const a=Math.min(x,959-x,x*v.s+v.ox,w-x*v.s-v.ox);
  const h=Math.min(y,y*v.s+v.oy);
  const d=Math.min(a,h,343-y);
  if(d>=0)return;
  const side=d===a?'side':d===h?'top':'shore',name=shot.type+'-'+side;
  const f=failures.get(name)||{n:0,d:0};
  f.n++;
  if(d<f.d)Object.assign(f,{w,d:+d.toFixed(2),x:+x.toFixed(2),y:+y.toFixed(2),t:shot.at,age,seed:shot.seed});
  failures.set(name,f);
 };
 for(const seed of [2529,798177,1723118,87890,277]){
  s.start(seed);
  for(shot of s.shots){
   shot.stars=FX.stars(shot);
   shot.pistils=FX.pistils(shot);
   const geo=FX.geometry(shot,v);
   // Sample the outer arms of the new volleys more often. The pulse at
   // the edge of a phone view can be shorter than the ordinary sample step.
   const stride=shot.extra&&(shot.type==='palm'||shot.type==='spray')?.125:.375;
   for(age=.25;age<shot.life;age+=stride)s.burst(null,shot,geo,age,FX.gold,FX.gold);
  }
 }
}
assert(total>1000000);
assert.equal(failures.size,0,'lost luminous fragments '+JSON.stringify(Object.fromEntries(failures)));
console.log('Frame coverage across 45 shows including split sparks: '+total+' projected samples.');
