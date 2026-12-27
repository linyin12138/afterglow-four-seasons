'use strict';
const assert=require('node:assert/strict');
const {PixelPose:P,PixelRest}=require('../dist/pixel-rig.js');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const angle=p=>Math.atan2(p.neck.z-p.hip.z,p.hip.y-p.neck.y);
const project=p=>(p.y+143)*460/(460+p.z)-143;
const load=[.10,.30,.5,.8,1].map(n=>angle(P.crouch(n)));
assert(load[0]<.60&&load[0]>.37&&load[1]<.84&&load[2]-load[0]>.28&&load[3]-load[1]>.14,
 'share the trunk hinge over the full descent, with enough rotation left at mid-depth');
let drift=0,n=0;
for(const transition of [t=>P.crouch(PixelRest.load(t)),t=>P.crouch(PixelRest.load(t),1),...Array.from({length:9},(_,k)=>t=>P.onBench(P.seated(t,75,k/8)))]){
 let last;
 for(let step=0;step<=420;step++){
  const p=transition(step/420);
  if(last)assert(project(p.head)>project(last.head)-.13,'no head bounce at compression');
  assert(Math.abs(dist(p.neck,p.head)-11.72)<1e-7);
  for(let j=0;j<2;j++){
   const a=p.arms[j],k=p.knees[j];
   for(const [a1,a2,L] of [['shoulder','elbow',17],['elbow','wrist',18],['wrist','palm',6]])
    assert(Math.abs(dist(a[a1],a[a2])-L)<1e-7);
   if(last)drift=Math.max(drift,...['elbow','wrist','palm'].map(x=>dist(last.arms[j][x],a[x])));
   if(p.seat===1){
    const u=(a.palm.z-p.hip.z)/(k.z-p.hip.z);
    assert(u>.4&&u<.98,'relaxed hands stay on the lap');
    const top=p.hip.y+(k.y-p.hip.y)*u-a.palm.y;
    assert(top>5&&top<6.8&&Math.abs(a.palm.x-k.x)<4.4);
   }else if(!p.seat)assert(Object.values(p.head).every(Number.isFinite));
  }
  last=p;n++;
 }
}
assert(drift<.4,'hand travel has a discontinuity '+drift);
console.log(n,'balanced poses, elbow, wrist and head chain continuous, maximum joint delta',drift.toFixed(3));
