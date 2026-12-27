'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const bad=[],rows=[];
 const p=await setup(1280,720,3,true);
 const result=await p.evaluate(async()=>{
  if(el("#debug-auto-rest").checked)el("#debug-auto-rest").click();
  const w=m.walk,snap=()=>({x:w.x,state:w.state,sit:w.sit,bend:m.rest.bend,lean:+d.headLean,auto:w.auto,armed:w.armed,ang:w.heading,target:w.target,action:m.rest.action});
  const tests=[];
  const press=(dir,t)=>{key('down',dir);play(t,.031);key('up',dir);play(3.2,.071)};
  const check=(test,ok,meta={})=>tests.push({test,ok,...meta});
  const measure=(label,dir,t)=>{
   const start=snap();press(dir,t);const end=snap(),travel=(end.x-start.x)*(dir==='ArrowRight'?1:-1);
   check(label,travel>1&&end.state==='idle'&&!end.action&&end.sit===0&&end.lean<=.03,{t,dir,travel,start,end});
  };
  for(const dir of ['ArrowLeft','ArrowRight']){
   for(const t of [.09,.19,.33,.58]){
    hit('crouch');play(2);
    check('crouch entered',m.rest.bend>.96);
    measure('leave crouch on input',dir,t);
   }
  }
  const park=()=>{el('#seat-action').click();play(6,.15);check('reached seat',w.state==='seated'&&Math.abs(w.x-w.dock)<.1,snap())};
  for(const kind of ['alone','lean']){
   if(kind==='lean'){el('#mystery-toggle').click();await new Promise(r=>setTimeout(r,350))}
   for(const dir of ['ArrowLeft','ArrowRight'])for(const t of [.09,.19,.38,.71,1.13]){
    park();measure('leave seat '+kind,dir,t);
   }
  }
  park();
  el('#seat-action').click();play(.93,.026);const rising=snap();
  el('#seat-action').click();play(2.55,.044);
  check('change mind while rising',rising.state==='standing_up'&&rising.sit>0&&w.state==='seated',{rising,end:snap()});
  if(w.state==='seated'){el('#seat-action').click();play(2.5)}
  w.walkTo(591);play(5);
  el('#seat-action').click();play(.48,.02);
  const approaching={...snap(),label:el('#seat-action').textContent};
  el('#seat-action').click();play(5);
  check('cancel request before reaching bench',w.state==='idle'&&w.x<w.dock-20&&approaching.label.includes('取消'),{approaching,end:snap()});
  if(w.state!=='seated')park();hit('butterfly:hair');play(5);
  const head=snap();w.walkTo(778);play(7);
  check('move breaks lean and hair landing',head.lean>.9&&w.x>776&&+d.headLean<.1&&d.hairWing==='none',{head,end:snap()});
  return tests;
 });
 rows.push(...result);bad.push(...rows.filter(r=>!r.ok));
 save('postures',{bad,rows,errors});
 console.log(rows.length,bad.length,bad.slice(0,3).map(x=>[x.test,x.t,x.dir,x.travel]));await p.close();
 assert.equal(bad.length,0);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
