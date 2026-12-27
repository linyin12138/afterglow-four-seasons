'use strict';
require('./scene-harness.cjs')(async({setup,dir,assert,path,fs,save})=>{
 const p=await setup(1920,1080,2);
 await p.waitForFunction(()=>d.quality==='detail',null,{polling:80});
 const meta=await p.evaluate(async()=>{
  el('#debug-auto-rest').click();m.walk.walkTo(725);play(8);
  const source=el('#scene'),c=document.createElement('canvas');
  c.width=768;c.height=480;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  const stream=c.captureStream(40);
  const r=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.420020',videoBitsPerSecond:3100000});
  const parts=[];r.ondataavailable=e=>parts.push(e.data);
  const ended=new Promise(resolve=>r.onstop=resolve);
  const start=performance.now();let last=start,trigger=false,stop=false,frames=0;
  const samples=new Set();
  r.start();
  while(performance.now()-start<86000){
   const now=performance.now(),age=(now-start)/1000;
   if(!trigger&&age>=.4){el('#pet-cat').click();trigger=true;}
   if(!stop&&age>=82){el('#pet-cat').click();stop=true}
   if(m.rest.visit?.lap===1&&!m.rest.visit.restLeft)samples.add(m.rest.visit.style);
   const dt=now-last;if(dt>1)play(dt/1000,.01667);last=now;
   ctx.drawImage(source,1280,800,384,240,0,0,768,480);frames++;
   await new Promise(done=>setTimeout(done,Math.max(0,start+frames*25-performance.now())));
  }
  r.stop();await ended;stream.getTracks().forEach(t=>t.stop());window.video=new Blob(parts,{type:'video/mp4'});
  const vid=document.createElement('video');vid.muted=true;vid.src=URL.createObjectURL(video);
  await new Promise((ok,bad)=>{vid.onloadeddata=ok;vid.onerror=bad});
  return {size:video.size,w:vid.videoWidth,h:vid.videoHeight,frames,samples:[...samples],active:m.rest.action};
 });
 assert(!meta.active&&meta.samples.length===6&&meta.w===768);
 const out=[];
 for(let i=0;i<meta.size;i+=1000000){
  const part=await p.evaluate(from=>new Promise(resolve=>{
   const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(video.slice(from,from+1000000));
  }),i);out.push(Buffer.from(part,'base64'));
 }
 fs.writeFileSync(path.join(dir,'pet.mp4'),Buffer.concat(out));
 save('clip',meta);console.log(meta);
}).catch(e=>{console.error(e);process.exitCode=1});
