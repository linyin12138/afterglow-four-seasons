'use strict';
const assert=require('node:assert/strict'),Walk=require('../dist/interaction'),{PixelPose:P}=require('../dist/pixel-rig');
const unit=75/112;let runs=0,flight=0,plant=0,cruise=0,first=0,stops=0,maxStride=0,steps=0,peakKnee=0;
const axis=(p,f)=>unit*(Math.sin(p.yaw*Math.PI/2)*f.z+Math.cos(p.yaw*Math.PI/2)*f.x);
for(const hz of [30,60,90,120,144])for(const d of [1,-1])for(const horizon of [.07,.24,.56,.87,1.27,1.51,1.92,2.1,2.48]){
 const m=new Walk();m.x=370;let prev;
 const advance=(u,cmd)=>{
  m.step(1/hz,cmd,cmd===d?1:2);
  const p=P.walk(m),pos=p.legs.map(f=>m.x+axis(p,f.ankle));
  const squat=p.legs.map(f=>f.above);
  if(Math.min(...squat)>1e-7)flight++;
  if(prev){
   const drift=pos.map((s,i)=>Math.abs(s-prev[i])),min=Math.min(...drift);
   const top=Math.max(...drift)*hz;
   if(Math.abs(m.turn)>.991&&Math.abs(m.heading)>.99999&&m.strength>.98&&u<horizon){
    plant++;cruise=Math.max(cruise,min);
   }
   if(u<Math.min(.42,horizon)&&Math.abs(m.turn)>.04)first=Math.max(first,min);
   if(u>horizon+.68&&u<horizon+2.5)stops=Math.max(stops,min);
   if(top>maxStride)maxStride=top;
  }
  for(const leg of p.legs){
   for(const [a,b,k] of [[leg.knee,leg.ankle,22],[leg.hip,leg.knee,24]])
    peakKnee=Math.max(peakKnee,Math.abs(Math.hypot(a.z-b.z,a.y-b.y)-k));
  }
  prev=pos;steps++;
 };
 for(let i=0;i<(horizon+2.85)*hz;i++)advance(i/hz,i/hz<horizon?d:0);
 assert(m.onAxis&&m.state==='idle');runs++;
}
console.log({runs,steps,flight,cruise,first,stops,maxStride,plant,peakKnee});
assert.equal(flight,0,'both feet off the ground');
assert.ok(plant>600&&cruise<.06,'bearing slipper slides at full speed');
assert.ok(first<.1,'start slides on the road');
assert.ok(stops<.1,'feet should not skate while turning back');
assert.ok(maxStride<92,'last step rushed');
assert.ok(peakKnee<.00001,'leg length changed');

{

let speed=0,slip=0,worst,top,flash=0,noise=0,count=0,stretch=0;
for(const hz of [30,60,90,120,144])for(const dir of [-1,1]){
 for(let k=1;k<=20;k++){
 let w=new Walk();w.x=410;const t=k*.105;
 let prev;
 for(let i=0;i<hz*(t+1.25);i++){
  const tm=i/hz-t;w.step(1/hz,tm<0?dir:-dir,tm<0?1:2);
  const p=P.walk(w);
  const a=p.legs.map(v=>v.above),x=w.boots.map(v=>v.pos);
  if(prev&&tm>=0&&tm<=1){
   const vel=x.map((q,j)=>Math.abs(prev[j]-q)),min=Math.min(...vel),max=Math.max(...vel)*hz;
   const tag=[hz,dir,k,tm.toFixed(3),...x.map(q=>q.toFixed(2)),w.heading.toFixed(2),w.strength.toFixed(2),w.collect?.amount?.toFixed(2),a.map(q=>q.toFixed(2))].join(" ");
   if(min>slip){slip=min;worst=tag;}
   if(max>speed){speed=max;top=tag;}
   if(min>.18)noise++;if(a.every(v=>v>.002))flash++;
   for(const l of p.legs)stretch=Math.max(stretch,Math.abs(Math.hypot(l.hip.z-l.knee.z,l.hip.y-l.knee.y)-24));
   count++;
  }
  prev=x;
 }
 }
}
console.log({speed,slip,worst,top,flash,noise,count,stretch});
assert.equal(flash,0,'neither foot can lose contact when reversing');
assert.ok(stretch<1e-5&&slip<.25&&speed<125,'pivot support');
}
