'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{


 const p=await setup(1920,1080,2);
 await p.waitForFunction(()=>document.body.dataset.quality==='detail',null,{polling:60});
 const res=await p.evaluate(()=>{
  const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=672;
  const g=sheet.getContext('2d'),src=el('#scene'),scale=src.height/540;
  g.imageSmoothingEnabled=false;
  const states=[];
  function shot(){
   const i=states.length;
   const x=m.walk.bench+m.cat.x+9;
   g.drawImage(src,Math.round((x-48)*scale),Math.round(420*scale),Math.round(96*scale),Math.round(112*scale),i%5*288,Math.floor(i/5)*336,288,336);
   states.push([m.rest.action,m.rest.visit?.style,m.rest.visit?.lap]);
  }
  el('#debug-auto-rest').click();
  m.walk.walkTo(725);play(8);el('#pet-cat').click();
  for(let j=0;j<200&&(!m.rest.visit||m.rest.visit.age<1.64);j++)play(.04);
  shot();play(.55,.035);shot();
  for(let i=0;i<1000&&states.length<10;i++){
   play(.08,.04);const v=m.rest.visit;
   if(!v)break;
   if(v.lap>.22&&v.lap<.5&&states.length===2||v.lap>.63&&v.lap<1&&states.length===3)shot();
   if(v.stroke>.97&&v.clock/v.duration>=[.36,.4,.32,.38,.38,.32][v.style]&&!states.some(a=>a[2]===1&&a[1]===v.style))shot();
  }

  return {states,image:sheet.toDataURL(),scale};
 });
 fs.writeFileSync(path.join(dir,'visit.png'),Buffer.from(res.image.split(',')[1],'base64'));
 console.log(res.scale,res.states);
 assert.equal(res.states.length,10);assert.deepEqual(errors,[]);
 
}).catch(e=>{console.error(e);process.exitCode=1});
