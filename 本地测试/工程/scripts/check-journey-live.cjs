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
 const {p,press,req}=await prepare(1280,720);
 await p.evaluate(()=>{
  window.checks={last:-1,peakDrift:0,backwards:0,measured:0,stalls:0,tick:0,ended:0,gap:0,clip:[]};
  const c=checks;
  document.addEventListener('waiting',e=>{if(e.target.id==='season-music'&&e.target.currentTime>.4)c.stalls++;},true);
  document.addEventListener('ended',e=>{if(e.target.id==='season-music')c.ended++;},true);
  const frame=ts=>{
   const a=q('#season-music');
   if(a&&!a.paused&&a.currentTime>0){
    const t=a.currentTime,v=+q('#season-range').value;
    if(c.tick)c.gap=Math.max(c.gap,ts-c.tick);
    c.tick=ts;
    if(v<c.last-.01)c.backwards++;
    if(t<90)c.peakDrift=Math.max(c.peakDrift,Math.abs(v*.3-t));
    c.measured++;c.last=v;
    if(!c.clip.length||t-c.clip.at(-1)[0]>=1.95)c.clip.push([+t.toFixed(3),v]);
   }
   if(!a?.ended)requestAnimationFrame(frame);
  };requestAnimationFrame(frame);
 });
 const rows=[];await press('#season-auto');
 for(const t of [.3,12,30,60,90,115,129.1]){
  await p.waitForFunction(n=>q('#season-music')?.currentTime>=n,t,{timeout:42500});
  const result=await p.evaluate(()=>{
   const m=world.ecology.model;
   return {...readScene(),stats:m.stats,flowerHeads:m.meadow.filter(f=>f.birth+.6*f.duration<m.ages[0]).length,
    snow:world.clock.snow,ice:world.clock.ice};
  });
  rows.push(result);console.log('At',t,result.seconds,result.slider,result.month,result.stats);
  if([12,30,60,90,115].includes(t))await p.screenshot({path:path.join(out,'song-'+t+'.png')});
 }
 await p.waitForFunction(()=>q('#season-auto')?.dataset.playback==='finished',null,{timeout:5500});
 await p.waitForTimeout(1600);
 const end=await p.evaluate(()=>({state:readScene(),checks}));console.log('Final',end.state);
 fs.writeFileSync(path.join(out,'journey-live.json'),JSON.stringify({rows,...end,requests:req.length,errors},null,2));
 for(const r of rows){assert.equal(r.state,'playing');assert(!r.loop&&r.other);assert(Math.abs(r.slider-Math.min(300,r.seconds/30*100))<1);}
 assert(rows[1].flowerHeads>5&&rows[2].stats.lotus>=1&&rows[3].stats.autumn>.75&&rows.at(-1).snow>.9);
 assert.equal(end.state.phase,3);assert.equal(end.state.slider,300);assert.equal(end.state.active,'false');assert.equal(end.state.paused,true);
 assert.equal(end.checks.ended,1);assert.equal(end.checks.backwards,0);assert(end.checks.peakDrift<.34);assert.deepEqual(errors,[]);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
