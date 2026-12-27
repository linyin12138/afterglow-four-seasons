const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];

const address=process.env.AFTERGLOW_URL;
async function prepare(width,height,month=11){
 const mobile=width<900,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
 const req=[];page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(r.url().includes('season-journey.mp3'))req.push(r.url());});
 if(address.startsWith('file:'))await page.context().setOffline(true);
 await page.addInitScript(n=>{
  Date.prototype.getMonth=()=>n;
  window.q=s=>document.querySelector(s);
  window.previews=0;
  window.tapSeason=()=>q('#season-auto').click();
  window.readScene=()=>{
   const a=q('#season-music'),b=q('#season-auto'),s=q('#scene-music');
   return {phase:window.world?.clock.phase,slider:+q('#season-range').value,caption:b.title,active:b.getAttribute('aria-pressed'),state:b.dataset.playback,month:document.body.dataset.season,src:a?.currentSrc?.slice(0,15),seconds:a?.currentTime,duration:a?.duration,paused:a?.paused,loop:a?.loop,other:s.paused,count:document.querySelectorAll('audio').length};
  };
 },month);
 await page.goto(address);await page.waitForSelector('body[data-scene-state="ready"][data-quality="detail"]',{timeout:20000});
 await page.evaluate(()=>{
  const f=SeasonWorld.prototype.step;
  SeasonWorld.prototype.step=function(...args){if(this.journey)window.world=this;return f.apply(this,args);};
 });
 await page.waitForFunction(()=>!!window.world);
 await page.waitForTimeout(300);
 assert.equal(req.length,0);assert.equal((await page.evaluate(()=>readScene())).count,1);
 return {p:page,req,press:selector=>mobile?page.tap(selector):page.click(selector)};
}
try{
 const results=[];
 for(const [width,height,month] of [[1280,720,11],[390,844,5],[320,568,2]]){
  const {p,press,req}=await prepare(width,height,month);
  const read=()=>p.evaluate(()=>readScene()),started=async(seconds=.18)=>p.waitForFunction(t=>q('#season-auto').dataset.playback==='playing'&&q('#season-music').currentTime>t,seconds,{timeout:7500});
  const initial=await read();assert.equal(initial.state,'idle');
  await press('[data-season="2"]');
  await p.evaluate(()=>{const r=q('#season-range');r.value='176';r.dispatchEvent(new Event('input'));});
  assert.equal((await read()).count,1);assert.equal(req.length,0);
  await press('#season-auto');await started();
  const start=await read();
  assert(start.phase<.12&&start.slider<12&&start.duration>129&&start.duration<131&&!start.loop);
  if(address.startsWith('file:'))assert(start.src.startsWith('data:audio/mpeg'));
  await press('#season-auto');const paused=await read();assert.equal(paused.state,'paused');
  await p.waitForTimeout(360);const still=await read();assert(still.paused);assert.equal(still.slider,paused.slider);
  await press('#season-auto');await started(still.seconds+.15);
  const marks=[];
  for(const sec of [15,30,45,60,75,90,104]){
   await p.evaluate(t=>{q('#season-music').currentTime=t;},sec);
   await p.waitForFunction(t=>{const a=q('#season-music');return !a.seeking&&a.currentTime>=t&&Math.abs(world.clock.phase-Math.min(a.currentTime/30,3))<.007;},sec);
   const hit=await read();
   assert(Math.abs(hit.slider-Math.min(300,hit.seconds/.3))<.85,JSON.stringify(hit));
   marks.push([hit.seconds,hit.slider,hit.phase]);
  }
  await p.evaluate(()=>{q('#season-music').currentTime=q('#season-music').duration-.34;});
  await p.waitForFunction(()=>q('#season-auto').dataset.playback==='finished');
  await p.waitForTimeout(170);
  const last=await read();assert(last.paused&&!last.loop&&last.phase===3&&last.slider===300&&last.active==='false');
  await press('#season-auto');await started(.12);
  const again=await read();assert(again.seconds<2&&again.slider<9);
  await press('[data-season="2"]');const manual=await read();
  assert.equal(manual.state,'idle');assert(manual.paused&&manual.slider===200&&manual.seconds<.05);
  await press('#season-auto');await started(.07);
  await p.evaluate(()=>{const r=q('#season-range');r.value='148';r.dispatchEvent(new Event('input'));});
  const slider=await read();assert(slider.state==='idle'&&slider.paused&&slider.slider===148);
  await press('#season-auto');await started(.1);
  await press('#detail');await press('#song-toggle');
  await p.waitForFunction(()=>!q('#scene-music').paused&&q('#scene-music').currentTime>.13);
  const card=await read();assert(card.paused&&!card.other&&card.state==='paused');
  await press('#close');await press('#season-auto');await started(card.seconds+.14);
  const resumed=await read();assert(resumed.other&&!resumed.paused&&resumed.count===2);
  await press('#four-view');await p.waitForTimeout(420);
  const quad=await read();assert(quad.seconds>resumed.seconds&&quad.state==='playing');
  await p.evaluate(()=>tapSeason());await p.evaluate(()=>{for(let i=0;i<10;i++)tapSeason();});
  await p.waitForTimeout(260);
  const final=await read();assert(final.paused&&final.other&&final.active==='false'&&final.count===2);
  results.push({width,initial,start,paused,marks,last,manual,slider,card,resumed,quad,final,requests:req.length});
  console.log('PASS',width,marks.length,start.duration,final.state);
  await p.close();
 }
 let fileFail=null;
 if(!address.startsWith('file:')){
  const {p,press}=await prepare(1280,720);
  await p.route('**/season-journey.mp3',r=>r.abort());
  await press('#season-auto');await p.waitForFunction(()=>q('#season-auto').dataset.playback==='error',null,{timeout:5800});
  fileFail=await p.evaluate(()=>({...readScene(),scene:document.body.dataset.sceneState,toast:q('#toast').textContent}));
  assert(fileFail.scene==='ready'&&fileFail.toast.includes('四季音乐'));
  await p.unroute('**/season-journey.mp3');await press('#season-auto');
  await p.waitForFunction(()=>q('#season-music').currentTime>.14&&q('#season-auto').dataset.playback==='playing',null,{timeout:5000});
  await p.close();
 }
 fs.writeFileSync(path.join(out,'season-song.json'),JSON.stringify({results,fileFail,errors},null,2));
 assert.deepEqual(errors,[]);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
