'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const from=process.env.STEP_ROOT||path.resolve(__dirname,'../dist');
const Walk=require(path.join(from,'interaction.js'));
const {PixelPose}=require(path.join(from,'pixel-rig.js'));
const U=75/112;
function measureFreeSteps(){
 const s={samples:0,stops:0,recoils:0,back:0,hover:0,glide:0,stall:0,peak:0,stagger:0,coast:0,rest:0};
 for(const hz of [30,60,90,120,144])for(const sign of [-1,1])for(let n=0;n<36;n++){
  const w=new Walk();w.x=390;
  const dt=1/hz;
  for(let j=0;j<Math.round(hz*(.93+n/24));j++)w.step(dt,sign,1);
  const origin=w.x;
  let prior=w.boots.map(b=>b.pos*sign),high=prior.slice(),hit=null,loss=0;
  for(let t=0;t<3.22;t+=dt){
   w.step(dt,0,1);
   const pose=PixelPose.walk(w),angle=pose.yaw*Math.PI/2;
   const feet=pose.ankles.map(v=>sign*(w.x+U*(Math.cos(angle)*v.x+Math.sin(angle)*v.z)));
   const diff=feet.map((v,i)=>Math.abs(v-prior[i]));
   if(pose.legs.every(l=>l.above>.00001))s.hover++;
   s.glide=Math.max(s.glide,Math.min(...diff));
   s.peak=Math.max(s.peak,Math.max(...diff)*hz);
   if(hit!==null&&w.x!==hit.x)throw Error('waist moved during the pause');
   if(!w.velocity&&!hit){
    hit={x:w.x,t,feet:feet.slice()};
    s.coast=Math.max(s.coast,(w.x-origin)*sign);
    s.stall=Math.max(s.stall,t);
   }
   if(w.heading===sign){
    high=high.map((v,i)=>Math.max(v,feet[i]));
    for(let i=0;i<2;i++){
     loss=Math.max(loss,high[i]-feet[i]);
     if(hit)s.rest=Math.max(s.rest,Math.abs(feet[i]-hit.feet[i]));
    }
   }else if(hit&&t-hit.t<1.15)throw Error('skipped the look towards the road');
   if(hit&&t-hit.t>.91&&t-hit.t<1.14)s.stagger=Math.max(s.stagger,Math.abs(feet[0]-feet[1]));
   prior=feet;s.samples++;
  }
  assert(w.onAxis&&w.state==='idle');
  s.stops++;
  if(loss>.15)s.recoils++;
  s.back=Math.max(s.back,loss);
 }
 return s;
}
const result=measureFreeSteps();
console.log(JSON.stringify(result));
assert.equal(result.hover,0);
assert.equal(result.recoils,0,'a shoe retraced its step before turning to the water');
assert(result.back<=.15&&result.rest<.01);
assert(result.glide<.11,'lost the pivot foot');
assert(result.peak<92,'rushed stride');
assert(result.stagger<6.7&&result.coast<8.4&&result.stall<.83,'long or awkward stop');
