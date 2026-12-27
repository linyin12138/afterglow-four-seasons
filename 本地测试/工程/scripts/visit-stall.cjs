'use strict';
// A long display interval must not erase the in-between poses of either actor.
require('./scene-harness.cjs')(async({setup,assert,save})=>{
 const log=[];
 for(const [w,h,month,x] of [[1280,760,2,72],[390,844,11,109]]){
  const p=await setup(w,h,month);
  await p.evaluate(()=>{
   if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();
   const radial=CanvasRenderingContext2D.prototype.createRadialGradient;
   window.patches=0;
   CanvasRenderingContext2D.prototype.createRadialGradient=function(...args){
    if(m.rest.visit&&args[5]===48&&this.canvas.width===96)patches++;
    return radial.apply(this,args);
   };
   play(.5);
  });
  for(const gap of [16,105,286,500]){
   const data=await p.evaluate(async({x,gap})=>{
    const {walk,rest,cat}=m;
    Object.assign(cat,{x,y:0,surface:'ground',state:'rest',pending:false,petting:0,restMode:'watch',action:'watch',cooldown:200});
    walk.x=walk.bench+x-19;play(2.6);
    await waitForPet();const button=el('#pet-cat');
    if(button.hidden)throw Error('missing pet prompt');
    const poses=[],orig=PixelRig.prototype.draw;
    PixelRig.prototype.draw=function(...a){
     const r=orig.apply(this,a), key=a[5]?.visitExposure??
     (a[4]?.yaw!=null&&(a[5]===this.parts||a[5]===this.blend)?0:null);
     if(rest.visit&&key!=null){
      const id=(key&255)>>1;
      if(id!==poses.at(-1))poses.push(id);
     }
     return r;
    };
    try{
     button.click();
     let hits=0,end=false;
     for(let i=0;i<1450;i++){
      const v=rest.visit;
      if(v?.restLeft>0&&!end){button.click();end=true}
      const bad=hits===0&&poses.length===1||hits===1&&poses.length>=7||hits===2&&v?.lap===1&&v.clock>.065||hits===3&&end&&poses.at(-1)===13;
      if(bad)hits++;
      step(bad?gap:1000/60);
      if(end&&!rest.visit)break;
     }
     return {poses,hits,finished:end&&!rest.visit&&!cat.petting&&cat.surface==='ground'};
    }finally{PixelRig.prototype.draw=orig}
   },{x,gap});
   log.push({w,gap,...data});save('visit-stall',log);
   const ids=Array.from({length:16},(_,i)=>i);
   assert.deepEqual(data.poses.slice(0,16),ids,'sitting '+w+' gap '+gap+' '+data.poses);
   assert.deepEqual(data.poses.slice(-16),ids.reverse(),'rising '+w+' gap '+gap+' '+data.poses);
   assert.equal(data.hits,4);assert(data.finished);
   console.log(w,gap,data.poses.length);
  }
  assert.equal(await p.evaluate(()=>patches),1,'cache the pressure shadow across visits');
  await p.close();
 }
}).catch(e=>{console.error(e);process.exitCode=1});
