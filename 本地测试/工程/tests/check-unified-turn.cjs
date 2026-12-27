'use strict';
const assert=require("node:assert/strict"),Walk=require('../dist/interaction'),{PixelPose:P}=require('../dist/pixel-rig');
let samples=0,reversals=0,stops=0;
const rad=n=>n*Math.PI/2;
for(const hz of [30,60,90,120,144]){
 for(const d of [-1,1]){
  const m=new Walk();m.x=361;
  const tick=(dir,tok)=>{
   const {heading,x}=m;m.step(1/hz,dir,tok);
   assert(Number.isFinite(m.heading),'orientation must exist independently of path speed');
   assert(Math.abs(m.heading-heading)<4.5/hz,'single-frame facing cut');
   assert(Math.abs(m.x-x)<24.001/hz);
   const p=P.walk(m);
   assert(Math.abs(p.yaw-m.heading)<.000001&&Math.abs(p.look-p.yaw)<21/90);
   assert(Math.abs(p.upperYaw-p.yaw)<9/90&&Math.abs(p.look-p.upperYaw)<15/90);
   for(const limb of p.legs){
    assert(Math.abs(Math.hypot(limb.ankle.y-limb.knee.y,limb.ankle.z-limb.knee.z)-22)<1e-5);
    assert(Number.isFinite(limb.ankle.z));
   }
   samples++;return p;
  };
  for(let i=0;i<1.2*hz;i++)tick(d,1);
  assert.equal(m.heading,d);
  let old=m.heading,between=0;
  for(let i=0;i<1.5*hz;i++){
   tick(-d,2);
   if(Math.abs(m.heading)<.89)between++;
   assert((old-m.heading)*d>=-1e-7);old=m.heading;
  }
  assert.equal(m.heading,-d);assert(between>hz*.35);reversals++;
  while(m.velocity!==0)tick(0,2);
  const at=m.x;
  for(let i=0;i<hz*.88;i++){tick(0,2);assert.equal(m.heading,-d);assert.equal(m.x,at);}
  for(let i=0;i<hz*1.6;i++){tick(0,2);assert.equal(m.x,at);}
  assert.equal(m.heading,0);stops++;
  for(let i=0;i<hz;i++)tick(i%3===0?d:-d,i+3);
  for(let i=0;i<3*hz;i++)tick(0,4+hz);
  assert.equal(m.heading,0);
  m.x=m.dock-31*d;m.sitDown();
  let cnt=0;
  while(!m.seated&&cnt++<hz*5){
   tick(0,5+hz);
   if(m.sit>0)assert(!m.heading&&!m.velocity&&m.x===m.dock);
  }
  assert(m.seated);
 }
}
console.log({samples,reversals,stops});
