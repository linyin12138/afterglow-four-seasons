'use strict';
const path=require('node:path');
const source=process.env.STEP_ROOT || path.resolve(__dirname,'../dist');
const W=require(path.join(source,'interaction.js')), {PixelPose:P}=require(path.join(source,'pixel-rig.js'));
const assert=require('node:assert/strict');
const f=x=>+x.toFixed(3);
const metrics={};
for(const hz of [30,60,120])for(const dir of [-1,1])for(const kind of ['release','target','seat','flip','boundary']){
 const stats=(metrics[kind]??={count:0});
 const samples=kind==='seat'||kind==='target'||kind==='boundary'?
  [.03,.29,.78,1.33,2.88,3.6,4.9,5.7,8,10,11.64,15.42,18.4,22.8,27,36,48,55,64,76,81,90]:
  [.01,.034,.08,.109,.135,.17,.19,.23,.29,.32,.35,.41,.46,.54,.64,.7,.83,.94,1.3];
 for(const val of samples){
  const w=new W(), to=kind==='seat'?w.dock:kind==='boundary'?(dir>0?930:30):391;
  w.x=(kind==='release'||kind==='flip')?391:to-dir*val;
  if(kind==='target')w.walkTo(to);
  if(kind==='seat')w.sitDown();
  const limit=kind==='target'||kind==='seat'||kind==='boundary'?val/20+3.2:val+3.3;
  let last=P.walk(w),x0=w.x,prev;
  const id=[hz,dir,val];
  for(let k=0;k<hz*limit;k++){
   const dt=k/hz;
   let cmd=kind==='boundary'?dir:kind==='release'||kind==='flip'?(dt<val?dir:0):0;
   if(kind==='flip'&&dt>=val&&dt<val+.14)cmd=-dir;
   w.step(1/hz,cmd,dt<val?1:2);
   const p=P.walk(w);
   const track=(key,v)=>{
    if(v>(stats[key]?.v??-1))stats[key]={v:f(v),where:[...id,k]};
   };
   const u=hz/60,vel=w.boots.map((b,i)=>(b.pos-(prev?.[i]??(x0+(i?1:-1)*6.5*75/112)))*dir*u);
   track('foot',Math.max(...vel.map(Math.abs)));
   track('slip',Math.min(...vel.map(Math.abs)));
   track('air',Math.min(...p.legs.map(o=>o.above)));
   track('head', Math.abs(p.head.y-last.head.y)*u);
   track('knee',Math.max(...p.knees.map((b,i)=>Math.abs(last.knees[i].z-b.z)))*u);
   if(kind==='release'&&dt>=val&&w.lastBearing===dir&&dir*w.heading>.75)track('back',-Math.min(...vel));
   track('hand',Math.max(...p.arms.map((b,i)=>Math.abs(last.arms[i].palm.z-b.palm.z)))*u);
   if((w.state==='seated'||w.state==='sitting_down'))break;
   prev=w.boots.map(b=>b.pos);last=p;
  }
  if(kind==='boundary'||kind==='target'||kind==='seat')trackTarget(w,to,id,stats);
  else assert(w.onAxis&&w.velocity===0);
  stats.count++;
 }
}
function trackTarget(w,to,id,stats){
 if(Math.abs(w.x-to)>.0001||w.velocity!==0||w.wantSeat){
  stats.off=(stats.off||0)+1;stats.miss=[...id,w.x,to,w.velocity];
 }
}
console.log(JSON.stringify(metrics));
for(const v of Object.values(metrics)){
 assert(!v.off,'target missed');
 assert(v.foot.v<2.15&&v.air.v===0,'footprint discontinuity');
 assert(v.knee.v<3.2&&v.head.v<.7&&v.hand.v<2.4,'joint discontinuity');
}
assert(metrics.release.back.v<.06,'stepping back after a very short input');
