'use strict';
// Record a sample from the live Canvas. No editing, scaling or motion changes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/local-20261218/water');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{Date.prototype.getMonth=()=>9;});
  await p.goto(process.env.AFTERGLOW_URL);
  await p.waitForSelector('body[data-scene-state="ready"][data-quality="detail"]');
  await p.click('#seat-action');
  await p.waitForSelector('body[data-action="seated"]');
  await p.click('#hide');await p.waitForTimeout(650);
  const result=await p.evaluate(async()=>{
   const canvas=document.createElement('canvas'),source=document.querySelector('#scene');
   canvas.width=1152;canvas.height=648;
   const g=canvas.getContext('2d',{alpha:false});
   const paint=()=>g.drawImage(source,642,419,1152,648,0,0,1152,648);
   paint();
   const stream=canvas.captureStream(60),mimeType='video/mp4;codecs=avc1.420020';
   const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:12500000}),chunks=[];
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   const done=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=reject;});
   let n=0,fish=false,start=performance.now(),frame;rec.start();
   await new Promise(resolve=>{
    const draw=ts=>{
     paint();n++;
     if(ts-start>3750&&!fish){LocalDebug.controller.fish({height:19,direction:1,position:.544});fish=true;}
     if(ts-start>9400){resolve();return;}
     frame=requestAnimationFrame(draw);
    };frame=requestAnimationFrame(draw);
   });
   rec.stop();await done;stream.getTracks().forEach(t=>t.stop());
   const blob=new Blob(chunks,{type:'video/mp4'});
   const v=document.createElement('video');v.muted=true;v.setAttribute('playsinline','');
   v.src=URL.createObjectURL(blob);document.body.append(v);
   await v.play();
   await new Promise(resolve=>setTimeout(resolve,480));
   const meta={size:blob.size,duration:v.duration,width:v.videoWidth,height:v.videoHeight,playback:v.currentTime,drawCount:n,fish,season:document.body.dataset.season};
   v.pause();URL.revokeObjectURL(v.src);
   const fr=new FileReader(),url=await new Promise((ok,no)=>{fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(blob);});
   return {meta,data:url.slice(url.indexOf(',')+1)};
  });
  console.log(result.meta,errors);assert.deepEqual(errors,[]);
  assert(result.meta.duration>9&&result.meta.duration<11&&result.meta.playback>.15&&result.meta.fish&&result.meta.width===1152);
  fs.writeFileSync(path.resolve(__dirname,'../../水面微澜-实录.mp4'),Buffer.from(result.data,'base64'));
  fs.writeFileSync(path.join(out,'video.json'),JSON.stringify(result.meta,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

