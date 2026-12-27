'use strict';
// Reproduce with CONTROL_SEED and LAB_VIEWS. The oracle never calls scene state transitions.
require('./scene-harness.cjs')(async({setup,save,assert,dir,path})=>{
 const seed=Number(process.env.CONTROL_SEED||122707),results=[],failures=[];
 for(const [w,h] of JSON.parse(process.env.LAB_VIEWS||'[[1366,768],[320,568],[390,844],[844,390]]')){
  let state=seed+w;
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  function shuffle(input){const out=input.slice();for(let i=out.length;i>1;){const j=Math.floor(random()*i--);[out[j],out[i]]=[out[i],out[j]]}return out}
  const page=await setup(w,h,2),trace=[],controls=new Set();
  const check=(pass,reason,obj)=>{if(!pass)failures.push({w,h,step:trace.length,reason,obj})};
  const ev=(fn,a)=>page.evaluate(fn,a);
  const pick=async selector=>{
   const result=await ev(s=>{
    const b=el(s);b.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);
    return {s,x,y,hit:b.contains(top),other:top?.closest('button')?.id||top?.id||top?.nodeName}
   },selector);
   if(!result.hit){check(false,'covered',result);await page.screenshot({path:path.join(dir,'occluded-'+w+'.png')});return false}
   controls.add(selector);trace.push(selector);
   if(w<900)await page.touchscreen.tap(result.x,result.y);else await page.mouse.click(result.x,result.y);
   return true;
  };
  await page.waitForFunction(()=>!el('#loading'),null,{polling:35});
  const guest={'companion-toggle':'xue','gem-toggle':'gem','jj-toggle':'jj','mystery-toggle':'mystery'};
  const lyric={'lyrics-toggle':'xue','gem-lyrics-toggle':'gem','jj-lyrics-toggle':'jj'};
  const view={'partner-turn':'partner-preview','gem-turn':'gem-preview','jj-turn':'jj-preview'};
  const ids=[...Object.keys(guest),...Object.keys(lyric),...Object.keys(view),'turn','portrait-canvas'];
  const muted=new Set();let who=null,track=null;
  for(let round=0;round<3;round++){
   if(!await pick('#detail'))break;
   await page.waitForTimeout(220);
   const back=new Set();let zoom=false;
   for(const k of shuffle(ids.concat(shuffle(ids).slice(0,4)))){
    if(!await pick('#'+k))continue;
    if(guest[k]){
     who=who===guest[k]?null:guest[k];track=who==='mystery'||muted.has(who)?null:who;
    }else if(lyric[k]){
     const s=lyric[k];track=s===track?null:s;
     if(track)muted.delete(s);else muted.add(s);
    }else if(k==='portrait-canvas')zoom=!zoom;
    else{if(k==='turn')zoom=false;if(back.has(k))back.delete(k);else back.add(k)}
    const snapshot=await ev(({guest,lyric,view})=>{
     const active=o=>Object.keys(o).filter(id=>el('#'+id).getAttribute('aria-pressed')==='true').map(id=>o[id]);
     return {who:active(guest),track:active(lyric),face:el('#portrait-canvas').dataset.facing,
      turns:Object.keys(view).filter(id=>el('#'+id).textContent==='看正面'),ready:d.sceneState,open:el('#portrait').open};
    },{guest,lyric,view});
    check(snapshot.ready==='ready'&&snapshot.open&&snapshot.who.length===Number(!!who)&&snapshot.track.length===Number(!!track)&&
     (snapshot.who[0]||null)===who&&(snapshot.track[0]||null)===track&&snapshot.face===(zoom?'detail':back.has('turn')?'back':'front')&&
     Object.keys(view).every(id=>back.has(id)===snapshot.turns.includes(id)),'card',{k,who,track,zoom,back:[...back],snapshot});
   }
   await page.waitForFunction(v=>Object.values(v).every(id=>el('#'+id).dataset.ready==='true'),view,{polling:20});
   for(const [id,c] of Object.entries(view))check(await ev(c=>el('#'+c).dataset.facing,c)===(back.has(id)?'back':'front'),'stale-preview',id);
   if(round===1)await page.keyboard.press('Escape');else await pick('#close');
   await ev(()=>play(.15));check(await ev(()=>!el('#portrait').open),'close',round);
  }
  const inventory=await ev(()=>[...document.querySelectorAll('button,input,select,a[href],[role=button]')].map(b=>b.id||b.dataset.debug||b.dataset.season||b.title||b.textContent.trim().slice(0,24)));
  if(!await ev(()=>el('#portrait').open)){
   await pick('#more-tools');await page.waitForTimeout(230);await pick('#local-debug-launch');await page.waitForTimeout(230);
   const params=await ev(()=>[...document.querySelectorAll('#local-debug-panel input,#local-debug-panel select')].map(b=>[b.id,b.type,b.options?.length]));
   const cmds=await ev(()=>[...document.querySelectorAll('[data-debug]')].map(b=>b.dataset.debug));
   for(let r=0;r<2;r++){
    for(const [id,type,n] of shuffle(params)){
     const v=Math.floor(random()*100);
     if(type==='checkbox')await pick('#'+id);
     else{
      await ev(({id,n,v,r})=>{
       const a=el('#'+id);if(n)a.selectedIndex=v%n;else a.value=r?a.max:a.min;
       for(const name of ['input','change'])a.dispatchEvent(new Event(name,{bubbles:true}));
      },{id,n,v,r});controls.add('#'+id);trace.push(id+'@'+v);
     }
    }
    if(await ev(()=>el('#debug-dismiss').checked))await pick('#debug-dismiss');
    for(const id of shuffle(cmds)){
     if(await ev(()=>el('#local-debug-panel').hidden))await ev(()=>el('#local-debug-launch').click());
     await ev(()=>el('#local-debug-status').textContent='');
     if(!await pick('[data-debug="'+id+'"]'))continue;
     await page.waitForFunction(id=>!el('[data-debug="'+id+'"]').disabled,id,{polling:20});
     const model=await ev(t=>{
      play(t);
      const a=m.couple,s=el('#local-debug-status');
      return {response:s.dataset.result,note:s.textContent,ready:d.sceneState,
       finite:[m.walk.x,m.walk.sit,m.rest.bend,+el('#season-range').value].every(Number.isFinite),
       tied:a.tethered.length,hearts:a.tethered.filter(b=>b.heart).length,lean:+d.headLean,guest:d.companionId};
     },random()*.28+.03);
     check(model.note&&['ok','error'].includes(model.response)&&model.ready==='ready'&&model.finite&&model.tied<=8&&model.hearts<=1&&
      model.lean>=0&&model.lean<=1,'panel',{id,model});
    }
   }
  }
  results.push({w,h,controls:[...controls],inventory,trace});
  await page.close();save('control-properties',{seed,results,failures});
 }
 console.log({seed,steps:results.map(r=>r.trace.length),failures:failures.length,first:failures.slice(0,2)});
 assert.equal(failures.length,0);
}).catch(e=>{console.error(e);process.exitCode=1});
