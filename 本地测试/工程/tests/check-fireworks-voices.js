'use strict';
// Render just the opening explosion using the shipped bank. Offline suspension
// sets repeatable cut points without timers, speakers, a server or a bundle.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const dist=path.resolve(__dirname,'../dist');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const page=await browser.newPage();
  await page.context().setOffline(true);
  for(const name of ['fireworks.js','firework-sound.js'])await page.addScriptTag({path:path.join(dist,name)});
  const rows=await page.evaluate(async src=>{
   const fx=new LakeFireworks();fx.start(2529);
   const main=LakeReports.plan(fx).find(c=>c.type==='break');
   const rows=[];
   for(const rate of [44100,48000]){
    const bank=await new OfflineAudioContext(2,1,rate).decodeAudioData(await new LakeReports(src).data());
    function engine(ctx){
     const sound=new LakeReports(src,()=>false);
     // Only control state and resume. All sound processing uses real nodes.
     sound.ctx=new Proxy(ctx,{get(target,key){
      if(key==='state')return 'running';
      if(key==='resume')return async()=>{};
      const value=target[key];return typeof value==='function'?value.bind(target):value;
     }});
     sound.graph=LakeReports.graph(ctx);sound.buffer=bank;
     return sound;
    }
    async function render(action){
     const ctx=new OfflineAudioContext(2,rate,rate);
     const sound=engine(ctx);
     sound.program=fx.shots;sound.events=[main];
     const arrival=.416;
     fx.elapsed=main.at-arrival;
     await sound.play(fx);
     const queue=ctx.suspend(.325),cut=ctx.suspend(action==='replace'?.51:.4);
     const audio=ctx.startRendering();
     await queue;
     fx.elapsed=main.at-arrival+ctx.currentTime;sound.tick(fx);
     await ctx.resume();await cut;
     fx.elapsed=main.at-arrival+ctx.currentTime;
     if(action==='pause')sound.pause();
     if(['stop','restart','replace'].includes(action))sound.stop();
     if(action==='replace')fx.elapsed=0;
     if(action==='restart'||action==='replace')await sound.play(fx);
     await ctx.resume();
     const data=await audio;
     clearTimeout(sound.closeTimer);
     return data.getChannelData(0);
    }
    const peak=(arr,start=0,end=1)=>arr.subarray(Math.round(rate*start),Math.round(rate*end)).reduce((p,s)=>Math.max(p,Math.abs(s)),0);
    async function resumeAtRest(){
     const ctx=new OfflineAudioContext(2,rate*3,rate),sound=engine(ctx);
     const show=new LakeFireworks();show.start(2529);show.jets=[];
     show.shots=[{...show.shots[0],start:25.1,up:2,at:27.1,splits:[]},
      {...show.shots[0],start:32,up:2.5,wait:2,at:36.5,solo:false,type:'ring',splits:[]}];
     sound.program=show.shots;
     sound.events=LakeReports.plan(show).filter(c=>c.type!=='water');
     show.elapsed=27.55;await sound.play(show);
     const pause=ctx.suspend(.14),resume=ctx.suspend(2),rendering=ctx.startRendering();
     await pause;show.elapsed+=ctx.currentTime;sound.pause();
     await ctx.resume();await resume;sound.resume();sound.tick(show);
     await ctx.resume();
     const data=(await rendering).getChannelData(0);
     return {before:peak(data,2,2.24),during:peak(data,2.33,3)};
    }
    const control=await render('control'),restart=await render('restart');
    rows.push({rate,hold:await resumeAtRest(),control:peak(control),stop:peak(await render('stop')),pause:peak(await render('pause')),
     restartRatio:peak(restart,.416,.465)/peak(control,.416,.465),oldTail:peak(await render('replace'),.62)});
   }
   return rows;
  },'data:audio/mpeg;base64,'+fs.readFileSync(path.join(dist,'assets/lake-fire.mp3')).toString('base64'));
  console.log(JSON.stringify(rows,null,2));
  for(const r of rows){
   assert(r.hold.before>.005&&r.hold.during<1e-6,'pause must move the upcoming rest with the scene');
   assert(r.control>.2,'control must be audible');
   assert.equal(r.stop,0,'no attack after stop');
   assert.equal(r.pause,0,'no attack after pause');
   assert(r.restartRatio>.85&&r.restartRatio<1.15,'one attack after restart');
   assert(r.oldTail<.0001,'previous bank reflection must fade out independently');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
