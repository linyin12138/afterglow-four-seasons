'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const p=await setup(1366,768,2);
 const result=await p.evaluate(()=>{
  play(.15);
  let base; const worlds=[],orig=SeasonWorld.prototype.fork;
  SeasonWorld.prototype.fork=function(index,opts){base=this;const w=orig.call(this,index,opts);worlds[index]=w;return w};
  const start=performance.now();el('#four-view').click();const cost=performance.now()-start;
  play(.25);
  const isolated=new Set([base,...worlds].map(w=>w.pressed).filter(Boolean)).size===([base,...worlds].filter(w=>w.pressed).length);
  const w=worlds[3]; w.trackSeat(.4,1,0);
  const stamp=w.pressed.slice();
  base.trackSeat(.1,0,false);
  const kept=stamp.join()===w.pressed.join();
  const snowPlanes=worlds.map(w=>w.snowImage?.data.byteLength||0);
  const updates=worlds.map(()=>0);
  worlds.forEach((w,i)=>{const orig=w.compose.bind(w);w.compose=()=>{const changed=orig();if(changed)updates[i]++;return changed}});
  play(3);
  const pano=new SeasonPanorama(worlds);
  let worst=0,maskSum=0;
  for(const [left,width] of [[0,960],[210,486],[26,852],[512,426],[84,681],[282,570]]){
   pano.setView(left,width);const masks=pano.masks.map(c=>c.getContext('2d').getImageData(0,0,960,1).data);
   for(let x=0;x<960;x++){
    const target=SeasonPanorama.weights((x-pano.left)/pano.width);let sum=0;
    for(let i=0;i<4;i++){const actual=masks[i][x*4+3];sum+=actual;worst=Math.max(worst,Math.abs(actual-255*target[i]))}
    maskSum=Math.max(maskSum,Math.abs(sum-255))
   }
  }
  const old=worlds[0],winter=w.pressed[0];old.clock.snow=.44;old.paintSnow();
  const allocated=!!old.snowImage&&old.snowImage.data!==w.snowImage.data;
  return {cost,isolated,kept,snowPlanes,updates,worst,maskSum,allocated,stamp,winter};
 });
 save('panorama',{result,errors});console.log(JSON.stringify(result));await p.close();
 assert.ok(result.isolated&&result.kept,'A single season can reset the winter bench on the same frame');
 assert.ok(result.worst<=.500001&&result.maskSum===0&&result.allocated);
 assert.ok(result.snowPlanes.slice(0,3).every(size=>size===0),'unused warm-season snow data');
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
