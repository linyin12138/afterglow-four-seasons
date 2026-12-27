'use strict';
const assert=require('node:assert/strict'),Butterflies=require('../dist/butterflies');
let seed=209;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const f=new Butterflies(random),spring={left:485,width:260,bench:678,spring:1,quad:0},winter={...spring,spring:0};
for(let i=0;i<3600;i++)f.step(.2,winter);assert.equal(f.flock.length,0);
const b=f.spawn(spring,'perch');assert(b.perch);
let last,held=0,departed=false;
for(let i=0;i<3000&&f.flock.includes(b);i++){
 f.step(1/60,winter);
 if(b.state==='rest'){
  assert(Math.abs(b.x-635)<.01&&Math.abs(b.y-(540*.928-35.7))<.01);held++;
 }
 if(held&&b.state==='leave')departed=true;
 assert(b.scale<=1.06);
 if(last)assert(Math.hypot(b.x-last.x,b.y-last.y)<2.2,'no jump at contact');
 last={x:b.x,y:b.y};
}
assert(held>100&&held<430&&departed&&!f.flock.includes(b));
const far=f.spawn(spring,'far');for(let i=0;i<390;i++)f.step(.1,winter);
assert(far.scale<.25&&!f.flock.includes(far),'depth reduces apparent size');
let max=0;for(let i=0;i<18000;i++){f.step(.2,spring);max=Math.max(max,f.flock.length);}
assert(max<=3&&max>=2);assert(f.perches>1&&f.perches/f.trips<.06);
console.log('Passed landing with folded wings, takeoff, depth and spring-only flights.',f.trips,'journeys,',f.perches,'perches.');
