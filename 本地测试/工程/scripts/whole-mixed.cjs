'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const results=[],bad=[];
 for(const [w,h,group] of [[1280,720,'desk'],[390,844,'phone'],[844,390,'wide']]){
  const p=await setup(w,h,6);
  const r=await p.evaluate(async({group,n,startSeed})=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   const click=s=>el(s).click();
   const max={frames:0,flock:0,visitors:0,balloons:0,canvases:0,dom:0,x:0,y:0},states={},fail=[],issues={},samples=[],visits={},flags=[];
   let seed=startSeed^(group==='desk'?12345:group==='phone'?34567:56789),t=0,steps=0,i=-1,action,previous;
   const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296),pick=a=>a[Math.floor(random()*a.length)];
   const panic=(tag,info)=>{if(!issues[tag]){fail.push({i,t,previous,action,tag,info})}issues[tag]=(issues[tag]||0)+1};
   const probe=()=>{
    const w=m.walk,c=m.couple,b=m.butterflies,cat=m.cat;
    states[w.state]=(states[w.state]||0)+1;
    if(![w.x,w.sit,w.heading,w.velocity,cat.x,cat.y,c.windOffset,m.rest.bend,+d.cameraX,+d.headLean].every(Number.isFinite))panic('nonfinite',w.state);
    if(w.x<29.8||w.x>930.2||w.sit<0||w.sit>1||Math.abs(w.heading)>1.001)panic('limits',[w.x,w.sit,w.heading]);
    if(w.state==='seated'&&(Math.abs(w.x-w.dock)>.3||w.sit<.99))panic('seat slip',[w.x,w.dock,w.sit]);
    if(w.sit&&m.rest.bend>.015)panic('squat on bench',[w.sit,m.rest.bend]);
    if(c.embrace!==0||c.tethered.length>8||c.tethered.filter(x=>x.heart).length>1)panic('couple',[c.embrace,c.tethered.length]);
    if(b.flock.some(v=>!Number.isFinite(v.x+v.y)))panic('butterfly position',b.flock.map(x=>[x.x,x.y]));
    if(m.waterTouch.points.length>4)panic('ripples');
    if([...document.querySelectorAll('audio')].filter(a=>!a.paused).length>1)panic('audio overlap');
    const raf=outstanding();
    if(d.sceneState==='ready'&&!el('#portrait').open&&raf<1)panic('stalled');
    if(raf>3)panic('extra frame loops',raf);
    max.frames=Math.max(max.frames,raf);max.flock=Math.max(max.flock,b.flock.length);max.visitors=Math.max(max.visitors,b.visitors.length);
    max.balloons=Math.max(max.balloons,c.flying.length+c.tethered.length);
    if(steps%41===0){
     const all=document.querySelectorAll('*').length;max.dom=Math.max(max.dom,all);
     const dest=document.createElement('canvas');dest.width=24;dest.height=14;
     const g=dest.getContext('2d',{willReadFrequently:true});g.drawImage(el('#scene'),0,0,24,14);
     const pixels=new Uint32Array(g.getImageData(0,0,24,14).data.buffer),unique=new Set(pixels).size;
     if(unique<50)panic('empty scene',unique);
     samples.push([i,steps,all,unique]);
    }
   };
   const advance=secs=>{let rem=secs;while(rem>.00001){const dt=Math.min(rem,pick([.031,.063,.08,.116,.15,.195,.285]));step(dt*1000);steps++;t+=dt;probe();rem-=dt}};
   if(group==='wide'){click('#four-view');advance(4)}
   const debug=[...document.querySelectorAll('[data-debug]')].map(a=>a.dataset.debug).filter(x=>group==='desk'||!['four','season:0','season:1','season:2','season:3'].includes(x));
   const tasks=['left','right','change','stop','seat','path','walk','phone','turn','musicOff','menu','freeze','blur','rest','photoHint','idle',...debug];
   for(i=0;i<n;i++){
    action=i<tasks.length?tasks[i]:pick(tasks);
    visits[action]=(visits[action]||0)+1;
    switch(action){
     case 'left':case 'right':case 'change':case 'stop':{
      const j=pick(['ArrowLeft','d','ArrowRight','a']);key('down',j);advance(.1+random()*1.6);
      if(action==='change'){key('down','ArrowLeft');advance(.15);key('up','ArrowLeft')}
      key('up',j);break}
     case 'seat':click('#seat-action');break;
     case 'path':m.walk.walkTo(35+random()*890);break;
     case 'walk':click('#play');break;
     case 'phone':case 'turn':case 'musicOff':{
      click('#detail');for(let k=0;k<5;k++)click(pick(['#jj-turn','#turn','#gem-turn','#partner-turn','#portrait-canvas','#mystery-toggle','#jj-lyrics-toggle','#gem-lyrics-toggle','#lyrics-toggle','#jj-toggle','#gem-toggle','#companion-toggle']));
      click('#close');await wait(20);break}
     case 'menu':click('#more-tools');click('#more-tools');break;
     case 'freeze':document.dispatchEvent(new Event('freeze'));step(13000);document.dispatchEvent(new Event('resume'));break;
     case 'blur':window.dispatchEvent(new Event('blur'));break;
     case 'rest':hit('wake');hit('crouch');break;
     case 'photoHint':click('#hide');click('#wake');break;
     case 'idle':advance(4);break;
     default:if(action==='partner')el('#debug-partner').value=pick(['jj','mystery','xue','gem','none']);
      hit(action);break;
    }
    if(i%9===0||action==='partner'||action==='couple')await wait(28);
    if(i%87===63){
     window.dispatchEvent(new Event('afterglow-surface-lost'));window.dispatchEvent(new Event('afterglow-surface-restored'));await wait(380);
     flags.push(d.sceneState);if(d.sceneState!=='ready')panic('restore',d.sceneState);
    }
    advance(.22+random()*1.06);previous=action;
   }
   advance(6);return {steps,t,n,startSeed,max,states,fail,issues,flags,samples,visits};
  },{group,startSeed:Number(process.env.PROP_SEED||0),n:+(process.env.TRIALS||360)});
  results.push({group,...r});if(r.fail.length)bad.push([group,r.issues]);save('mixed',{results,bad,errors});
  console.log(group,r.steps,r.t.toFixed(1),JSON.stringify(r.issues));await p.close();
 }
 assert.deepEqual(bad,[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
