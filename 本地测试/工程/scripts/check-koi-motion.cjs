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
  const view=document.createElement('canvas'),g=view.getContext('2d');
  view.width=1152;view.height=6*152;g.imageSmoothingEnabled=false;
  g.fillStyle='#6c4f63';g.fillRect(0,0,view.width,view.height);
  const lake=new LakeSurface(),stage=document.createElement('canvas'),ctx=stage.getContext('2d');
  stage.width=960;stage.height=540;
  const x=k.left+84,y=k.top+36;
  const px=k.image.data;
  const shape=(f,angle,phase,bend,z,dx=0,dy=0)=>{
   k.count=0;k.clear.fill(0);
   k.paint({...f,x:x+dx,y:y+dy,angle,depth:z,bend,speed:6.3,swing:phase},60);
  };
  for(const f of fish)for(let c=0;c<4;c++){
   shape(f,[.02,-.39,.46,.04][c],[.11,1.55,3.5,5.51][c],[0,-.81,.72,0][c],[.04,.085,.16,.52][c]);
   k.g.putImageData(k.image,0,0);
   const ox=288*c,oy=304*f.id;
   g.drawImage(k.canvas,132,53,72,38,ox,oy,288,152);
   const time=3.41+c*1.73;
   lake.draw(ctx,world,null,0,0,1,time,960);
   k.g.putImageData(k.refract(lake,time),0,0);
   k.g.globalCompositeOperation='source-atop';k.g.globalAlpha=.27;
   k.g.drawImage(lake.waterImage,k.left,k.top-LakeSurface.top,168,72,0,0,336,144);
   k.g.globalAlpha=1;k.g.globalCompositeOperation='source-over';
   // The live water pass has transparent margins by the leaves.
   // Include the actual reflected backdrop under those margins.
   const ref=ctx.createImageData(960,128);ref.data.set(lake.ref);
   const u32=new Uint32Array(ref.data.buffer);for(let ix=0;ix<u32.length;ix++)u32[ix]|=0xff000000;
   ctx.putImageData(ref,0,LakeSurface.top);
   g.drawImage(stage,x-18,y-9,36,19,ox,oy+152,288,152);
   g.drawImage(lake.waterImage,x-18,y-LakeSurface.top-9,36,19,ox,oy+152,288,152);
   g.drawImage(k.canvas,132,53,72,38,ox,oy+152,288,152);
  }
  // Check the silhouette BEFORE diffusion. Detached tips can look like a
  // stray sparkle in the lake and be nearly impossible to see at 1x.
  const mark=new Uint8Array(336*144),stack=[],steps=[-337,-336,-335,-1,1,335,336,337];
  const loose=[];let worst=0,missing=0,cases=0,broken=0,sharpest=0,spread=0;
  for(const f of fish)for(let a=0;a<12;a++)for(let i=0;i<48;i++){
   const phase=i*Math.PI/24,angle=a*Math.PI/12,z=(a%3)*.17+.04;
   const bend=Math.cos(angle*3);
   shape(f,angle,phase,bend,z,Math.sin(2*phase)*.4,Math.cos(phase)*.31);
   let area=0;
   for(let j=0;j<k.count;j++){
    const at=k.cells[j];
    if(px[at+3]>=86){mark[at>>2]=1;area++;}
   }
   let best=0;
   for(let j=0;j<k.count;j++){
    const key=k.cells[j]>>2;if(!mark[key])continue;
    mark[key]=0;stack.push(key);let n=0;
    while(stack.length){
     const q=stack.pop();n++;
     for(const d of steps)if(mark[q+d]){mark[q+d]=0;stack.push(q+d);}
    }
    if(n<6){
     const x=(key%336+.5-168-2*Math.sin(2*phase)*.4),y=(Math.floor(key/336)+.5-72-2*Math.cos(phase)*.31)/.705;
     const u=(x*Math.cos(angle)+y*Math.sin(angle))/(2*.8*[23.6,22.8,21.8][f.id]*(1-.36*z));
     loose.push([f.id,a,i,n,Math.round((.396-u)*1000)]);
    }
    best=Math.max(best,n);
   }
   if(!area)missing++;
   const gap=area-best;
   if(gap>1)broken++;
   worst=Math.max(worst,gap);cases++;
   sharpest=Math.max(sharpest,gap/area);
   spread=Math.max(spread,area);
  }
  return {view:view.toDataURL(),cases,worst,broken,missing,sharpest,spread,loose};
 });
 save('koi-swim',sample.view);delete sample.view;
 fs.writeFileSync(path.join(out,'koi-swim.json'),JSON.stringify({...sample,errors},null,2));
 console.log(sample);
 assert.equal(sample.missing,0);
 assert(sample.worst===0 && sample.broken===0,'disconnected tails while turning');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
