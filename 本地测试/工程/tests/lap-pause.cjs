'use strict';
const assert=require('node:assert/strict'),{PixelRest}=require('../dist/pixel-rig'),D=require('../dist/lap-duet');
let breaks=0,last=0,checks=0;
const kinds=new Set(),times=[],opening=new Set();
for(const sign of [-1,1])for(const hz of [24,30,60,120])for(const seed of [0,17,771,1501]){
 let state=seed;
 const rng=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const r=new PixelRest(rng);r.startPet(sign,sign);
 const frames=[],actions=[];let held=0,old,different=0,prev=-1;
 while(r.visit.cycle<13&&r.visit.age<220){
  const v=r.visit,id=D.pose(v,r.bend);
  if(v.age<=2.45&&r.bend===1&&frames.at(-1)!==id)frames.push(id);
  if(v.lap===1){
   if(v.restLeft>0){
    held+=1/hz;assert.equal(id,32);assert.equal(v.stroke,0);
    if(held<=1/hz){
     const copy=Object.assign(new PixelRest(),r,{visit:Object.assign(Object.create(Object.getPrototypeOf(v)),v)});
     copy.step(0,false);assert.equal(D.pose(copy.visit,1),32);
     for(let i=0;i<hz*2.35&&copy.visit;i++)copy.step(1/hz,false);
     assert(!copy.visit,'leave while resting');
    }
   }else if(v.cycle!==prev){
    if(prev<0)opening.add(v.style);
    if(prev>=0){
     assert(held>=1.15&&held<=7.6,'not enough space between gestures '+held);
     assert.equal(old,32);assert.equal(id,32);
     assert.notEqual(actions.at(-1),v.style);
     times.push(held);breaks++;
    }
    held=0;prev=v.cycle;actions.push(v.style);kinds.add(v.style);
   }
  }
  old=id;checks++;r.step(1/hz,true);
 }
 assert.deepEqual([0,6].map(i=>new Set(actions.slice(i,i+6)).size),[6,6]);
 assert(!frames.join(',').includes('15,64,15'),'repeated invitation');
 assert.equal(r.visit.cycle,13);
}
assert.equal(kinds.size,6);assert(opening.size>1);assert(Math.max(...times)>5&&Math.min(...times)<2.5);
console.log({breaks,checks,openings:[...opening],min:Math.min(...times),max:Math.max(...times)});
