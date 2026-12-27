'use strict';
const assert=require('node:assert/strict'),BenchWalk=require('../dist/interaction.js'),{PixelPose:P}=require('../dist/pixel-rig.js');
let paths=0,poses=0;
for(const hz of [30,60,90,120,144]){
 const dt=1/hz;
 for(const delta of [-118,-46,-10,-3,-.62,-.09,0,.05,1.1,6,17,52,119]){
  const w=new BenchWalk();w.x=w.dock+delta;
  w.turn=Math.sign(delta);w.trail=w.turn;
  w.sitDown();
  for(let i=0;i<9*hz&&!w.seated;i++){
   const {x,turn}=w;w.step(dt);
   assert(Math.abs(w.x-x)<24*dt+1e-7,'teleport at '+hz+' Hz from '+delta);
   assert(Math.abs(Math.abs(w.turn)-Math.abs(turn))<3.351*dt,'abrupt change of speed');
   if(!i&&delta)assert(w.intent*delta<=0&&Math.abs(w.heading-Math.sign(delta))<3.5*dt,'steer immediately without cutting to the seat');
   if(w.sit){assert.equal(w.turn,0);assert.equal(w.x,w.dock);}
  }
  assert(w.seated);
  const dir=delta>0?1:-1;
  w.walkTo(w.dock+dir*50);
  for(let j=0;j<4*hz;j++){
   const x=w.x;w.step(dt);assert(Math.abs(w.x-x)<=24*dt);
   if(w.sit)assert.equal(w.x,w.dock,'foot moved before rising');
  }
  assert.equal(w.x,w.dock+dir*50);paths++;
 }
 const m=new BenchWalk();let token=1;
 for(let j=0;j<4.5*hz;j++){
  const x=m.x,turn=m.turn;const dir=j<hz?-1:j<2*hz?1:j<3*hz?-1:0;
  if(j%hz===0)token++;
  m.step(dt,dir,token);
  assert(Math.abs(Math.abs(m.turn)-Math.abs(turn))<=3.351*dt);
  if(dir){assert.equal(m.intent,dir);if(j%hz>hz*.86)assert(Math.abs(m.heading-dir)<.009);}
  assert(Math.abs(m.x-x)<=24*dt);
 }
 assert.equal(m.state,'idle');assert.equal(m.turn,0);
}
const length=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const sagittal=(a,b)=>Math.hypot(b.z-a.z,b.y-a.y);
for(let j=0;j<=240;j++){
 for(let a=0;a<=1.001;a+=.05){
  const p=P.gait(j*Math.PI/120,a);
  for(let i=0;i<2;i++){
   const l=p.legs[i],arm=p.arms[i];
   assert(Math.abs(sagittal(l.hip,l.knee)-24)<1e-6);
   assert(Math.abs(sagittal(l.ankle,l.knee)-22)<1e-6);
   assert(Math.abs(length(arm.shoulder,arm.elbow)-17)<1e-6);
   assert(Math.abs(length(arm.wrist,arm.elbow)-18)<1e-6);
   assert(Math.abs(arm.wrist.x-arm.shoulder.x)<2.2&&Math.abs(arm.wrist.z-arm.shoulder.z)<15.5);
   assert(l.lift>=0&&l.lift<5.1);poses++;
  }
 }
 if(j>30&&j<102){
  const a=P.gait((j-1)*Math.PI/120).legs[0].ankle,b=P.gait(j*Math.PI/120).legs[0].ankle;
  assert(Math.abs((a.z-b.z)*75/112-P.cycle/240)<1e-8,'drifting contact foot');
  assert.equal(b.y,-6);
 }
 const p=P.onBench(P.seated(j/240));
 if(j<20)assert.deepEqual(p.ankles,[{x:-6.5,y:-6,z:0},{x:6.5,y:-6,z:0}]);
 if(j>=120)assert(p.ankles.every(a=>a.z>3.2&&a.y<-6.6));
 if(j>0)for(let i=0;i<2;i++)assert(length(p.ankles[i],P.onBench(P.seated((j-1)/240)).ankles[i])<.22);
 for(const arm of p.arms)assert(Number.isFinite(arm.palm.y));
}
console.log('Passed '+paths+' seated approaches and '+poses+' checks on weighted steps, stable contacts and rotation at 30–144 Hz.');
