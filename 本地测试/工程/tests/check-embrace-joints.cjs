const assert=require('node:assert/strict'),{PixelPose,PixelRig}=require('../dist/pixel-rig.js');
assert.equal(typeof PixelRig.embraceJoints,'function','embrace must reuse articulated original-sprite limbs');
const pose=PixelPose.seated(1,86),calls=[],g={save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){}},rig=Object.create(PixelRig.prototype);rig.frame={};rig.patch=()=>{};rig.limb=(ctx,x,y,w,h,a,b)=>{if(x===38&&w===6)calls.push({a,b});};rig.drawParts(g,56,122,112,pose);const begin=PixelRig.embraceJoints(pose,0);assert(Math.hypot(begin.elbow.x-calls[0].b.x,begin.elbow.y-calls[0].b.y)<1e-8,'hug elbow must start at original seated elbow');assert(Math.hypot(begin.wrist.x-calls[1].b.x,begin.wrist.y-calls[1].b.y)<1e-8,'hug wrist must start at original seated wrist, without snapping');
let last=null;
for(let i=0;i<=100;i++){
 const j=PixelRig.embraceJoints(PixelPose.seated(1,86),i/100);
 const upper=Math.hypot(j.elbow.x-j.shoulder.x,j.elbow.y-j.shoulder.y),lower=Math.hypot(j.wrist.x-j.elbow.x,j.wrist.y-j.elbow.y);assert(upper<=17+1e-9&&upper>=13,'upper arm can shorten in depth but cannot stretch');assert(lower<=18+1e-9&&lower>=15,'forearm can shorten modestly in depth but cannot stretch');
 assert(Math.abs(Math.hypot(upper,j.upperDepth)-17)<1e-9,'upper anatomical bone length preserved with depth projection');assert(Math.abs(Math.hypot(lower,j.lowerDepth)-18)<1e-9,'lower anatomical bone length preserved with depth projection');
 if(last)assert(Math.hypot(j.elbow.x-last.elbow.x,j.elbow.y-last.elbow.y)<1,'no elbow snap between adjacent embrace poses');last=j;
}
assert(last.wrist.x<-37&&last.wrist.y<-10,'hand reaches the girl’s outer upper arm, not her neck or bench');assert(last.elbow.y>last.shoulder.y&&last.elbow.y-last.shoulder.y<8,'elbow rests just below shoulder before the forearm drapes down');
console.log('Passed: 101 continuous embrace poses preserve both arm lengths and far-shoulder contact.');
