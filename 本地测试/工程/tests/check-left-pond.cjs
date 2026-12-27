'use strict';
const assert=require('node:assert/strict');
const {SeasonGrowth}=require('../dist/season-growth');
const edge=678-52,locations=new Set();
let x0=960,x1=0,y0=540,y1=0,lo=960,hi=0;
for(let i=0;i<480;i++){
 const m=new SeasonGrowth(170929*i+843),c=m.patch;
 locations.add(Math.round(c.x)+':'+Math.round(c.y));
 lo=Math.min(lo,c.x);hi=Math.max(hi,c.x);
 for(const p of m.pads){
  x0=Math.min(x0,p.x-p.radius-1);x1=Math.max(x1,p.x+p.radius+1);
  y0=Math.min(y0,p.y-p.lift-(p.flower?p.length+7:5));y1=Math.max(y1,p.y+p.radius*.38);
 }
}
console.log({x0,x1,y0,y1,lo,hi,locations:locations.size});
assert(x1<edge&&x0>512,'all pad edges stay left of the bench and near it');
assert(y1<425&&y0>360,'water plants stay close to the near shore');
assert(hi-lo>=14&&locations.size>=125,'bounded but varied lily placement');

const Walk=require('../dist/interaction.js');
const {SceneProjection}=require('../dist/season-panorama.js');
const walk=new Walk();walk.x=658;walk.sit=1;
for(const w of [237,243,249,254,304,960]){
 for(let seed=0;seed<50;seed++){
  const m=new SeasonGrowth(seed*93111,SeasonGrowth.beside(walk.bench,w));
  const x=Math.min(...m.pads.map(p=>p.x-p.radius));
  const center=SceneProjection.follow(walk,w,m.leftPad,1);
  assert(center+w/2>=walk.bench+88);
  assert(center-w/2<=x-2,'show the entire patch when seated at '+w+' '+(x-center+w/2));
 }
}
