'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const rows=[],bad=[];
 const check=(test,ok,proof,w)=>{const row={w,test,ok,proof};rows.push(row);if(!ok)bad.push(row)};
 for(const [w,h] of [[1366,768],[390,844],[320,568]]){
  const p=await setup(w,h,11,false);
  await p.evaluate(()=>{
   window.sim=s=>el(s).click();
   window.checks={plays:0,stack:0,stalls:0,errors:0};
   for(const type of ['playing','stalled','error'])document.addEventListener(type,e=>{
    if(e.target.nodeName!=='AUDIO')return;
    if(type==='playing')checks.plays++;
    if(type==='stalled')checks.stalls++;
    if(type==='error')checks.errors++;
    if([...document.querySelectorAll('audio')].filter(a=>!a.paused).length>1)checks.stack++;
   },true);
   window.inspect=()=>{
    const card=el('#scene-music'),journey=el('#season-music'),s=el('#song-toggle');
    return {card:!card.paused,at:card.currentTime,track:card.dataset.track,loop:card.loop,journey:journey&&!journey.paused,journeyAt:journey?.currentTime||0,mode:el('#season-auto').dataset.playback,asked:s.getAttribute('aria-pressed'),busy:s.getAttribute('aria-busy'),count:document.querySelectorAll('audio').length,stats:{...checks}}
   };
  });
  const state=()=>p.evaluate(()=>inspect());
  const expect=async(fn,msg)=>{
   let ok=true;try{await p.waitForFunction(fn,null,{timeout:3300})}catch{ok=false}
   check(msg,ok,await state(),w);
  };
  const cmd=async(...ids)=>p.evaluate(list=>{for(const sel of list)sim(sel)},ids);
  await cmd('#detail','#song-toggle','#close');
  await expect(()=>inspect().at>.18&&inspect().track==='winter','winter click');
  for(let n=0;n<4;n++){
   await p.evaluate(k=>{
    for(let j=0;j<11;j++)sim('[data-season="'+((k+j)%4)+'"]');
    sim('[data-season="'+k+'"]')
   },n);
   const id=['spring','summer','autumn','winter'][n];
   await p.waitForTimeout(540);const x=await state();
   check('fast choice '+id,x.card&&x.track===id&&x.at>.02&&x.loop&&x.asked==='true'&&x.busy==='false',x,w);
  }
  await cmd('#season-auto','#season-auto','#season-auto');
  await expect(()=>!inspect().card&&inspect().journey&&inspect().journeyAt>.22&&inspect().mode==='playing','fast tour play pause play');
  await cmd('#detail','#song-toggle','#close');
  await expect(()=>inspect().card&&!inspect().journey&&inspect().mode==='paused'&&inspect().at>.16,'tour -> card');
  const mark=(await state()).journeyAt;
  await cmd('#season-auto');
  await expect(()=>inspect().journey&&inspect().mode==='playing'&&!inspect().card,'card -> resume tour');
  await cmd('#four-view');await p.waitForTimeout(460);
  const q=await state();check('tour survives wide mode',q.journey&&q.journeyAt>mark+.24&&!q.card,q,w);
  await cmd('#detail','#song-toggle','#close');
  await expect(()=>inspect().track==='autumn'&&inspect().card&&!inspect().journey&&inspect().at>.16,'wide plays original song');
  await p.evaluate(()=>{for(let j=0;j<20;j++)sim('#song-toggle')});
  await expect(()=>inspect().card&&inspect().asked==='true'&&inspect().at>.21&&inspect().busy==='false','twenty fast toggles');
  await p.evaluate(()=>window.dispatchEvent(new Event('afterglow-surface-lost')));
  const t=await state();await p.waitForTimeout(320);await p.evaluate(()=>window.dispatchEvent(new Event('afterglow-surface-restored')));
  await p.waitForTimeout(690);const v=await state();check('canvas recovery keeps playback',v.card&&v.at>t.at+.4,v,w);
  await cmd('#detail','#song-toggle','#close');await p.waitForTimeout(250);
  const end=await state();check('paused zero no overlap',end.at<.02&&!end.card&&!end.journey&&!end.stats.stack&&!end.stats.errors&&end.count===2,end,w);
  await p.close();save('audio',{rows,bad,errors});console.log(w,bad.filter(x=>x.w===w).map(x=>x.test));
 }
 assert.deepEqual(bad,[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
