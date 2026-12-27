'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const rows=[],bad=[];
 const check=(test,ok,proof)=>{rows.push({test,ok,proof});if(!ok)bad.push(test)};
 const p=await setup(1366,768,8,false);
 await p.waitForFunction(()=>!el('#loading'));
 const tap=async s=>p.locator(s).click({timeout:4000});
 const focus=()=>p.evaluate(()=>document.activeElement.id);
 const press=async key=>p.keyboard.press(key);
 const arrows=async()=>{
  const before=await p.evaluate(()=>[m.walk.x,el('#season-range').value]);
  await p.keyboard.down('ArrowLeft');await p.waitForTimeout(365);await p.keyboard.up('ArrowLeft');await p.waitForTimeout(250);
  const after=await p.evaluate(()=>[m.walk.x,el('#season-range').value]);return {before,after,ok:before[0]>after[0]+2&&before[1]===after[1]};
 };
 const q=await p.locator('#season-range').boundingBox();
 await p.mouse.click(q.x+q.width*.53,q.y+q.height/2);
 let v=await arrows();check('pointer range gives walking back',v.ok,v);
 await p.locator('#season-range').focus();const pos=await p.evaluate(()=>+el('#season-range').value);
 await press('ArrowRight');check('keyboard range keeps arrows',await focus()==='season-range'&&await p.evaluate(x=>+el('#season-range').value===x+1,pos),pos);
 await p.mouse.move(q.x+q.width*.4,q.y+q.height/2);await p.mouse.down();await p.mouse.move(q.x+q.width*.23,q.y+q.height/2,{steps:7});await p.mouse.up();
 v=await arrows();check('range drag completes',v.ok,v);
 await tap('#more-tools');await tap('#local-debug-launch');await tap('#local-debug-close');
 const before=await focus();await press('Space');await p.waitForTimeout(120);
 check('pointer panel close then Space',await p.evaluate(()=>el('#tool-drawer').hidden&&m.walk.auto),before);
 await p.evaluate(()=>{if(m.walk.auto)el('#play').click();el('#scene').focus()});
 await tap('#more-tools');await tap('#local-debug-launch');await press('Escape');
 check('keyboard Escape returns to more',await focus()==='more-tools',await focus());
 await tap('#detail');await press('Escape');await p.waitForTimeout(70);const hidden=await p.evaluate(()=>!el('#portrait').open);
 v=await arrows();check('card Escape resumes movement',hidden&&v.ok,v);
 await tap('#hide');await press('Escape');check('quiet escape',await p.evaluate(()=>!el('#ui').classList.contains('quiet')),await focus());
 await tap('#more-tools');await tap('#desktop-mode');await press('Escape');await p.waitForTimeout(60);
 check('desktop guide Escape',await p.evaluate(()=>!el('#desktop-guide').open&&el('#tool-drawer').hidden),await focus());
 await p.locator('#more-tools').focus();await press('ArrowDown');const h1=await focus();await press('End');const h2=await focus();await press('Escape');
 check('drawer navigation',h1==='play'&&h2==='local-debug-launch'&&await focus()==='more-tools',[h1,h2,await focus()]);
 const shot=await p.evaluate(async()=>{
  const native=HTMLCanvasElement.prototype.toBlob,save=HTMLAnchorElement.prototype.click;
  const shots=[],queue=[];
  HTMLCanvasElement.prototype.toBlob=function(cb){queue.push(cb)};
  HTMLAnchorElement.prototype.click=function(){shots.push(this.download)};
  try{
   el('#photo').click();el('#photo').click();el('#four-view').click();
   const pending=queue.length;
   for(const cb of queue.splice(0))cb(new Blob(['sample']));
   el('#photo').click();for(const cb of queue.splice(0))cb(null);
   const err=el('#toast').textContent;
   el('#photo').click();for(const cb of queue.splice(0))cb(new Blob(['sample']));
   return {pending,shots,err};
  }finally{HTMLCanvasElement.prototype.toBlob=native;HTMLAnchorElement.prototype.click=save}
 });
 check('single photo encoder',shot.pending===1,shot.pending);
 check('filename bound to captured frame',shot.shots[0]==='余晖-河岸小憩.png'&&shot.shots.at(-1)==='余晖-四季同屏.png',shot.shots);
 check('photo failure visible and retriable',/未能|失败/.test(shot.err),shot.err);
 await p.close();
 save('controls',{rows,errors,bad});console.log(rows.length,bad);assert.deepEqual(bad,[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
