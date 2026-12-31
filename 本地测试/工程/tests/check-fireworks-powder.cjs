'use strict';
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks.js');
const {SceneProjection}=require('../dist/season-panorama.js');
const view=Object.assign(new SceneProjection(960,540,480),{W:960,H:540});
let records=0;
for(const seed of [2529,0,2,137,954832,0xffffffff]){
 const show=new FX(false);
 show.start(seed);
 const solos=show.shots.filter(s=>s.solo);
 assert.deepEqual(solos.map(s=>s.at),[2.56,62.12]);
 for(const s of solos){
  const g=FX.geometry(s,view);
  const a=FX.metals(s);
  assert.deepEqual(a,FX.metals(s));
  assert(a.filter(m=>m.cold).length>15&&a.filter(m=>m.dust).length>70);
  assert(a.some(m=>m.z<-.6)&&a.some(m=>m.z>.6));
  assert(a.every(m=>m.cold?m.rgb[2]>m.rgb[0]*2:m.rgb[0]>m.rgb[1]*2));
  const frames=[],tips=[];
  show.fine=true;show.halo=show.deposit=()=>{};
  show.dot=(x,y,r,g,b)=>{
   assert(Number.isFinite(x+y+r+g+b)&&Math.min(r,g,b)>=0);
   frames.push(x,y,r,g,b);
  };
  show.star=(x,y)=>tips.push([x,y]);
  const run=t=>{
   frames.length=tips.length=0;
   show.metalRain(null,s,g,t);records+=frames.length/5;
   return {dots:Float64Array.from(frames),tips:tips.slice()};
  };
  const burst=run(.57);
  assert(burst.dots.length>22000&&burst.tips.length>88);
  // The flight path at an instant cannot depend on how many frames the
  // display dropped, or on the order in which frames were requested.
  const later=run(.57+1/240);
  assert.equal(burst.tips.length,later.tips.length);
  for(let i=0;i<burst.tips.length;i++){
   const [x,y]=burst.tips[i],[a,b]=later.tips[i];
   assert(Math.hypot(x-a,y-b)<2.6,'discontinuous comet');
  }
  assert(run(4.81).dots.length===0);
  run(.155);run(.23);run(.4);
  assert.deepEqual(run(.57),burst);
  show.step(s.at+s.duration-.01-show.elapsed,480);
  assert(s.metals?.length,'powder released too early at '+s.at);
  show.step(.02,480);
  assert.equal(s.metals,null);
 }
}
console.log('Deterministic projected metal and dust for both crowns, continuous motion and release across six seeds',records);
