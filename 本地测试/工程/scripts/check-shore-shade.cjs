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
 const logs=[];
 for(const [w,h,month] of [[1440,810,9],[390,844,11]]){
  const p=await setup(month,w,h);
  const result=await p.evaluate(async()=>{
   const fn=PixelRig.prototype.draw;
  PixelRig.prototype.draw=function(...a){fn.apply(this,a);if(this.frame.original){window.rig=this;window.pose=a[4];}};step(17);
   const shade=rig.sunShade,run=shade.draw;
   const stamps=[],cuts=[],c=document.createElement('canvas');c.width=128;c.height=60;
   const g=c.getContext('2d');g.scale(2,2);g.imageSmoothingEnabled=false;
   let held,shadow;
   shade.draw=function(ctx,x,y,s,rig,image,p,xx,sun){
    held={x,y,s,xx,sun};
    run.apply(this,arguments);
    g.clearRect(0,0,64,30);run.call(this,g,32,8,1,rig,image,p,xx,sun);
    const data=g.getImageData(0,0,c.width,c.height).data;
    let active=0,sum=0,max=0,far=0,offset=0,lo=60,hi=0,peak=0;
    for(let v=0;v<c.height;v++)for(let u=0;u<c.width;u++){
     const a=data[4*(v*c.width+u)+3];
     if(!a)continue;
     peak=Math.max(a,peak);lo=Math.min(lo,v);hi=Math.max(hi,v);active++;sum+=a;
     if(v>22){offset+=a*(u-63.5)/2;far+=a;max=Math.max(max,a);}
    }
    shadow={active,alpha:+(sum/active/255).toFixed(3),max:max/255,peak:peak/255,offset:+(offset/(far||1)).toFixed(2),lo,hi};
   };
   const take=tag=>{
    stamps.push({tag,...held,...shadow});
    cuts.push(grab(m.walk.x-38,417,76,104,4));
   };
   for(const x of [342,598,837]){
    m.walk.x=x;play(.96,.04);take('stand');
   }
   m.walk.x=405;play(.9,.05);
   m.walk.walkTo(508);play(1.24,.016);take('walking');
   let wait=0;while((m.walk.target!==null||m.walk.velocity||!m.walk.onAxis)&&wait++<330)step(36);
   take('back');
   ctrl.crouch(5,'累了');play(1.62,.03);take('rest');
   play(6.55,.045);
   m.walk.x=648;m.walk.sitDown();play(2.83,.025);take('seat');
   const board=document.createElement('canvas');board.width=4*304;board.height=2*416;
   const ctx=board.getContext('2d');ctx.fillStyle='#482f41';ctx.fillRect(0,0,board.width,board.height);
   const copy=async(uri,x,y)=>{const a=new Image();a.src=uri;await a.decode();ctx.drawImage(a,x,y);};
   for(const [i,img]of cuts.entries())await copy(img,i%4*304,Math.floor(i/4)*416);
   m.walk.standUp();play(1.65,.035);take('stood');
   await copy(cuts.at(-1),912,416);
   return {stamps,board:board.toDataURL()};
  });
  save('shore-shadow-'+w,result.board);
  const a=result.stamps;logs.push({w,stamps:a});console.log(w,a.map(v=>[v.tag,v.offset,v.alpha,v.hi]));
  await p.close();
  assert.ok(a[0].offset< -3&&a[2].offset>3&&Math.abs(a[1].offset)<.65,'sun-relative projection');
  assert.ok(a.every(v=>v.max<.2&&v.active>75&&v.alpha<.21&&v.hi<=41&&v.lo>=7),'short and understated');
  assert.ok(a[5].hi<a[4].hi&&a[6].hi<a[7].hi,'height of the pose changes cast length');
 }
 fs.writeFileSync(path.join(out,'shore-shadow.json'),JSON.stringify({logs,errors},null,2));
 assert.deepEqual(errors,[]);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
