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
 const page=await setup(9);
 const result=await page.evaluate(()=>{
  const fn=PixelRig.prototype.draw;
  PixelRig.prototype.draw=function(...a){fn.apply(this,a);if(this.frame.original){window.rig=this;window.pose=a[4];}};step(17);

  const s=rig.cloth.surface,orig=s.paint;
  // Record each drawn span without altering the depth or compositing pass.
  const slot=new Uint8ClampedArray(224*256*4);
  const spans=Array.from({length:3},()=>new Int16Array(512));
  s.paint=function(layer,pose,kind,index){
   if(kind){
    const foreground=index===+(pose.upperYaw>=0),a=spans[kind===2?0:foreground?1:2];
    const raw=this.rig.texels;
    slot.fill(0);this.rig.texels=slot;
    orig.call(this,layer,pose,kind,index);
    this.rig.texels=raw;
    for(let y=50;y<166;y++){
     let l=53,r=171;
     while(l<=r&&!slot[(y*224+l)*4+3])l++;
     while(r>=l&&!slot[(y*224+r)*4+3])r--;
     a[2*y]=l;a[2*y+1]=r;
    }
   }
   orig.call(this,layer,pose,kind,index);
  };
  const summary={poses:0,atAngle:0,noBridge:0,shoulderExposure:0,totalCap:0,weakRows:0,openTorso:0,farSpecks:0,maxCap:0,maxShift:0};
  const byFrame=[];
  for(const direction of [1,-1])for(const before of [128,102,73,41]){
   const w=new BenchWalk();w.x=427;
   for(let i=0;i<before;i++)w.step(1/60,direction,1);
   for(let i=0;i<65;i++){
    const p=PixelPose.walk(w);const img=rig.raster(p);
    summary.poses++;const yaw=Math.abs(p.upperYaw),right=p.upperYaw>0;
    if(yaw>.36&&yaw<.92){
     summary.atAngle++;
     const [body,sleeve,far]=spans;
     let exposed=0,cap=0,top=0,weak=0,previous,miss=0;
     for(let y=57;y<155;y++){
      const k=2*y,l=sleeve[k],r=sleeve[k+1],width=r+1-l;
      if(width<=0)continue;
      if(!top)top=y;
      const overlap=Math.min(r,body[k+1])-Math.max(l,body[k])+1;
      if(y-top<=5){exposed+=Math.max(0,width-Math.max(overlap,0));cap+=width;}
      if(y-top<=7&&overlap<.5*width)weak++;
      if(y<107&&overlap<=0)summary.noBridge++;
      if(y>80&&y<126&&previous!==undefined)summary.maxShift=Math.max(summary.maxShift,Math.abs(previous-(l+r)*.5));
      previous=(l+r)*.5;
      if(y>78&&y<126){
       const show=right?body[k]-far[k]:far[k+1]-body[k+1];
       if(show>0&&show<3&&far[k+1]>=far[k])miss++;
      }
      if(y>70&&y<130){
       for(let x=body[k]+1;x<body[k+1];x++)if(!rig.cloth.texels[(y*224+x)*4+3])summary.openTorso++;
      }
     }
     summary.farSpecks+=miss;summary.maxCap=Math.max(summary.maxCap,exposed/cap);
     summary.weakRows+=weak;summary.shoulderExposure+=exposed;summary.totalCap+=cap;
     byFrame.push({direction,before,i,angle:+(90*p.upperYaw).toFixed(1),exposed,cap,weak,miss});
    }
    w.step(1/60,-direction,2);
   }
  }
  s.paint=orig;return {summary,byFrame};
 });
 const a=result.summary;console.log(a);fs.writeFileSync(path.join(out,'shoulder-flow.json'),JSON.stringify(result));
 assert.equal(errors.length,0);assert(a.atAngle>150);assert.equal(a.openTorso,0);
 assert.equal(a.noBridge,0);assert.equal(a.weakRows,0,'sleeve cap has too little common area with the shoulder');
 assert(a.maxCap<.16,'visible loose sleeve cap');assert(a.maxShift<=3.5,'upper sleeve discontinuity');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
