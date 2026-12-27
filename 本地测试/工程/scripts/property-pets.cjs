'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{


 const results=[];
 for(const [w,h] of [[1280,720],[390,844],[320,568],[844,390]]){
  const p=await setup(w,h,2);
  const advance=t=>p.evaluate(t=>play(t,.03333),t);
  // The open side can be 50 path units away if the bench blocks the near side.
  const settle=async()=>p.evaluate(()=>{
   for(let i=0;i<60&&(!m.rest.visit||m.rest.bend<1);i++)play(.08,.02);
  });
  const capture=async name=>{
   const data=await p.evaluate(()=>({x:m.walk.x,y:m.cat.y,action:m.cat.action,pet:m.rest.action,lap:m.rest.visit?.lap,style:m.rest.visit?.style,bend:m.rest.bend,tip:!el('#pet-cat').hidden}));
   results.push({w,name,...data});
   if(w===1280||w===390)await p.screenshot({path:path.join(dir,name+'-'+w+'.png')});
   return data;
  };
  await p.evaluate(()=>{m.rest.random=()=>0;});
  await advance(1.15);assert.equal(await p.evaluate(()=>m.rest.action),'crouch');
  await p.evaluate(()=>{ctrl.wake();el('#debug-auto-rest').click();});await advance(2.5);
  assert.equal(await p.evaluate(()=>m.rest.action),null);
  await p.evaluate(()=>{m.walk.walkTo(701)});await advance(6);
  await p.evaluate(()=>hit('butterfly:chase'));await advance(1.86);
  const jump=await capture('pounce');assert(jump.y < -7&&jump.action==='pounce');
  await advance(1.8);
  await p.evaluate(()=>m.walk.walkTo(m.walk.bench+m.cat.x-26));await advance(10);
  const button=p.locator('#pet-cat');await button.click({timeout:2500});
  await settle();const pet=await capture('pet');
  assert(pet.pet==='pet'&&pet.bend>.98&&pet.tip);
  await advance(2.3);
  const lap=await capture('lap');assert.equal(lap.lap,1);
  await p.keyboard.down('ArrowRight');await advance(2.3);await p.keyboard.up('ArrowRight');await advance(.8);
  const after=await capture('after');assert(!after.pet&&after.x>pet.x);
  await p.evaluate(()=>{m.walk.walkTo(m.walk.bench+m.cat.x+23);});await advance(4.5);
  // The cat can sidestep a passing walker. Approach again from its new side.
  if(!await button.isVisible()){
   await p.evaluate(()=>m.walk.walkTo(m.walk.bench+m.cat.x+22));await advance(3);
  }
  await button.click({timeout:2500});await settle();const other=await capture('pet-left');
  assert(other.pet==='pet'&&other.bend>.98);await advance(14);
  assert.equal((await capture('still-petting')).lap,1);
  await button.click({timeout:2500});await advance(2.4);
  assert(await p.evaluate(()=>!m.rest.action&&!m.cat.petting));
  await p.close();
 }
 save('pets',{results,errors});assert.deepEqual(errors,[]);console.log('pet and jump samples',results.length);
 
}).catch(e=>{console.error(e);process.exitCode=1});
