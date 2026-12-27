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
 const p=await setup(5);
 const row=await p.evaluate(()=>{
  el('[data-debug=koi]').click();step(30);
  const e=world.ecology,k=e.pond,raw=k.image.data,report=[];
  const a=document.createElement('canvas');a.width=996;a.height=348;const g=a.getContext('2d');
  g.imageSmoothingEnabled=false;g.fillStyle='#945e6f';g.fillRect(0,0,a.width,a.height);
  for(const f of e.model.shoal.fish){
   const id=f.id;
   let data=[];
   for(let i=0;i<3;i++){
    k.clear.fill(0);
    k.paint({...f,x:k.left+84,y:k.top+36,angle:0,depth:[.035,.34,.69][i],speed:6,bend:0,swing:i*1.9+.1},60);
    k.g.putImageData(k.image,0,0);
    g.drawImage(k.canvas,131,60,66,23,332*i,116*id,330,115);
    let x0=336,x1=0,body=0,exposed=0,red=0,gold=0,pearl=0;
    const widths=[];
    for(let x=130;x<205;x++){
     let width=0;
     for(let y=52;y<92;y++){
      const j=(y*336+x)*4;
      if(raw[j+3]<90)continue;
      x0=Math.min(x,x0);x1=Math.max(x,x1);
      let r=raw[j],g=raw[j+1],b=raw[j+2];
      if(r>186&&r-g>116&&b<113)red++;
      if(r>212&&g>=145&&g-b>70)gold++;
      if(r>193&&g>175&&b>135)pearl++;
      if(raw[j+3]>201)width++;
      exposed++;
     }
     widths[x]=width;body=Math.max(body,width);
    }
    const size=x1+1-x0;
    const n=Math.round(size*.68),narrow=widths[x1-n],greatest=Math.max(...widths.slice(x1-Math.round(size*.45),x1-3));
    data.push({size,body,red,gold,pearl,narrow,greatest,exposed});
   }
   report.push(data);
  }
  return {report,img:a.toDataURL()};
 });
 save("koi-scale",row.img);
 fs.writeFileSync(path.join(out,"koi-scale.json"),JSON.stringify(row.report,null,2));
 for(const [i,r] of row.report.entries()){
  const [near,mid,deep]=r;
  // Same pose, depth, palette and alpha cut as before the 80% request.
  // One raster sample of tolerance at either end of a translucent fin.
  const old=[[46,42,36],[45,41,35],[43,39,33]][i];
  for(const [j,depth] of r.entries())assert(Math.abs(depth.size-old[j]*.8)<=1.26,'projected length at '+i+'/'+j);
  assert(near.greatest/near.size<.18,'slender profile '+JSON.stringify(near));
  assert(near.narrow<=near.greatest*.61,'slender caudal peduncle');
  assert(i===1?near.gold>42:near.red>23&&near.pearl>12,JSON.stringify(near));
  assert(near.size>mid.size&&mid.size>deep.size&&near.exposed>deep.exposed);
 }
 assert.deepEqual(errors,[]);console.log('Three patterns with tapered bodies and three water depths.');

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
