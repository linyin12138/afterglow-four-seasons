'use strict';
const assert=require('node:assert/strict'),{PixelPose,PixelRest}=require('../dist/pixel-rig'),Walk=require('../dist/interaction');
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
let lastHip=-52;
for(let i=0;i<=140;i++){
 const p=PixelPose.crouch(i/140);
 assert.ok(p.fold,'a real hip/knee/ankle chain is required');
 assert(p.hip.y>=lastHip-.001&&p.hip.y-lastHip<1,'no pose cuts');lastHip=p.hip.y;
 for(const [j,ankle] of p.ankles.entries()){
  const side=j===1?1:-1;
  assert.deepEqual(ankle,{x:6.5*side,y:-6,z:0});
  assert(Math.abs(length(p.knees[j],ankle)-22)<.0001);
  assert(Math.abs(length(p.knees[j],{x:6.5*side,y:p.hip.y,z:p.hip.z})-24)<.0001);
  assert(Math.abs(length(p.arms[j].shoulder,p.arms[j].elbow)-17)<.001);
  assert(Math.abs(length(p.arms[j].elbow,p.arms[j].wrist)-18)<.001);
 }
 assert.equal(p.hip.x,0);assert.equal(p.lean,0);assert.equal(p.knees[0].x,-p.knees[1].x);
}
const squat=PixelPose.crouch(1);assert(squat.hip.z< -5&&squat.hip.y < -14&&squat.knees[0].z>13);
assert(squat.knees[0].y<squat.hip.y&&squat.arms[0].wrist.z>12);
const w=new Walk();w.walkTo(787);for(let i=0;i<550;i++)w.step(.016);
assert(Math.abs(w.x-787)<.65,'an explicit destination beyond the bench must pass the people');
console.log('Passed 141 continuous back-view poses, fixed heels, anatomical limb lengths and passing a seated guest.');
