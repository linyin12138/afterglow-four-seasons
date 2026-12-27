'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const here=path.dirname(path.resolve(process.argv[2]));
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const p=await b.newPage();
  await p.setContent('<input type=file><video playsinline muted></video>');
  await p.locator('input').setInputFiles(path.resolve(process.argv[2]));
  const report=await p.evaluate(async()=>{
   const video=document.querySelector('video'),canvas=document.createElement('canvas');
   canvas.width=264;canvas.height=222;
   const g=canvas.getContext('2d',{willReadFrequently:true});
   const frames=[];
   let last=null;
   const sample=(now,data)=>{
    g.drawImage(video,360,204,264,222,0,0,264,222);
    const current=g.getImageData(0,0,264,222).data;
    const diff=(x0,y0,w,h)=>{
     if(!last)return 0;
     let total=0;
     for(let y=y0;y<y0+h;y+=2)for(let x=x0;x<x0+w;x+=2){
      const i=(y*264+x)*4;
      total+=Math.abs(current[i]-last[i])+Math.abs(current[i+1]-last[i+1])+Math.abs(current[i+2]-last[i+2]);
     }
     return Math.round(4000*total/(w*h*3))/1000;
    };
    frames.push({t:+data.mediaTime.toFixed(4),face:diff(108,15,80,64),lap:diff(70,70,156,96),feet:diff(84,192,120,14),count:data.presentedFrames});
    last=current;
    if(!video.ended)video.requestVideoFrameCallback(sample);
   };
   video.src=URL.createObjectURL(document.querySelector('input').files[0]);
   const end=new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=reject});
   video.playbackRate=.25;video.requestVideoFrameCallback(sample);
   const now=performance.now();
   await video.play();await end;
   const seated=frames.filter(a=>a.t>6.72&&a.t<33.17);
   const peaks=field=>seated.slice().sort((a,b)=>b[field]-a[field]).slice(0,6).map(o=>[o.t,o[field]]);
   return {speed:video.playbackRate,time:(performance.now()-now)/1000,duration:video.duration,
    delivered:frames.length,decoded:video.getVideoPlaybackQuality().totalVideoFrames,
    feet:peaks('feet'),lap:peaks('lap'),face:peaks('face'),frames};
  });
  fs.writeFileSync(path.join(here,'review.json'),JSON.stringify(report));
  delete report.frames;
  console.log(report);
  assert.equal(report.speed,.25);assert(report.delivered>800&&report.duration>35&&report.time>=138);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
