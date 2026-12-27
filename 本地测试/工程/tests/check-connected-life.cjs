'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
const {LyricCompanion:L,CoupleMoment:B}=require('../dist/companion');
const C=require('../dist/local-debug'),{PixelPose:P}=require('../dist/pixel-rig');
const test=require('node:test');
const view={present:true,bench:678,sunX:598};
test('The local card is made of the original pixel atlas, including the zoom view',()=>{
 const s=fs.readFileSync('dist/pixel-seat.js','utf8');
 assert(!s.includes('girl-reference.png')&&!s.includes('refPortrait'));
 assert(!fs.readFileSync('scripts/build-offline.mjs','utf8').includes('girl-reference.png'));
});
test('a single continuous foot transfer while pelvis is descending',()=>{
 const seat=t=>P.onBench(P.seated(t)),a=seat(.24),b=seat(.55),c=seat(.78),end=seat(1);
 for(let i=0;i<2;i++){
  assert(a.ankles[i].z>.12);
  assert(b.ankles[i].z>a.ankles[i].z&&b.ankles[i].y<a.ankles[i].y);
  assert(c.ankles[i].y+6<(end.ankles[i].y+6)*.65);
  assert(Math.abs(end.ankles[i].x-6.5*(i?1:-1))<1.6);
  assert(Math.abs(c.hip.y-end.hip.y)>.1);
 }
 assert(end.neck.z-end.hip.z>8,'upper back softens');
 for(let i=1;i<=240;i++){
  const p=seat(i/240),q=seat((i-1)/240);
  for(let j=0;j<2;j++){
   const length=(u,v)=>Math.hypot(u.y-v.y,u.z-v.z);
   assert(Math.abs(length(p.hip,p.knees[j])-24)<1e-6);
   assert(Math.abs(length(p.knees[j],p.ankles[j])-22)<1e-6);
   assert(length(q.ankles[j],p.ankles[j])<.23);
  }
 }
});
test('singles curve along different paths and stay opaque as far as the mountains',()=>{
 let seed=73;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const c=new B(()=>0,r,r);c.visible=1;
 let pops=0,west=0,east=0,center=0,spread=[];
 for(let i=0;i<20000;i++){
  const b={phase:1,age:4,color:0,flightAge:0,startX:722,startY:415,sunX:598,releaseAlpha:1};
  c.launch(b);c.flying.length=0;if(isFinite(b.popAt))pops++;
  if(i>1023)continue;
  b.flightAge=20;
  const p=c.sample(b);assert(p.alpha>=.98);
  const dx=p.x-b.startX;spread.push(dx);
  if(dx<-15)west++;else if(dx>15)east++;else center++;
  b.flightAge=46;const late=c.sample(b);assert(late.scale<p.scale&&late.y<p.y);
 }
 assert(Math.abs(pops-400)<65,'expected 2% once per balloon, got '+pops);
 assert(Math.min(west,east,center)>100,JSON.stringify({west,east,center}));
 console.log({west,east,center,pops});
});
test('a guest offers quiet, random verses, no stale speaker after changing',()=>{
 const lyrics=new L(()=>.35),c=new C({lyrics},()=>view);
 lyrics.accompany('gem');let items=[],tally=0;
 for(let i=0;i<3600;i++){
  const old=lyrics.text;c.stepLyrics(.1);if(lyrics.text)tally++;
  if(!old&&lyrics.text)items.push({t:i*.1,line:lyrics.text});
 }
 assert(items.length>7&&items.length<20);
 assert(tally<1600);
 for(let i=1;i<items.length;i++){assert.notEqual(items[i].line,items[i-1].line);assert(items[i].t-items[i-1].t>18);}
 lyrics.accompany('xue');assert(!lyrics.text);assert(lyrics.enabled);assert.equal(lyrics.source,'xue');
 lyrics.toggle('xue');assert(!lyrics.enabled);
 lyrics.accompany('jj');assert(lyrics.enabled);assert.equal(lyrics.source,'jj');
 lyrics.accompany('mystery');assert(!lyrics.enabled);
 lyrics.accompany('xue');assert(!lyrics.enabled,'remember explicit off');
 lyrics.toggle('xue');assert(lyrics.enabled);
 lyrics.accompany(null);assert(!lyrics.enabled&&lyrics.text==='');
});
