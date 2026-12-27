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
  const poseMap={},thumbs=[];
  function edgeValues(){
   const detail={};let total=0;
   for(const [i,item] of rig.cloth.surface.pants.entries()){
     const {pix,row}=item.back,lines=[];
     for(let y=156;y<=186;y++){
      const x=i?row[y].r:row[y].l,k=(y*224+x)*4,d=i?-4:4;
      lines.push([y,x,pix[k],pix[k+d],pix[k+d*2]]);
     }
     const min=Math.min(...lines.map(l=>l[2])),maxDrop=Math.max(...lines.map(l=>l[3]-l[2])),jumps=lines.slice(1).map((l,j)=>Math.abs(l[2]-lines[j][2]));
     const flash=Math.max(...jumps);detail[i]={min,maxDrop,flash};total+=lines.filter(p=>p[2]<92).length;
   }return {detail,total};}
  const edges=edgeValues();
  function pose(w){return w.movingPose?PixelPose.walk(w):rig.stance;}
  const raster=p=>{const c=rig.raster(p);return c.getContext('2d').getImageData(0,0,224,256).data;};
  function measure(raw,from,end){
   let left=224,right=0,area=0,peak=0;
   for(let y=from;y<end;y++){
    let l=224,r=0;
    for(let x=44;x<180;x++){
     const i=4*(y*224+x);
     if(raw[i+3]>122){l=Math.min(l,x);r=x;area++;}
    }
    if(l<224){left=Math.min(l,left);right=Math.max(r,right);peak=Math.max(peak,r-l+1);}
   }
   return {mid:(left+right+1)/2,width:right+1-left,avg:area/(end-from),peak};
  }
  const chest=(raw,b)=>measure(raw,67+b,122+b);
  const ref=[0,1].map(y=>chest(raster(PixelPose.gait(0,0,y)),0));
  const widths=Array.from({length:21},(_,i)=>{
   const y=i/20,p=PixelPose.gait(0,0,y),raw=raster(p);
   const c=chest(raw,0),hips=measure(raw,113,148),expected=Math.hypot(Math.cos(y*Math.PI/2)*ref[0].avg,Math.sin(y*Math.PI/2)*ref[1].avg);
   return [y,c.avg.toFixed(1),c.peak,hips.peak,+(c.avg-expected).toFixed(2)];
  });
  const runs=[
   ['turn',128,1,-1,0,60],['look',128,1,0,103,48],['walk',42,1,1,0,72],['start',0,0,1,0,42],
   ['left-turn',128,-1,1,0,60],['left-look',128,-1,0,103,48],['walk-left',42,-1,-1,0,72],
   ['left-start',0,0,-1,0,42],
  ];
  for(const [label,n,d,goal,skip,count] of runs){
   const w=new BenchWalk();w.x=367;
   for(let k=0;k<n;k++)w.step(1/60,d,1);
   for(let k=0;k<skip;k++)w.step(1/60,goal,2);
   const data=poseMap[label]=[];
   const cols=6,cell=114,rows=3,slots=cols*rows;
   let sheet,ctx,last;
   for(let t=0;t<count;t++){
    const p=pose(w),im=rig.raster(p),raw=raster(p);
    const b=Math.round((p.hip.y+52)*2);
    if(t%slots===0){
     sheet=document.createElement('canvas');sheet.width=cell*cols*2;sheet.height=242*rows*2;
     ctx=sheet.getContext('2d');ctx.scale(2,2);ctx.imageSmoothingEnabled=false;
    }
    const y=Math.floor((t%slots)/cols)*242,x=(t%cols)*cell;
    ctx.fillStyle=t%2?'#795d60':'#876769';ctx.fillRect(x,y,cell,242);
    ctx.fillStyle='#59404c';ctx.fillRect(x,y+236,cell,6);
    ctx.drawImage(im,112-cell/2,8,cell,242,x,y,cell,242);
    ctx.fillStyle='#f1dabc';ctx.font='9px monospace';ctx.fillText(t,x+4,y+11);
    if(t%slots===slots-1||t===count-1)thumbs.push({name:label+'-'+Math.floor(t/slots),img:sheet.toDataURL()});
    const theta=(p.upperYaw||0)*Math.PI/2,cs=Math.cos(theta),sn=Math.sin(theta);
    const c=chest(raw,b),expected=Math.hypot(cs*ref[0].avg,sn*ref[1].avg);
    const belly=measure(raw,102+b,140+b),head=measure(raw,23+b,49+b),shoe=measure(raw,223,244);
    const v={t,yaw:w.heading,x:w.x,strength:w.strength,area:c.avg,excess:c.avg-expected,
      peak:c.peak,shoulders:c.width,belly:belly.peak,hips:belly.avg,head:head.width,sole:shoe.width,center:c.mid,headX:head.mid,headRatio:c.avg/head.width,jerk:0};
    if(last){v.jerk=Math.abs(last.area-c.avg);}
    data.push(v);last=v;
    w.step(1/60,goal,2);
   }
  }
  const scan={frames:0,turns:0,excess:0,hem:0,bounce:0,thin:0};
  // Walk into the pivot with either leg forward, both directions. Use a
  // fresh raster for each instant, including stances between frame boundaries.
  const record=(k,v,d,j,i)=>{if(v>scan[k]){scan[k]=+v.toFixed(3);scan[k+'At']=[d,j,i];}};
  for(const d of [-1,1])for(let j=0;j<24;j++){
   const w=new BenchWalk();w.x=340;scan.turns++;
   for(let t=0;t<198+4*j;t++)w.step(1/60,d,1);
   let last;
   for(let i=0;i<55;i++){
    const p=pose(w),r=raster(p),b=Math.round((p.hip.y+52)*2),c=chest(r,b),theta=(p.upperYaw||0)*Math.PI/2;
    const expected=Math.hypot(Math.cos(theta)*ref[0].avg,Math.sin(theta)*ref[1].avg);
    const empty=measure(r,118+b,140+b);
    record('excess',c.avg-expected,d,j,i);record('thin',expected-c.avg,d,j,i);
    if(Math.abs(w.heading)<.88)record('hem',empty.peak,d,j,i);
    if(last)record('bounce',Math.abs(last.avg-c.avg),d,j,i);
    last=c;scan.frames++;
    w.step(1/60,-d,2);
   }
  }
  return {ref,widths,poseMap,thumbs,scan,edges};
 });
 for(const t of result.thumbs)save('study-'+t.name,t.img);
 const scores={};
 for(const [label,all] of Object.entries(result.poseMap)){
  const peak=f=>+Math.max(...all.map(x=>x[f])).toFixed(3);
  const x=scores[label]={chest:peak('area'),error:peak('excess'),waist:peak('belly'),jerk:peak('jerk'),ratio:peak('headRatio')};
  if(!label.includes('left'))console.log(label,JSON.stringify(x));
 }
 fs.writeFileSync(path.join(out,'fit-study.json'),JSON.stringify({errors,scores,ref:result.ref,widths:result.widths,scan:result.scan,edges:result.edges,data:result.poseMap},null,1));
 console.log('scan',result.scan);
 assert.deepEqual(errors,[]);
 assert.equal(result.edges.total,0,'Dark edge texels on the outer thigh '+JSON.stringify(result.edges));
 for(const edge of Object.values(result.edges.detail))
  assert(edge.flash<=44 && edge.maxDrop<=58,'Discontinuous trousers edge '+JSON.stringify(edge));
 assert(result.scan.excess<4 && result.scan.hem<=78 && result.scan.bounce<3.9,JSON.stringify(result.scan));
 for(const row of Object.values(scores)){
  assert(row.error<3.5,'胳膊与上衣在中间角度过宽 '+JSON.stringify(row));
  assert(row.jerk<3.6,'衣服轮廓跳变');
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
