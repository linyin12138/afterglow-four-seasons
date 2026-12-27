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
 const p=await setup(11);
 const samples=await p.evaluate(()=>{
  const base=world.fork(3),others=[0,1,2,3].map(i=>world.fork(i));
  const s=new SeasonPanorama(others);
  const pair=[base,others[3]];
  const fresh=()=>{const c=document.createElement("canvas");c.width=128;c.height=64;return c.getContext("2d",{willReadFrequently:true});};
  const actual=fresh(),expected=fresh(),report=[];
  for(const snow of [.43,.81,1]){
   for(const k of pair)k.clock.snow=snow;
   for(const sit of [0,.69,1]){
    expected.clearRect(0,0,128,64);base.benchSnow(expected,64,56,1,sit);
    const a=expected.getImageData(0,0,128,64).data;
    for(const t of [.01,.12,.25,.333,.5,.681,.9,1]){
     s.compose(base,t,new SceneProjection(250,540,525));
     actual.clearRect(0,0,128,64);s.benchSnow(actual,64,56,1,sit);
     const b=actual.getImageData(0,0,128,64).data;
     let num=0,max=0,xy=[];
     for(let i=3;i<a.length;i+=4)if(a[i]!==b[i]){
      num++;max=Math.max(max,Math.abs(a[i]-b[i]));
      if(xy.length<3)xy.push([i>>2&127,i>>9,a[i],b[i]]);
     }
     if(num)report.push({snow,sit,t,num,max,xy});
    }
   }
  }
  return report;
 });
 fs.writeFileSync(path.join(out,'snow-blend.json'),JSON.stringify({samples,errors},null,2));
 console.log('mismatches',samples.length,samples[0]);assert.equal(samples.length,0);assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
