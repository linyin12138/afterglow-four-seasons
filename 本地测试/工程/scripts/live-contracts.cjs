'use strict';
// Installed only by the local test harness, before app code. No DOM or scene mutation.
// Observe after dispatch (including handlers that stop propagation). Snapshot before pagehide
// if navigation wins the timer race. The destination is checked separately in input-edges.
module.exports=function liveContracts(){
 const pending=new Set();
 const buttons=xs=>xs.filter(k=>document.getElementById(k)?.getAttribute('aria-pressed')==='true');
 const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
 function check(tag,phase){
  const failures=[],expect=(label,ok)=>{if(!ok)failures.push(label)};
  expect('one companion',buttons(['companion-toggle','jj-toggle','gem-toggle','mystery-toggle']).length<=1);
  expect('one verse source',buttons(['lyrics-toggle','gem-lyrics-toggle','jj-lyrics-toggle']).length<=1);
  expect('one live audio',Array.from(document.querySelectorAll('audio')).filter(a=>!a.paused&&!a.ended).length<=1);
  expect('sliders in range',Array.from(document.querySelectorAll('input[type=range]')).every(a=>
    Number.isFinite(a.valueAsNumber)&&a.valueAsNumber>=Number(a.min||0)&&a.valueAsNumber<=Number(a.max||100)));
  const body=document.body,m=globalThis.SceneEvents?.controller?.m;
  let model=false;
  if(body?.dataset.sceneState==='ready'&&m){
   model=true;
   expect('finite pose',Number.isFinite(m.walk.x)&&unit(m.walk.sit)&&unit(m.rest.bend));
   expect('no seat while petting',!m.rest.visit||m.walk.sit===0);
   const tied=m.couple.tethered;
   expect('bounded bouquet',tied.length<=8&&tied.filter(k=>k.heart).length<=1);
   const canvas=document.getElementById('scene');
   expect('drawable surface',canvas?.width>0&&canvas.height>0);
  }
  globalThis.auditContract({tag,phase,model,failures});
 }
 globalThis.monitorInput=tag=>{
  check(tag,'before');
  const ticket={tag};pending.add(ticket);
  setTimeout(()=>{if(pending.delete(ticket))check(tag,'after')},0);
 };
 addEventListener('pagehide',()=>{for(const p of pending)check(p.tag,'exit');pending.clear()},{capture:true});
};
