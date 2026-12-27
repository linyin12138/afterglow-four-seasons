'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PixelRest,LapVisit}=require('../dist/pixel-rig');
const D=require('../dist/lap-duet');
const at=(side,t)=>{
 const r=new PixelRest(()=>.43);r.startPet(side);
 for(;t>1e-7;t-=1/90)r.step(Math.min(t,1/90),true);
 return r;
};
test('her contact patch follows the spread of the slippers and the weight transfer',()=>{
 const profile=Array.from({length:101},(_,i)=>D.contact(i/100));
 assert.equal(profile[0].depth,0);assert(profile.at(-1).depth>2&&profile.at(-1).depth<6);
 assert(profile.at(-1).width>15);
 for(let i=1;i<profile.length;i++){
  assert(profile[i].depth>=profile[i-1].depth);
  assert(profile[i].depth-profile[i-1].depth<.22);
 }
});
test('no pop between airborne kitten and thigh, on the way in or out',()=>{
 for(const side of [-1,1])for(const fps of [24,40,60,120]){
  const r=at(side,2);let p=null,max=0,landed=false,leave=false;
  for(let i=0;i<fps*4;i++){
   const v=r.visit;
   if(!v)break;
   if(i>=fps*1.83)leave=true;
   if(v.lap===1)landed=true;
   const XY=D.position(v,r.bend);
   assert(XY.every(Number.isFinite));
   if(p)max=Math.max(max,Math.hypot(p[0]-XY[0],p[1]-XY[1]));
   p=XY;r.step(1/fps,!leave);
  }
  assert(landed);assert(max<=Math.max(14,343/fps),'jump discontinuity '+max);
 }
});
test('approach, brace and sit progress without a skipped step',()=>{
 const v=new LapVisit(-1,()=>.5);
 const path=Array.from({length:701},(_,i)=>D.pose(v,i/700));
 assert(new Set(path).size>=14);
 for(let i=1;i<path.length;i++)assert([0,1].includes(path[i]-path[i-1]));
});
test('enough drawn poses per exchange to support slow replay',()=>{
 for(const line of D.tracks){
  assert(new Set(line.map(a=>a[1])).size>=7);
  assert.equal(line[0][1],line.at(-1)[1]);
  for(let i=1;i<line.length;i++)assert(line[i][0]>line[i-1][0]&&line[i][0]-line[i-1][0]<.155);
 }
});
test('each gesture breathes and has more than one rhythm',()=>{
 const styles=Array.from({length:6},()=>new Set());
 for(let n=0;n<4;n++){
  const v=new LapVisit(1,()=>[.1,.35,.63,.86][n]);
  for(let i=0;i<14;i++){
   let line=[];
   const k=v.cycle,style=v.style;
   for(let f=0;f<1400&&v.cycle===k;f++){
    if(v.cycle>1){const id=D.pose(v,1);if(line.at(-1)!==id)line.push(id);}
    v.step(.01,false);
   }
   assert(v.cycle>k);if(line.length)styles[style].add(line.join());
  }
 }
 for(const set of styles)assert(set.size>=2);
});
test('return a lifted cat to the lap before the first jump, abort safely on either side',()=>{
 for(const side of [-1,1]){
  const visit=new PixelRest(()=>.42);visit.startPet(side);
  for(let i=0;i<36*40;i++){
   visit.step(.025,true);
   const r=Object.assign(new PixelRest(),visit);
   r.visit=Object.assign(new LapVisit(side,()=>.42),visit.visit);
   const from=D.pose(r.visit,r.bend);r.step(0,false);
   if(r.visit&&r.bend===1&&r.visit.lap===1)assert.equal(D.pose(r.visit,r.bend),from);
   let jumped=r.visit?.lap===1,was=r.visit?.lap;
   for(let k=0;k<135&&r.visit;k++){
    r.step(1/60,false);
    if(!r.visit)break;
    if(r.visit.lap>0)assert.equal(r.bend,1);
    if(!jumped)assert(r.visit.lap>=was);
    if(r.visit.lap===1)jumped=true;
    if(was===1&&r.visit.lap<1)assert.equal(D.pose(r.visit,1),side<0?107:111);
    was=r.visit.lap;
   }
   assert(!r.action);
  }
 }
});

