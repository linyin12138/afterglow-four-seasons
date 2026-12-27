'use strict';
// Exhaustive over the finite domains below. Do not infer art quality from arithmetic.
const {PixelRest,LapVisit}=require('../dist/pixel-rig');
const Cycle=require('../dist/season-cycle');
const Budget=require('../dist/render-budget');
const assert=require('node:assert/strict');
let hits=0,gaps=0,gestures=0,exitCases=0,renderPaths=0;
for(let i=0;i<10000;i++){
 const r=new PixelRest(()=>i/10000);
 r.step(.5,true);assert(!r.action);r.step(.5,true);
 assert.equal(r.action==='crouch',i<521);
 if(r.action)hits++;
}
const c=new Cycle(0,()=>.5);
for(let x=-256;x<=256;x++)for(let j=0;j<=24;j++){
 c.phase=x/8;c.select(j/8);
 let candidate=j/8;
 while(candidate-c.phase>2)candidate-=4;
 while(candidate-c.phase< -2)candidate+=4;
 assert.equal(c.target,candidate);gaps++;
}
// Simulate all reachable choices, including bag refill, under both initial sides.
for(const side of [-1,1]){
 for(let start=0;start<6;start++){
  function visit(style,bag,seen){
   const choices=(bag.length?bag:[0,1,2,3,4,5]).filter(i=>i!==style);
   for(let j=0;j<choices.length;j++){
    const v=new LapVisit(side,()=>.5);
    // Already on the lap, 40ms short of the next gesture. Jump-in has its own clock.
    v.style=style;v.order=bag.slice();v.lap=1;v.clock=v.duration-.04;v.age=v.clock+2.97;
    const seq=[.5,(j+.5)/choices.length];v.random=()=>seq.shift();
    v.step(.08,false);
    assert.equal(v.style,choices[j]);assert(!seen.includes(v.style));assert.equal(v.stroke,0);
    gestures++;
    if(seen.length<5)visit(v.style,v.order,seen.concat(v.style));
    else assert.equal(v.order.length,0);
   }
  }
  visit(start,[],[]);
 }
 for(let i=0;i<=1400;i++){
  const r=new PixelRest(()=>.3);r.startPet(side);
  for(let k=0;k<i;k++)r.step(.01,true);
  for(let k=0;k<225;k++){
   r.step(.01,false);
   if(r.visit?.lap>0)assert.equal(r.bend,1);
  }
  assert(!r.visit&&!r.action);exitCases++;
 }
}
// All short irregular callback traces in this alphabet, including duplicate stamps.
function trace(b,t,n,k){
 if(!k){renderPaths++;return;}
 for(const dt of [0,4,8,9,17]){
  const copy=Object.assign(new Budget(),b),u=t+dt,count=n+Number(copy.paintDue(u));
  assert(count<=1+Math.floor((u+.25)*.12));
  trace(copy,u,count,k-1);
 }
}
const budget=new Budget();assert(budget.paintDue(0));trace(budget,0,1,7);
console.log({hits,gaps,gestures,exitCases,renderPaths});
