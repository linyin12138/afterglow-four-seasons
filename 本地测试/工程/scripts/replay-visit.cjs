'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
  const p=await b.newPage();
  await p.setContent('<input type=file><video playsinline muted></video>');
  await p.locator('input').setInputFiles(path.resolve(process.argv[2]));
  const info=await p.evaluate(async()=>{
    const v=document.querySelector('video');v.src=URL.createObjectURL(document.querySelector('input').files[0]);
    await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=no});
    v.playbackRate=.25;
    return [v.videoWidth,v.videoHeight,v.duration];
  });
  console.log('Video',info);
  const dir=path.resolve(process.argv[3]);
  fs.mkdirSync(dir,{recursive:true});
  for(const action of process.argv.slice(4)){
   const [id,start,dt,n,cols,zoom=1,l=112,t=8,w=410,h=412]=action.split(':').map((v,i)=>i?+v:v);
   const result=await p.evaluate(async({start,dt,n,cols,l,t,w,h,zoom})=>{
    const v=document.querySelector('video'),c=document.createElement('canvas'),ctx=c.getContext('2d');
    const W=Math.round(w*zoom),H=Math.round(h*zoom);
    c.width=W*cols;c.height=(H+16)*Math.ceil(n/cols);
    ctx.fillStyle='#372732';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#f3d5b5';ctx.font='12px monospace';
    for(let i=0;i<n;i++){
      const s=Math.min(v.duration-.03,start+i*dt);
      await new Promise((r,e)=>{v.onseeked=r;v.onerror=e;v.currentTime=s});
      const x=W*(i%cols),y=(H+16)*Math.floor(i/cols);
      ctx.drawImage(v,l,t,w,h,x,y,W,H);
      ctx.fillText(s.toFixed(3)+' s',x+6,y+H+12);
    }
    return c.toDataURL('image/jpeg',.94).split(',')[1];
   },{start,dt,n,cols,l,t,w,h,zoom});
   fs.writeFileSync(path.join(dir,id+'.jpg'),Buffer.from(result,'base64'));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
