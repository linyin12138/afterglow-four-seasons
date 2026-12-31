'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const FX=require('../dist/fireworks');
const view={W:1920,s:2,ox:0,oy:0};
const world={clock:{weights:[1,0,0,0]}};
const seeds=[2529,111,389,0,16,84,6619,0xffffffff];
// Observe the actual emitted rays, before tone mapping. A fade to black
// in the core alone cannot hide a split still illuminating the lake.
function probe(seed){
 const fx=new FX();fx.start(seed);fx.fine=true;fx.intensity=1;
 let peak,total,water;
 fx.dot=(x,y,r,g,b)=>{peak=Math.max(peak,r,g,b);total+=r+g+b};
 fx.deposit=(x,y,r,g,b)=>{water+=r+g+b};
 fx.halo=()=>{};
 return {fx,read(sh,t){
  peak=total=water=0;
  sh.camera=480;
  const geo=FX.geometry(sh,view);
  fx.setPlane(geo);
  fx.burst(null,sh,geo,t,...FX.spectra(sh,world,geo.x));
  return {peak,total,water};
 }};
}
test('neighbouring shells get independent scatter with deterministic replay',()=>{
 for(const seed of seeds){
  const {fx}=probe(seed);
  for(const kind of ['bees','spray']){
   const seen=new Set();
   for(const sh of fx.shots.filter(s=>s.type===kind)){
    const a=FX.stars(sh);
    assert.deepEqual(a,FX.stars(sh));
    for(const p of a){
     const key=[p.x,p.y,p.z,p.lifetime,p.delay,p.phase].join();
     assert(!seen.has(key),'reused '+kind+' trajectory in '+seed+' at '+sh.at);seen.add(key);
    }
   }
   assert(seen.size>400);
  }
 }
});
test('points enter the moving light centre and ignite continuously',()=>{
 const {fx,read}=probe(2529);
 const sh=fx.shots.find(s=>s.wait),tide=fx.shots.find(s=>s.type==='tide');
 const geo=FX.geometry(tide,view);
 tide.stars=FX.stars(tide);
 let jump=0,energy=0;
 for(const p of tide.stars){
  const pt=dt=>FX.emission(tide,geo,p.delay+dt,fx.wind);
  const a=pt(-1e-8),b=pt(1e-8);
  jump=Math.max(jump,Math.hypot(a.x-b.x,a.y-b.y));
 }
 for(const p of FX.stars(sh).filter(p=>p.delay>.09&&!p.ghost)){
  const isolated={...sh,stars:[p]};
  const t=p.delay;
  energy=Math.max(energy,Math.abs(read(isolated,t+1e-8).water-read(isolated,t-1e-8).water));
 }
 assert(jump<.0001&&energy<1,JSON.stringify({jump,energy}));
});
test('fresh copper dust does not pop on in the sky or on the lake',()=>{
 const {fx}=probe(2529),sh=fx.shots[0],geo=FX.geometry(sh,view);
 let peak=0,power=0,lit=0,count=0;
 fx.halo=fx.star=()=>{};
 fx.dot=(x,y,r)=>{power+=r};fx.deposit=(x,y,r)=>{lit+=r};
 const measure=t=>{power=lit=0;fx.metalRain(null,sh,geo,t);return [power,lit]};
 for(const m of FX.metals(sh)){
  if(m.cold)continue;
  sh.metals=[m];
  for(let i=35;i<153;i+=8){
   const t=m.delay-Math.log1p(-(i+.5+m.dust[i*4]*.8)/(m.dust.length/4))/m.speed;
   if(t>m.life+m.delay)continue;
   const [u,v]=measure(t-1e-8),[x,y]=measure(t+1e-8);
   peak=Math.max(peak,Math.abs(x-u),Math.abs(y-v));count++;
  }
 }
 assert(count>900&&peak<1,JSON.stringify({count,peak}));
});
test('no surviving hot daughter or reflection when a late fan is retired',()=>{
 for(const seed of seeds){
  const {fx,read}=probe(seed);
  const sh=fx.shots.find(s=>s.type==='tide');
  sh.stars=FX.stars(sh);
  const live=read(sh,3.41),last=read(sh,sh.life-1e-6);
  assert(live.peak>80&&live.water>0);
  assert(last.peak<1&&last.water<1,JSON.stringify({seed,last}));
 }
});
test('secondary trails cool continuously instead of blinking off together',()=>{
 let maxJump=0,checked=0;
 for(const seed of seeds){
  const {fx,read}=probe(seed);
  const sh=fx.shots.find(s=>s.type==='tide');
  for(const p of FX.stars(sh).filter(p=>p.branches)){
   const t=p.split+p.delay+.60;
   const a=read({...sh,stars:[p]},t-.00001),b=read({...sh,stars:[p]},t+.00001);
   if(a.total<10000)continue;
   maxJump=Math.max(maxJump,Math.abs(1-b.total/a.total)); checked++;
  }
 }
 assert(checked>=80&&maxJump<.012,JSON.stringify({checked,maxJump}));
});
test('hot particles separate from a burnt streamer and fade while falling',()=>{
 const {fx}=probe(389),sh=fx.shots.find(s=>s.last);
 const p=FX.stars(sh).find(s=>s.thick&&!s.branches);
 const single={...sh,stars:[p],camera:480},geo=FX.geometry(single,view);
 // Evaluate at wall-clock instants, with no intervening simulation.
 const frame=age=>{
  let red=0,blue=0,height=0,water=0;
  fx.dot=(x,y,r,g,b)=>{red+=r;blue+=b;height+=y*r};
  fx.deposit=(x,y,r)=>{water+=r};
  fx.burst(null,single,geo,age+p.delay,FX.gold,FX.gold);
  return {red,blue,water,y:height/(red||1)};
 };
 const early=frame(p.lifetime+.01),late=frame(p.lifetime+.08);
 assert(early.red>1&&early.red>early.blue*3&&early.water>0,JSON.stringify(early));
 assert(late.red>0&&late.red<early.red&&late.y>early.y,JSON.stringify({early,late}));
 assert.deepEqual(early,frame(p.lifetime+.01));
 assert.equal(frame(sh.life).red,0);
});
test('a few warm grains survive the main curtain without a new flash',()=>{
 for(const seed of seeds){
  const {fx,read}=probe(seed),sh=fx.shots.find(s=>s.last);
  sh.stars=FX.stars(sh);
  const main=read(sh,3.2),last=read(sh,4.79),end=read(sh,sh.life-.001);
  assert(last.total>0&&last.water>0&&last.total<main.total*.12,JSON.stringify({seed,main,last}));
  assert(end.total<1&&end.water<1);
 }
});
