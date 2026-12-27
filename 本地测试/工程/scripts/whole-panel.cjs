'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const widths=JSON.parse(process.env.LAB_VIEWS||'[[1366,768],[390,844],[320,568],[844,390]]'),result=[],bad=[];
 for(const [w,h]of widths){
  const p=await setup(w,h,11);
  await p.locator('#debug-auto-rest').evaluate(b=>{if(b.checked)b.click()});
  const actions=[],points=[],check=(yes,key,note='')=>{if(!yes)bad.push([w,key,note])};
  const progress=(t)=>p.evaluate(t=>play(t,Math.min(.12,t/3)),t);
  const tap=async sel=>{
   const target=await p.evaluate(sel=>{
    const a=el(sel);a.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    const r=a.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5,top=document.elementFromPoint(x,y);
    return {x,y,hit:!!top&&a.contains(top),target:top?.closest('button')?.id||top?.id||top?.nodeName,sel}
   },sel);
   points.push(target);
   if(!target.hit){check(false,'occluded',target);return false}
   if(w<900)await p.touchscreen.tap(target.x,target.y);else await p.mouse.click(target.x,target.y);
   return true
  };
  const cmd=async(id,seconds=.05,key='')=>{
   await p.evaluate(()=>el('#local-debug-status').textContent='');
   if(!await tap('[data-debug="'+id+'"]'))return {};
   if(id==='partner'||id==='couple')await p.waitForFunction(id=>!el('[data-debug="'+id+'"]').disabled,id,{polling:20});
   if(seconds)await progress(seconds);
   const r=await p.evaluate(()=>{
    const c=m.couple,cat=m.cat;
    return {result:el('#local-debug-status').dataset.result,note:el('#local-debug-status').textContent,action:d.action,part:d.companionId,bend:m.rest.bend,
     cat:cat.action,surface:cat.surface,season:d.season,fish:m.fish.active?.height,lyric:m.lyrics.text,guest:m.lyrics.source,lean:+d.headLean,
     flying:c.flying.length,tied:c.tethered.length,heart:c.tethered.some(v=>v.heart),gust:c.windTarget,pops:c.popEvents,
     wing:d.hairWing,kinds:m.butterflies.flock.map(b=>b.kind||b.state),view:d.view,ready:d.sceneState,
     selected:+el('#season-range').value};
   });
   actions.push({id,...r});check(r.ready==='ready'&&r.note&&r.result==='ok',id,r.note);
   if(key)await p.screenshot({path:path.join(dir,'panel-'+w+'-'+key+'.png')});
   return r;
  };
  const choose=(id,value)=>p.selectOption('#debug-'+id,value);
  try{
   await tap('#more-tools');await p.waitForTimeout(280);await tap('#local-debug-launch');await p.waitForTimeout(150);
   const commands=await p.evaluate(()=>[...document.querySelectorAll('[data-debug]')].map(b=>b.dataset.debug));
   await cmd('winter-mist',.6,'controls');
   const fall=await cmd('crouch',2);check(fall.bend>.95,'crouch');check((await cmd('wake',1.45)).bend===0,'rise');
   check((await cmd('sit',6)).action==='seated','single seat');
   check((await cmd('stand',1.7)).action==='idle','stand');
   for(const id of ['xue','gem','jj','none']){
    await choose('partner',id);const c=await cmd('partner',.22);check(c.part===(id==='none'?'':id),'guest '+id,c.part);
    if(id!=='none'){
     const one=await cmd('lyric'),two=await cmd('lyric');
     check(one.lyric&&one.guest===id&&two.lyric&&one.lyric!==two.lyric,'verse '+id);
     check(!(await cmd('stop-lyric')).lyric,'mute '+id)
    }
   }
   const couple=await cmd('couple',5.7);check(couple.part==='mystery'&&couple.lean>.94,'partner lean',couple.lean);
   await cmd('clear-balloons');
   const ready=await cmd('balloons',.82);check(ready.tied===8&&ready.heart,'eight');
   for(const dir of ['left','right','calm']){const a=await cmd('wind-'+dir,.3);check(a.gust===({left:-6,right:6,calm:0})[dir],dir)}
   await choose('balloon-kind','heart');const released=await cmd('release',.2);check(released.flying===1&&!released.heart,'release-heart',released.flying);
   const popped=await cmd('pop',23);check(popped.pops>=1,'pop',popped.pops);
   await cmd('clear-balloons');await cmd('balloons',.5);const scattered=await cmd('scatter',.3);check(scattered.tied===0&&scattered.flying===8,'scatter');
   await cmd('clear-balloons');await cmd('balloons',.75);
   const up=await cmd('cat:jump-up',1.56);check(up.surface==='bench'&&up.tied===0&&up.flying===8,'cat cuts',up);
   const down=await cmd('cat:jump-down',1.56);check(down.surface==='ground','jump-down');
   for(const act of ['watch','groom','stretch','scratch','walk','lie']){const a=await cmd('cat:'+act,.32);check(a.cat===act,'cat '+act,a.cat)}
   await cmd('cat:watch');await cmd('clear-balloons');
   await cmd('stand',1.95);await choose('partner','none');await cmd('partner');
   for(const i of [0,1,2,3,0]){const t=await cmd('season:'+i,12.5);check(t.selected===100*i&&t.season==='春夏秋冬'[i],'season '+i,t.season)}
   await cmd('bloom',3);await cmd('breeze',1);
   for(const id of ['hair','chase','blue','jade','far','perch']){const a=await cmd('butterfly:'+id,.5);if(id==='hair')check(a.kinds.filter(k=>k==='idle').length===1,'one hair');if(id==='chase'||id==='perch')await progress(38)}
   await cmd('cat:groom');
   check((await cmd('fish',.4)).fish===20,'jump');
   const k=await cmd('koi',12.5);check(k.season==='夏','summer',k.season);
   await cmd('four',3.45);await p.waitForTimeout(460);
   await progress(3.3);check(await p.evaluate(()=>d.view==='four-seasons'&&+d.seasonReveal===1),'show four');
   await cmd('four',3.3);
   await tap('#local-debug-close');await p.waitForTimeout(300);
   check(await p.evaluate(()=>el('#local-debug-panel').hidden),'close');
   const seen=new Set(actions.map(a=>a.id));check(seen.size===commands.length,'missing',commands.filter(id=>!seen.has(id)));
   console.log(w,seen.size,'/',commands.length,'actions',actions.length,'failures',bad.filter(e=>e[0]===w).length);
  }catch(e){bad.push([w,e.message.slice(0,180)]);console.log(e.message.slice(0,170))}
  finally{result.push({w,h,actions,points});save('panel',{result,bad,errors});await p.close()}
 }
 console.log(JSON.stringify(bad).slice(0,500));assert.equal(bad.length,0);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
