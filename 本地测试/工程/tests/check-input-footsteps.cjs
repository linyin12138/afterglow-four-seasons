'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const source=process.env.STEP_ROOT||path.resolve(__dirname,'../dist');
const W=require(path.join(source,'interaction.js')),{PixelPose:P}=require(path.join(source,'pixel-rig.js'));
const F=n=>+n.toFixed(4);
const scores={};function note(key,s,tag){if(!(scores[key]?.value>=s))scores[key]={value:F(s),tag};}
for(const hz of [60,120]){
 for(let j=0;j<22;j++)for(const pause of [0,.039,.10,.22,.3,.43,.5,.63,.73,.96,1.63,1.86,2.04,2.17]){
  for(const d of [1,-1]){
   const w=new W;w.x=323;for(let k=0;k<hz*(.38+j*.081);k++)w.step(1/hz,1,1);
   for(let k=0;k<pause*hz;k++)w.step(1/hz,0,1);
   let last=P.walk(w),prev=w.boots.map(b=>b.pos);for(let k=0;k<.96*hz;k++){
    const cmd=d;w.step(1/hz,cmd,2);const p=P.walk(w); const pos=w.boots.map(b=>b.pos),diff=pos.map((v,i)=>Math.abs(v-prev[i])),label=[hz,j,pause,d,k,F(w.heading),F(w.turn)];
    for(const [key,v] of Object.entries({feet:Math.max(...diff),slip:Math.min(...diff),hair:Math.abs(p.locks-last.locks),hip:Math.abs(p.hip.y-last.hip.y),hand:Math.max(...p.arms.map((a,i)=>Math.hypot(a.palm.y-last.arms[i].palm.y,a.palm.z-last.arms[i].palm.z))),air:Math.min(...p.legs.map(b=>b.above)),knee:Math.max(...p.legs.map((a,i)=>Math.abs(a.knee.z-last.legs[i].knee.z)))}))note(key,v*hz/60,label);
    last=p;prev=pos;
   }
  }
 }
} 
console.log(JSON.stringify(scores));
assert(scores.feet.value<2.09 && scores.slip.value<.21,'both shoes lost contact or a footprint moved abruptly');
assert(scores.hip.value<.79&&scores.hand.value<1.91&&scores.knee.value<2.7,'a joint snapped during interrupted motion');
assert.equal(scores.air.value,0);
