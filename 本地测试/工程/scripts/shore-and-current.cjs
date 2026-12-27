'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../verification/waterlife'),out=path.join(root,process.env.WATER_OLD?'original':'revised');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
try {
 const p=await b.newPage({viewport:{width:1440,height:810}}),errors=[];p.on('pageerror',err=>errors.push(err.message));
 await p.goto(process.env.AFTERGLOW_URL);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail');
 await p.evaluate(async()=>{
  const img=new Image();img.src=window.PIXEL_ASSETS?.background||'assets/dusk-ready.png';await img.decode();
  const base=document.createElement('canvas');base.width=960;base.height=540;base.getContext('2d').drawImage(img,0,0);
  SeasonWorld.prototype.connectUI=function(){};window.bank=new SeasonWorld(base);
  window.sea=new LakeSurface();window.checkCanvas=document.createElement('canvas');checkCanvas.width=960;checkCanvas.height=540;checkCanvas.getContext('2d',{willReadFrequently:true});
 });
 const results=[];
 for(const i of [0,1,2,3]){
  const {metrics,url}=await p.evaluate(index=>{
   const world=bank.fork(index),c=checkCanvas,g=c.getContext('2d');
   const render=t=>{g.drawImage(world.canvas,0,0);sea.draw(g,world,null,0,0,1,t);
    return g.getImageData(0,0,960,540).data};
   const old=render(23),a=render(23.88);
   const lum=(buf,x,y)=>buf[4*(y*960+x)+1]*.6+buf[4*(y*960+x)]*.24+buf[4*(y*960+x)+2]*.16;
   const motion=(x,y,w,h)=>{let sum=0,changed=0;for(let j=y;j<y+h;j++)for(let k=x;k<x+w;k++){const d=Math.abs(lum(old,k,j)-lum(a,k,j));sum+=d;if(d>2)changed++}return{mean:+(sum/(w*h)).toFixed(3),changed}};
   let worst=0,at=0,full=0;for(let j=306;j<=346;j++){
    let sum=0,num=0;for(let k=0;k<960;k++){let d=lum(a,k,j)-lum(a,k,j-1);sum+=d;if(Math.abs(d)>22)num++;}
    if(Math.abs(sum/960)>worst){worst=Math.abs(sum/960);at=j}full=Math.max(full,num);
   }
   const metrics={season:index,worst:+worst.toFixed(2),at,full,bank:motion(213,328,595,16),sun:motion(574,355,49,73),tower:motion(698,356,24,67),ripples:motion(260,362,185,83),ice:motion(790,356,95,76)};
   return{metrics,url:c.toDataURL()};
  },i);results.push(metrics);console.log(i,metrics.worst,metrics.at,metrics.full,metrics.sun.mean,metrics.tower.mean,metrics.ripples.mean);
  fs.writeFileSync(path.join(out,'season-'+i+'.png'),Buffer.from(url.split(',')[1],'base64'));
 }
 fs.writeFileSync(path.join(out,'current.json'),JSON.stringify({results,errors},null,2));
 assert.deepEqual(errors,[]);for(const m of results){
  assert(m.worst<8&&m.full<300,'no light strips at the mountain or shore');assert.equal(m.bank.changed,0);
  assert(m.sun.mean>(m.season===3?2:5),'sunlight breaks into moving glints');
  assert(m.tower.mean>(m.season===3?1.2:3),'reflection follows the moving water');
  if(m.season===3)assert.equal(m.ice.changed,0);else assert(m.ripples.mean>1.4);
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
