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
  const bounds=[surf.coat,...surf.sleeves,...surf.pants].map(obj=>[obj.back.top,obj.back.end,obj.side.top,obj.side.end]);
  const shoeEnds=surf.pants.map(l=>l.side.row.slice(236,244));
  const draw=(cols,rows,sx=112,sy=236)=>{
   const c=document.createElement('canvas');c.width=sx*cols;c.height=sy*rows;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   return {image:()=>c.toDataURL(),at(i,im,x0=112-sx/2,y0=12){
    const X=i%cols*sx,Y=Math.floor(i/cols)*sy;
    g.fillStyle=i%2?'#806670':'#9b7880';g.fillRect(X,Y,sx,sy);g.fillStyle='#5f4a55';g.fillRect(X,Y+244-y0,sx,sy);
    if(!im?.data)g.drawImage(im,x0,y0,sx,sy,X,Y,sx,sy);
    else g.putImageData(im,X-x0,Y-y0,x0,y0,sx,sy);
   }};
  };
  const sheet=draw(11,4),treads=draw(12,4,112,65),q=document.createElement('canvas').getContext('2d');
  const samples=[],bad=[],limits={top:256,bottom:0,minHead:99,maxHead:0,leastReach:99,mostReach:0,maxGap:0,maxSink:0,holes:0};
  const pixels=rig.cloth.texels;
  const render=p=>{rig.draw(q,0,0,75,p);};
  for(let j=0;j<4;j++)for(let i=0;i<11;i++){
   const d=(j>1?1:-1),yaw=(j%2===1?1-i/10:i/10)*d;
   const p=PixelPose.gait(j%2===1?.99+i*.145:3.4,j%2?.72:0,yaw,0,j%2?-2*d:0);
   render(p);sheet.at(j*11+i,rig.parts);
  }
  for(let i=0;i<48;i++){render(PixelPose.gait(Math.PI*i/24,1,1));treads.at(i,rig.parts,56,186);}
  const layers=surf.pants.map(({back:B,side:S})=>[B.row[B.end],S.row[S.end]]);
  const score=(p,j)=>{
   pixels.fill(0);surf.paint(surf.pants[j],p,0,j);
   const a=p.legs[j];let row=-1,l=224,r=0;
   for(let y=248;y>=175;y--){
    for(let x=46;x<178;x++)if(pixels[(y*224+x)*4+3]){
     if(row===-1)row=y;l=Math.min(x,l);r=Math.max(x,r);
    }
    if(row>=0)break;
   }
   const goal=243-Math.round(a.above*2),gap=goal-row;
   limits.maxGap=Math.max(limits.maxGap,gap);limits.maxSink=Math.max(limits.maxSink,-gap);
   if(gap!==0&&a.contact)bad.push([+a.at.toFixed(3),+p.yaw.toFixed(2),j,gap]);
   if(j===0&&p.yaw===1&&samples.length<48)samples.push([+a.at.toFixed(3),+a.ankle.z.toFixed(2),+a.roll.toFixed(2),row,l-112,r-112,goal]);
  };
  let frames=0;
  for(const yaw of [1,.85,.58,.37,.22,.05,0,-.36,-.6,-.85,-1])for(let f=0;f<48;f++){
   const p=PixelPose.gait(Math.PI*f/24,1,yaw);frames++;
   render(p);
   const band=(ya,yb)=>{
    let xl=224,xr=0,min=256,max=0;
    for(let y=ya;y<=yb;y++)for(let x=43;x<181;x++)if(pixels[(y*224+x)*4+3]){
     xl=Math.min(xl,x);xr=Math.max(xr,x);min=Math.min(min,y);max=Math.max(max,y);
    }
    return {width:xr-xl+1,lo:min,hi:max};
   };
   const head=band(12,53),arms=band(62,97);
   limits.top=Math.min(limits.top,head.lo);limits.bottom=Math.max(limits.bottom,head.lo);
   limits.minHead=Math.min(limits.minHead,head.width);limits.maxHead=Math.max(limits.maxHead,head.width);
   limits.leastReach=Math.min(limits.leastReach,arms.width);limits.mostReach=Math.max(limits.mostReach,arms.width);
   for(let y=30;y<140;y++)if(!band(y,y).width||band(y,y).width<6)limits.holes++;
   score(p,0);score(p,1);
  }
  return {bounds,layers,shoeEnds,samples,frames,limits,failures:bad.length,examples:bad.slice(0,9),sheet:sheet.image(),treads:treads.image()};
 });
 for(const k of ['sheet','treads']){save('continuous-'+k,result[k]);delete result[k];}
 fs.writeFileSync(path.join(out,'unified-body.json'),JSON.stringify(result,null,2));
 console.log(JSON.stringify({...result,samples:undefined,shoeEnds:undefined}));
 assert.deepEqual(errors,[]);assert.equal(result.failures,0,'full weight needs a supporting sole at ground height');
 assert.equal(result.limits.holes,0);
 assert.ok(result.limits.maxGap<2&&result.limits.maxSink<2);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
