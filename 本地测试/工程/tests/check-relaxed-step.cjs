'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {PixelPose:P}=require('../dist/pixel-rig'),Walk=require('../dist/interaction'),Wing=require('../dist/butterflies');
test('level sitting with a forward bow, small rotation of hair only when leaning',()=>{
 let previous=-.01;
 for(let i=0;i<=32;i++){
  const p=P.onBench(P.seated(1,75,i/32));
  if(!i){assert(Math.abs(p.sideLean)<.005);assert(p.neck.z-p.hip.z>11);}
  assert(p.sideLean>=previous&&p.sideLean<.194);
  previous=p.sideLean;
  const world={spring:1,quad:0,bench:678,left:0,width:960,girl:{kind:'seated',x:658,y:440,tilt:p.sideLean}};
  const flock=new Wing(()=>.43),b=flock.invite(world,'seated',true);
  b.age=b.arrive+b.stop+b.arc+.2;flock.guide(b,0,world);
  assert.equal(b.state,'hair');
  assert.equal(b.tilt,p.sideLean);
 }
 assert(previous>.174);
});
test('a continuous shift from gaze to shoulders to pelvis with no extra path step',()=>{
 for(const hz of [30,60,120]){
  const w=new Walk(),samples=[];
  for(let i=0;i<6*hz;i++){
   const t=i/hz,dir=t<2?1:t<4?-1:0,prev=w.distance;
   w.step(1/hz,dir,1+Math.trunc(t/2));
   const pose=P.walk(w);
   if(dir)assert.equal(w.intent,dir);
   assert.equal(pose.yaw,w.heading);
   assert(Math.abs(pose.look-pose.yaw)<21/90&&Math.abs(pose.upperYaw-pose.yaw)<9/90);
   assert(Math.abs(pose.look-pose.upperYaw)<15/90);
   if(t>2.1&&t<2.23)assert(pose.look<pose.upperYaw&&pose.upperYaw<pose.yaw);
   assert(w.distance-prev>=0&&w.distance-prev<24/hz);
   if(i===2*hz)assert(w.heading<1&&w.heading>.9&&w.velocity>20);
   samples.push([w.turn,pose.locks,pose.head.y]);
  }
  assert.equal(samples.at(-1)[0],0);
  const peak=samples.slice(2).reduce((a,row,i)=>row.map((v,j)=>Math.max(a[j],Math.abs(v-2*samples[i+1][j]+samples[i][j]))),[0,0,0]);
  const ratio=(60/hz)**2;
  assert(peak[0]<.023*ratio,'sudden change of speed '+peak);
  assert(peak[1]<.14*ratio,'hair jerk '+peak[1]);
  assert(peak[2]<.12*ratio,'impact at weight transfer '+peak[2]);
 }
});
test('hand and elbow lead and follow separately, with the toe lifted at swing',()=>{
 const p=Array.from({length:240},(_,i)=>P.gait(i*Math.PI/120));
 const span=a=>Math.max(...a)-Math.min(...a);
 for(let j=0;j<2;j++){
  const forward=p.map(s=>s.arms[j].palm.z),swing=p.map(s=>s.arms[j].elbow.z);
  assert(span(forward)>14&&span(forward)<24);
  assert(forward.indexOf(Math.max(...forward))!==swing.indexOf(Math.max(...swing)));
 }
 assert(span(p.map(s=>s.head.y))>.62);
 assert(span(p.map(s=>s.locks))>1.17);
});

test('no stride is dropped when the hips reach the bench',()=>{
 for(const hz of [30,60,90,120,144])for(const delta of [-117,-48,-29,-8,-1.1,1,7,54,84]){
  const w=new Walk();w.x=w.dock+delta;w.sitDown();
  let last=0;
  for(let i=0;i<8*hz&&w.state!=='sitting_down';i++){last=w.strength;w.step(1/hz);}
  assert.equal(w.state,'sitting_down');
  assert(last<.045,'sudden transition into sitting from '+delta+' at '+hz+' Hz, '+last);
 }
});
