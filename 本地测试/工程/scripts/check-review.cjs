'use strict';
require('./scene-harness.cjs')(async({setup,assert,url,fs,path,errors})=>{
 const results={url,draws:[],touch:[],errors},bad=[];
 const need=(truth,label)=>{if(!truth)bad.push(label)};
 for(const value of [0,.052099,.0521,.34999,.35,.5]){
  const page=await setup(480,770,5,true,null,url,value);
  const record=await page.evaluate(async()=>{
   const rng=[Math.random(),m.rest.random(),m.couple.random()],label=el('#floating-view').getAttribute('aria-label');
   play(1.13,.03);
   const rest=m.rest.action;
   if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();
   play(3);
   el('#debug-partner').value='mystery';hit('partner');
   for(let i=0;i<160&&d.companionId!=='mystery';i++){await new Promise(ok=>setTimeout(ok,24));step()}
   play(.2);const ready=d.companionId,balloons=m.couple.tethered.length;
   hit('clear-balloons');play(66,.5);
   return {rng,rest,label,ready,balloons,events:m.couple.spawnEvents,fish:m.fish.events,cat:m.cat.surface,action:m.cat.action};
  });
  results.draws.push(record);
  need(record.rng.every(v=>v===value),'RNG '+value);
  need(record.rest===(value<.0521?'crouch':null),'rest '+value);
  need(record.ready==='mystery'&&record.balloons===(value<.35?8:0)&&record.events===(value<.35?1:0),'balloons '+value);
  need(record.fish===0&&record.cat==='ground'&&record.action==='groom','manual mode '+value);
  need(record.label.includes('Shift'),'Shift accessible label');
  await page.close();
 }
 for(const [w,h] of [[320,568],[390,844],[844,390],[1366,768]]){
  const page=await setup(w,h,2);
  await page.evaluate(()=>{if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();m.walk.walkTo(725);play(8)});
  await page.evaluate(()=>waitForPet());
  await page.evaluate(()=>{
   window.bounds=()=>{
    const b=el('#pet-cat'),r=b.getBoundingClientRect(),cat=el('#cat-interact').getBoundingClientRect();
    const occluded=['#seat-action','#left','#right','#cat-interact'].filter(s=>{
     const c=el(s),q=c.getBoundingClientRect();
     return !c.inert&&getComputedStyle(c).pointerEvents!=='none'&&q.width&&q.height&&q.right>r.left&&q.left<r.right&&q.bottom>r.top&&q.top<r.bottom;
    });
    const ok=[.2,.5,.8].every(u=>[.25,.5,.75].every(v=>document.elementFromPoint(r.x+r.width*u,r.y+r.height*v)===b));
    return {ok,occluded,x:r.x+r.width/2,y:r.y+r.height/2,dy:Math.round(cat.bottom-r.bottom),height:r.height,width:r.width};
   };
  });
  const press=async r=>{if(w<900)await page.touchscreen.tap(r.x,r.y);else await page.mouse.click(r.x,r.y)};
  const start=await page.evaluate(()=>bounds());await press(start);
  const samples=await page.evaluate(()=>{const list=[];for(let i=0;i<720;i++){step(1000/60);if(m.rest.visit&&!m.rest.visit.leaving&&!el('#pet-cat').hidden)list.push(bounds())}return list});
  const end=samples.at(-1),fail=[start,...samples].filter(r=>!r.ok||r.occluded.length||w<900&&r.height<44);
  results.touch.push({w,h,start,end,n:samples.length,fail:fail.length,example:fail[0]});
  need(start.dy<=68&&start.dy>=-12,'near cat '+w);need(!fail.length&&samples.length>=300,'touch path '+w);
  if(end){await press(end);need(await page.evaluate(()=>{play(4);return !m.rest.visit&&m.cat.surface==='ground'}),'exit '+w)}
  await page.close();
 }
 results.failures=bad;
 const file=path.resolve(__dirname,'../verification/motion/review-'+(process.env.REVIEW_LABEL||'current')+'.json');
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(results,null,2));
 console.log(results.touch.map(r=>[r.w,r.start.height,r.start.dy,r.n,r.fail]),bad);
 assert.deepEqual(bad,[]);
});
