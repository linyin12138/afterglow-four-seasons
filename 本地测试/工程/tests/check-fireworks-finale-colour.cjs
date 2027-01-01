'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const FX=require('../dist/fireworks');
const view={W:1920,s:2,ox:0,oy:0};
// Measure only long trails, with the pistils, daughter stars and hot tips
// excluded. A coloured flash over monochrome tails must fail this check.
function palette(fx,sh,t){
 const geo=FX.geometry(sh,view),counts=[0,0,0,0,0,0,0];
 fx.star=fx.halo=fx.metalRain=fx.cinder=fx.fleck=()=>{};
 const sum=a=>(x,y,r,g,b)=>{a[0]+=r;a[1]+=g;a[2]+=b};
 for(const p of FX.stars(sh)){
  if(!p.fibre)continue;
  const trail=[0,0,0],water=[0,0,0];
  fx.dot=sum(trail);fx.deposit=sum(water);
  fx.burst(null,{...sh,stars:[p]},geo,t,...sh.spectrum);
  const [r,g,b]=trail,top=Math.max(r,g,b),span=top-Math.min(r,g,b);
  if(top<300||span<.23*top)continue;
  const h=((r===top?(g-b)/span:g===top?2+(b-r)/span:4+(r-g)/span)+6)%6;
  const bucket=h<.25||h>=5.65?0:h<.72?1:h<1.45?2:h<2.6?3:h<3.45?4:h<4.35?5:6;
  counts[bucket]++;
  const peak=Math.max(...water);
  if(peak>10)for(let i=0;i<3;i++)assert(Math.abs(water[i]/peak-trail[i]/top)<.18,'reflection shifted hue');
 }
 return counts;
}
test('rainbow remains in the long trails while the inner breaks ignite',()=>{
 for(const seed of [2529,137,0xffffffff,1]){
  const fx=new FX();fx.start(seed);fx.fine=true;
  const opening=palette(fx,fx.shots[0],1.66);
  assert.equal(opening.slice(3).reduce((a,b)=>a+b),0);
  for(const age of [1.2,2.33]){
   const counts=palette(fx,fx.shots.at(-2),age);
   assert(counts.filter(n=>n>=8).length>=6,'missing trail hues '+counts);
   assert(Math.max(...counts)<.4*counts.reduce((a,b)=>a+b),'single dominant dye '+counts);
  }
 }
});
test('the two closing shells reserve light for the sky and lake',()=>{
 const fx=new FX();fx.start(2529);fx.intensity=1;fx.halo=()=>{};
 const energy=sh=>{
  fx.lights=[];fx.source(null,sh,FX.geometry(sh,view),.22,...sh.spectrum);
  const {color,strength}=fx.lights[0];
  assert(strength>0);
  return strength*(.28*color[0]+.56*color[1]+.16*color[2]);
 };
 for(const sh of fx.shots.slice(-2)){
  sh.stars=FX.stars(sh);
  const reference=sh.solo?{...sh,at:FX.lift}:{...sh,last:false};
  assert(energy(sh)<.94*energy(reference),'initial diffuse light has no headroom');
 }
});
