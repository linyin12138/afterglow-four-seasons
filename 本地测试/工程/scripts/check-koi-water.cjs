const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];
async function setup(month,width=1440,height=810){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width<900?2:1,isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
 await p.addInitScript(m=>{
  Date.prototype.getMonth=()=>m;let seed=17809;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  let q=0,t=22000;const frames=new Map();
  window.requestAnimationFrame=f=>{frames.set(++q,f);return q;};window.cancelAnimationFrame=k=>frames.delete(k);
  window.step=(ms=17)=>{t+=ms;const a=[...frames.values()];frames.clear();a.forEach(f=>f(t));};
  window.play=(seconds,dt=.25)=>{for(let i=0;seconds>1e-7&&i<12000;i++,seconds-=dt)step(1000*Math.min(dt,seconds));};
 },month);
 await p.goto(process.env.AFTERGLOW_URL);
 await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail'&&document.querySelector('#cat-interact:not([hidden])'),null,{timeout:16000,polling:50});
 await p.evaluate(()=>{
  window.ctrl=LocalDebug.controller;window.m=ctrl.m;window.el=s=>document.querySelector(s);window.canvas=el('#scene');
  window.grab=(x,y,w,h,scale=1)=>{
   const d=document.createElement('canvas'),r=canvas.height/540;d.width=w*scale;d.height=h*scale;
   const g=d.getContext('2d');g.imageSmoothingEnabled=scale<r;
   const left=+document.body.dataset.cameraX-canvas.width/(2*r);
   g.drawImage(canvas,Math.round((x-left)*r),Math.round(y*r),w*r,h*r,0,0,d.width,d.height);
   return d.toDataURL();
  };
  const fn=SeasonWorld.prototype.step;
  SeasonWorld.prototype.step=function(...args){if(!window.world)window.world=this;return fn.apply(this,args);};
  step();step(20);
 });
 return p;
}
try{
 const p=await setup(5);
 const state=await p.evaluate(()=>{
  el('[data-debug=koi]').click();step(22);
  const e=world.ecology,k=e.pond,fish=e.model.shoal.fish,origin=e.model.patch;
  const lake=new LakeSurface(),view=document.createElement('canvas');
  view.width=960;view.height=540;const context=view.getContext('2d');
  const paint=(time,z)=>{
   lake.draw(context,world,null,0,0,1,time,960);
   fish.forEach((f,i)=>Object.assign(f,{x:origin.x-36+i*36,y:origin.y+20,angle:[-.17,.15,.03][i],depth:z,bend:.06,swing:2.45}));
   k.render(e,null,lake,time);const raw=k.image.data;
   const result=k.g.getImageData(0,0,336,144).data;let ar=0,ad=0,rawSpan=0,wetSpan=0;
   for(let i=3;i<raw.length;i+=4){
    ar+=raw[i];ad+=result[i];
    if(raw[i]>.08*255)rawSpan++;
    if(result[i]>.04*255)wetSpan++;
   }
   return {ratio:ad/ar,spread:wetSpan/rawSpan,result};
  };
  const a=paint(1,.07),b=paint(3.8,.07),c=paint(1,.56);
  let absolute=0,changed=0;
  for(let i=3;i<a.result.length;i+=4){
   const diff=Math.abs(a.result[i]-b.result[i]);
   if(diff>5)changed++;absolute+=diff;
  }
  // Hold the wave normals and pose still while changing the reflected sky.
  // Leaf protection used to erase this layer even in gaps between the pads.
  const opt=k.image.data;
  const previous=lake.ref,free=lake.free.slice();
  lake.free.fill(0);
  const catchlight=lum=>{
   const src=new Uint8ClampedArray(previous.length);src.fill(lum);lake.ref=src;
   const dst=k.refract(lake,1).data;
   let sum=0,total=0;
   for(let i=0;i<opt.length;i+=4)if(dst[i+3]>48){
    sum+=dst[i]+dst[i+1]+dst[i+2];total+=3;
   }
   return sum/total;
  };
  const reflected=catchlight(203)-catchlight(63);
  lake.ref=previous;lake.free.set(free);
  const timings=[];
  for(let i=0;i<220;i++){const t=performance.now();k.render(e,null,lake,3.8+i/60);if(i>39)timings.push(performance.now()-t);}
  return {near:{opacity:a.ratio,spread:a.spread},deep:{opacity:c.ratio,spread:c.spread},absolute,changed,reflected,p95:timings.sort((a,b)=>a-b)[171]};
 });
 fs.writeFileSync(path.join(out,'koi-water.json'),JSON.stringify({...state,errors},null,2));
 console.log(state);
 assert(state.absolute>1100&&state.changed>100,'waves also affect a stationary fish');
 assert(state.near.spread>1.05&&state.deep.spread>state.near.spread+.12,'more light scattering at depth');
 assert(state.near.opacity<.99&&state.near.opacity>.62&&state.deep.opacity<state.near.opacity,'underwater contrast falls with depth');
 assert(state.reflected>12&&state.reflected<47,'specular light should cross submerged fish inside leaf protection boxes');
 assert.deepEqual(errors,[]);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
