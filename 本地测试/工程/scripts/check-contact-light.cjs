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
 const result=await p.evaluate(()=>{
  const out=document.createElement('canvas');out.width=128;out.height=64;
  const g=out.getContext('2d',{willReadFrequently:true});
  const v=world;v.clock.snow=1;
  const get=(s,other=false)=>{
   g.clearRect(0,0,128,64);v.benchSnow(g,64,56,1,s,other);
   return g.getImageData(0,0,128,64).data;
  };
  const a=get(0);let before=0,peak=0,top=0,seat=0;
  for(const partner of [false,0,20]){
   let prev=get(0,partner);const first=prev;
   for(let i=0;i<=166;i++){
    const t=Math.min(i/82,2-i/83),pix=get(t,partner);
    for(let x=20;x<108;x++){
     const id=(128*33+x)*4+3,cap=(128*21+x)*4+3;
     const gap=Math.abs(pix[id]-first[id]);
     if(t<=.5)before=Math.max(before,gap);
     peak=Math.max(peak,Math.abs(pix[id]-prev[id]));
     top=Math.max(top,Math.abs(pix[cap]-a[cap]));seat=Math.max(seat,gap);
    }
    prev=pix;
   }
  }
  const w=m.walk;w.x=w.dock;w.sitDown();
  const shots=[];const body=el('body');
  for(let i=0;i<=134;i++){
   if(i===68)w.standUp();
   step(1000/60);
   if([0,10,26,39,55,74,88,110,132].includes(i))shots.push(grab(613,417,128,104,2));
  }
  return {before,peak,top,seat,shots};
 });
 const shots=result.shots;delete result.shots;
 const proof=await p.evaluate(async clips=>{
  const c=document.createElement('canvas');c.width=768;c.height=624;const g=c.getContext('2d');
  for(const [i,uri]of clips.entries()){const f=new Image();f.src=uri;await f.decode();g.drawImage(f,i%3*256,(i/3|0)*208);}
  return c.toDataURL();
 },shots);
 save('bench-pressure',proof);
 fs.writeFileSync(path.join(out,'bench-pressure.json'),JSON.stringify({...result,errors}));
 console.log(result);assert.deepEqual(errors,[]);
 assert.equal(result.top,0);assert.equal(result.before,0,'no clearing before contact');
 assert(result.peak<24,'abrupt removal on seat');assert(result.seat>20&&result.seat<214,'some snow stays on the front lip');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
