'use strict';
require('./scene-harness.cjs')(async({setup,assert,b,url,save,errors})=>{
 const rows=[],bad=[],check=(id,ok,data)=>{rows.push({id,ok:!!ok,data}); if(!ok)bad.push(id)};
 // A page that has not loaded yet must not interpret taps or start a walk.
 if(url.startsWith('http')){
  const p=await b.newPage(),issues=[];
  p.on('pageerror',e=>issues.push(e.message));
  let unblock;const blocked=new Promise(r=>unblock=r);
  await p.route('**/dusk-ready.png',async r=>{await blocked;await r.continue()});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.keyboard.press('Space');
  const before=await p.evaluate(()=>{const btn=document.querySelector('#seat-action');const x=document.querySelector('#detail').getBoundingClientRect();return {auto:document.querySelector('#play').getAttribute('aria-pressed'),blocked:!document.querySelector('#detail').contains(document.elementFromPoint(x.left+x.width/2,x.top+x.height/2)),hidden:btn.tabIndex<0||!!btn.closest('[inert]')}})
  unblock();await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');await p.waitForTimeout(180);
  check('no-gameplay-under-loading',before.auto==='false'&&before.blocked&&before.hidden&&!issues.length,{before,issues});
  await p.close();
 }
 for(const [width,height] of [[1280,720],[390,844],[320,568],[844,390]]){
  const p=await setup(width,height,5,true);
  const test=(id,ok,data)=>check(width+'-'+id,ok,data);
  await p.evaluate(()=>{if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click()});
  // Cancel a range drag after input but before change. A later change must be idempotent.
  const stale=await p.evaluate(()=>{
   const a=el('#season-range'),t=el('#song-toggle'),values=[];
   for(const [i,end] of [[0,'pointercancel'],[3,'blur'],[2,'pointerup'],[1,'pointercancel']]){
    a.focus();a.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7,isPrimary:true,button:0}));
    a.value=i*100;a.dispatchEvent(new Event('input',{bubbles:true}));
    if(end==='blur')window.dispatchEvent(new Event('blur'));else window.dispatchEvent(new PointerEvent(end,{pointerId:7}));
    values.push([i,t.getAttribute('aria-description')?.[0],a.value,el('[data-season="'+i+'"]').ariaPressed]);
    a.dispatchEvent(new Event('change',{bubbles:true}));
   }return values
  });
  test('cancelled-scrub-label',stale.every(([i,txt,v,on])=>txt==='春夏秋冬'[i]&&+v===i*100&&on==='true'),stale);
  // Try a physical key and release it after moving focus to another button.
  const snap=await p.evaluate(()=>{
   const out=[];
   for(const k of ['ArrowLeft','ArrowRight','A','d']){
    el('#scene').focus();const x=m.walk.x;key('down',k);play(.36,.04);el('#detail').click();
    key('up',k);el('#close').click();play(1);const y=m.walk.x;play(.7);out.push([x,y,m.walk.x,Math.abs(m.walk.velocity)]);
   }return out
  });
  test('no-drift-after-modal',snap.every(([x,y,z,v])=>Math.abs(x-y)>1&&Math.abs(y-z)<.01&&v<.1),snap);
  const keyList=await p.evaluate(()=>{
   const a=[];
   for(const k of ['ArrowLeft','a','ArrowRight','d']){
    const x=m.walk.x;key('down',k);play(.25,.025);el('#hide').click();play(.66);
    const y=m.walk.x;play(.48);const z=m.walk.x;key('up',k);
    const quiet=[...document.querySelectorAll('#ui button')].filter(b=>b.offsetWidth&&!b.closest('[inert]')).map(b=>b.id);
    el('#wake').click();a.push([x,y,z,quiet]);
   }return a;
  });test('quiet-releases-keys',keyList.every(([x,y,z,q])=>Math.abs(y-z)<.01&&q.every(n=>['wake','portrait-fullscreen'].includes(n))),keyList);
  const held=await p.evaluate(()=>{
   el('#scene').focus();key('down','ArrowRight');play(.13);key('up','ArrowRight');play(.7);
   const original=m.walk.x;
   for(const key of ['ArrowLeft','A','D','ArrowRight',' '])for(const flag of ['ctrlKey','altKey','metaKey','isComposing','repeat']){
    window.dispatchEvent(new KeyboardEvent('keydown',{key,[flag]:true}));play(.06);window.dispatchEvent(new KeyboardEvent('keyup',{key}));
   }play(1);return [original,m.walk.x,m.walk.auto]
  });
  test('ignore-modifiers',Math.abs(held[0]-held[1])<.02&&!held[2],held);
  await p.evaluate(()=>{el('#more-tools').click();el('#play').focus()});
  await p.keyboard.press('ArrowDown');await p.keyboard.press('Escape');
  test('keyboard-drawer-return',await p.evaluate(()=>el('#tool-drawer').hidden&&document.activeElement.id==='more-tools'));
  const logo=await p.evaluate(()=>{
   el('#detail').click();const peek=el('#portrait-canvas');peek.focus();
   peek.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}));
   const a=peek.dataset.facing;peek.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true,repeat:true}));
   const b=peek.dataset.facing;el('#close').click();return [a,b]
  });test('hold-space-zoom-once',logo[0]==='detail'&&logo[1]==='detail',logo);
  const photo=await p.evaluate(()=>{
   const c=HTMLCanvasElement.prototype,old=c.toBlob,b=el('#photo');let calls=0,done;
   c.toBlob=cb=>{calls++;done=cb};for(let i=0;i<7;i++)b.click();if(done)done(null);
   c.toBlob=old;return [calls,b.disabled]
  });
  test('photo-error-rearms',photo[0]===1&&!photo[1],photo);
  await p.close();
 }
 if(url.startsWith('http')){
  for(const cmd of ['seat','move','app-walk','tap-path','debug-stand']){
   let send;const wait=new Promise(r=>send=r),p=await setup(1280,720,5,true,page=>page.route('**/mystery-rear-ready.png',async r=>{await wait;await r.continue()}));
   await p.evaluate(k=>{
    hit('couple');play(.05);
    if(k==='move'){key('down','ArrowLeft');play(.32);key('up','ArrowLeft')}
    if(k==='seat'){el('#seat-action').click();el('#seat-action').click()}
    if(k==='debug-stand')hit('stand');
    if(k==='app-walk')el('#play').click();
    if(k==='tap-path'){const c=el('#scene');c.dispatchEvent(new PointerEvent('pointerdown',{button:0,clientX:190,clientY:663}))}
   },cmd);
   send();await p.waitForFunction(()=>!el('[data-debug="couple"]').disabled,null,{polling:25});
   const r=await p.evaluate(()=>{play(.06);return {seat:m.walk.wantSeat,target:m.walk.target,x:m.walk.x,auto:m.walk.auto}});
   check('late-couple-'+cmd,!r.seat&&(cmd!=='app-walk'||r.auto),r);await p.close()
  }
 }
 if(url.startsWith('http'))for(const w of [1366,390,320]){
  const p=await setup(w,w===1366?768:720);
  let unblock;const lock=new Promise(resolve=>unblock=resolve);
  await p.route('**/*-ready.png',async r=>{if(/\/(companion|gem-seated|jj-rear|mystery-rear)-ready/.test(r.request().url()))await lock;await r.continue()});
  await p.evaluate(()=>el('#detail').click());await p.waitForTimeout(180);
  for(const id of ['companion','gem','jj','mystery']){
   const data=await p.evaluate(id=>{
    const b=el('#'+id+'-toggle'),card=b.closest('section');b.scrollIntoView({inline:'center',block:'center',behavior:'instant'});
    const r=card.getBoundingClientRect();b.click();
    const t=card.getBoundingClientRect(),busy=b.getAttribute('aria-busy');
    const reachable=[...card.querySelectorAll('button')].every(a=>{const q=a.getBoundingClientRect();return a.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))});
    b.click();return {busy,reachable,height:t.height,width:t.width,drift:Math.abs(r.x-t.x)+Math.abs(r.y-t.y)+Math.abs(r.width-t.width)+Math.abs(r.height-t.height)};
   },id);
   check('slow-card-'+id+'-'+w,data.busy==='true'&&data.reachable&&data.drift<.5,data);
  }
  unblock();await p.waitForFunction(()=>!el('.portrait-toggle[aria-busy=true]'),null,{polling:20});
  check('cancelled-guest-'+w,await p.evaluate(()=>!el('.portrait-toggle[aria-pressed=true]')&&!m.lyrics.enabled));await p.close();
 }
 save('adversarial',{rows,bad,errors});console.log(rows.length,'observations, failed',bad);assert.deepEqual(bad,[]);
}).catch(e=>{console.error(e);process.exitCode=1})
