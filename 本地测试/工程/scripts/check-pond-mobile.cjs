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
 const report=[];
 for(const [width,height] of [[390,844],[320,568],[844,390],[1440,810]]){
  const p=await setup(5,width,height);
  const state=await p.evaluate(()=>{
   const original=SeasonWorld.prototype.fork;let summer;
   SeasonWorld.prototype.fork=function(index,...rest){const next=original.call(this,index,...rest);if(index===1)summer=next;return next;};
   const results=[];
   function check(w,quad){
    const e=w.ecology,model=e.model;
    const samples=[];
    for(const duration of [3,21,76]){
     e.step(duration,w.clock);w.compose();step(17);
     samples.push({...model.stats});
    }
    const old=e.layers.slice(1).map(c=>c.toDataURL());e.repaint();
    const stable=e.layers.slice(1).every((c,j)=>old[j]===c.toDataURL());
    const ratio=canvas.width/canvas.height,view=ratio*540,l=+document.body.dataset.cameraX-view/2;
    const cx=(model.patch.x-l)/view,x0=(Math.min(...model.pads.map(p=>p.x-p.radius))-l)/view,
          x1=(Math.max(...model.pads.map(p=>p.x+p.radius))-l)/view;
    const f=grab(l,346,Math.floor(view),190,view>650?1:2);
    results.push({quad,view,cx,x0,x1,samples,stable,f});
   }
   check(world,false);
   el('#four-view').click();play(6);check(summer,true);
   const view=document.body.dataset.view,amount=+document.body.dataset.seasonReveal;
   el('#four-view').click();play(6);const before=summer.ecology.model.ages[1];play(3);
   const paused=summer.ecology.model.ages[1]===before;
   const count=summer.ecology.model.stats.lotus;
   return {view,amount,paused,count,results};
  });
  for(const v of state.results){
   save('pond-'+width+(v.quad?'-quad':'-single'),v.f);delete v.f;
  }
  report.push({width,...state});await p.close();
 }
 fs.writeFileSync(path.join(out,'pond-mobile.json'),JSON.stringify({report,errors},null,2));
 for(const state of report){
  assert.equal(state.view,'four-seasons');assert.equal(state.amount,1);assert(state.paused&&state.count===3);
  for(const v of state.results){
   assert(v.stable&&v.samples[0].lotus===0&&v.samples[2].lotus===3&&v.samples[2].leaves>=12);
   assert(v.x0>0&&v.x1<1,'pond inside viewport at '+state.width+' '+v.x0+' '+v.x1);
   if(v.quad)assert(v.x0>.25&&v.x1<.5,'pond inside summer band at '+state.width);
  }
 }
 assert.deepEqual(errors,[]);console.log('Four viewports, stable blooms, time preserved');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
