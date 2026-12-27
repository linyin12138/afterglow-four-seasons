'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/waterlife/stance');fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
const report={errors:[],passes:{}};
try{
for(const [width,height]of [[1440,810],[390,844]]){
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
  const rest=game.rest,rig=PixelRig.prototype,draw=rig.draw;
  let obs={},seen=new Set(),torsoOnly,independentPivots=0;const middleAngles=new Set();
  const foldDown=rig.foldDown;
  rig.foldDown=function(g,pose){
   this.renderedPose=pose;
   return foldDown.apply(this,arguments);
  };
  rig.draw=function(ctx,x,y,h,pose){
   draw.apply(this,arguments);
   if(pose.fold&&Math.abs(pose.yaw)>.035&&Math.abs(pose.yaw)<.965)middleAngles.add(Math.round(pose.yaw*100));
   if(pose.fold){obs={mode:pose.yaw===undefined?'back':Math.abs(pose.yaw)===1?'stride':'turn',bend:pose.bend,rig:this,x,y};seen.add(this);}
  };
  const pivot=rig.pivot;
  if(pivot)rig.pivot=function(){independentPivots++;return pivot.apply(this,arguments);};
  const stats={phases:[],frames:0,maxStep:0,minHeel:1e3,maxHeel:0,minTop:1e3,maxTop:0,seatDrift:0,holes:0,holeAt:[],lowestGap:0,unexpected:[],maxXY:0,waistPixels:0,overpaint:0,minHead:1e3,maxHead:0};
  const observe=ms=>{
   obs={};stepScene(ms);
   if(!obs.mode)return;
   if(stats.phases.at(-1)!==obs.mode)stats.phases.push(obs.mode);
   if(rest.bend>.00001&&obs.mode!=='back')stats.unexpected.push([rest.bend,obs.mode]);
   return obs;
  };
  const readback=document.createElement('canvas');readback.width=224;readback.height=256;
  const sampler=readback.getContext('2d',{willReadFrequently:true});
  const frame=()=>{
   if(obs.mode!=='back')throw Error('Missing posture at '+rest.time);
   const c=obs.rig.parts;
   sampler.clearRect(0,0,c.width,c.height);sampler.drawImage(c,0,0);const rd=sampler.getImageData(0,0,c.width,c.height);
   return rd;
  };
  const sample=(pix,previous)=>{
   let top=1e4,sole=0,left=0,right=0,outline=0,count=0,holes=0;
   for(let y=0;y<pix.height;y++)for(let x=40;x<185;x++){
    const i=(y*pix.width+x)*4+3;
    const opaque=pix.data[i]>110;
    if(opaque){top=Math.min(top,y);sole=Math.max(sole,y);count++;if(y>=241){if(x<112)left++;else right++;}}
    if(previous&&opaque!==(previous.data[i]>110))outline++;
   }
   // Separate an actual enclosed gap in the clothing from open space
   // between the legs. The two slippers must remain individually readable.
   const n=pix.width,air=new Set(),q=[sole*n+112];
   for(let x=101;x<123;x++)q.push(sole*n+x);
   while(q.length){
    const j=q.pop();if(air.has(j)||j<n*(top+12)||j>=n*(sole+1)||j%n<101||j%n>=123||pix.data[j*4+3]>=26)continue;
    air.add(j);q.push(j-1,j+1,j-n,j+n);
   }
   for(let y=top+12;y<sole-12;y++)for(let x=106;x<118;x++){
    const j=y*pix.width+x,i=j*4+3;
    if(pix.data[i]<10){
     if(air.has(j)&&y>=sole-64){stats.lowestGap=Math.max(stats.lowestGap,sole-y);continue;}
     holes++;if(stats.holeAt.length<6)stats.holeAt.push([x,y,obs.bend,pix.data[i]]);
    }
   }
   stats.holes+=holes;stats.frames++;
   // Re-render only the rear silhouette at the pose the frame cache used.
   // A dark pant band can break the waist even when alpha never drops.
   if(!torsoOnly){
    torsoOnly=new obs.rig.cloth.constructor(obs.rig.texture,sampler);
    const back=torsoOnly.back;torsoOnly.back=function(p){
     this.texels.fill(0);this.depth.fill(1e4);return back.call(this,p);
    };
   }
   const pose=obs.rig.renderedPose||obs.rig.stance;
   torsoOnly.winter=obs.rig.cloth.winter;torsoOnly.draw({putImageData(){}},pose);
   const layer=torsoOnly.texels;
   for(let y=top+37;y<sole-14;y++)for(let x=96;x<128;x++){
    const i=(y*pix.width+x)*4;
    if(layer[i+3]!==255||!layer[i-893]||!layer[i-1])continue;
    stats.waistPixels++;
    if(layer[i]!==pix.data[i]||layer[i+1]!==pix.data[i+1]||layer[i+2]!==pix.data[i+2])stats.overpaint++;
   }
   let skull=0;
   for(let x=80;x<145;x++)if(pix.data[((top+16)*n+x)*4+3]>110)skull++;
   stats.minHead=Math.min(stats.minHead,skull);stats.maxHead=Math.max(stats.maxHead,skull);
   if(left<20||right<20)stats.unexpected.push([left,right,obs.bend]);
   stats.minTop=Math.min(top,stats.minTop);stats.maxTop=Math.max(top,stats.maxTop);
   stats.minHeel=Math.min(sole,stats.minHeel);stats.maxHeel=Math.max(sole,stats.maxHeel);
   stats.maxStep=Math.max(stats.maxStep,outline/count);
  };
  const direct = [],shot=()=>direct.push(grab(w.x-35,418,70,90));
  observe(40);const first=frame();shot();const sx=obs.x,sy=obs.y;
  let prev=first;
  ctrl.crouch(5,'我好累啊');
  const down={};let begin=0,end=0,ms=0;
  while(ms<8000&&rest.action){
   const delta=(ms>=1650&&ms<6120)?150:1000/60;
   ms+=delta;
   const now=observe(delta);if(!now)continue;
   const pix=frame();
   stats.maxXY=Math.max(stats.maxXY,Math.abs(sx-obs.x),Math.abs(sy-obs.y));
   sample(pix,prev);prev=pix;
   if(rest.phrase&&!begin)begin=ms;if(!rest.phrase&&begin&&!end)end=ms;
   if(direct.length<8&&ms>direct.length*199)shot();
   if(direct.length>=8&&direct.length<15&&ms>6400+(direct.length-8)*151)shot();
  }
  observe(50);shot();
  const neutral=frame();stats.returnDiff=neutral.data.reduce((acc,n,i)=>acc+(n!==first.data[i]),0);
  let maxDelta=0,diffAlpha=0,sumDelta=0,alphaCount=0,solidDiff=0;
  for(let i=0;i<neutral.data.length;i+=4){
   const dA=Math.abs(neutral.data[i+3]-first.data[i+3]);if(dA>1)diffAlpha++;
   if(neutral.data[i+3]&&first.data[i+3]){
    alphaCount++;
    const d=Math.abs(neutral.data[i]-first.data[i])+Math.abs(neutral.data[i+1]-first.data[i+1])+Math.abs(neutral.data[i+2]-first.data[i+2]);
    sumDelta+=d;maxDelta=Math.max(maxDelta,d);if(d>30&&neutral.data[i+3]>245)solidDiff++;
   }
  }
  stats.pixels={maxDelta,diffAlpha,sumDelta,alphaCount,solidDiff,key:obs.rig.key,bend:obs.bend};
  stats.hold=end-begin;stats.automatic=rest.action===null;stats.sequence=story(direct,8);
  for(const sign of [-1,1]){
   // Trigger just as a sideways walk stops. No crouch while turning.
   w.walkTo(w.x+sign*15);let elapsed=0;
   do {observe(20);elapsed+=20;}while((w.state!=='idle'||w.target!==null)&&elapsed<2200);
   if(w.state!=='idle')throw Error('Walk did not finish');
   ctrl.crouch(15,'累了');
   for(let k=0;k<47;k++)observe(20);
   const origin=w.x;w.walkTo(w.x+sign*20);
   for(let k=0;k<60;k++){observe(20);if(rest.bend>0)stats.seatDrift=Math.max(stats.seatDrift,Math.abs(origin-w.x));}
   intervalScene(2200,60);
   if(rest.action)throw Error('Early recovery did not finish');
  }
  stats.rigCount=seen.size;stats.independentPivots=independentPivots;stats.middleAngles=middleAngles.size;
  return stats;
 });
 save('direct-'+width,result.sequence);delete result.sequence;
 console.log(width,result);report.passes[width]=result;await p.close();
 assert.equal(result.unexpected.length,0);assert(result.automatic&&result.rigCount===1);
 assert(result.hold>=4970&&result.hold<=5030);
 assert(result.maxXY<=.501&&result.seatDrift===0&&result.maxStep<.075);
 assert(result.maxHeel-result.minHeel<=1&&result.returnDiff===0);
 assert.equal(result.holes,0);
 assert(result.waistPixels>1e5&&result.overpaint===0,'pants or hands crossed the coat');
 assert(result.minHead>=25&&result.maxHead<=33&&result.maxHead-result.minHead<=4,'distorted head size');
 assert.equal(result.independentPivots,0,'do not insert a pivot sequence');
 assert(result.middleAngles>15&&['turn','stride','back'].every(mode=>result.phases.includes(mode)),'one whole-body rig must render intermediate angles');
}
assert.deepEqual(report.errors,[]);console.log('Same sprite in every squat, grounded heels and no premature side step.');
}finally{fs.writeFileSync(path.join(out,'continuity.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
