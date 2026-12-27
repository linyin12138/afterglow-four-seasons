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
 const p=await setup(9),summary=await p.evaluate(()=>{
  let actor;const fn=PixelRig.prototype.draw;PixelRig.prototype.draw=function(...args){fn.apply(this,args);if(this.frame.original)actor=this;};step(18);
  PixelRig.prototype.draw=fn;
  const ct=document.createElement('canvas').getContext('2d'),v=[],sz=224;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  for(let i=0;i<240;i++){
   const pose=PixelPose.gait(i*Math.PI/60,1,1);
   fn.call(actor,ct,0,0,75,pose);
   const depth=actor.cloth.depth,im=actor.cloth.texels;
   const r={far:0,near:0,seam:0,ground:0,armErr:0,extension:0,hip:pose.hip.y};
   for(const {shoulder:s,elbow:e,wrist:w,palm:h}of pose.arms){
    r.armErr=Math.max(r.armErr,Math.abs(distance(s,e)-17),Math.abs(distance(e,w)-18),Math.abs(distance(w,h)-6));
    r.extension=Math.max(r.extension,Math.abs(h.z-s.z));
   }
   for(let j=0;j<2;j++){
    const a=pose.arms[j],d=j?-6:6;
    const x=Math.round(112+2*a.palm.z),y=Math.round(244+2*a.palm.y);
    for(let row=y-11;row<=y+2;row++)for(let col=x-9;col<=x+9;col++){
     const idx=row*sz+col;
     if(Math.abs(depth[idx]-d)<.01&&im[4*idx+3]>128){r[j?'near':'far']++;}
    }
    // Follow the moving seam down to the fingers. Test a band around
    // the centreline to allow the thumb to sit off-centre at the tip.
    if(j)for(let k=0;k<=13;k++){
     const t=k/15,xx=Math.round(112+2*(a.wrist.z+(a.palm.z-a.wrist.z)*t)),
      yy=Math.round(244+2*(a.wrist.y+(a.palm.y-a.wrist.y)*t));
     let found=false;
     for(let n=-2;n<=2;n++)if(depth[sz*yy+xx+n]<-5)found=true;
     if(!found)r.seam++;
    }
   }
   for(let k=0;k<224;k++)if(im[(sz*243+k)*4+3]>128)r.ground++;
   v.push(r);
  }
  return {frames:v.length,far:v.filter(e=>e.far>=24).length,farPeak:Math.max(...v.map(e=>e.far)),near:Math.min(...v.map(e=>e.near)),seam:v.filter(x=>x.seam).length,ground:Math.min(...v.map(e=>e.ground)),armErr:Math.max(...v.map(e=>e.armErr)),extension:Math.max(...v.map(e=>e.extension))};
 });
 fs.writeFileSync(path.join(out,'natural-stride.json'),JSON.stringify({summary,errors},null,2));console.log(JSON.stringify(summary));
 assert.deepEqual(errors,[]);
 assert(summary.seam===0&&summary.near>=46&&summary.armErr<1e-6&&summary.extension<15.4,'continuous, anatomical arm');
 assert(summary.far>summary.frames*.17&&summary.far<summary.frames*.65,'far wrist emerges from behind the coat for just part of the cycle');
 assert(summary.ground>=2,'no floating sole');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
