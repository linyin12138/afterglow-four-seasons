'use strict';
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks.js');
const weeks=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1],[.2,.3,.4,.1]];
const random=FX.random(40231);
let total=0,intervals=0;
for(let s=0;s<72;s++){
 const fx=new FX();fx.start(s===0?2529:random()*2**32>>>0);
 const solitary=fx.shots.filter(sh=>sh.wait);
 assert.equal(solitary.length,1);
 const sh=solitary[0];
 assert.deepEqual([sh.start,sh.up,sh.wait,sh.at],[32,2.5,2,36.5]);
 const width=520+random()*440,view={W:width*2,ox:width-960,oy:0,s:2};
 const geo=FX.geometry(sh,view);
 for(const t of [-.01,0,2.5,2.501,3.01,4.499])
  assert.deepEqual(FX.pearls(sh,geo,t,fx.wind),[]);
 const emitted=new Set();
 let last=new Map(),bright=0;
 for(let f=1;f<300;f++){
  const t=f/120;
  const points=FX.pearls(sh,geo,t,fx.wind);
  const current=new Map();
  for(const p of points){
   assert(!current.has(p.i));
   assert(p.heat>=0&&p.heat<2&&Number.isFinite(p.x+p.y)&&p.dt>0);
   assert(p.y>=geo.y-1&&p.y<geo.bank+20);
   const old=last.get(p.i);
   if(old){
    assert(Math.hypot(p.x-old.x,p.y-old.y)<.72,'discontinuous pearl');
    assert(Math.abs(p.heat-old.heat)<.72,'discontinuous ignition');intervals++;
   }
   current.set(p.i,p);emitted.add(p.i);
  }
  if(points.filter(p=>p.heat>.18).length>=3)bright++;
  if(f%19===0)assert.deepEqual(points,FX.pearls(sh,geo,t,fx.wind));
  last=current;
 }
 assert.equal(emitted.size,19);assert(bright>=210,'single dot dominated the ascent');
 let metallic=0,accents=0;
 const roles=new Set(),pairs=new Set();
 for(const fire of fx.shots){
  const [main,second]=fire.spectrum;
  const warm=main[0]>main[1]&&main[1]>main[2]&&main[1]>40;
  const silver=Math.max(...main)-Math.min(...main)<72;
  if(warm||silver)metallic++;
  if(Math.max(...main)-Math.min(...main)>160&&!warm)accents++;
  if(fire.at>39&&fire.at<62)roles.add(main.join());
  pairs.add([main,second].join());
  if(fire.solo||fire.last)assert.deepEqual(fire.spectrum,[[255,88,3],[12,78,255]]);
  if(fire.wait)assert.deepEqual(fire.spectrum,[[255,3,26],[0,253,150]]);
  for(const weights of weeks){
   const [ink,accent]=FX.spectra(fire,{clock:{weights}},geo.x);
   for(const rgb of [ink,accent]){
    assert(rgb.every(c=>c>=0&&c<=255));
    // Uncoloured incandescent metal and coloured salts are both allowed.
    // Require a readable peak without demanding neon saturation everywhere.
    const max=Math.max(...rgb),min=Math.min(...rgb);
    assert(max>=115&&min<159);
    assert(max-min>108||min/max>.25,'lost line colour or dimmed the silver');
   }
  }
  total++;
 }
 assert(metallic>=50&&metallic<=91,'metallic shells '+metallic);
 assert(accents>=14&&roles.size>=8&&pairs.size>=16,'lost colour orchestration');
 const row=new Float32Array(3);
 for(let k=0;k<120;k++){
  const v=[random()*640,random()*640,random()*640];row.set(v);
  fx.lakeExposure(row,0);const prev=[...row];
  v[k%3]+=random()*400;row.set(v);fx.lakeExposure(row,0);
  assert(row.every((v,n)=>v>=prev[n]&&v<=138));
 }
}
console.log({spectra:total,pearlIntervals:intervals,waterBands:72*120});
