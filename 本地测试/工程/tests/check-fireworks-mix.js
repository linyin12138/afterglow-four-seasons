'use strict';
// Standalone measurement of the shipped bank and graph. This needs no
// server or built app bundle and does not write recordings to the project.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const dist=path.resolve(__dirname,'../dist');
const Reports=require('../dist/firework-sound');
const bytes=fs.readFileSync(path.join(dist,'assets/lake-fire.mp3'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const page=await browser.newPage();
  await page.context().setOffline(true);
  for(const name of ['fireworks.js','firework-sound.js'])await page.addScriptTag({path:path.join(dist,name)});
  const rows=await page.evaluate(async src=>{
   const engine=new LakeReports(src);
   const db=power=>Math.round(1000*Math.log10(Math.max(1e-12,power)))/100;
   const rows=[];
   for(const [rate,seed] of [[48000,2529],[44100,75321]]){
    const fx=new LakeFireworks();fx.start(seed);
    const plan=LakeReports.plan(fx);
    const bank=await new OfflineAudioContext(2,1,rate).decodeAudioData(await engine.data());
    const report=plan.find(c=>c.type==='break'),rise=plan.find(c=>c.type==='rise');
    // Look for a single clear front instead of two equally loud snaps in
    // the first 150 ms. This reads the decoded samples, independent of seed pitch.
    const attacks=[...new Set(plan.filter(c=>c.type==='break').map(c=>c.offset))].map(offset=>{
     const peak=(a,b)=>bank.getChannelData(0).subarray(Math.round(rate*(offset+a)),Math.round(rate*(offset+b)))
       .reduce((p,v)=>Math.max(p,Math.abs(v)),0);
     return db((peak(.064,.15)/peak(0,.038))**2);
    });
    async function measure(types,music=false){
     const ctx=new OfflineAudioContext(2,rate*LakeFireworks.duration,rate);
     const graph=LakeReports.graph(ctx);
     graph.volume.gain.value=LakeReports.level(music);
     for(const c of plan)if(!types||types.includes(c.type))LakeReports.voice(ctx,graph.bus,bank,c,c.at);
     const data=await ctx.startRendering(),l=data.getChannelData(0),r=data.getChannelData(1);
     let peak=0,ss=0,side=0;
     for(let i=0;i<l.length;i++){
      peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
      ss+=l[i]**2+r[i]**2;side+=(l[i]-r[i])**2;
     }
     function segment(at,duration){
      const start=Math.round(at*rate),count=Math.round(duration*rate);
      let power=0;
      for(let i=start;i<start+count;i++)power+=l[i]**2+r[i]**2;
      return db(power/(2*count));
     }
     return {peak:db(peak**2),rms:db(ss/(2*l.length)),side:db(.5*side/ss),
      burn:segment(rise.at+.4,.8),first:segment(report.at,.1),last:segment(data.duration-.1,.1)};
    }
    const mix=await measure();
    const row={rate,seed,duration:bank.duration,mix,attacks};
    // Render effects alone on either side of the two rests. Check samples
    // through the complete graph, including its echoes and limiter delay.
    const quiet=new OfflineAudioContext(2,rate*16,rate);
    const scene=LakeReports.graph(quiet);scene.volume.gain.value=1;
    for(const c of plan)if(c.type!=='water'&&c.at>23&&c.at<39)
     LakeReports.voice(quiet,scene.bus,bank,c,c.at-23);
    const fxOnly=await quiet.startRendering();
    const peak=(a,b)=>Math.max(...[0,1].map(channel=>fxOnly.getChannelData(channel)
      .subarray(Math.round((a-23)*rate),Math.round((b-23)*rate)).reduce((v,x)=>Math.max(v,Math.abs(x)),0)));
    row.rests=[peak(28,32),peak(34.5,36.5)];
    row.flight=peak(32,34.5);row.surprise=peak(36.5,38);
    if(rate===48000){
     row.main=await measure(['break']);
     row.cracks=await measure(['stars','embers']);
     row.echo=await measure(['return']);
     row.music=await measure(null,true);
    }
    rows.push(row);
   }
   return rows;
  },'data:audio/mpeg;base64,'+bytes.toString('base64'));
  console.log(JSON.stringify(rows,null,2));
  for(const {rate,duration,mix,attacks,rests,flight,surprise} of rows){
   assert(rests.every(v=>v<1e-6)&&flight>.05&&surprise>.4,'silent rests surround one flight before the reveal');
   assert(attacks.every(delta=>delta<-2),'one decisive pressure front per attack at '+rate);
   assert(Math.abs(duration-15)<.08);
   assert(mix.peak>-5&&mix.peak<-1,'peak headroom at '+rate);
   assert(mix.rms>-25&&mix.rms<-16,'full level at '+rate);
   assert(mix.side>-16&&mix.side<-3,'stereo energy at '+rate);
   assert(mix.burn>-38&&mix.burn<mix.first-9,'audible ascent before main');
   assert(mix.last<-55,'tail ends cleanly');
  }
  const {mix,main,cracks,echo,music}=rows[0];
  for(const track of [cracks,echo]){
   assert(track.rms>-53&&track.rms<main.rms-9,'main dominates quieter details');
   assert(track.peak<main.peak-7,'secondary transients stay below main reports');
  }
  assert(Math.abs(music.rms-mix.rms-20*Math.log10(Reports.level(true)/Reports.level(false)))<.2,'song priority');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});

