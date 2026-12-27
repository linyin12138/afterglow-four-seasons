'use strict';
// Follow the two real ankles during crossovers. With a wide trouser leg
// the silhouette reads as one leg if both calves cross on the back view.
const path = require('node:path'), assert = require('node:assert/strict');
const source = process.env.STEP_ROOT || path.resolve(__dirname, '../dist');
const Walk = require(path.join(source, 'interaction.js'));
const {PixelPose} = require(path.join(source, 'pixel-rig.js'));
const metrics = {}, counts={turns:0, frames:0, narrow:0, crossed:0, tight:0};
const record = (name, v, info) => {
 if (v > (metrics[name]?.value ?? -1)) metrics[name]={value:+v.toFixed(4),info};
};
for (const hz of [60,120]) for (const direction of [-1,1]) for (let n=0;n<60;n++){
 const w = new Walk();
 w.x=340;
 for(let i=0;i<(1.15+n/38)*hz;i++)w.step(1/hz,direction,1);
 let prior=PixelPose.walk(w);
 let double=0;
 for(let k=1;k<=.91*hz;k++){
  w.step(1/hz,-direction,2);
  const p=PixelPose.walk(w), yaw=Math.abs(p.yaw), angle=p.yaw*Math.PI/2;
  const info=[hz,direction,n,k,+p.yaw.toFixed(3)];
  counts.frames++;
  const spread=p.ankles[1].x-p.ankles[0].x;
  const projected=spread*Math.cos(angle)+(p.ankles[1].z-p.ankles[0].z)*Math.sin(angle);
  if(yaw<.5){
   if(spread<6)counts.narrow++;
   if(spread<=0)counts.crossed++;
   record('inward',13-spread,info);
   record('cross',Math.max(...w.boots.map(b=>Math.abs(b.cross))),info);
   record('projection',13-projected,info);
  }
  if (yaw<.56 && Math.abs(projected)<6){
   counts.tight++;
   double++;
   record('overlap',double/hz,info);
  }else double=0;
  const side=a=>Math.cos(angle)*a.x+Math.sin(angle)*a.z;
  for(let j=0;j<2;j++){
   const l=p.legs[j],old=prior.legs[j];
   record('lift',l.above,info);
   record('kneeVelocity',Math.abs(l.knee.z-old.knee.z)*hz,info);
   if(yaw<.68)record('kneeBillow',Math.abs(side(l.knee)-.5*(side(l.hip)+side(l.ankle))),info);
   if(yaw<.5)record('splay',Math.abs(l.hip.x-l.ankle.x),info);
  }
  prior=p;
 }
 counts.turns++;
}
console.log(JSON.stringify({counts,metrics}));
assert.equal(counts.crossed,0);
assert.equal(counts.narrow,0);
assert(metrics.overlap.value<.077,'calves crossed too long near the back view');
assert(metrics.splay.value<7,'ankle left its hip line');
