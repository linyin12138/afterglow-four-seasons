'use strict';
// A live clock and real mouse/touch. Move the starting mark near the kitten
// to cover both approaches without waiting for a random animal to wander in.
require('./scene-harness.cjs')(async({setup,assert,save,errors})=>{
 const reports=[],probe=!!process.env.VISIT_PROBE;
 for(const [width,height,month,x,cycles] of probe?[[1280,760,2,72,1]]:[[1280,760,2,72,6],[390,844,11,109,2],[320,568,5,72,1]]){
  const p=await setup(width,height,month,false);
  await p.evaluate(x=>{
   if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();
   m.cat.x=x;m.walk.x=m.walk.bench+x-19;
   const render=CanvasRenderingContext2D.prototype.drawImage;
   window.imageLog=[];
   CanvasRenderingContext2D.prototype.drawImage=function(...args){
    if(window.imageLog.length>=10||!m.rest.visit)return render.apply(this,args);
    const t=performance.now(), result=render.apply(this,args),dt=performance.now()-t;
    if(dt>5||args[0].width===1792||args[0].visitExposure!=null)imageLog.push([args[0].width,dt,this.canvas.width]);
    return result;
   };
   const original=PixelRig.prototype.draw;
   const trace=window.visitTimeline=[];
   const fn=LapDuet.draw;
   window.drawLap=[];
   LapDuet.draw=function(...args){
    const t=performance.now(),result=fn.apply(this,args);
    if(window.drawLap.length<5||performance.now()-t>10)window.drawLap.push([result.visitExposure,performance.now()-t]);
    return result;
   };
   let seen=false;
   PixelRig.prototype.draw=function(...args){
    const result=original.apply(this,args),v=m.rest.visit,key=args[5]?.visitExposure??
     (args[4]?.yaw!=null&&(args[5]===this.parts||args[5]===this.blend)?0:null);
    if(v&&key!=null){
     seen=true;
     trace.push([performance.now(),(key&255)>>1,v.cycle,!!v.restLeft,v.style,v.lap,v.leaving]);
    }else if(seen&&!v)window.visitComplete=true;
    return result;
   };
  },x);
  const pet=p.locator('#pet-cat');
  await pet.waitFor({state:'visible'});
  const press=()=>width<900?pet.tap():pet.click();
  await press();
  await p.waitForFunction(n=>m.rest.visit?.cycle>=n&&m.rest.visit.restLeft>.5,cycles,{timeout:90000,polling:55});
  await press();
  await p.waitForFunction(()=>window.visitComplete&&!m.rest.visit&&!m.cat.petting,null,{timeout:6500,polling:60});
  const state=await p.evaluate(()=>({data:visitTimeline,cost:drawLap,draws:imageLog,cat:m.cat.surface,rest:m.rest.action}));
  const a=state.data;
  const dt=a.slice(1).map((r,i)=>r[0]-a[i][0]).sort((a,b)=>a-b);
  const shifts=a.filter(([t,id],j)=>j===0||a[j-1][1]!==id).map(([,id])=>id);
  const sequence=Array.from({length:16},(_,i)=>i);
  const phases=[...new Set(a.filter(r=>r[5]===1&&!r[3]&&!r[6]).map(r=>r[4]))];
  const report={width,early:state.cost,draws:state.draws,first:a.slice(0,12),frames:a.length,seconds:(a.at(-1)[0]-a[0][0])/1000,p95:dt[Math.floor(dt.length*.95)],longest:dt.at(-1),phases,shifts,cat:state.cat,rest:state.rest};
  reports.push(report);save(probe?'probe':'live-visit',reports);
  console.log(width,a.length,report.seconds.toFixed(2),report.p95.toFixed(2),report.longest.toFixed(2),phases);
  assert.deepEqual(shifts.slice(0,16),sequence);
  assert.deepEqual(shifts.slice(-16),sequence.reverse());
  assert.equal(phases.length,cycles);
  assert(a.every(r=>!r[3]||r[6]||r[1]===32));
  assert.equal(state.cat,'ground');assert(!state.rest);
  await p.close();
 }
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
