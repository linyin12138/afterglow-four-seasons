'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Cycle=require('../dist/season-cycle'),{SeasonGrowth}=require('../dist/season-growth');
test('full-length flower verges with a clear centre and staggered maturity',()=>{
 const s=new SeasonGrowth(8120);
 for(const b of [false,true]){
  const plants=s.flowers.filter(p=>p.near===b);
  assert(new Set(plants.map(f=>Math.floor(f.x/120))).size===8);
  assert(new Set(plants.map(f=>f.species)).size>=4);
 }
 assert(s.flowers.every(f=>f.height<=11&&(f.y>508||f.y<481)));
 s.step(12,[1,0,0,0]);assert.equal(s.stats.flowers,0);
 s.step(13,[1,0,0,0]);assert(s.stats.flowers>0&&s.stats.flowers<16);
 s.step(42,[1,0,0,0]);assert(s.stats.flowers>18&&s.stats.flowers<62);
 s.step(40,[1,0,0,0]);assert.equal(s.stats.flowers,64);
});
test('winter settles gradually, fog has both quiet and active visits',()=>{
 const a=new Cycle(2,()=>0),b=new Cycle(2,()=>.98);
 for(const c of [a,b]){c.select(3);for(let i=0;i<12;i++)c.step(1);assert(c.snow>.12&&c.snow<.48);}
 for(let i=0;i<8;i++){a.step(1);b.step(1);}
 assert(a.fog>.55&&b.fog===0);
 for(let i=0;i<34;i++){a.step(1);b.step(1);}
 assert.equal(a.snow,1);assert.equal(a.fog,0);
 b.showFog();for(let i=0;i<12;i++)b.step(1);assert(b.fog>.7);
 b.select(0);for(let i=0;i<10;i++)b.step(1);assert(b.fog<.01);
});
test('autumn produces rain and leaves from the beginning',()=>{
 const c=new Cycle(2);assert(c.rain>=.43);
 const s=new SeasonGrowth(42);assert(s.autumn===0);s.step(47,[0,0,1,0]);assert(s.autumn>.5&&s.autumn<.85);
});

const Butterflies=require('../dist/butterflies'),Cat=require('../dist/cat-life');
const garden=(kind='seated')=>({spring:1,quad:0,left:510,width:320,bench:678,
 girl:{kind,x:658,y:444},cat:new Cat(()=>.31)});
test('bench, then hair centre, then departure. No sliding when the head tilts',()=>{
 const f=new Butterflies(()=>.22),v=garden();let landed=0,rail=0,seen=false,b,last,escaped=false;
 for(let i=0;i<1900;i++){
  f.step(1/60,v);b=b||f.flock.find(x=>x.kind==='seated');
  if(!b)continue;
  if(last)assert(Math.hypot(b.x-last[0],b.y-last[1])<1.6,'continuous approach');
  last=[b.x,b.y];
  if(b.state==='rail'){assert.equal(b.x,635);rail++;}
  if(b.state==='hair'){
   assert(rail>=90);assert(Math.abs(b.x-v.girl.x)<.01&&Math.abs(b.y-v.girl.y)<.01);
   if(landed<100)v.girl.x+=.048;landed++;assert(b.scale>=1.8);seen=true;
  }
  if(seen&&b.state==='leave')escaped=true;
 }
 assert(escaped&&landed>=300&&landed<=900);assert(!f.flock.includes(b));assert.equal(f.visits,1);
});
test('standing visit, interruption and manual chase stay finite',()=>{
 const f=new Butterflies(()=>.28),v=garden('idle');
 const a=f.spawn(v,'hair');assert(a);assert.equal(f.flock.filter(x=>x.kind==='orbit').length,1);
 for(let i=0;i<320;i++)f.step(1/60,v);
 assert.equal(a.state,'hair');assert.equal(a.x,v.girl.x);const x=a.x,y=a.y;
 v.girl=null;f.step(1/60,v);assert.equal(a.state,'leave');assert(Math.hypot(a.x-x,a.y-y)<1);
 const c=f.spawn(v,'chase');assert(c);let seen=false;
 for(let i=0;i<520;i++){f.step(1/60,v);v.cat.step(1/60,{});if(v.cat.action==='pounce'&&v.cat.y < -8)seen=true;}
 assert(seen&&v.cat.x!==72);assert.equal(v.cat.surface,'ground');
 v.cat.surface='bench';assert(!f.spawn(v,'chase'));
});
test('no decorative visit in winter, and spring follows local time and position in panorama',()=>{
 const v=garden(),f=new Butterflies(()=>0);v.spring=0;
 for(let i=0;i<180;i++)f.step(.1,v);
 assert.equal(f.flock.length,0);v.quad=1;
 for(let i=0;i<180;i++)f.step(.1,v);
 assert.equal(f.visits,0);
 v.left=610;for(let i=0;i<60;i++)f.step(.1,v);assert.equal(f.visits,1);
});
