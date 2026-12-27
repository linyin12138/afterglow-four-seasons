'use strict';
require('./scene-harness.cjs')(async({assert,setup,save,errors})=>{
 const list=[];
 for(const [w,h] of [[1280,720],[390,844]]){
  const p=await setup(w,h,2);
  await p.evaluate(()=>{el('#debug-auto-rest').click();play(.5)});
  // Work from both sides of the path, right beside the bench, exactly at
  // the walking goal and in the last possible sliver of open space.
  for(const [x,delta,stopAt] of [[60,-33,2.51],[72,24,3.34],[96,-18,4.94],[107,30,.38],[108,-24,2.77],[110,-33,5.77],[110,12,10.03],[110,0,1.88]]){
   const data=await p.evaluate(async([x,delta,stopAt])=>{
    const {walk,cat,rest}=m;
    const start=walk.bench+x+delta;
    Object.assign(cat,{x,y:0,surface:'ground',state:'rest',pending:false,petting:0,restMode:'watch',action:'watch',cooldown:200});
    walk.x=start;play(2.5);
    await waitForPet();const btn=el('#pet-cat');
    if(btn.hidden)return {error:'no invitation',state:walk.state,x:walk.x,hold:rest.action};
    btn.click();
    const wait=(test,max=6)=>{
     let t=0;for(;!test()&&t<max;t+=.043)play(.043);return t;
    };
    const approach=wait(()=>rest.visit);
    if(!rest.visit)return {error:'not started',state:walk.state,x:walk.x,bearing:walk.heading,goal:walk.target};
    const v=rest.visit;
    const place=walk.x-walk.bench;
    play(stopAt-v.age,.026);
    const yaw=v.side,leapt=v.lap>0;
    if(btn.hidden)return {error:'no exit',age:v.age,state:walk.state};
    btn.click();const end=wait(()=>!rest.visit,2.45);play(.12);
    const dir=cat.sample().flip?1:-1;
    return {approach,end,place,leapt,side:yaw,face:dir,standing:rest.action===null,catFree:!cat.petting&&cat.surface==='ground',catX:cat.x};
   },[x,delta,stopAt]);
   list.push({w,x,delta,stopAt,...data});save('routes',list);
   assert(!data.error,JSON.stringify(list.at(-1)));
   assert(data.standing&&data.catFree&&data.end<2.4&&data.approach<4.2,JSON.stringify(list.at(-1)));
   assert(Math.abs(data.place-x+24*data.side)<.12&&data.place>=83.9);
   assert(Math.abs(data.catX-x)<.1);assert.equal(data.face,data.leapt?data.side:-data.side);
  }
  // Interrupt the route before sitting down. Neither actor may be stuck
  // waiting for a goal which has been cancelled by a direction key.
  const free=await p.evaluate(()=>{
   Object.assign(m.cat,{x:72,cooldown:120});m.walk.x=m.walk.bench+48;play(2.2);
   el('#pet-cat').click();play(.27);key('down','ArrowRight');play(.32);key('up','ArrowRight');play(.74);
   return {walking:m.walk.target,pet:m.rest.action,busy:!!m.cat.petting};
  });
  assert.deepEqual(free,{walking:null,pet:null,busy:false});
  await p.close();
 }
 assert.deepEqual(errors,[]);console.log('pet routes',list.length,'longest approach',Math.max(...list.map(item=>item.approach)));
}).catch(e=>{console.error(e);process.exitCode=1});
