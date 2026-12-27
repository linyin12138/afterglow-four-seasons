'use strict';
const assert=require('node:assert/strict');
const Flight=require('../dist/butterflies.js');
const {SeasonGrowth}=require('../dist/season-growth.js');
let seed=54107;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const model=new SeasonGrowth(61471),b=new Flight(r);
const view={left:458,width:260,bench:678,spring:1,quad:0,reduce:false,cat:null,girl:null,
 garden:{model,offset:p=>1.075}};
const dt=1/24,kinds=new Set(),arrivals=new Set();
let max=0,rests=0,retired=0,overlap=0,diff=0,paired=0;
assert(Array.isArray(b.visitors),'independent small flower visitors');
for(let step=0;step<24*360;step++){
 model.step(dt,[1,0,0,0]);
 const old=b.visitors.map(f=>({x:f.x,y:f.y,f}));
 b.step(dt,view);
 for(const q of old){
  if(!b.visitors.includes(q.f)){retired++;continue;}
  diff=Math.max(diff,Math.hypot(q.x-q.f.x,q.y-q.f.y));
 }
 for(const v of b.visitors){
  assert(v.p&&v.p.near&&v.p.birth+v.p.duration<=model.ages[0]);
  kinds.add(v.variant);
  if(v.state==='nectar'){
   rests++;arrivals.add(v);
   assert(Math.abs(v.x-v.p.x-1.075)<.015,'feet follow each blossom');
   assert(v.y>495&&v.y<534);
  }
 }
 if(b.visitors.length===2){
  paired++;
  if(Math.abs(b.visitors[0].x-b.visitors[1].x)<10)overlap++;
 }
 max=Math.max(max,b.visitors.length);
}
assert(max>0&&max<=2&&kinds.size===2&&rests>0&&retired>8&&arrivals.size>=8);
assert(diff<3.5,'no teleport '+diff);
view.spring=0;for(let j=0;j<1000;j++)b.step(dt,view);assert.equal(b.visitors.length,0);
view.spring=1;view.reduce=true;for(let j=0;j<450;j++)b.step(dt,view);assert.equal(b.visitors.length,0);
view.reduce=false;view.quad=1;view.width=940;view.left=10;
for(let j=0;j<2600;j++){
 b.step(dt,view);for(const v of b.visitors)assert(v.p.x<view.left+view.width*.25);
}
console.log({max,arrivals:arrivals.size,retired,kinds:[...kinds],diff,paired,overlap});
