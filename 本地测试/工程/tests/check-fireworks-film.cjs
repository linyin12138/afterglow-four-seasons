'use strict';
// Compare the sparse film against a slow, independent point integrator.
// Exercise a subpixel glint crossing every 32nd pixel, including the sign
// bit of a JavaScript word, then a completely dark frame and a resize.
const assert=require('node:assert/strict');
const FX=require('../dist/fireworks');
const rng=FX.random(313104);
const make=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
const original=FX.surface;
FX.surface=()=>({createImageData:make});
const black=0xff000000;
let grains=0,samples=0;
try{
 const s=new FX();
 s.image=make(960,472);
 s.words=new Uint32Array(s.image.data.buffer);
 s.occluders=[4*(131*960+79),4*(175*960+512)];
 for(const scale of [1,2,1,2]){
  s.film(scale===2);
  const width=960*scale,raw=s.radiance;
  assert.equal(raw.length,width*344*scale*3);
  assert.equal(s.workList.byteLength*8,width*344*scale);
  for(let frame=0;frame<5;frame++){
   const expected=new Map();
   const point=(x,y,r,g,b)=>{
    s.dot(x,y,r,g,b);grains++;
    if(x<0||x>=959||y<0||y>=343)return;
    const u=x*scale,v=y*scale;
    for(const a of [Math.floor(u),Math.floor(u)+1])for(const h of [Math.floor(v),Math.floor(v)+1]){
     const site=a+h*width;
     const q=expected.get(site)||new Float32Array(3);
     const energy=(1-Math.abs(u-a))*(1-Math.abs(v-h));
     q[0]+=r*energy;q[1]+=g*energy;q[2]+=b*energy;
     expected.set(site,q);
    }
   };
   s.words.fill(black);s.negative32.fill(black);
   if(frame!==3){
    for(let bit=31;bit<width-1;bit+=32)point((bit+.723)/scale,1.318+338*rng(),178,92,210);
    for(let k=0;k<850;k++)point(964*rng()-2,348*rng()-2,200*rng(),350*rng(),780*rng());
    for(let k=0;k<42;k++)point(511.875,175.06,3,11,4);
    point(79.27,131.01,116,8,121);point(958.999,342.999,129,24,31);
   }
   s.expose(0,960,0);
   let count=0;
   for(const [site,rgb] of expected){
    const w=s.coverage[site]?.17:1;
    const top=Math.max(...rgb)*w;
    if(top<.22)continue;
    // Calibration of the narrow lobe after the final pass switched to
    // finite screen headroom. Independent slow evaluation on both grids.
    const saturation=1-Math.min(...rgb)*w/top;
    const lift=.09*(top/(1400+top))**2-.36*(1-saturation);
    const [r,g,b]=Array.from(rgb,v=>Math.round(((1-lift)*v*w+top*lift)*255/(43+top)));
    const packed=(black+r+g*256+b*65536)>>>0;
    assert.equal(s.negative32[site],packed,'wrong exposure at '+site);
    if(packed!==black)count++;
   }
   let bright=0;
   for(let i=0;i<width*344*scale;i++)if(s.negative32[i]!==black)bright++;
   assert.equal(bright,count);
   assert.equal(s.dirty,0);
   assert(!s.workList.some(Boolean)&&!s.radiance.some(Boolean),'a grain survived into the following frame');
   samples+=expected.size;
  }
 }
 // Saturated broadband cores still need crisp points, but spreading their
 // entire power a second time makes high-density crossings turn into fog.
 const s2=new FX();s2.image=make(960,472);s2.words=new Uint32Array(s2.image.data.buffer);
 s2.occluders=[];s2.film(true);s2.words.fill(black);
 s2.dot(410,125,2500,2500,2500);s2.dot(411,125,2500,0,0);
 s2.expose(0,960,0);
 const full=x=>s2.negative32[250*1920+x*2]&255;
 const skirt=x=>s2.words[125*960+x]&255;
 assert(full(410)>244&&full(411)>244,'lost isolated detail');
 assert(skirt(410)>26&&skirt(410)<skirt(411)*.86,'neutral cores spill over coloured strands');
}finally{FX.surface=original}
// Inner fragments come from an independent deterministic stream. Different
// colours should still have distinct trajectories at the same show time.
let inner=0;
for(let i=0;i<24;i++){
 const s=new FX();s.start(4909+i);
 const sh=s.shots.find(x=>x.type==='stars'&&x.r>=140);
 assert.equal(sh.cue,11.85);
 s.step(sh.at+.8*sh.stretch,480);
 assert.deepEqual(sh.pistils,FX.pistils(sh));
 assert.equal(sh.pistils.length,39);
 const emitted=[];
 s.halo=s.dot=()=>{};
 s.star=(x,y,r,g,b)=>emitted.push({x,y,r,g,b});
 const geo=FX.geometry(sh,{W:960,H:540,s:1,ox:0,oy:0});
 s.pistil(null,sh,geo,.77);
 assert(emitted.some(p=>p.r>p.g*2)&&emitted.some(p=>p.g>p.r));
 assert(emitted.every(p=>p.x>0&&p.x<960&&p.y>0&&p.y<343&&Math.min(p.r,p.g,p.b)>=0));
 const n=emitted.length;inner+=n;
 s.pistil(null,sh,geo,2.2);assert.equal(emitted.length,n);
 s.step(sh.at+sh.duration-.01-s.elapsed,480);
 assert.equal(sh.pistils.length,39);
 s.step(.02,480);assert.equal(sh.pistils,null);
}
for(const fps of [15,24,30,48,60,90,120,144]){
 const s=new FX();
 for(const f of [0,1,3,5,8,9,11,15,20,48,72,90]){
  s.start(f+fps);const ignition=s.shots[0].start;
  s.step(f/fps,480);s.stop(true);
  if(f/fps<ignition){
   assert(!s.active&&!s.stopping&&!s.jets.length&&!s.shots.length);
   assert.equal(s.elapsed,0);assert.equal(s.mix,0);
  }else{
   assert(s.stopping&&s.active);assert(!s.step(.05,480));
   assert(s.step(.68,480));assert(!s.active);
  }
 }
}
console.log({grains,samples,inner,emptyFrames:4});
