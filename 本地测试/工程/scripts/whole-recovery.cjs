'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const bad=[],rows=[];
 const check=(test,ok,proof)=>{if(!ok)bad.push(test);rows.push({test,ok:!!ok,proof})};
 const wait=async(p,fn,t=2700)=>{
  try{await p.waitForFunction(fn,null,{polling:50,timeout:t});return true}catch{return false}
 };
 const web=url.startsWith('http:');
 if(web){
  const p=await b.newPage({viewport:{width:1440,height:810}});
  p.on('pageerror',e=>errors.push(e.message));
  const counts={};
  await p.route(/\/assets\/(cat-action[s]|cat-groom)-ready\.png|\/assets\/dusk-detail-plane\.webp/,async r=>{
   const f=r.request().url().split('/').pop();
   counts[f]=(counts[f]||0)+1;
   return counts[f]===1&&f!=='cat-actions-ready.png'?r.abort():r.continue()
  });
  await p.goto(url);check('scene without optional pictures',await wait(p,()=>document.body.dataset.sceneState==='ready'),{...counts});
  await p.waitForTimeout(380);
  await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await wait(p,()=>document.body.dataset.quality==='detail'&&document.querySelector('#cat-interact').hidden===false,3500);
  check('cat network recovered',await p.isVisible('#cat-interact'),{...counts});
  check('detail network recovered',await p.evaluate(()=>document.body.dataset.quality==='detail'),{...counts});
  check('preserved good atlas',counts['cat-actions-ready.png']===1,counts['cat-actions-ready.png']);
  await p.close();
  const stalled=await b.newPage();
  stalled.on('pageerror',e=>errors.push(e.message));
  await stalled.addInitScript(()=>{
   const own=window.setInterval;
   window.setInterval=function(fn,ms,...args){
    if(ms===1000&&fn.name==='tick')window.simulateDeadline=()=>{for(let i=0;i<121;i++)fn()};
    return own.call(this,fn,ms,...args)
   };
  });
  let give;
  const hold=new Promise(r=>give=r);
  await stalled.route('**/dusk-ready.png',async r=>{await hold;return r.continue()});
  await stalled.goto(url,{waitUntil:'domcontentloaded'});
  await wait(stalled,()=>!!window.simulateDeadline);
  await stalled.evaluate(()=>window.simulateDeadline?.());
  check('deadline reveals retry',await stalled.isVisible('#error .reload-link'));
  give();await wait(stalled,()=>document.body.dataset.sceneState==='ready');
  check('late ready removes stale error',!await stalled.isVisible('#error'),await stalled.evaluate(()=>document.body.dataset.sceneState));await stalled.close();
  const page=await setup(1280,720,8,false);
  let drop;const holding=new Promise(r=>drop=r);
  await page.route('**/mystery-rear-ready.png',async r=>{await holding;return r.abort()});
  await page.evaluate(()=>{el('#mystery-toggle').click();el('#gem-toggle').click()});
  await wait(page,()=>el('#gem-toggle').getAttribute('aria-busy')==='false');
  drop();await page.waitForTimeout(250);
  const v=await page.evaluate(()=>[el('#gem-toggle').getAttribute('aria-pressed'),el('#debug-partner').value,el('#toast').textContent,m.lyrics.guest]);
  check('late companion failure stays quiet',v[0]==='true'&&v[1]==='gem'&&!v[2].includes('暂时')&&v[3]==='gem',v);
  await page.unroute('**/mystery-rear-ready.png');
  await page.route('**/mystery-rear-ready.png',r=>r.abort());
  await page.evaluate(()=>el('#mystery-toggle').click());
  await wait(page,()=>el('#mystery-toggle').getAttribute('aria-pressed')==='false');
  const u=await page.evaluate(()=>[el('#debug-partner').value,el('#toast').textContent,m.lyrics.guest]);
  check('current failure clears stale guest',u[0]==='none'&&u[1].includes('暂时')&&!u[2],u);await page.close();
 }
 const p=await setup(1280,720,11,false);
 await p.evaluate(()=>{el('#mystery-toggle').click();el('#four-view').click();el('#seat-action').click()});
 await wait(p,()=>m.walk.state==='seated'&&m.couple.lean>.8,6200);
 const emit=kind=>p.evaluate(k=>el('#scene').dispatchEvent(new Event(k,{cancelable:true})),kind);
 const scene=()=>p.evaluate(()=>[d.sceneState,d.view,m.walk.state,m.walk.x,el('#debug-partner').value,d.lean]);
 const a=await scene();
 await emit('contextlost');const lost=await scene();
 const ok=await wait(p,()=>d.sceneState==='ready',3200),ret=await scene();
 check('restore with missing notification',ok&&lost[0]==='restoring'&&ret[1]===a[1]&&ret[2]==='seated'&&ret[3]===a[3]&&ret[4]==='mystery',[a,lost,ret]);
 await emit('contextrestored');await wait(p,()=>d.sceneState==='ready');await p.waitForTimeout(280);
 await p.evaluate(()=>{
  const restore=SeasonWorld.prototype.restoreGraphics;let fails=0;
  SeasonWorld.prototype.restoreGraphics=function(...args){if(++fails<=3)throw new Error('injected graphics reset');return restore.apply(this,args)};
 });
 await emit('contextlost');await emit('contextrestored');await wait(p,()=>d.sceneState==='error',3500);
 const reload=await p.isVisible('#error .reload-link');
 check('unrecoverable episode keeps reload',reload,await scene());
 await p.locator('#retry-surface').click({timeout:2500});
 check('manual graphics retry',await wait(p,()=>d.sceneState==='ready'&&getComputedStyle(el('#error')).display==='none'),await scene());
 await p.close();save('recovery',{rows,bad,errors});console.log(rows.length,bad);assert.deepEqual(bad,[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
