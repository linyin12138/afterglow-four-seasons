const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];

const address=process.env.AFTERGLOW_URL;
try{
 const starts=[],results=[],ids=['spring','summer','autumn','winter'],dur=[250.436,251.037,223.556,251.22];
 // Check the actual launch selection at the spring, summer and autumn
 // boundaries. In autumn the panorama must not reset an active song.
 for(const [month,i] of [[2,0],[5,1],[8,2]]){
  const p=await browser.newPage({viewport:{width:1280,height:720}}),requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^http.*\.m4a/.test(r.url()))requests.push(r.url().split('/').pop());});
  if(address.startsWith('file:'))await p.context().setOffline(true);
  await p.addInitScript(m=>{Date.prototype.getMonth=()=>m;window.q=s=>document.querySelector(s);},month);
  await p.goto(address);await p.waitForSelector('body[data-scene-state="ready"]');
  await p.click('#detail');
  assert(!requests.length && await p.evaluate(()=>q('#scene-music').paused));
  await p.click('#song-toggle');
  await p.waitForFunction(()=>q('#scene-music').currentTime>.15);
  await p.click('#close');
  const row=await p.evaluate(()=>{const a=q('#scene-music');return {track:a.dataset.track,d:a.duration,label:q('#song-toggle').getAttribute('aria-description'),slider:+q('#season-range').value};});
  assert(row.track===ids[i]&&row.slider===100*i&&Math.abs(row.d-dur[i])<.045);
  assert(new Set(requests).size<=1);
  if(i===2){
   await p.evaluate(()=>{q('#scene-music').currentTime=78;});await p.click('#four-view');
   await p.waitForTimeout(450);
   const v=await p.evaluate(()=>{const a=q('#scene-music');return [a.currentTime,a.dataset.track,a.paused]});
   assert(v[0]>78 && v[1]==='autumn' && !v[2]);row.keptTime=v[0];
  }
  starts.push(row);await p.close();
 }
 for(const [w,h] of [[1280,720],[390,844],[320,568]]){
  const mob=w<800,p=await browser.newPage({viewport:{width:w,height:h},hasTouch:mob,isMobile:mob,deviceScaleFactor:mob?2:1});
  let files=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^http.*\.m4a/.test(r.url()))files.push(r.url().split('/').pop());});
  if(address.startsWith('file:'))await p.context().setOffline(true);
  await p.addInitScript(()=>{Date.prototype.getMonth=()=>11;window.q=s=>document.querySelector(s);});
  await p.goto(address);await p.waitForSelector('body[data-scene-state="ready"]');
  const click=s=>mob?p.tap(s):p.click(s);
  const read=()=>p.evaluate(()=>{const a=q('#scene-music'),b=q('#song-toggle');return{at:a.currentTime,track:a.dataset.track,d:a.duration,loop:a.loop,paused:a.paused,pressed:b.ariaPressed,title:b.getAttribute('aria-description'),sources:document.querySelectorAll('audio').length,error:a.error?.code,scene:document.body.dataset.sceneState};});
  const plays=async i=>{
   await p.waitForFunction(()=>{const a=q('#scene-music');return !a.paused&&a.currentTime>.12&&Number.isFinite(a.duration);},null,{timeout:6700});
   const v=await read();assert.equal(v.track,ids[i]);assert(Math.abs(v.d-dur[i])<.045);assert(!v.error&&v.loop&&v.pressed==='true'&&v.sources===1);
   return v;
  };
  const initial=await read();assert(initial.paused&&!initial.at&&!files.length);
  await click('#detail');await click('#song-toggle');const winter=await plays(3);
  await click('#close');
  const cycle=[];
  for(const i of [0,1,2,3]){
   await click('[data-season="'+i+'"]');cycle.push(await plays(i));
   await p.evaluate(()=>{const a=q('#scene-music');a.currentTime=a.duration-.24;});
   await p.waitForFunction(()=>q('#scene-music').currentTime<1.0&&!q('#scene-music').paused,null,{timeout:3000});
  }
  await click('#four-view');const quad=await plays(2);
  await p.waitForFunction(()=>document.body.dataset.seasonReveal==='1.000',null,{timeout:7500});
  await click('#detail');await click('#song-toggle');const stop=await read();assert(stop.paused&&stop.at===0);
  await click('#song-toggle');const qSong=await plays(2);await click('#close');
  await click('#four-view');await plays(3);
  await p.waitForFunction(()=>document.body.dataset.seasonReveal==='0.000',null,{timeout:7500});
  const scrub=await p.evaluate(()=>{
   const a=q('#season-range'),b=q('#scene-music');const before=b.src;
   for(const x of [300,225,143,0,62,208,130,98]){a.value=x;a.dispatchEvent(new Event('input',{bubbles:true}));}
   const unchanged=b.src===before;a.dispatchEvent(new Event('change',{bubbles:true}));return unchanged;
  });
  assert(scrub,'scrubbing should not load intermediate songs');
  const summer=await plays(1);
  await p.evaluate(()=>{for(const i of [2,3,0,1,3,1,0])q('[data-season="'+i+'"]').click();});
  const final=await plays(0);
  await click('#detail');await click('#song-toggle');await click('#close');await click('[data-season="3"]');
  await p.waitForTimeout(210);const idle=await read();assert(!idle.at&&idle.paused&&idle.pressed==='false'&&idle.scene==='ready');
  results.push({w,winter,cycle,quad,qSong,stop,summer,scrub,final,idle,files});console.log(w,'PASS',cycle.map(x=>x.track),quad.track);
  await p.close();
 }
 fs.writeFileSync(path.join(out,'season-card.json'),JSON.stringify({errors,results,starts},null,2));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
