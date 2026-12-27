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
 const p=await setup(5),shots=await p.evaluate(()=>{
  const e=world.ecology,m=e.model,c=m.patch;
  const snap=()=>grab(Math.round(c.x)-81,Math.round(c.y)-50,162,81,6);
  const early=!!e.pond;
  play(1);
  const first=!!e.pond;
  play(13);
  const young=snap();play(54);
  const grown=snap();
  if(!e.pond||!m.shoal)throw Error('summer pond has no living fish layer');
  const pool=e.pond,fish=m.shoal.fish;
  const record=()=>pool.canvas.getContext('2d').getImageData(0,0,pool.canvas.width,pool.canvas.height).data;
  const p0=e.layers[1].getContext('2d').getImageData(pool.left,pool.top,168,72).data;
  let hidden=0,cover=0,bleed=0,frames=0,natural=0,best=0,shoal=null;
  const checkFrame=()=>{
   const a=record(),orig=pool.image.data;
   for(let i=3;i<a.length;i+=4){
    if(a[i]>64)natural++;
    if(orig[i]>18){
     const j=i>>2,x=(j%336)>>1,y=(j/336)>>1;
     if(p0[(y*168+x)*4+3]>=252){cover++;if(a[i]>4)bleed++;}
     if(orig[i]-a[i]>12)hidden++;
    }
   }
   let score=0;
   for(let i=3;i<a.length;i+=4)score+=a[i];
   if(score>best){best=score;shoal=snap();}
   frames++;
  };
  for(let i=0;i<180;i++){step(250);if(i%4===0)checkFrame();}
  const glide=snap();
  const size=d=>{
   const saved=fish.slice();
   fish.length=1;fish[0]={...saved[0],depth:d,x:c.x,y:c.y+19,angle:.1,bend:0};
   pool.render(e,null);
   let n=0,alpha=0;
   for(let i=3;i<pool.image.data.length;i+=4){
    if(pool.image.data[i]>10)n++;
    alpha+=pool.image.data[i];
   }
   fish.splice(0,1,...saved);return {n,alpha};
  };
  const shallow=size(.03),deep=size(.89);
  let q=null;
  const old=SeasonPanorama.prototype.drawKoi;
  SeasonPanorama.prototype.drawKoi=function(...a){q=this;return old.apply(this,a);};
  el('#four-view').click();play(7);
  el('[data-debug=koi]').click();play(1.5);
  const summer=q?.worlds[1],where=summer?.ecology.model.patch;
  const quad=!!summer?.ecology.pond&&q.amount>.99;
  const same=e.pond===pool;
  const panorama=where?grab(Math.round(where.x)-80,Math.round(where.y)-48,160,80,4):null;
  return {early,first,same,natural,frames,hidden,cover,bleed,shallow,deep,quad,young,grown,glide,shoal,panorama};
 });
 const {young,grown,glide,shoal,panorama,...report}=shots;
 for(const [n,b] of Object.entries({young,grown,glide,shoal,panorama}))if(b)save('pond-'+n,b);
 await p.close();
 const mobile=await setup(11,390,844);
 report.mobile=await mobile.evaluate(async()=>{
  const e=world.ecology;
  const cold=!e.pond;
  el('#local-debug-launch').click();el('[data-debug=koi]').click();
  if(!el('#local-debug-panel').hidden)el('#local-debug-close').click();
  play(37);const warm=world.clock.summer>.99&&e.model.shoal.fish.length===3&&!!e.pond;
  const camera=+document.body.dataset.cameraX,c=e.model.patch;
  const snap=grab(camera-120,337,240,195,3);
  const copy=JSON.stringify(e.model.shoal.fish);
  dispatchEvent(new Event('afterglow-surface-lost'));dispatchEvent(new Event('afterglow-surface-restored'));
  await new Promise((resolve,reject)=>{
   const deadline=performance.now()+6500;
   const poll=()=>{if(document.body.dataset.sceneState==='ready')return resolve();
    if(performance.now()>=deadline)return reject(Error('lost season surface'));setTimeout(poll,60);};poll();
  });
  const restored=JSON.stringify(world.ecology.model.shoal.fish)===copy;
  play(1);
  return {cold,warm,restored,redrawn:!!world.ecology.pond,snap};
 });
 save('pond-mobile',report.mobile.snap);delete report.mobile.snap;
 const views=[];
 for(const [width,height] of [[390,844],[320,568],[1280,720]]){
  const page=await setup(5,width,height);
  const single=await page.evaluate(()=>{
   el('[data-debug=koi]').click();
   play(2);m.walk.sitDown();play(6,.1);
   const cam=+document.body.dataset.cameraX,area=world.ecology.model;
   const x0=Math.min(...area.pads.map(p=>p.x-p.radius)),x1=Math.max(...area.pads.map(p=>p.x+p.radius));
   const left=cam-.5*canvas.width/canvas.height*540;
   return {pose:m.walk.state,left,x0,x1,img:grab(cam-120,335,240,198,3)};
  });
  save('pond-solo-'+width,single.img);delete single.img;
  await page.evaluate(()=>el('[data-debug=couple]').click());
  await page.waitForFunction(()=>document.body.dataset.companionId==='mystery',null,{polling:40});
  const pair=await page.evaluate(()=>{play(5);return grab(+document.body.dataset.cameraX-120,335,240,198,3);});
  save('pond-pair-'+width,pair);
  views.push({width,...single});
  assert.equal(single.pose,'seated');assert(single.x1<626&&single.left<single.x0);
  await page.close();
 }
 report.views=views;
 report.errors=errors;
 fs.writeFileSync(path.join(out,'koi-pond.json'),JSON.stringify(report,null,2));
 console.log(report);
 assert(!report.early&&!report.first&&report.same&&report.natural>1200);
 assert(report.cover>0&&report.bleed===0&&report.hidden>50);
 assert(report.shallow.n>report.deep.n*1.4&&report.shallow.alpha>report.deep.alpha*2);
 assert(report.quad);assert(Object.values(report.mobile).every(Boolean));assert.deepEqual(errors,[]);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
