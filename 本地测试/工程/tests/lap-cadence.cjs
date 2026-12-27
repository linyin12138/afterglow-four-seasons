'use strict';
const {PixelRest}=require('../dist/pixel-rig.js'),D=require('../dist/lap-duet.js'),assert=require('node:assert/strict');
let trials=0;
for(const rate of [24,25,30,50,60,90,120,144])for(const side of [-1,1])for(let n=0;n<20;n++){
 const r=new PixelRest(()=>.4);r.startPet(side,side);
 r.step(n/(rate*20),true);
 const path=leave=>{
  const out=[];
  for(let k=0;r.visit&&k<rate*4;k++){
   const i=D.pose(r.visit,r.bend);
   if(i<16&&out.at(-1)!==i)out.push(i);
   if(!leave&&r.bend===1)break;
   r.step(1/rate,!leave);
  }
  return out;
 };
 const all=Array.from({length:16},(_,i)=>i);
 assert.deepEqual(path(false),all,'sit '+rate+' Hz / shift '+n);
 while(r.visit.age<3.5)r.step(1/rate,true);
 assert.deepEqual(path(true),all.reverse(),'rise '+rate+' Hz / shift '+n);
 trials+=2;
}
console.log({trials});
