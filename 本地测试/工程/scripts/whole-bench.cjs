'use strict';
// Native rAF timings, fixed seasonal dates. Do not run concurrently with other browser jobs.
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../verification/whole-20261225',process.env.WHOLE_STAGE||'after');
fs.mkdirSync(root,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const results=[],errors=[],mobile=process.env.MOBILE_BENCH==='1';
 try{
 for(const [id,month] of [['spring',3],['summer',6],['autumn',9],['winter',11],['wide',4]]){
  const p=await b.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1440,height:810}});p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(month=>{
   Date.prototype.getMonth=()=>month;let state=237;Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
   window.allocated=0;const create=document.createElement.bind(document);document.createElement=(tag,...a)=>{if(tag==='canvas')allocated++;return create(tag,...a)};
   window.longs=[];new PerformanceObserver(l=>longs.push(...l.getEntries().map(t=>[t.startTime,t.duration]))).observe({type:'longtask'});
  },month);
  await p.goto(process.env.AFTERGLOW_URL);await p.waitForSelector('body[data-scene-state=ready][data-quality=detail]');
  await p.waitForTimeout(400);
  await p.evaluate(()=>{
   window.counts={};window.frames=[];window.hits=0;
   const wrap=(cl,func,label=func)=>{
    const proto=cl?.prototype,impl=proto?.[func];if(!impl)return;
    proto[func]=function(...a){
     const start=performance.now();const ret=impl.apply(this,a);const ms=performance.now()-start;
     const f=counts[label]||=( {calls:0,ms:0,peak:0});f.calls++;f.ms+=ms;f.peak=Math.max(f.peak,ms);return ret
    };
   };
   for(const [c,f,name] of [[PixelRig,'raster'],[PixelRig,'draw','figure'],[LakeSurface,'draw','lake'],[SeasonWorld,'drawKoi','koi'],[SeasonWorld,'weather'],[SeasonWorld,'flowerTops','garden'],[SeasonWorld,'compose'],[SeasonWorld,'step','seasons'],[SeasonPanorama,'compose','panorama'],[BenchWalk,'step','walk'],[ButterflyLife,'draw','wings']])wrap(c,f,name);
   const rec=RenderBudget.prototype.record;RenderBudget.prototype.record=function(ms,dt){frames.push([performance.now(),ms,this.detail]);return rec.call(this,ms,dt)};
   new MutationObserver(m=>hits+=m.length).observe(document.body,{subtree:true,attributes:true,childList:true});
  });
  const debug=async cmd=>{if(mobile)return p.evaluate(cmd=>document.querySelector('[data-debug="'+cmd+'"]').click(),cmd);await p.click('#more-tools');await p.click('#local-debug-launch');await p.click('[data-debug="'+cmd+'"]');await p.click('#local-debug-close')};
  if(id==='spring')await debug('bloom');if(id==='summer')await debug('koi');
  let open=null;
  if(id==='wide'){
   open=await p.evaluate(()=>{const then=performance.now();document.querySelector('#four-view').click();return performance.now()-then});
   await p.waitForFunction(()=>document.body.dataset.seasonReveal==='1.000');
   await debug('bloom');await debug('koi');
  }
  await p.waitForTimeout(550);
  for(const mode of ['still','travel']){
   const start=await p.evaluate(()=>{frames.length=0;longs.length=0;counts={};hits=0;return [performance.now(),allocated]});
   if(mode==='travel'){await p.keyboard.down('ArrowLeft');await p.waitForTimeout(1520);await p.keyboard.up('ArrowLeft');await p.keyboard.down('ArrowRight');await p.waitForTimeout(1620);await p.keyboard.up('ArrowRight')}
   else await p.waitForTimeout(2800);
   const data=await p.evaluate(([t,n])=>{
    const elapsed=(performance.now()-t)/1000,num=frames.length,ms=frames.map(v=>v[1]),interval=frames.slice(1).map((f,i)=>f[0]-frames[i][0]);
    const q=(a,n)=>+a.sort((x,y)=>x-y)[Math.floor(a.length*n)].toFixed(2);
    const round=x=>+x.toFixed(2);
    for(const f of Object.values(counts)){f.perFrame=round(f.ms/num);f.peak=round(f.peak)}
    return{num,fps:round(num/elapsed),avg:round(ms.reduce((a,b)=>a+b)/num),p95:q(ms,.95),p99:q(ms,.99),gap95:q(interval,.95),worst:Math.max(...interval),longs:longs.filter(f=>f[0]>=t),overBudget:ms.filter(m=>m>8.34).length,canvases:allocated-n,mutations:hits,detail:frames.at(-1)[2],counts};
   },start);results.push({id,mode,open,...data});console.log(id,mode,data.fps,data.avg,data.p95,data.overBudget,data.canvases,data.mutations,'open',open);
  }
  await p.screenshot({path:path.join(root,'scene-'+id+'.png')});await p.close();
 }
 }finally{fs.writeFileSync(path.join(root,'bench.json'),JSON.stringify({results,errors},null,2));await b.close()}
 assert.deepEqual(errors,[]);assert.equal(results.length,10);assert(results.every(r=>r.num>50))
})().catch(e=>{console.error(e);process.exitCode=1});
