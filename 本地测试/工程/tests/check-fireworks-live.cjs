'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const FX=require('../dist/fireworks'),Audio=require('../dist/firework-sound');
test('planning sound preserves every cue without constructing child particles',()=>{
 for(const seed of [0,1,250,448,2529,11767,20643,60990,761324,0xffffffff]){
  const s=new FX();s.start(seed);
  const planned=Audio.plan(s);
  let children=0,carriers=0;
  for(const sh of s.shots){
   const minimal=FX.stars(sh,true);
   sh.splits=FX.stars(sh).filter(p=>p.branches);
   assert.equal(minimal.length,sh.splits.length,sh.type);
   carriers+=sh.splits.length;
   for(const [i,p] of minimal.entries()){
    assert.equal(p.branches.length,0);
    children+=sh.splits[i].branches.length;
    assert.deepEqual(p,{...sh.splits[i],branches:[]});
   }
  }
  assert(children>25000&&carriers>400);
  assert.deepEqual(Audio.plan(s),planned);
 }
});

test('comets keep their original turns and the short streak follows the tangent',()=>{
 const fx=new FX(),geo={x:460,y:164,r:80,z:1,speed:1.2,axisX:0,axisY:0,scale:1,gravity:22,carry:0};
 fx.wind=0;fx.halo=fx.deposit=()=>{};
 let head,lag;
 fx.star=(x,y)=>{head=[x,y]};
 fx.dot=(x,y)=>{if(!lag)lag=[x,y]};
 for(const type of ['tide','spray','bees']){
  const sh={type,seed:2529,spin:1.21,r:80,dx:1,life:4};
  for(const pt of FX.stars(sh).filter(p=>p.curl&&!p.grains)){
   sh.stars=[pt];
   const sample=t=>{
    head=lag=null;
    fx.burst(null,sh,geo,pt.delay+t,[255,24,55],[0,248,160]);
    assert(head&&lag);
    const f=1-Math.exp(-pt.drag*t),fall=t-f/pt.drag,q=1-pt.z*geo.r*f/840;
    const ox=(head[0]-geo.x)*q-pt.x*geo.r*f-6*pt.wobble*fall;
    const oy=(head[1]-geo.y)*q-(pt.y*geo.r-3.8)*f-22*(1+.22*pt.wobble)*fall;
    return {head,lag,ox,oy};
   };
   sample(.1);
   for(let t=.14;t<.78*pt.lifetime;t+=.04){
    const {head:h,lag:l,ox,oy}=sample(t);
    const theta=7*t+pt.phase,r=pt.curl*geo.r*(1-Math.exp(-pt.drag*t));
    assert(Math.hypot(ox-r*Math.sin(theta),oy-r*Math.cos(theta))<1e-7,type+' lost curled tail at '+t);
    const before=sample(t-1e-5).head,dx=h[0]-before[0],dy=h[1]-before[1];
    const dot=dx*(h[0]-l[0])+dy*(h[1]-l[1]);
    assert(dot>=.99999*Math.hypot(dx,dy)*Math.hypot(h[0]-l[0],h[1]-l[1])-1e-12,type+' detached streak '+t);

   }
  }
 }
});
test('the reprise keeps the natural crown, with small sparks on a minority of its strands',()=>{
 for(const seed of [0,1,7,57,2529,876093,0xffffffff]){
  const s=new FX();s.start(seed);
  const [reprise,willow]=s.shots.slice(-2);
  assert(reprise.solo&&reprise.at===62.12&&willow.last);
  for(const sh of [s.shots[0],willow])assert(!FX.stars(sh).some(p=>p.curl||p.fleck));
  const pts=FX.stars(reprise),strands=pts.filter(p=>p.fibre);
  // Run the regular crown with the same seed. The small secondary sparks
  // must not replace the directions or depth of the main gold shell.
  const regular=FX.stars({...reprise,at:2.56}).filter(p=>p.fibre);
  const directions=stars=>stars.map(p=>[p.x,p.y,p.z,p.drag,p.delay]);
  assert.deepEqual(directions(strands),directions(regular));
  assert(strands.length>240&&!pts.some(p=>p.curl||p.jet));
  assert.equal(FX.stars(s.shots[0]).filter(p=>p.branches).length,26);
  assert.equal(pts.filter(p=>p.branches).length,29);
  const marked=strands.filter(p=>p.fleck);
  assert.equal(marked.length,34);assert(marked.length<strands.length*.15);
  assert(new Set(marked.map(p=>Math.floor(p.fleck.delay*10))).size>6);
  for(const p of marked){
   const q=p.fleck;
   assert(q.delay>.4&&q.life<1&&q.delay+q.life<p.lifetime);
   assert(Math.hypot(q.dx,q.dy)<.27,'a fleck became another large burst');
  }
 }
});
test('small sparks stay in the sky and detach from a moving tip across camera scales',()=>{
 const {SceneProjection}=require('../dist/season-panorama.js');
 const random=FX.random(32583),fx=new FX();
 for(let seed=0;seed<96;seed++){
  fx.active=false;fx.start(random()*2**32>>>0);
  const sh=fx.shots.at(-2),pts=FX.stars(sh).filter(t=>t.fleck);
  assert.equal(pts.length,34);
  for(const width of [160,205,340,480,700,960,1274]){
   const c=Math.min(650,960-Math.min(width,960)/2);
   const v=Object.assign(new SceneProjection(width,540,c),{W:width,H:540});
   const a=FX.geometry(sh,v);
   for(const p of pts){
    const dz=a.r*p.z,dx=p.x*a.r+dz*a.axisX+a.carry,dy=p.y*a.r+dz*a.axisY-3.8*a.scale;
    const parent=FX.flight(dx,dy,dz,p.fleck.delay,p.drag,a.gravity*(1+.22*p.wobble),a.scale*(fx.wind+6*p.wobble));
    const begin=FX.fleckPoint(p,a,0,fx.wind);
    assert(Math.hypot(begin.x-a.x-parent.x/(1-parent.z/840),begin.y-a.y-parent.y/(1-parent.z/840))<1e-7);
    for(let n=0;n<=12;n++){
     const t=p.fleck.life*n/12,{x,y}=FX.fleckPoint(p,a,t,fx.wind);
     assert(Math.min(x,959-x,x*v.s+v.ox,width-x*v.s-v.ox,y,y*v.s+v.oy,343-y)>=0,'fleck clipped');
    }
   }
  }
 }
});

