'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const src=fs.readFileSync(path.join((process.env.AUDIT_REFERENCE||path.resolve(__dirname,'../../../../work/afterglow-motion-20261227/before/dist')),'lake-surface.js'),'utf8').replace(/if\(typeof module!=='undefined'\)[^]+$/,'');
 const p=await setup(1300,735,7,true,page=>page.addInitScript({content:'(()=>{'+src+';window.PriorLake=LakeSurface;})();'}));
 const res=await p.evaluate(()=>{
  let base;
  const fork=SeasonWorld.prototype.fork;
  SeasonWorld.prototype.fork=function(...args){base=this;return fork.apply(this,args)};
  el('#four-view').click();
  const a=new PriorLake(),b=new LakeSurface();
  const model={base,amount:1,worlds:[0,1,2,3].map(i=>base.fork(i))};
  const result={runs:[],frames:0,colours:0,pixels:0,oldPixels:0};
  const left=(x,w=486,amount=1)=>Object.assign(model,{left:x,width:w,viewKey:x+':'+w+':678',amount});
  const paint=o=>{const ctx=document.createElement('canvas').getContext('2d');o.draw(ctx,base,1,0,0,1,2,960)};
  paint(a);paint(b);
  let time=0;
  const check=world=>{
   time+=.14;
   for(const o of [a,b]){o.profiles(world);o.protect(world);o.colours(world)}
   const aa=new Uint32Array(a.ref.buffer),bb=new Uint32Array(b.ref.buffer);
   for(let i=0;i<aa.length;i++)if(aa[i]!==bb[i])result.colours++;
   if(result.frames%3===0){
    for(const o of [a,b])o.fieldAt(time);
    const ref=new Uint32Array(a.fieldData.data.buffer),got=new Uint32Array(b.fieldData.data.buffer);
    for(let i=0;i<ref.length;i++)if(ref[i]!==got[i])result.pixels++;
    result.oldPixels+=ref.length;
   }
   result.frames++;
  };
  for(let x=12;x<340;x+=4)check(left(x));
  for(let i=0;i<=19;i++)check(left(98,744,1-i/19));
  for(let i=0;i<12;i++){base.clock.phase=i/3;check(base);check(left(0,960))}
  a.reset();b.reset();paint(a);paint(b);check(left(56));
  for(let trial=0;trial<6;trial++){
   const run=o=>{const start=performance.now();for(let x=20;x<380;x+=4)o.colours(left(x));return (performance.now()-start)/90};
   const timing=(trial%2?[b,a]:[a,b]).map(run);if(trial%2)timing.reverse();result.runs.push(timing);
  }
  result.avg=[0,1].map(i=>result.runs.reduce((n,run)=>n+run[i],0)/6);
  return result;
 });
 save('water',{res,errors});const {runs,...summary}=res;console.log(JSON.stringify(summary));
 assert.equal(res.colours,0);assert.equal(res.pixels,0);await p.close();
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
