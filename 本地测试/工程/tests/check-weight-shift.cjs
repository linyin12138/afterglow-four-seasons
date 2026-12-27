'use strict';
// The pose is sampled through movement, not just at the two endpoints.
const path = require('node:path'), assert=require('node:assert/strict');
const src=process.env.STEP_ROOT||path.resolve(__dirname,'../dist');
const W=require(path.join(src,'interaction.js')), {PixelPose:P}=require(path.join(src,'pixel-rig.js'));
const r={cases:0,eyes:1,coat:1,elbow:0,hand:0,root:0,drift:0,unsteady:0,lag:Infinity};
for(const hz of [30,60,90,120,144])for(const d of [-1,1]){
 const w=new W();w.x=410;
 for(let j=0;j<hz*2;j++)w.step(1/hz,d,1);
 let early=0,shoulder=0,lag=0,last=P.walk(w);
 for(let j=0;j<hz*4;j++){
  w.step(1/hz,j<1.12*hz?-d:0,2);
  const p=P.walk(w);
  if(j<hz*.4&&p.yaw*d>.85){
   early=Math.max(early,d*(p.yaw-p.look));shoulder=Math.max(shoulder,d*(p.yaw-p.upperYaw));
  }
  if(j<hz*.6)lag=Math.max(lag,Math.abs(p.hairSlip||0));
  for(let i=0;i<2;i++){
   const a=p.arms[i],prev=last.arms[i];
   for(const joint of ['elbow','palm']){
    const k=joint==='palm'?'hand':'elbow';
    r[k]=Math.max(r[k],Math.hypot(a[joint].x-prev[joint].x,a[joint].y-prev[joint].y,a[joint].z-prev[joint].z)*hz/60);
   }
  }
  r.root=Math.max(r.root,Math.abs(p.hip.y-last.hip.y)*hz/60);
  r.drift=Math.max(r.drift,Math.abs(p.look-p.yaw));
  if(!w.movingPose)r.unsteady=Math.max(r.unsteady,Math.abs(p.hairSlip||0),Math.abs(p.ankles[0].z),Math.abs(p.ankles[1].z));
  last=p;
 }
 r.cases++;r.eyes=Math.min(r.eyes,early);r.coat=Math.min(r.coat,shoulder);r.lag=Math.min(r.lag,lag);
}
console.log(JSON.stringify(r));
assert(r.eyes>.12&&r.eyes>r.coat+.045&&r.coat>.037,'profile stays rigid during weight shift');
assert(r.lag>.36&&r.lag<2.4,'hair should settle just after the shoulders');
assert(r.elbow<1.44&&r.hand<1.84&&r.root<.65&&r.drift<21/90&&r.drift>16/90);
assert(r.unsteady<.015);
