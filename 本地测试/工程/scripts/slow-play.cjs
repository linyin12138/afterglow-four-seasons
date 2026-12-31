'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),url=pathToFileURL(path.resolve(process.env.GALLERY_DIR||path.join(__dirname,'../..'),'余晖-动作放大镜.html')).href;
 const reports=[],errors=[],tag=process.env.MOTION_PASS||'post';
 const save=()=>fs.writeFileSync(path.resolve(__dirname,'../verification/motion/play-'+tag+'.json'),JSON.stringify({reports,errors},null,2));
 try{
  const p=await b.newPage({viewport:{width:1300,height:950}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  const directory=process.env.MOTION_DIR||'current';
  const ids=(process.env.REPLAY_CLIPS||'').split(',').filter(Boolean);
  const all=await p.evaluate(()=>clips);
  if(directory!=='current')for(const c of all.filter(c=>!c.src&&ids.includes(c.id)))c.total=JSON.parse(fs.readFileSync(path.resolve('verification/motion',directory,c.id+'.json'))).total;const chosen=all.filter(({id})=>!ids.length||ids.includes(id));assert(chosen.length>0);
  // Verify the actual player controls first, including seeking while paused.
  for(const [w,h] of [[1280,860],[390,844],[844,390]]){
   await p.setViewportSize({width:w,height:h});
   for(const id of ['lap','pounce','walk']){
    await p.locator('nav button').nth(all.findIndex(c=>c.id===id)).click();
    await p.selectOption('#speed','.25');await p.selectOption('#zoom','2');
    await p.waitForFunction(()=>!v.paused&&!v.seeking&&v.readyState>=2&&v.currentTime>.095);
    const sample=await p.evaluate(()=>[v.currentTime,v.playbackRate,area.getBoundingClientRect().width,document.body.scrollWidth]);
    assert.equal(sample[1],.25);assert(sample[3]<=w);
    await p.click('#pause');const a=await p.evaluate(()=>shown);
    await p.click('#next');await p.waitForFunction(()=>!v.seeking);assert.equal(await p.evaluate(()=>shown),a+1);
    await p.click('#prev');await p.waitForFunction(()=>!v.seeking);assert.equal(await p.evaluate(()=>shown),a);
    await p.click('#marks button:last-child');await p.waitForFunction(()=>!v.paused&&!v.seeking&&v.currentTime>1);
   }
  }
  await p.setViewportSize({width:1510,height:1070});
  await p.evaluate(()=>{v.pause();document.querySelector('main').hidden=true;document.body.style.display='grid';document.body.style.gridTemplateColumns='1fr 1fr';});
  await p.exposeFunction('receipt',row=>{reports.push(row);console.log(row.id,row.last,row.callbacks,row.skipped,row.regressions);save()});
  // Replay the encoded movies at half speed. Count submitted frames separately
  // from decoded frames, since several streams may miss a compositor callback.
  await p.evaluate(async ({chosen,directory,concurrency})=>{
   const queue=chosen.slice().sort((a,b)=>b.total-a.total);
   const run=async()=>{
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.width=720;v.height=496;
    v.style.cssText='width:720px;height:496px;object-fit:contain';document.body.append(v);
    for(let c;(c=queue.shift());){
     const record={id:c.id,total:c.total,last:-1,callbacks:0,skipped:0,regressions:0,gaps:[]};
     await new Promise((ok,bad)=>{
      const deadline=setTimeout(()=>bad(Error(c.id+' timeout')),c.total*55+6000);
      let slot;
      const take=(t,meta)=>{
       const frame=Math.round(meta.mediaTime*60);if(frame<record.last)record.regressions++;
       if(frame>record.last+1)record.gaps.push([record.last,frame,v.getVideoPlaybackQuality().droppedVideoFrames]);
       record.skipped+=Math.max(0,frame-record.last-1);record.last=frame;record.callbacks++;
       slot=v.requestVideoFrameCallback(take);
      };
      v.onended=()=>{v.cancelVideoFrameCallback(slot);clearTimeout(deadline);record.duration=v.duration;record.rate=v.playbackRate;const quality=v.getVideoPlaybackQuality();record.decoded=quality.totalVideoFrames;record.dropped=quality.droppedVideoFrames;ok()};
      v.onerror=()=>bad(Error('decode '+c.id));v.src=c.src||'./工程/verification/motion/'+directory+'/'+c.id+'.mp4';
      v.defaultPlaybackRate=.5;v.playbackRate=.5;slot=v.requestVideoFrameCallback(take);v.play().catch(bad);
     });
     await receipt(record);
    }
   };
   await Promise.all(Array.from({length:Math.min(concurrency,queue.length)},run));
  },{chosen,directory,concurrency:Math.max(1,Number(process.env.REPLAY_CONCURRENCY)||2)});
  assert.equal(reports.length,chosen.length);
  for(const r of reports){assert(Math.abs(r.duration-r.total/60)<.03&&r.rate===.5&&r.last>=r.total-3&&r.regressions===0,JSON.stringify(r))}
  assert.deepEqual(errors,[]);
 }finally{save();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
