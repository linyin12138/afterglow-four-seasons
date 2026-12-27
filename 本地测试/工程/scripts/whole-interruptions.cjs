'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const rows=[];
 const trial=async(label,fn,...args)=>{
  const p=await setup(...args);
  try{
   const result=await p.evaluate(fn);
   rows.push({label,...result});console.log(result.ok?'pass':'FAIL',label,JSON.stringify(result).slice(0,152))
  }finally{await p.close()}
 };
 await trial('one-tap',()=>{
  const start=m.walk.x; key('down','ArrowLeft');key('up','ArrowLeft');play(2,.025);const first=m.walk.x;
  el('#left').click();play(2,.025);const second=m.walk.x;
  return {ok:start-first>1&&first-second>1,start,first,second}
 },390,844);
 await trial('recover-tap',()=>{
  hit('crouch');play(2);const bend=m.rest.bend;
  key('down','ArrowLeft');key('up','ArrowLeft');play(2);
  return {ok:bend>.95&&!m.rest.action,rest:m.rest.action,bend}
 });
 await trial('walk-pause',()=>{
  el('#play').click();play(1);document.querySelector('#detail').click();
  document.querySelector('#close').click();play(1.2);const x=m.walk.x;play(2);
  return {ok:!m.walk.auto&&Math.abs(x-m.walk.x)<.15,x,end:m.walk.x}
 });
 await trial('held-through-seat',async()=>{
  el('#mystery-toggle').click();await new Promise(r=>setTimeout(r,450));
  key('down','ArrowRight');play(10);const held=+d.headLean;key('up','ArrowRight');play(4);
  return {ok:held>.91&&+d.headLean>.91,held,end:d.headLean,action:d.action}
 });
 await trial('seat-interruption',()=>{
  el('#seat-action').click();play(.85);
  key('down','ArrowLeft');play(1.4);key('up','ArrowLeft');play(4);
  return {ok:m.walk.x<613&&m.walk.state==='idle',x:m.walk.x,state:d.action}
 });
 await trial('partner-panel',async()=>{
  el('#jj-toggle').click();await new Promise(r=>setTimeout(r,380));
  const guest=d.companionId;el('#more-tools').click();el('#local-debug-launch').click();
  const partner=el('#debug-partner').value,selected=el('#debug-lyric-source').value;
  hit('lyric');play(.5);
  return {ok:guest===partner&&selected==='jj'&&d.lyricsSource==='jj',guest,partner,selected,lyrics:d.lyricsSource}
 });
 await trial('range-focus',()=>{
  el('#season-range').focus();el('#season-range').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));play(.5);
  return {ok:+el('#season-range').value===1&&m.walk.x===610,value:el('#season-range').value,x:m.walk.x}
 });
 await trial('season-in-panorama',()=>{
  el('#four-view').click();play(3.2);hit('season:2');play(11,.15);
  return {ok:d.view==='single'&&d.season==='秋',view:d.view,season:d.season}
 });
 await trial('crossfade-debug-koi',()=>{
  el('#four-view').click();play(.45);
  hit('koi');play(3.2);return {ok:d.view==='four-seasons'&&+el('#season-range').value===0,underlying:el('#season-range').value,seasons:d.growth}
 });
 await trial('phone-splash-boundary',()=>{
  let misses=[];
  for(const position of [.10,.90])for(const direction of [-1,1]){
   try{ctrl.fish({position,direction})}catch(e){misses.push([position,direction,e.message])}
  }
  return {ok:!misses.length,misses}
 },320,740);
 await trial('bench-cat',async()=>{
  const c=m.cat;c.x=28;c.surface='bench';c.y=-33;c.state='rest';el('#mystery-toggle').click();
  await new Promise(r=>setTimeout(r,370));play(4);
  return {ok:c.surface==='bench'&&c.x>=39,x:c.x,action:c.action,surface:c.surface}
 });
 await trial('rapid-balloon-repeat',async()=>{
  el('#mystery-toggle').click();await new Promise(r=>setTimeout(r,340));play(1);
  hit('clear-balloons');hit('balloons');play(.6);hit('release');play(.5);
  hit('balloons');play(.3);const t=m.couple.tethered.length;
  hit('scatter');play(.5);const flight=m.couple.flying.length;
  hit('clear-balloons');play(.1);return {ok:flight===8&&t===7&&!m.couple.flying.length,flight,t}
 });
 await trial('early-action-stand',()=>{
  hit('sit');play(1.28);hit('stand');play(6);
  return {ok:d.action==='idle'&&!m.walk.wantSeat,x:m.walk.x,action:d.action};
 });
 await trial('stop-far-click',()=>{
  m.walk.walkTo(161);play(.6);el('#local-debug-launch').click();play(.8);const x=m.walk.x;play(1);
  return {ok:Math.abs(x-m.walk.x)<.14,x,end:m.walk.x}
 });
 await trial('late-recovery',async()=>{
  el('#detail').click();window.dispatchEvent(new Event('afterglow-surface-restored'));
  await new Promise(r=>setTimeout(r,240));el('#close').click();play(.9);
  return {ok:d.sceneState==='ready',state:d.sceneState}
 });
 save('interruptions',{rows,errors});
 assert.deepEqual(rows.filter(r=>!r.ok).map(r=>r.label),[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
