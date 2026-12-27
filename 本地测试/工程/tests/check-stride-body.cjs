'use strict';
const assert=require('node:assert/strict'),Walk=require('../dist/interaction');
const {PixelPose}=require('../dist/pixel-rig');
let switches=0,maxFlat=0,taps=0,stops=0,mismatch=0;
for(const hz of [30,60,90,120,144]){
 for(const sign of [1,-1])for(const stop of [.042,.091,.16,.45,1,2.35]){
  const w=new Walk();w.x=450;
  const sample=(dir,tok)=>{
   const prev=w.x;
   w.step(1/hz,dir,tok);
   const delta=w.x-prev;
   assert(Math.abs(delta)<24.0001/hz);
   if(Math.abs(w.turn)>1e-5&&Math.abs(w.velocity)>1e-4){
    const cruise=w.velocity/w.turn;
    if(cruise<20||cruise>24)mismatch++;
   }
   assert(Number.isFinite(PixelPose.gait(w.phase,w.strength,w.turn,w.turn-w.trail).neck.y));
  };
  for(let i=0;i<hz*stop;i++)sample(sign,1);
  const angle=w.turn*sign, mark=w.x;
  if(stop<.1){
   for(let i=0;i<hz*.6;i++)sample(0,1);
   assert(Math.abs(w.x-mark)<1.5,'tap completed a full step');
   assert.equal(w.turn,0);
   assert.equal(w.velocity,0);
   taps++;continue;
  }
  let flat=0;
  for(let i=0;i<1.5*hz;i++){
   sample(-sign,2);
   if(Math.abs(w.velocity)<2)flat++;
  }
  maxFlat=Math.max(maxFlat,flat/hz);
  assert(w.turn*sign<-.95&&angle>0);
  switches++;
  for(let i=0;i<hz*.75;i++)sample(0,2);
  assert.equal(w.turn,0);
  assert.equal(w.velocity,0);
  stops++;
 }
}
console.log({switches,taps,stops,maxFlat,mismatch});
assert.equal(mismatch,0,'heading is advancing separately from the feet');
assert(maxFlat<.094,'visible stop during change of direction');
