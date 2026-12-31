'use strict';
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks.js');
// Compare the same physical instant across time jumps, changes of projection and film scale. No cached birth may move on replay.
const stats={seeds:0,frames:0,comparisons:0,energy:0,wet:0,jumps:0,drop:.0,allSplits:0,over3000:0,blackSplit:0};
for(const seed of [0xffffffff,0,2189,62860,920131,2529,12,17]){
 const fx=new FX();fx.start(seed);
 const rng=FX.random(seed);
 stats.seeds++;
 let sum=0,wet=0,depth=0;
 fx.halo=fx.metalRain=fx.pistil=()=>{};
 fx.dot=(x,y,r,g,b)=>{sum+=.28*r+.56*g+.16*b;depth+=x*r+y*g};
 fx.deposit=(x,y,r,g,b)=>{wet+=.28*r+.56*g+.16*b};
 for(const sh of fx.shots){
  sh.camera=480;
  const stars=FX.stars(sh);
  const view={s:1,ox:0,oy:0,W:960};
  const geo=FX.geometry(sh,view);
  fx.setPlane(geo);
  for(const pt of stars){
   if(!pt.branches&&(!(pt.silk||sh.type==='willow'||sh.type==='brocade')||rng()>.16))continue;
   const shot={...sh,stars:[pt],solo:false,last:false};
   const draw=(t,geo,high)=>{
    fx.fine=high;fx.filmScale=high?2:1;
    sum=wet=depth=0;fx.burst(null,shot,geo,t,[255,127,30],[136,191,226]);
    assert(Number.isFinite(sum+wet+depth)&&sum>=0&&wet>=0);
    stats.frames++;
    return [sum,wet,depth];
   };
   const high=rng()>.25;
   if(pt.branches){
    const t=pt.delay+pt.split;
    const a=draw(t-1e-6,geo,high),b=draw(t+1e-6,geo,high);
    stats.allSplits++;
    if(a[0]>3000){stats.over3000++;if(b[0]<a[0]*.25)stats.blackSplit++}
    continue;
   }
   const t=pt.delay+pt.lifetime*(.25+.5*rng());
   const a=draw(t,geo,high);
   draw(t+.15,geo,high);
   draw(t+.01,FX.geometry(sh,{W:480,s:1,ox:-174,oy:-78}),!high);
   const b=draw(t,geo,high);
   assert.deepEqual(a,b);
   // Compare adjacent display frames in the stretched part of this shell.
   const c=draw(t+1/(60*sh.stretch),geo,high);
   if(a[0]>1500&&c[0]>1500&&t>.40){
    const rel=2*Math.abs(c[0]-a[0])/(c[0]+a[0]);
    stats.comparisons++;stats.energy+=a[0];stats.wet+=a[1];stats.drop=Math.max(stats.drop,rel);
    if(rel>.5)stats.jumps++;
   }
  }
 }
}
console.log(JSON.stringify(stats));
assert(stats.allSplits>3000&&stats.over3000>1850&&stats.comparisons>2200);
assert.equal(stats.blackSplit,0,'carrier lost at the split');
assert.equal(stats.jumps,0,'discontinuous energy in an otherwise slowly moving tail');

