'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const project=path.resolve(__dirname,'..'),output=path.resolve(project,'verification/waterlife/clips');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const counts=[];
 try {
  for(const [key,name,times] of [
    ['koi','荷下锦鲤-实录.mp4',[.32,3.1,6.3,9.8,12.4,15.6,19.3,22.8]],
    ['meadow','凤蝶访花与微风-实录.mp4',[.28,2.43,3.82,5.65,7.59,9.4,11,14]],
    ['walk','转身漫步与落座-实录.mp4',[1.2,3.6,5.62,6.01,6.92,9.31,10.3,13.02]],
    ['rest','面向夕阳-蹲起与漫步-实录.mp4',[.5,1.3,1.67,2.45,4.1,7.72,9.6,12.25]],
    ['balloons','气球放飞与小猫-实录.mp4',[.6,2.9,11.1,21.7]],
    ['spring','春蝶落发间-实录.mp4',JSON.parse(fs.readFileSync(path.join(output,'spring.json'))).events.map(([event,t])=>t+(event==='小猫追蝶'?1.93:event==='伙伴出现'?1.55:.53))],
    ['lake','水面微澜-实录.mp4',[.45,2.8,4.1,8.73]]]){
   const file=path.resolve(project,'../'+name);
   const page=await browser.newPage({viewport:{width:640,height:360}});
   try{
    await page.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:15000});
    await page.evaluate(()=>{const v=document.querySelector('video');v.pause();v.controls=false;v.muted=true;});
    const screenshots=[];
    for(const t of times){
     const current=await page.evaluate(time=>new Promise((ok,no)=>{
      const v=document.querySelector('video');v.onseeked=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(v.currentTime)));
      v.onerror=()=>no(new Error('decoder failed'));v.currentTime=time;
     }),t);assert(Math.abs(current-t)<.08);
     screenshots.push('data:image/png;base64,'+(await page.screenshot()).toString('base64'));
    }
    const proof=await page.evaluate(async frames=>{
     const c=document.createElement('canvas');c.width=1280;c.height=180*Math.ceil(frames.length/4);
     const g=c.getContext('2d');let unique=new Set();
     for(let i=0;i<frames.length;i++){
      const m=new Image;m.src=frames[i];await m.decode();const x=(i%4)*320,y=Math.floor(i/4)*180;g.drawImage(m,x,y,320,180);
      const pix=g.getImageData(x,y,320,180).data;let sum=0;
      for(let j=0;j<pix.length;j+=4)sum+=pix[j]+pix[j+1]+pix[j+2];
      if(sum<30*320*180)throw new Error('empty frame '+i);
      unique.add(sum);
     }
     return {unique:unique.size,duration:document.querySelector('video').duration,url:c.toDataURL()};
    },screenshots);
    assert(proof.unique===times.length,'Duplicate frames');
    fs.writeFileSync(path.join(output,key+'-clips.png'),Buffer.from(proof.url.split(',')[1],'base64'));
    counts.push({name,duration:proof.duration,times,unique:proof.unique,bytes:fs.statSync(file).size});
   }finally{await page.close();}
  }
  fs.writeFileSync(path.join(output,'readback.json'),JSON.stringify(counts,null,2));console.log(counts);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