test('each exposed drawing in both rhythms has a connected route down',()=>{
 for(const [variant,versions] of D.versions.entries())for(const [style,track] of versions.entries()){
  for(const side of [-1,1])for(const [t,id] of track){
   const v=Object.assign(new LapVisit(side,()=>.4),{style,variant,duration:1,clock:t,cycle:8,lap:1});
   assert.equal(D.pose(v,1),id);
   v.step(.001,true);
   assert.equal(D.pose(v,1),id);
   assert(v.returnPath.includes(32));
   assert(v.returnPath.every(n=>D.together(n)));
   assert.equal(v.returnPath.at(-1),side<0?107:111);
  }
 }
});
test('a landing kitten does not flip as it gathers its paws to sit',()=>{
 const sprites=Array.from({length:16},()=>({}));
 for(const side of [-1,1]){
  const r=at(side,4.2),seen=new Set();
  const c={save(){},restore(){},translate(){},drawImage(){},scale(x){seen.add(Math.sign(x))}};
  for(let i=0;i<240&&r.visit;i++){
   r.step(1/90,false);
   if(r.visit?.lap<.8)D.drawCat(c,r.visit,r.bend,0,0,1,sprites,sprites);
  }
  assert.deepEqual([...seen],[-side]);
 }
});

test('paws touch the path before her weight leaves the ground at any refresh rate',()=>{
 for(const d of [-1,1])for(const fps of [12,24,30,60,120]){
  const r=at(d,9.75);
  // The same step can include the end of the jump AND a sliver of a pause.
  r.step(0,false);const flight=r.visit.releaseTime+.48;
  let t=0;
  for(let k=0;k<=fps*2.3&&r.action;k++){
   if(t<=flight+.086)assert.equal(r.bend,1,'hips lift too early at '+t);
   if(t>=flight+.24)assert(r.bend<1);
   t+=1/fps;r.step(1/fps,false);
  }
  assert(!r.action);
 }
});
test('withdrawing the offered hand keeps her initial pose and never starts a jump',()=>{
 for(const side of [-1,1]){
  const r=at(side,1.95),id=D.pose(r.visit,1);
  r.step(0,false);assert.equal(D.pose(r.visit,r.bend),id);
  for(let k=0;k<120&&r.visit;k++){
   assert.equal(r.visit.lap,0);r.step(1/90,false);
  }
  assert(!r.action);
 }
});

test('preserve the same kitten through crouch, jumping and rising from the landing',()=>{
 // Occupied pixels at alpha > 100 from the two free-cat sheets. The tail
 // uncurls sideways in the wide poses, so compare area instead of width.
 const base={ink:5540,offset:-15};
 const frames=[7886,7616,7132,7878,7159,6872,7897,6094].map((ink,i)=>
  ({image:{ink,offset:[-10,-15,-6,-1,-10,9,2,-15][i]}}));
 for(const side of [-1,1]){
  const r=at(side,1.6);
  let prev,scale,origin;
  const c={save(){},restore(){},translate(x){origin=x},scale(s){scale=s},
   drawImage(frame){
    const area=frame.ink*scale*scale;
    const centre=origin+frame.offset*scale;
    if(prev){
     assert(Math.abs(area/prev.area-1)<.16,'apparent kitten size changed by '+Math.round(100*(area/prev.area-1))+'%');
     assert(Math.abs(centre-prev.centre)<1.1,'sideways snap between contact poses');
    }
    prev={area,centre};
   }};
  for(let k=0;k<600&&r.visit;k++){
   if(D.together(D.pose(r.visit,r.bend)))prev=null;
   D.drawCat(c,r.visit,r.bend,0,0,1,[{image:base}],frames);
   r.step(1/90,k<195);
  }
 }
});
test('after leaving the lap the idle grooming loop starts with a quiet seated beat',()=>{
 const Cat=require('../dist/cat-life');
 for(const side of [-1,1]){
  const cat=new Cat(()=>.45);cat.petting=side;cat.phaseOffset=2.8;
  cat.resumeFromLap({side,leapt:true});
  cat.restMode='groom';
  for(let n=0;n<60;n++){
   const pose=cat.sample();assert.equal(pose.pose,0);assert.equal(pose.flip,side>0);
   cat.step(1/60);
  }
 }
});

test('support the chest on landing and unfold the full hold on the way down',()=>{
 for(const variants of D.versions){
  for(const style of [0,1,2,4,5]){
   const ids=variants[style].map(([,id])=>id).filter(id=>id!==32);
   for(let i=1;i<ids.length;i++)assert.equal(Math.abs(ids[i]-ids[i-1]),1,'lost support between '+ids[i-1]+' and '+ids[i]);
  }
 }
 for(const side of [-1,1]){
  const positions=[];
  const v=Object.assign(new LapVisit(side,()=>.2),{cycle:0,lap:1});
  for(let t=0;t<.56;t+=1/120){
   v.clock=t;
   const id=D.pose(v,1);
   if(positions.at(-1)!==id)positions.push(id);
  }
  assert(!positions.includes(99),'kitten flattened against lap immediately before sitting up');
  assert.equal(positions.at(-1),32);
  assert(positions.length>=6);
 }
});
