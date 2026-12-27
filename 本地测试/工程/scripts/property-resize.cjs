'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{


 const p=await setup(430,397,5);
 await p.evaluate(()=>{
  const compose=SeasonPanorama.prototype.compose;
  SeasonPanorama.prototype.compose=function(...args){window.pano=this;return compose.apply(this,args)};
  hit('sit');play(5);el('#four-view').click();play(4);hit('koi');hit('bloom');play(1);
  window.summerModel=pano.worlds[1].ecology.model;
 });
 let seed=Number(process.env.PROP_SEED||20261226);
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const samples=[];
 for(const [width,height] of [[430,397],[768,397],[430,397],[1280,720],[340,690],...Array.from({length:17},()=>[320+Math.floor(rand()*1480),330+Math.floor(rand()*575)]),[768,397]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(70);
  const snapshot=await p.evaluate(()=>{
   play(.65);
   const summer=pano.worlds[1].ecology,model=summer.model;
   const weight=x=>SeasonPanorama.weights((x-pano.left)/pano.width)[1];
   const blooms=model.pads.filter(v=>v.flowerStage>0);
   const n=summer.pond?.canvas.getContext('2d').getImageData(0,0,336,144).data;
   let koi=0;if(n)for(let i=3;i<n.length;i+=4)if(n[i]>4)koi++;
   return {width:innerWidth,height:innerHeight,span:pano.width,left:pano.left,
    same:summerModel===model,age:model.ages[1],flowers:blooms.length,center:model.patch.x,koi,
    visible:blooms.filter(v=>weight(v.x)>.8).length,
    inSummer:weight(model.patch.x),seat:m.walk.state,amount:pano.amount,
    hidden:!!el('#four-view').hidden,ready:d.sceneState};
  });
  samples.push(snapshot);
  if(samples.length<=2)await p.screenshot({path:path.join(dir,'resize-'+width+'.png')});
 }
 save('resize',{samples,errors});
 console.log('samples',samples.length,'missing',samples.filter(v=>v.visible!==v.flowers).length);
 for(const [index,a]of samples.entries()){
  assert(a.same&&a.flowers===3&&a.amount===1&&a.inSummer>.99&&a.visible===3&&a.ready==='ready'&&a.seat==='seated'&&!a.hidden,JSON.stringify(a));
  if(index)assert(a.age>=samples[index-1].age);
 }
 assert(samples.filter(v=>v.koi>0).length>samples.length*.75);
 assert.deepEqual(errors,[]);
 
}).catch(e=>{console.error(e);process.exitCode=1});
