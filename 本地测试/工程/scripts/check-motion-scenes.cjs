'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/motion-20261220',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
const report={errors:[],passes:{}};
try{
for(const [width,height]of (process.env.FAST?[[1440,810]]:[[1440,810],[390,844]])){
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
  SeasonWorld.prototype.weather=()=>{};
  const log={holes:0,scale:board.width/960},g=board.getContext('2d');
  const px=(x,y)=>{const v=proj().worldToScreen(x,y);return [Math.round(v.x*2),Math.round(v.y*2)]};
  const take=(x=w.x)=>grab(x-28,419,56,87);
  const film={},record=(name,c)=>{(film[name]||=[]).push(c)};
  const rail=()=>{const row=[];for(const offset of [-6,0,5])for(const dy of [468,470,473,475,478,480,484]){
   let [x,y]=px(w.dock+offset,dy);y=Math.floor(y);row.push(...g.getImageData(x,y,1,1).data.slice(0,3));
  }return row};
  const anchor=rail();
  // Compare the isolated moving silhouette as well as the actual crop.
  // Camera panning and ripples can move every background pixel on mobile.
  const trace=document.createElement('canvas');trace.width=trace.height=88;
  const col=trace.getContext('2d',{willReadFrequently:true});col.imageSmoothingEnabled=false;
  let source,bearing=0,priorBearing=0,changesOfView=0,reversed=0,prevBody,largestBody=0,largestScreenYaw=0,probes=0,independent=[],peakPan=0;
  const rig=PixelRig.prototype,draw=rig.draw;
  rig.draw=function(...args){draw.apply(this,args);if(this.frame.original){source=this.parts;bearing=args[4]?.facing||0;}};
  let prev,largest=0,phase='idle',frame=0,travel=0,previousX=w.x,totalJump=0,mismatches=0,changes=[],lock=0,n=0;
  const measure=()=>{
   if(bearing!==Math.sign(w.heading))throw Error("pieces of the figure disagree about heading");
   const here=g.getImageData(...px(w.x-22,419),88,88).data;let d=0;
   if(prev)for(let i=0;i<here.length;i+=4)if(Math.abs(here[i]-prev[i])+Math.abs(here[i+1]-prev[i+1])+Math.abs(here[i+2]-prev[i+2])>110)d++;
   if(!source)throw Error('No player layer');
   col.clearRect(0,0,88,88);// Same zoom, anchor and nearest-texel sampling as the 2× board crop.
   col.save();
   col.drawImage(source,44-75,164-244*75/112,150,256*75/112);col.restore();
   const body=col.getImageData(0,0,88,88).data;
   let nChanged=0,visible=0;
   if(prev&&prevBody)for(let j=0;j<body.length;j+=4){
    const alpha=body[j+3],a=prevBody[j+3];
    // Exclude only pixels that are background in BOTH frames. Count the
    // complete moving contour, including pixels the head has just left.
    if((alpha||a)&&Math.abs(here[j]-prev[j])+Math.abs(here[j+1]-prev[j+1])+Math.abs(here[j+2]-prev[j+2])>110)visible++;
    if(Math.abs(alpha-a)>127||(a>127&&alpha>127&&Math.abs(body[j]-prevBody[j])+Math.abs(body[j+1]-prevBody[j+1])+Math.abs(body[j+2]-prevBody[j+2])>110))nChanged++;
   }
   if(nChanged>100)independent.push([nChanged,phase,frame,Number(w.turn.toFixed(2))]);
   largestBody=Math.max(largestBody,nChanged);probes++;prevBody=body;
   if(bearing!==priorBearing){changesOfView++;if(priorBearing&&bearing)reversed++;}
   const sameView=priorBearing===bearing;priorBearing=bearing;
   largest=Math.max(d,largest);
   if(Math.abs(w.heading)<1&&Math.abs(w.angularSpeed)>0)largestScreenYaw=Math.max(largestScreenYaw,visible);
   peakPan=Math.max(peakPan,d-visible);
   if(d>115)changes.push([d,phase,frame,nChanged,Number(w.turn.toFixed(2)),visible]);
   if(phase==='approach'&&Math.abs(w.x-w.dock)<8){
    if(!lock)lock=w.x;
    const row=rail();n++;
    if(row.some((v,i)=>Math.abs(v-anchor[i])>8))mismatches++;
   }
   totalJump=Math.max(totalJump,Math.abs(w.x-previousX));previousX=w.x;prev=here;
  };
  const run=(f,seconds,marks)=>{
   phase=f;
   for(frame=0;frame<Math.round(60*seconds);frame++){
    stepScene(1000/60);measure();
    if(marks.includes(frame))record(f,take());
   }
  };
  const marks=[0,3,6,9,12,15,18,21,24,27,30,36,42,48,54,59];
  record('start',take());w.walkTo(548);
  run('leave',1,marks);run('walk',1,[0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,59]);
  w.sitDown();run('reverse',1,marks);
  let safety=0;while(w.x<644&&safety++<170)stepScene(33);
  prev=null;previousX=w.x;run('approach',2.6,[0,9,17,22,26,29,32,35,38,41,46,51,57,63,68,78,84,90,96,102,108,114,126,148]);
  const seated=w.state;
  w.walkTo(790);run('depart',2.4,[0,12,20,27,34,40,46,50,53,56,59,62,65,68,71,74,78,84,90,96,102,116,128,143]);
  Object.assign(log,{changesOfView,reversed,largest,peakPan,largestBody,largestScreenYaw,probes,independent:independent.sort((a,b)=>b[0]-a[0]).slice(0,4),totalJump,n,mismatches,seated,walk:w.state,changes:changes.sort((a,b)=>b[0]-a[0]).slice(0,6)});
  const pictures={};for(let [name,arr]of Object.entries(film))if(arr.length>1)pictures[name]=story(arr,8);
  return {log,pictures};
 });
 for(const [key,pic]of Object.entries(result.pictures))save(key+'-'+width,pic);
 report.passes[width]=result.log;console.log(width,result.log);await p.close();
 if(!process.env.REVIEW){
  assert(result.log.reversed===1&&result.log.changesOfView===4,JSON.stringify(result.log));
  assert.equal(result.log.mismatches,0,'bench rails covered by body');assert(result.log.n>=60);
  assert(result.log.probes>445);
  assert(result.log.largestScreenYaw<440,'visible turn discontinuity');
  assert(result.log.largestBody<355,'hair pops while turning');assert(result.log.totalJump<.49);
  assert.equal(result.log.seated,'seated');assert.equal(result.log.walk,'walking');
 }
}
assert.deepEqual(report.errors,[]);
}finally{fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
