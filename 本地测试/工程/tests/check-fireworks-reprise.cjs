'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const FX=require('../dist/fireworks'),Reports=require('../dist/firework-sound');
const {SceneProjection}=require('../dist/season-panorama');
const seeds=[0,1,19*95949,2529,137,987654321,0xffffffff];
function show(seed,width=960){
 const f=new FX();f.start(seed);
 const sh=f.shots.at(-2),last=f.shots.at(-1);
 f.step(sh.at,480);
 const view=Object.assign(new SceneProjection(width,540,480),{W:width,H:540});
 const geo=FX.geometry(sh,view);
 f.halo=f.deposit=f.dot=()=>{};
 return {f,sh,last,geo,view};
}
test('secondary bursts overlap the rainbow filaments inside the shell and leave time for the willow',()=>{
 for(const seed of seeds){
  const {f,sh,last,geo}=show(seed);
  assert.equal(sh.at,62.12);assert(last.last&&last.at===68.6);
  const abs=t=>sh.at+sh.stretch*t;
  const pops=sh.splits.map(p=>abs(p.delay+p.split)).sort((a,b)=>a-b);
  assert.equal(pops.length,29);
  const additions=sh.splits.slice(-3);
  for(const [i,p] of additions.entries()){
   const t=p.delay+p.split;
   assert(t>1.97&&t<2.87);
   if(i)assert(t-additions[i-1].delay-additions[i-1].split>.08);
   const near=sh.splits.filter(q=>q!==p&&Math.abs(q.delay+q.split-t)<.13);
   assert(near.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>.1),'new flash hides another break');
  }
  assert(pops.at(-1)+.32*sh.stretch<last.start);
  const cues=Reports.plan(f).filter(q=>q.type==='stars'&&q.emitted>=sh.at&&q.emitted<last.at);
  assert.deepEqual(cues.map(q=>q.emitted).sort((a,b)=>a-b),pops);
  assert(cues.every(q=>q.at>q.emitted&&q.at<last.at));
  assert.equal(FX.stars(last).filter(p=>p.branches).length,27);
  // Exclude cinders, metal dust, detached sparks and every daughter.
  // A single centre pixel cannot mask an extinguished parent shell.
  const gold=sh.stars.filter(p=>p.fibre).map(p=>({...p,fleck:null}));
  const shell={...sh,stars:gold,metals:[]};f.cinder=()=>{};
  const read=t=>{
   const heads=[];let energy=0,water=0;
   f.star=(x,y,r,g,b)=>{if(r+g+b>60)heads.push(Math.hypot(x-geo.x,y-geo.y))};
   f.dot=(x,y,r,g,b)=>{energy+=r+g+b};
   f.deposit=(x,y,r,g,b)=>{water+=r+g+b};
   f.burst(null,shell,geo,t,...sh.spectrum);
   heads.sort((a,b)=>a-b);
   return {r:heads[Math.floor(heads.length*.92)],n:heads.length,energy,water};
  };
  const base=read(1.82),distances=[];
  for(const p of sh.splits){
   const gold=read(p.delay+p.split);
   assert(gold.n>150&&gold.energy>.15*base.energy&&gold.water>.12*base.water,'main bloom faded before split');
   const {cx,cy}=FX.splitPoint(p,geo,p.split,f.wind);
   const d=Math.hypot(cx-geo.x,cy-geo.y);
   assert(d<gold.r,'secondary must ignite inside the still-burning shell');
   distances.push(d);
  }
  assert(Math.max(...distances)-Math.min(...distances)>geo.r*.23,'all flashes on a ring');
 }
});
test('visible moving carriers become the source of light, sky and water at each split',()=>{
 for(const seed of seeds){
  const {f,sh,geo}=show(seed);
  f.cinder=()=>{};f.intensity=1;
  for(const p of sh.splits){
   const one={...sh,stars:[p],metals:[],splits:[p]},at=p.delay+p.split;
   const draw=t=>{
    const heads=[];
    f.star=(x,y,r,g,b)=>heads.push({x,y,light:r+g+b});
    f.burst(null,one,geo,t,...sh.spectrum);
    return heads;
   };
   const before=draw(at-.2),tip=draw(at-1e-6);
   assert(before.length===1&&before[0].light>25,'unlit carrier');
   const spot=FX.splitPoint(p,geo,p.split,f.wind);
   assert.equal(tip.length,1);
   assert(Math.hypot(spot.cx-tip[0].x,spot.cy-tip[0].y)<.001,'position jumped');
   const flash=draw(at+.045)[0],split=FX.splitPoint(p,geo,p.split+.045,f.wind);
   assert(flash&&Math.hypot(flash.x-split.cx,flash.y-split.cy)<1e-6);
   f.lights=[];f.source(null,one,geo,at+.045,...sh.spectrum);
   const light=f.lights.at(-1);
   assert(light.strength>0&&Math.hypot(light.x-flash.x,light.y-flash.y)<1e-6);
  }
 }
});

test('each tiny spark is drawn at its detach point, then cools without relighting',()=>{
 const {f,sh,geo}=show(2529);
 f.cinder=()=>{};
 for(const p of sh.stars.filter(p=>p.fleck)){
  const one={...sh,stars:[p],metals:[]};
  const draw=t=>{
   const heads=[];
   f.star=(x,y)=>heads.push({x,y});
   f.burst(null,one,geo,p.delay+p.fleck.delay+t,...sh.spectrum);
   return heads;
  };
  const t=p.fleck.life*.5;
  assert.equal(draw(-.001).length,1);
  const pair=draw(t),tip=FX.fleckPoint(p,geo,t,f.wind);
  assert.equal(pair.length,2);
  assert(Math.hypot(pair[1].x-tip.x,pair[1].y-tip.y)<1e-6);
  assert.equal(draw(p.fleck.life+.001).length,1);
  assert.deepEqual(draw(t),pair,'replay changed the path');
 }
});
test('the returning crown stays in frame through the last split',()=>{
 for(const [seed,width] of [[19*95949,390],[101*95949,160],[2529,960],[1,1274]]){
  const {f,sh,geo,view}=show(seed,width);
  f.star=(x,y)=>{
   const u=x*view.s+view.ox,v=y*view.s+view.oy;
   assert(Math.min(x,959-x,y,343-y,u,width-u,v)>=0,JSON.stringify({seed,width,x,y,u,v}));
  };
  for(const t of [.54,.83,1.16,1.51,1.82,2.03,2.4,2.64,2.94,3.23,3.81])
   f.burst(null,sh,geo,t,...sh.spectrum);
 }
});
