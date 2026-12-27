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
 const p=await setup(2);
 const report=await p.evaluate(()=>{
  const e=world.ecology;e.step(103,world.clock);world.compose();step(20);
  const bank=e.verge,plants=e.model.meadow;
  const tips=plants.filter(f=>f.slot!==undefined);
  if(!tips.length)throw Error('no movable flower tips');
  const counts=[],sameRoot=JSON.stringify(tips.map(p=>[p.x,p.y]));
  const saved=bank.time,start=bank.time;
  const phase=Array(tips.length).fill(0),max=phase.slice(),peakAt=max.slice();
  let spike=0,largest=0,moving=0;
  for(let i=0;i<720;i++){
   bank.time=start+i/24;
   let count=0;
   tips.forEach((p,j)=>{
    const x=bank.offset(p);
    if(Math.abs(x)>.31){count++;moving++;}
    if(i)spike=Math.max(spike,Math.abs(phase[j]-x));
    phase[j]=x;
    if(Math.abs(max[j])<Math.abs(x)){max[j]=x;peakAt[j]=i;}
    largest=Math.max(largest,Math.abs(x));
   });
   counts.push(count);
  }
  const frozen=JSON.stringify(tips.map(p=>[p.x,p.y]))===sameRoot;
  const mean=counts.reduce((a,n)=>a+n,0)/counts.length;
  bank.time=saved;
  const frame=document.createElement('canvas');frame.width=1920;frame.height=1080;
  const ink=frame.getContext('2d',{willReadFrequently:true});
  const windTest=t=>{
   ink.clearRect(0,0,1920,1080);ink.save();ink.scale(2,2);bank.time=t;
   bank.drawTips(ink,1,0,960);ink.restore();
   return ink.getImageData(0,980,1920,100).data;
  };
  const a=windTest(start+2.6),b=windTest(start+4.9);let delta=0;
  a.forEach((v,i)=>{if(v!==b[i])delta++;});
  bank.still=true;
  const calm1=windTest(start),calm2=windTest(start+3.2);
  const calm=calm1.every((v,i)=>v===calm2[i]);
  bank.still=false;bank.time=start;
  const localized=tips.find(p=>p.x>500&&p.near&&p.variant>=6),x=localized.x;
  bank.puff(x);
  bank.time+=2.06;
  const shift=bank.offset(localized);
  const far=tips.filter(v=>Math.abs(v.x-x)>203).map(v=>bank.offset(v));
  bank.preview=null;
  const unchanged=tips.filter(v=>Math.abs(v.x-x)>203).every((v,j)=>bank.offset(v)===far[j]);
  return {mean,n:tips.length,maxCount:Math.max(...counts),moving,peaks:new Set(peakAt).size,
   largest,spike,frozen,calm,delta,unchanged,shift};
 });
 fs.writeFileSync(path.join(out,'meadow-breeze.json'),JSON.stringify({report,errors},null,2));
 console.log(report);assert.deepEqual(errors,[]);
 const f=report;
 assert(f.frozen&&f.calm&&f.unchanged&&Math.abs(f.shift)>.4);
 assert(f.largest>.7&&f.largest<1.65&&f.spike<.13);
 assert(f.mean>=3&&f.n>=24&&f.maxCount<f.n*.75&&f.delta>120&&f.peaks>10);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
