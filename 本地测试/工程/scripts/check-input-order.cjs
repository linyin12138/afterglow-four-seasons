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
 const samples=[];
 for(const [hz,w,h] of [[30,1440,810],[60,390,844],[120,1280,720],[144,320,568]]){
  const p=await setup(9,w,h);
  await p.evaluate(rate=>{
   window.order=[];window.sign=()=>m.walk.intent;window.match=(desc,expected)=>{
    const was=m.walk.phase,motion=m.walk.strength,yaw=m.walk.heading;
    step(1000/rate);
    order.push({desc,expected,actual:sign(),phaseDelta:m.walk.phase-was,rate,motion,angle:m.walk.heading-yaw,strength:m.walk.strength});
   };window.waitRun=()=>play(.58,1/rate);
  },hz);
  const key=async(key,down,label,dir)=>{
   if(down)await p.keyboard.down(key);else await p.keyboard.up(key);
   await p.evaluate(([what,expected])=>match(what,expected),[label,dir]);
  };
  await p.keyboard.down('ArrowLeft');await p.evaluate(()=>waitRun());
  await key('ArrowRight',true,'press right before releasing left',1);
  await key('ArrowLeft',true,'left system repeat must not win',1);
  await key('a',true,'independent letter pressed last',-1);
  await key('a',false,'fall back to right',1);
  await key('ArrowRight',false,'fall back to held left',-1);
  await key('d',true,'mixed WASD and arrows',1);
  await p.evaluate(()=>play(.39,.016));
  await key('ArrowLeft',false,'release older input without stopping',1);
  await p.keyboard.up('d');
  const tail=await p.evaluate(()=>{play(1,.02);return m.walk.state;});
  assert.equal(tail,'idle');
  if(w<800){
   const dev=await p.context().newCDPSession(p),point=async(sel,id)=>{
    const r=await p.locator(sel).boundingBox();return {id,x:r.x+r.width*.5,y:r.y+r.height*.5};
   };
   const a=await point('#left',11),b=await point('#right',12);
   const touch=async(type,touchPoints)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints});
   await touch('touchStart',[a]);await p.evaluate(()=>waitRun());
   await touch('touchStart',[a,b]);await p.evaluate(()=>match('touch right over left',1));
   await key('a',true,'keyboard over active touch',-1);
   await key('a',false,'release back to touch',1);
   await touch('touchEnd',[b]);await p.evaluate(()=>match('touch left remains',-1));
   await touch('touchEnd',[]);await p.evaluate(()=>play(1,.02));
   assert.equal(await p.evaluate(()=>m.walk.state),'idle');await dev.detach();
  }
  samples.push(...await p.evaluate(()=>order));
  await p.close();
 }
 const misses=samples.filter(x=>x.actual!==x.expected||x.phaseDelta<0||x.phaseDelta>4.53/x.rate||Math.abs(x.angle)>3.4/x.rate||Math.abs(x.strength-x.motion)>7/x.rate);
 fs.writeFileSync(path.join(out,'input-order.json'),JSON.stringify({samples,misses,errors},null,2));
 console.log('Chord and touch priority',samples.length,'misses',misses.length,misses.slice(0,3));
 assert.equal(misses.length,0);assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
