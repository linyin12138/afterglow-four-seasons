'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const src=fs.readFileSync(path.join((process.env.AUDIT_REFERENCE||path.resolve(__dirname,'../../../../work/afterglow-motion-20261227/before/dist')),'lake-surface.js'),'utf8').replace(/if\(typeof module!=='undefined'\)[^]+$/,'');
 const p=await setup(1300,735,7,true,page=>page.addInitScript({content:'(()=>{'+src+';window.PriorLake=LakeSurface;})();'}));
 const res=await p.evaluate(()=>{
  let base;
  const fork=SeasonWorld.prototype.fork;
  SeasonWorld.prototype.fork=function(...args){base=this;return fork.apply(this,args)};
  el('#four-view').click();

  const a=new PriorLake(),b=new LakeSurface(),views=[a,b].map(()=>{
   const c=document.createElement('canvas');c.width=960;c.height=128;
   return c.getContext('2d',{willReadFrequently:true});
  });
  const result={comparisons:0,diffFrames:0,maxError:0,first:null,runs:[]};
  let t=1;
  const tick=(i,w,ts,x,span)=>{
   const ctx=views[i];ctx.clearRect(0,0,960,128);
   const start=performance.now();(i?b:a).draw(ctx,w,1,-x,-344,1,ts,span);return performance.now()-start;
  };
  const pan={base,amount:1,worlds:[0,1,2,3].map(i=>base.fork(i)),left:228,width:546,viewKey:'228:546'};
  for(const rate of [120,60,90,144,30]){
   for(let i=0;i<70;i++){
    if(i===21){a.reset();b.reset()}
    const w=i<46?base:pan;
    if(i===15)base.clock.phase=.5;
    if(i===34)base.clock.phase=1;
    const x=i<28?0:i<46?20+(i-28)*1.7:228;
    const span=i<28?960:546;
    t+=i===18?.42:i===28?-.04:i===42?0:(i%5===0?1.05:1)/rate;
    const frames=views.map((v,k)=>{tick(k,w,t,x,span);return v.getImageData(0,0,span,128).data});
    const x1=frames[0],x2=frames[1];let worst=0;
    for(let j=0;j<x1.length;j++)worst=Math.max(worst,Math.abs(x1[j]-x2[j]));
    if(worst){result.diffFrames++;result.maxError=Math.max(result.maxError,worst);result.first||={rate,i,t,worst}}
    result.comparisons++;
   }
  }
  for(let test=0;test<4;test++){
   const rate=test===3?60:120;const interval=1/rate;
   const costs=[[],[]];let offset=t;
   for(let j=0;j<148;j++){
    offset+=interval;
    for(const k of (j%2?[1,0]:[0,1])){const cost=tick(k,base,offset,0,960);if(j>7)costs[k].push(cost)}
   }
   result.runs.push({rate,pair:costs.map(v=>{v.sort((x,y)=>x-y);return {avg:v.reduce((a,b)=>a+b)/v.length,p95:v[Math.floor(v.length*.95)],p99:v[Math.floor(v.length*.99)]}})});
   t=offset;
  }
  return result;
 });
 save('pacing',{res,errors});const {runs,...summary}=res;console.log(JSON.stringify(summary));
 console.log(runs.map(r=>r.pair.map(x=>x.avg.toFixed(2)+' / '+x.p95.toFixed(2)).join('  vs  ')).join('\n'));
 assert.equal(res.diffFrames,0);await p.close();
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