test('film scale changes preserve neither old pixels nor old occlusion, and reuse storage',()=>{
 const surface=FX.surface,black=0xff000000;
 const image=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
 let allocations=0;
 FX.surface=()=>{allocations++;return {createImageData:image}};
 try{
  const fx=new FX(),buffers=new Set();
  fx.words=new Uint32Array((fx.image=image(960,472)).data.buffer);
  for(let n=0;n<18;n++){
   const high=n%2===0,w=high?1920:960;
   fx.occluders=[4*(43*960+211+n)];
   fx.film(high);
   buffers.add(fx.radiance.buffer);
   assert(!fx.workList.some(Boolean)&&!fx.radiance.some(Boolean));
   assert(!fx.negative32.some(x=>x!==black));
   assert.equal(fx.coverage[w*43*(high?2:1)+(211+n)*(high?2:1)],1);
   assert.equal(fx.coverage.reduce((a,x)=>a+x,0),high?4:1);
   fx.dot(514.6,124.4,78,123,56);
   if(n%3)fx.expose(0,960,0);
  }
  assert(buffers.size<=2&&allocations===1,'do not rebuild the whole film for every small resize');
  fx.resetSurfaces();assert.equal(fx.radiance,null);assert.equal(fx.fine,null);
  fx.words=new Uint32Array((fx.image=image(960,472)).data.buffer);fx.occluders=[];
  fx.film(true);assert(!buffers.has(fx.radiance.buffer),'stale film after context loss');
 }finally{FX.surface=surface}
});
