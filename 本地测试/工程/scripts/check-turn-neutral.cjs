'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/motion-20261220',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
const report={errors:[],passes:{}};
try{
for(const [width,height]of [[1440,810]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,deviceScaleFactor:width<900?2:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.addInitScript(()=>{
  Date.prototype.getMonth=()=>9;Math.random=()=>.57;let t=3100,seq=0;const calls=new Map();
  window.requestAnimationFrame=fn=>{calls.set(++seq,fn);return seq;};window.cancelAnimationFrame=n=>calls.delete(n);
  window.stepScene=(ms=17)=>{t+=ms;const batch=[...calls.values()];calls.clear();for(const fn of batch)fn(t);};
  window.intervalScene=(ms,step=50)=>{for(;ms>1e-7;ms-=step)stepScene(Math.min(step,ms));};
 });
 await p.goto(process.env.AFTERGLOW_URL);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail',null,{polling:30,timeout:13000});
 await p.evaluate(()=>{
  window.board=document.querySelector('#scene');window.ctrl=LocalDebug.controller;window.game=ctrl.m;window.w=game.walk;
  stepScene();intervalScene(460);
  window.proj=()=>new SceneProjection(board.width/2,540,+document.body.dataset.cameraX);
  window.grab=(x,y,wide,high)=>{
   const c=document.createElement('canvas');c.width=wide*2;c.height=high*2;let g=c.getContext('2d');
   const a=proj(),v=a.worldToScreen(x,y);g.drawImage(board,Math.round(v.x*2),Math.round(v.y*2),c.width,c.height,0,0,c.width,c.height);return c;
  };
  window.story=(frames,cols)=>{
   const c=document.createElement('canvas'),w=frames[0].width,h=frames[0].height;c.width=w*cols;c.height=h*Math.ceil(frames.length/cols);
   const g=c.getContext('2d');frames.forEach((f,i)=>g.drawImage(f,(i%cols)*w,Math.floor(i/cols)*h));return c.toDataURL();
  };
 });
 const result=await p.evaluate(()=>{
   const real=PixelRig.prototype.draw;
   let rig; PixelRig.prototype.draw=function(...args){real.apply(this,args);if(this.frame.original)rig=this};
   stepScene(25);
   const stand=rig.stance,ct=document.createElement('canvas').getContext('2d');
   const follow=(parts,zoom=1)=>{
    const f=document.createElement('canvas');f.width=128*zoom;f.height=240*zoom;const ctx=f.getContext('2d');
    ctx.imageSmoothingEnabled=false;ctx.fillStyle='#745761';ctx.fillRect(0,0,f.width,f.height);ctx.fillStyle='#4e3947';ctx.fillRect(0,f.height-7*zoom,f.width,7*zoom);
    ctx.drawImage(parts,48,11,128,240,0,0,f.width,f.height);return f;
   };
   const plot=k=>{real.call(rig,ct,0,0,75,k);return follow(rig.parts)};
   const pixels=()=>rig.parts.getContext('2d').getImageData(0,0,224,256).data;
   const diff=(p,q,save=false)=>{
    let blank=0,clothes=0,hair=0,edge=0,pixels=0,legs=0;
    const map=save?new ImageData(224,256):null;
    for(let i=0;i<p.length;i+=4){
     const y=i/896|0,x=(i>>2)%224;
     if(!p[i+3]&&!q[i+3])continue;
     const clear=Math.abs(p[i+3]-q[i+3])>127;
     const delta=Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2]);
     if(clear||delta>110){
      pixels++;if(clear)edge++;
      if(y<116&&x>=91&&x<134)hair++;
      else if(y<150)clothes++;else legs++;
      if(map){map.data[i]=255;map.data[i+1]=clear?50:192;map.data[i+2]=87;map.data[i+3]=255;}
     }
    }
    const r={pixels,hair,clothes,legs,edge};
    if(map){const c=document.createElement('canvas');c.width=224;c.height=256;c.getContext('2d').putImageData(map,0,0);r.map=follow(c);}
    return r;
   };
   const before=plot(stand),neutral=pixels(),art=[before];
   const seated=plot(PixelPose.seated(.001));art.push(seated);
   const seat=diff(neutral,pixels());
   const routes=[];
   for (const x of [610,720]){
    const walk=new BenchWalk();walk.x=x;walk.sitDown();let prev;
    const samples=[];
    for(let j=0;j<360;j++){
     walk.step(1/60);
     if(Math.abs(walk.x-658)>3.8)continue;
     const pose=walk.sit?PixelPose.seated(walk.sit):walk.movingPose?PixelPose.walk(walk):stand;
     plot(pose);const px=pixels();
     if(prev){
      const d=diff(prev,px);
      samples.push({frame:j,yaw:+walk.heading.toFixed(5),strength:+walk.strength.toFixed(5),sit:+walk.sit.toFixed(4),...d});
     }
     prev=px;
     if(walk.sit>.07)break;
    }
    routes.push({x,samples});
   }
   // Reflect anatomical phase as well as yaw. Two real back sleeves need not have identical texels.
   const sweeps=[],connected=new Uint8Array(224*256),todo=new Int32Array(224*256);
   const neighbours=[-1,1,-224,224];
   for(let j=0;j<400;j++){
    const amount=(j%25+1)/25,phase=j/400*2*Math.PI,lag=.16*Math.cos(phase);
    const right=PixelPose.gait(phase,amount,amount,lag),left=PixelPose.gait(phase+Math.PI,amount,-amount,-lag);
    real.call(rig,ct,0,0,75,right);
    const a=new Uint32Array(pixels().buffer);
    if(j===111)art.push(follow(rig.parts));
    real.call(rig,ct,0,0,75,left);
    const b=new Uint32Array(pixels().buffer);
    if(j===111)art.push(follow(rig.parts));
    connected.fill(0);
    let n=0,unequal=0,total=0,top=256,bottom=0,interior=0;
    for(let y=0;y<256;y++){
     const start=224*y;
     for(let x=0;x<224;x++){
      const i=start+x;
      if(!!a[i]!==!!b[start+223-x])unequal++;
      if(!a[i])continue;
      total++;top=Math.min(top,y);bottom=y;
      if(!n&&y>28&&y<44&&x===112){todo[n++]=i;connected[i]=1;}
     }
    }
    for(let pos=0;pos<n;pos++){
     const i=todo[pos];
     for(const d of neighbours){
      const k=i+d;if(!connected[k]&&a[k]){connected[k]=1;todo[n++]=k;}
     }
    }
    for(let y=25;y<240;y++)for(let i=224*y+56;i<224*y+168;i++)if(!a[i]&&a[i-1]&&a[i+1]&&a[i-224]&&a[i+224])interior++;
    sweeps.push({j,unequal,loose:total-n,interior,top,bottom,body:total});
   }
   return {picture:story(art,4),seat,routes,sweeps};
  });
  save('neutral',result.picture);delete result.picture;
  Object.assign(report,result);await p.close();
 }
 assert.deepEqual(report.errors,[]);
 fs.writeFileSync(path.join(out,'turn-neutral.json'),JSON.stringify(report,null,2));
 for(const path of report.routes){
  const final=path.samples.find(v=>v.yaw===0);
  assert(final&&final.strength<.012);
  const rear=path.samples.filter(s=>s.yaw===0&&s.sit>0);
  assert(rear.length&&rear[0].hair+rear[0].clothes<35,'pop after the seated stance');
 }
 assert.equal(report.seat.pixels,0);
 const peak=field=>report.sweeps.slice().sort((a,b)=>b[field]-a[field])[0];
 const limits={};for(const k of ['unequal','loose','interior','top','bottom'])limits[k]=peak(k)[k];
 console.log(limits);
 assert.equal(report.sweeps.length,400);
 assert(report.sweeps.every(v=>v.unequal/v.body<.12),'opposite stances must retain volume');
 assert.equal(limits.loose,0,'detached pixels on the character');
 assert.equal(limits.interior,0,'pixel pinholes');
 assert(report.sweeps.every(v=>v.bottom>=242&&v.bottom<=243&&v.body>=4800));
} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
