const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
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
 if(process.env.SEWING_BASELINE)await p.route('**/app.js',r=>r.fulfill({path:process.env.SEWING_BASELINE,contentType:'application/javascript'}));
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
  const read=pose=>rig.raster(pose).getContext('2d').getImageData(0,0,224,256).data;
  const compare=(a,b)=>{
   const x=read(a),y=read(b);
   const delta={seam:0,alpha:0};
   for(let i=60*224*4;i<145*224*4;i+=4){
    if(Math.abs(x[i]-y[i])>34)delta.seam++;
    if(x[i+3]!==y[i+3])delta.alpha++;
   }
   return delta;
  };
  const neutral=compare(rig.stance,PixelPose.gait(0,0,0));
  const center=compare(PixelPose.gait(0,0,-.0001),PixelPose.gait(0,0,.0001));
  const changes={frames:0,gapPixels:0,gapFrames:0,strays:0,crown:0,maxGap:0};
  const reverse={...changes},returns={...changes},first=[];
  for(const group of [reverse,returns]){
   for(const dir of [-1,1]){
    const w=new BenchWalk();w.x=400;
    for(let i=0;i<128;i++)w.step(1/60,dir,1);
    if(group===returns)for(let k=0;k<155&&w.idleTime<.95;k++)w.step(1/60,0,2);
    for(let n=0;n<63;n++){
     const pose=PixelPose.walk(w),pix=read(pose),W=224;
     const opaque=(x,y)=>pix[(y*W+x)*4+3]>8;
     let gap=0;
     for(let y=72;y<=146;y++){
      let l=49,r=174;
      while(l<r&&!opaque(l,y))l++;
      while(r>l&&!opaque(r,y))r--;
      for(let x=l+2;x<r-1;x++){
       if(!opaque(x,y)){gap++;if(first.length<4)first.push([dir,n,x,y]);}
      }
     }
     let top=0;while(top<pix.length&&!pix[top+3])top+=4;
     if(top===pix.length)throw Error('Missing frame');
     // The forward side of a turned head includes exposed skin from
     // the forehead at row eight. Test the entire crown and hair side.
     const y0=Math.floor(top/(W*4));
     for(let y=y0;y<y0+17;y++)for(let x=75;x<149;x++){
      if(y>=y0+8&&Math.abs(pose.look)>.29&&(x-112)*Math.sign(pose.look)>=5)continue;
      const i=(W*y+x)*4;
      if(pix[i+3]&&pix[i]>142&&pix[i]>pix[i+2]+45&&pix[i+1]>pix[i+2]+12)group.crown++;
     }
     for(let y=54;y<=165;y++)for(let x=49;x<175;x++){
      if(opaque(x,y)&&!opaque(x-1,y)&&!opaque(x+1,y)&&!opaque(x,y-1)&&!opaque(x,y+1))group.strays++;
     }
     group.frames++;group.gapPixels+=gap;
     if(gap)group.gapFrames++;
     group.maxGap=Math.max(group.maxGap,gap);
     w.step(1/60,group===returns?0:-dir,2);
    }
   }
  }
  return {neutral,center,reverse,returns,first};
 });
 const record={...result,errors};
 fs.writeFileSync(path.join(out,'sewing.json'),JSON.stringify(record,null,2));
 console.log(JSON.stringify(record));
 assert.deepEqual(errors,[]);
 if(!process.env.SEWING_BASELINE){
  for(const item of [result.neutral,result.center]){
   assert(!item.seam,'unmatched sleeve at rear alignment');
  }
  for(const item of [result.reverse,result.returns]){
   assert(item.frames===126&&!item.gapPixels,'open garment seam');
   assert(!item.crown&&!item.strays,'bright crown or isolated sleeve pixel');
  }
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
