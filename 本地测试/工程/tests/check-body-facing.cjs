'use strict';
const assert=require('node:assert/strict'),Walk=require('../dist/interaction.js'),{PixelPose}=require('../dist/pixel-rig.js');
let keys=0,moves=0;
for(const hz of [30,60,90,120,144]){
 const w=new Walk();w.x=408;
 for(let i=0;i<4*hz;i++){
  const sign=i<hz?-1:i<2*hz?1:i<3*hz?-1:i%2===0?1:-1;
  const travelled=w.distance,angle=w.heading,lastX=w.x,lastPhase=w.phase,lastDir=w.face;
  w.step(1/hz,sign,1+i);
  const pose=PixelPose.walk(w);
  assert.equal(w.intent,sign,'input must arrive this frame');
  assert.equal(pose.facing,Math.sign(w.heading));
  assert(Math.abs(w.heading-angle)<3.4/hz);
  assert(Math.abs(w.x-lastX)<24.01/hz);
  if(i<hz*3&&i%hz>hz*.85)assert(Math.abs(pose.yaw-sign)<.009);
  if(i>1)assert(Math.abs(w.phase-lastPhase-2*Math.PI*(w.distance-travelled)/PixelPose.cycle)<1e-9,'A direction change restarted the stride');
  // The torso must stay attached, but the eyes are allowed to lead the turn.
  assert(Math.abs(pose.look-w.heading)<21/90&&Math.abs(pose.upperYaw-w.heading)<9/90);
  assert(Math.abs(pose.look-pose.upperYaw)<15/90);
  if(sign!==lastDir)keys++;
  moves++;
 }
 for(let i=0;i<hz*.8;i++)w.step(1/hz);
 assert.equal(w.turn,0);assert.equal(w.state,'idle');
}
console.log('Commands',moves,'direction changes',keys);
