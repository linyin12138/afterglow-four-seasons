'use strict';
// Let the unmodified media element reach its loop point in real time. No seek, playbackRate, virtual timer or forced pose.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/whole-20261225',process.env.WHOLE_STAGE||''),log={screens:[],errors:[],requests:[],passed:false};
(async()=>{
 const b=await chromium.launch({headless:true,args:['--mute-audio'],executablePath:process.env.BROWSER_EXECUTABLE});
 const p=await b.newPage({viewport:{width:1366,height:768}});
 fs.mkdirSync(out,{recursive:true});const save=()=>fs.writeFileSync(path.join(out,'endurance.json'),JSON.stringify(log,null,2));
 try{
  p.on('pageerror',e=>log.errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))log.requests.push(r.url())});
  await p.addInitScript(()=>{Date.prototype.getMonth=()=>11});
  const supplied=process.env.AFTERGLOW_URL;
  const local=supplied&&supplied.startsWith('file:')?supplied:require('node:url').pathToFileURL(path.resolve(__dirname,'../../点我打开-余晖本地后台测试版.html')).href;
  log.url=local;await p.goto(local);
  await p.waitForSelector('body[data-scene-state=ready]');await p.waitForSelector('#loading',{state:'detached'});
  await p.evaluate(()=>{
   const q=s=>document.querySelector(s),m=SceneEvents.controller.m,s=q('#scene-music');
   const stats={media:[],dual:0,drop:0,loops:0,stalls:0,waits:0,errors:0,long:0,nodes:0,count:0,nonfinite:0,states:[],peak:0};
   let last=0,maxPhase=0,start,prev,p95=[],gaps=[],chunk;
   const f=RenderBudget.prototype.record;
   RenderBudget.prototype.record=function(ms,dt){
    if(start){
     const now=performance.now();if(prev)gaps.push(now-prev);prev=now;
     p95.push(ms);stats.count++;
     if(!Number.isFinite(m.walk.x+ms))stats.nonfinite++;
     const ws=m.walk.state;if(stats.states.at(-1)!==ws)stats.states.push(ws);
     stats.peak=Math.max(stats.peak,ms);if(ms>50)stats.long++;
    }
    return f.call(this,ms,dt);
   };
   const tick=()=>{
    if(!start)return;
    const sec=s.currentTime;
    if(last>s.duration-1&&sec<1)stats.loops++;
    if(sec+.09<last&&!(last>s.duration-1&&sec<1))stats.drop++;
    last=sec;maxPhase=Math.max(maxPhase,sec);
    if([...document.querySelectorAll('audio')].filter(a=>!a.paused).length>1)stats.dual++;
   };
   for(const t of ['play','playing','pause','waiting','stalled','seeking','seeked','error','ended']){
    s.addEventListener(t,()=>{
     stats.media.push({t,at:s.currentTime,elapsed:start?(performance.now()-start)/1000:0});
     if(t==='playing'&&!start)start=chunk=performance.now();
     if(t==='waiting'&&start)stats.waits++;if(t==='stalled')stats.stalls++;if(t==='error')stats.errors++;
    });
   }
   s.addEventListener('timeupdate',tick);setInterval(tick,100);
   window.sample=()=>{
    const now=performance.now(),n=p95.length,percent=a=>a.length?a.sort((x,y)=>x-y)[Math.floor(.95*a.length)]:0;
    const x={elapsed:(now-start)/1000,seconds:s.currentTime,track:s.dataset.track,active:!s.paused,loops:stats.loops,
     ready:document.body.dataset.sceneState,action:m.walk.state,lean:+document.body.dataset.headLean,
     frames:n,fps:n*1000/(now-chunk),paint95:percent(p95),gap95:percent(gaps),
     nodes:document.querySelectorAll('*').length,source:s.duration,rate:s.playbackRate,peakTime:maxPhase};
    chunk=now;p95=[];gaps=[];return x;
   };
   window.endStats=()=>stats;
  });
  const click=sel=>p.locator(sel).click({timeout:4200});
  await click('#detail');await click('#song-toggle');await click('#mystery-toggle');await click('#close');
  await p.waitForFunction(()=>document.querySelector('#scene-music').currentTime>.4);
  await click('#seat-action');
  const now=Date.now();let stopAt=0;
  for(let step=0;step<31;step++){
   const delay=now+10000*(step+1)-Date.now();if(delay>0)await p.waitForTimeout(delay);
   const x=await p.evaluate(()=>sample());log.screens.push(x);log.stats=await p.evaluate(()=>endStats());save();
   console.log(step,x.elapsed.toFixed(1),x.seconds.toFixed(1),x.action,x.loops,x.fps.toFixed(1));
   assert.equal(x.track,'winter');assert.equal(x.ready,'ready');assert(x.active&&x.frames>60&&x.rate===1);
   if(x.loops&&x.seconds>4){stopAt=x.elapsed;break}
   if(step===0||step===15||step===23)await p.screenshot({path:path.join(out,'soak-'+step+'.png')});
   if(step===2||step===17)await p.keyboard.press(step===2?'ArrowLeft':'ArrowRight');
   if(step===3||step===10||step===20){await click('#more-tools');await click('#play');}
   if(step===8||step===13||step===22){
    await p.keyboard.down('ArrowRight');await p.waitForTimeout(700);await p.keyboard.up('ArrowRight');
   }
   if(step===4||step===10||step===15||step===21)await p.mouse.click(665,527);
   if(step===14||step===23){await p.locator('#seat-action').click({timeout:1000}).catch(()=>p.keyboard.press('ArrowLeft'))}
  }
  assert(stopAt>250);assert.equal(log.stats.loops,1);
  for(const key of ['dual','stalls','errors','drop','nonfinite'])assert.equal(log.stats[key],0);
  assert(log.stats.states.includes('walking')&&log.stats.states.includes('seated')&&log.stats.states.includes('standing_up'));
  await click('#detail');await click('#song-toggle');await click('#close');await p.waitForTimeout(450);
  const end=await p.evaluate(()=>sample());log.stopped=!end.active&&end.seconds<.04;
  assert(log.stopped);assert.deepEqual(log.requests,[]);assert.deepEqual(log.errors,[]);log.passed=true;
 }finally{save();await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
