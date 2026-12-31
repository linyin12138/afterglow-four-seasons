'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const dir=path.resolve(__dirname,'../verification/fireworks');
const target=process.env.AFTERGLOW_URL||pathToFileURL(path.resolve(__dirname,'../余晖-离线预览.html')).href;
const offline=target.startsWith('file:');
async function run(browser,width,height,fail=false){
 const mobile=width<=844;
 const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
 const errors=[],requests=[],result={width,height,fail};
 p.on('pageerror',e=>errors.push(e.message.slice(0,160)));p.on('request',r=>{if(r.url().includes('/lake-fire.mp3'))requests.push(1)});
 if(offline)await p.context().setOffline(true);
 if(fail)await p.route('**/lake-fire.mp3',r=>r.abort());
 p.setDefaultTimeout(7900);
 const hit=id=>p.locator('#'+id)[mobile?'tap':'click']();
 const tool=async id=>{await hit('more-tools');await hit(id)};
 try{
  await p.goto(target);await p.waitForSelector('body[data-scene-state="ready"]');
  await p.evaluate(()=>{
   const start=LakeReports.prototype.play,voice=LakeReports.voice;window.voices=[];
   LakeReports.prototype.play=function(fx){window.rpt=this;window.show=fx;return start.call(this,fx)};
   LakeReports.voice=function(ctx,bus,buf,cue,when){window.voices.push([cue.type,cue.at,when-ctx.currentTime,show.elapsed,cue.emitted]);return voice.call(this,ctx,bus,buf,cue,when)};
  });
  await p.waitForTimeout(430);assert.equal(requests.length,0);
  await hit('more-tools');assert(!await p.locator('#show-audio').isVisible());await hit('fireworks');
  if(fail){
   await p.waitForFunction(()=>window.rpt&&!rpt.enabled&&show.elapsed>.42);
   assert.equal(await p.getAttribute('#show-audio','aria-pressed'),'false');
   await p.unroute('**/lake-fire.mp3');await tool('show-audio');
  }
  await p.waitForFunction(()=>window.rpt?.buffer&&rpt.ctx.state==='running'&&window.voices.length>=1);
  result.timeline=await p.evaluate(()=>{
   const breaks=rpt.events.filter(e=>e.type==='break');
   const solo=show.shots.find(s=>s.solo&&s.at>10),last=show.shots.find(s=>s.last);
   const ring=show.shots.find(s=>s.cue===21.39);
   return {duration:LakeFireworks.duration,shots:show.shots.length,reports:breaks.length,
    missing:show.shots.filter(s=>breaks.filter(e=>e.emitted===s.at).length!==1).map(s=>s.at),
    premature:breaks.filter(e=>e.at<=e.emitted).length,
    intro:rpt.events.filter(e=>['rise','bank','break'].includes(e.type)&&e.emitted>=28&&e.emitted<36.5)
     .map(e=>[e.type,e.emitted]),
    leaks:rpt.events.filter(e=>e.type!=='water'&&[[28,32],[34.5,36.5]].some(([lo,hi])=>
     e.at<hi&&e.at+e.len/e.pitch>lo)).map(e=>[e.type,e.at]),
    late:[ring,solo,last].map(s=>{const e=breaks.find(e=>e.emitted===s.at);return [s.at,e?.at]})};
  });
  const {duration,reports,shots,missing,premature,late}=result.timeline;
  assert.equal(duration,76);assert.equal(reports,shots);assert.deepEqual(missing,[]);assert.equal(premature,0);
  assert.deepEqual(result.timeline.intro,[['rise',32]],'unexpected sound source in the pause');
  assert.deepEqual(result.timeline.leaks,[],'firework audio extended into the pause');
  assert.deepEqual(late.map(e=>e[0]),[36.5,62.12,68.6]);
  assert(late.every(([emitted,heard])=>heard>emitted&&heard<duration));
  result.clip=await p.evaluate(()=>[rpt.buffer.duration,rpt.next,rpt.voices.size,rpt.ctx.state]);
  assert(Math.abs(result.clip[0]-15)<.08);
  await p.waitForFunction(()=>rpt.graph.volume.gain.value>.65);
  result.alone=await p.evaluate(()=>rpt.graph.volume.gain.value);assert(result.alone>.60);
  if(!fail){
   await p.waitForFunction(()=>window.voices.some(v=>v[0]==='break'));
   await hit('detail');const t=await p.evaluate(()=>show.elapsed);
   await hit('song-toggle');await p.waitForFunction(()=>document.querySelector('#scene-music').currentTime>.14);
   assert(await p.evaluate(v=>show.elapsed===v&&rpt.paused&&!rpt.voices.size,t));
   await hit('close');await p.waitForFunction(()=>rpt.ducked&&show.elapsed>3.25);
   await p.waitForTimeout(220);result.underSong=await p.evaluate(()=>rpt.graph.volume.gain.value);
   assert(result.underSong>0&&result.underSong<.15);
   await tool('show-audio');assert.equal(await p.getAttribute('#show-audio','aria-pressed'),'false');
   await p.waitForTimeout(610);
   assert(await p.evaluate(()=>!rpt.active&&rpt.voices.size===0&&show.active&&!document.querySelector('#scene-music').paused));
   await tool('show-audio');await p.waitForFunction(()=>rpt.ctx.state==='running'&&rpt.ducked);
   await hit('detail');await hit('song-toggle');await hit('close');
   await p.waitForFunction(()=>!rpt.ducked&&rpt.graph.volume.gain.value>.63);
   await hit('season-auto');await p.waitForFunction(()=>rpt.ducked&&rpt.graph.volume.gain.value<.15);
   result.underJourney=await p.evaluate(()=>rpt.graph.volume.gain.value);
   await hit('season-auto');await p.waitForFunction(()=>!rpt.ducked&&rpt.graph.volume.gain.value>.61);
   await p.evaluate(()=>{window.frozenAt=show.elapsed;document.dispatchEvent(new Event('freeze'))});
   await p.waitForTimeout(175);assert(await p.evaluate(()=>show.elapsed===frozenAt&&rpt.paused&&!rpt.voices.size));
   await p.evaluate(()=>document.dispatchEvent(new Event('resume')));
   await p.waitForFunction(()=>!rpt.paused&&show.elapsed>window.frozenAt);
  }
  await tool('fireworks');await p.waitForFunction(()=>!show.active&&!rpt.active&&rpt.ctx.state==='suspended');
  assert(await p.evaluate(()=>rpt.voices.size===0&&rpt.graph.volume.gain.value<.002));
  result.voices=await p.evaluate(()=>window.voices.length);
  assert(await p.evaluate(()=>voices.every(v=>Math.abs(v[1]-v[3]-v[2])<.125)));
  await tool('fireworks');
  await p.waitForFunction(()=>show.elapsed>1.18&&rpt.voices.size>0);
  await p.evaluate(()=>{for(let i=0;i<30;i++)document.querySelector('#fireworks').click()});
  await p.waitForTimeout(200);assert(await p.evaluate(()=>show.active&&!show.stopping&&rpt.active));
  // Seek through the former end. Each late report must actually reach the
  // browser's audio graph, including after a failed fetch or rapid restart.
  for(const [index,[emitted,heard]] of late.entries()){
   const checkpoint=[35,48,64][index];
   await p.evaluate(t=>{show.elapsed=t},checkpoint);
   await p.waitForFunction(t=>show.elapsed>t&&rpt.lastTime>t,checkpoint);
   assert(await p.evaluate(()=>show.active&&rpt.active&&rpt.ctx.state==='running'));
   assert(await p.evaluate(t=>!voices.some(v=>v[0]==='break'&&v[4]===t),emitted),'a report arrived before the break');
   await p.evaluate(t=>{show.elapsed=t-.25},heard);
   await p.waitForFunction(t=>voices.some(v=>v[0]==='break'&&v[4]===t),emitted);
   assert.equal(await p.evaluate(t=>voices.filter(v=>v[0]==='break'&&v[4]===t).length,emitted),1,
    'a late report was played twice');
  }
  await p.evaluate(()=>{show.elapsed=LakeFireworks.duration-.09});
  await p.waitForFunction(()=>!show.active&&rpt.ctx.state==='suspended'&&!rpt.voices.size);
  assert(await p.evaluate(()=>!rpt.active&&rpt.graph.volume.gain.value<.002));
  assert.equal(requests.length,offline?0:fail?2:1);
  assert.deepEqual(errors,[]);result.passed=true;
  return result;
 }catch(e){
  console.error(width,height,'error',errors,await p.evaluate(()=>[window.rpt?.active,window.rpt?.paused,window.show?.elapsed,window.rpt?.ducked,window.rpt?.ctx?.state,window.rpt?.graph.volume.gain.value,document.body.dataset.sceneState]).catch(()=>[]));
  throw e;
 }finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const rows=[];
  for(const size of [[1280,720],[390,844],[320,568],[844,390],...(!offline?[[390,844,true]]:[])]){
   const r=await run(b,...size);rows.push(r);console.log(size,'PASS',r.voices);
  }
  fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,offline?'audio-offline.json':'audio-live.json'),JSON.stringify(rows,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,660));process.exitCode=1});
