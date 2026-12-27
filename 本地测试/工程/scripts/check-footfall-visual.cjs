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
  const surf=rig.cloth.surface;
  const raw=new Uint8ClampedArray(rig.cloth.texels.length);
  const results={},cell=136,rows=5,cols=10;
  const board=document.createElement('canvas');board.width=cell*cols;board.height=244*rows;
  const brush=board.getContext('2d');brush.imageSmoothingEnabled=false;
  const prev=new Uint8Array(raw.length);
  const q=document.createElement("canvas").getContext('2d');
  const tests=[
   {steps:128,d:1,t:0,frames:[0,4,8,12,16,20,24,28,32,38],name:'halt'},
   {steps:128,d:1,t:0,frames:[115,118,121,124,127,130,133,136,139,144],name:'look'},
   {steps:128,d:1,t:-1,frames:[1,4,7,10,13,16,19,22,25,28],name:'reverse'},
   {steps:128,d:1,t:-1,frames:[29,32,35,38,41,44,47,50,53,57],name:'leaving'},
   {steps:0,d:-1,t:1,frames:[0,3,6,9,12,15,18,21,24,27],name:'push'}
  ];
  const bounds=(y,y2)=>{let left=224,right=-1,area=0;
   for(;y<y2;y++)for(let i=y*224+40,j=i+144;i<j;i++)if(raw[i*4+3]){
    const x=i%224;left=Math.min(x,left);right=Math.max(x,right);area++;
   }
   return {width:right-left+1,mid:(left+right+1)*.5,area};
  };
  for(const [r,cfg] of tests.entries()){
   const w=new BenchWalk();w.x=364;
   for(let k=0;k<cfg.steps;k++)w.step(1/60,cfg.d,1);
   const origin=w.x,runs=[];
   let previous;
   for(let k=0;k<=cfg.frames.at(-1)+5;k++){
    const pose=w.movingPose?PixelPose.walk(w):rig.stance;
    const im=rig.raster(pose);
    raw.set(im.getContext('2d').getImageData(0,0,224,256).data);
    const col=cfg.frames.indexOf(k);
    if(col!==-1){
     const y=r*244,x=col*cell;
     brush.fillStyle=col%2?'#815e65':'#946f75';brush.fillRect(x,y,cell,244);
     brush.fillStyle='#5e4653';brush.fillRect(x,y+236,cell,8);
     const stepOffset=r<2?Math.round((w.x-origin)*224/75)-8:0;
     brush.drawImage(im,112-cell/2-stepOffset,8,cell,244,x,y,cell,244);
    }
    let top=12;while(top<38&&bounds(top,top+1).width<4)top++;
    const head=bounds(top+6,top+31),chest=bounds(top+48,top+69);
    const shoes=bounds(224,244),body=bounds(15,244);
    const point={k,top,head:head.width,mid:head.mid,shoulder:chest.width,
     center:chest.mid,boots:shoes.mid,area:body.area,angle:w.heading,x:w.x,
     hair:0,fabric:0,feet:0,edge:0,delta:0};
    if(previous){
     for(let i=0;i<raw.length;i+=4){
      if(!prev[i+3]&&!raw[i+3])continue;
      if(!prev[i+3]!==!raw[i+3])point.edge++;
      const e=Math.abs(raw[i]-prev[i])+Math.abs(raw[i+1]-prev[i+1])+Math.abs(raw[i+2]-prev[i+2]);
      if(e>110||!prev[i+3]!==!raw[i+3]){
       if(i<896*80)point.hair++;
       else if(i<896*154)point.fabric++;
       else point.feet++;
      }
     }
     point.delta=point.hair+point.feet+point.fabric;
    }
    prev.set(raw);runs.push(point);previous=point;
    w.step(1/60,cfg.t,2);
   }
   results[cfg.name]=runs;
  }
  return {frames:results,img:board.toDataURL()};
 });
 save('step-study',result.img);
 const report={errors,scores:{},frames:result.frames};
 for(const [name,data] of Object.entries(result.frames)){
  const peak=(key)=>data.reduce((a,b)=>a[key]>b[key]?a:b),max=(key)=>peak(key)[key];
  const jump=(key)=>Math.max(...data.slice(1).map((p,i)=>Math.abs(p[key]-data[i][key])));
  const out=report.scores[name]={frame:peak('delta').k,changed:max('delta'),hair:max('hair'),fabric:max('fabric'),
    feet:max('feet'),edge:max('edge'),top:jump('top'),head:jump('head'),mid:jump('mid'),shoulder:jump('shoulder'),boot:jump('boots'),area:jump('area')};
  console.log(name,JSON.stringify(out));
 }
 fs.writeFileSync(path.join(out,'step-study.json'),JSON.stringify(report,null,2));
 assert.deepEqual(errors,[]);
 for(const [motion,s] of Object.entries(report.scores)){
  assert(s.top<=1 && s.head<=2 && s.mid<=1.5 && s.shoulder<=4 && s.boot<=4.5,
    motion+' exceeded adjacent-frame silhouette bounds '+JSON.stringify(s));
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
