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
 const sample=await p.evaluate(()=>{
  el('[data-debug=koi]').click();
  step(30);
  const eco=world.ecology,k=eco.pond,fish=eco.model.shoal.fish;

  const pool=eco.model.shoal,d=document.createElement('canvas'),g=d.getContext('2d');
  d.width=1092;d.height=525;
  g.imageSmoothingEnabled=false;
  const probe=fish[0],a=[];
  let ticks=0;
  do {pool.step(1/60);ticks++;} while((!probe.arc||probe.progress>.04||probe.a.depth>.49)&&ticks<6000);
  const turn=probe.b,side=probe.a.side;
  g.fillStyle='#5d4952';g.fillRect(0,0,d.width,d.height);
  for(let i=0;i<12;i++){
   while(probe.b===turn&&probe.progress<i/11-.005)pool.step(1/60);
   k.count=0;k.clear.fill(0);k.paint(probe,90);
   k.g.putImageData(k.image,0,0);
   g.drawImage(k.canvas,168+side*74-65,72-42,130,84,i%4*273,Math.floor(i/4)*175,271,173);
   a.push([probe.x,probe.y,probe.angle,probe.swing,probe.bend]);
  }
  return {img:d.toDataURL(),a};
 });
 save("koi-turn",sample.img);
 fs.writeFileSync(path.join(out,'koi-turn.json'),JSON.stringify(sample.a));
 assert.equal(errors.length,0);
 const a=sample.a,sign=Math.sign(a[6][2]-a[4][2]);let length=0;
 for(let i=1;i<a.length;i++){
  const rot=sign*(a[i][2]-a[i-1][2]);assert(rot>-.12&&rot<.65,'slow head-led turn');
  length+=Math.hypot(a[i][0]-a[i-1][0],(a[i][1]-a[i-1][1])/.705);
 }
 assert(length>28&&Math.abs(a[11][2]-a[0][2])>2.35,'must swim a curve');
 console.log({length,rotation:a[11][2]-a[0][2]});
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
