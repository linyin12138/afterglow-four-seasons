const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/natural',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];
async function setup(month,width=1440,height=810){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width<900?2:1,isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
 await p.addInitScript(m=>{
  Date.prototype.getMonth=()=>m;let seed=17809;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  let q=0,t=22000;const frames=new Map();
  window.requestAnimationFrame=f=>{frames.set(++q,f);return q;};window.cancelAnimationFrame=k=>frames.delete(k);
  window.step=(ms=17)=>{t+=ms;const a=[...frames.values()];frames.clear();a.forEach(f=>f(t));};
  window.play=(seconds,dt=.25)=>{for(let i=0;seconds>1e-7&&i<12000;i++,seconds-=dt)step(1000*Math.min(dt,seconds));};
 },month);
 await p.goto(process.env.AFTERGLOW_URL);
 await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail'&&document.querySelector('#cat-interact:not([hidden])'),null,{timeout:16000,polling:50});
 await p.evaluate(()=>{
  window.ctrl=LocalDebug.controller;window.m=ctrl.m;window.el=s=>document.querySelector(s);window.canvas=el('#scene');
  window.grab=(x,y,w,h,scale=1)=>{
   const d=document.createElement('canvas'),r=canvas.height/540;d.width=w*scale;d.height=h*scale;
   const g=d.getContext('2d');g.imageSmoothingEnabled=scale<r;
   const left=+document.body.dataset.cameraX-canvas.width/(2*r);
   g.drawImage(canvas,Math.round((x-left)*r),Math.round(y*r),w*r,h*r,0,0,d.width,d.height);
   return d.toDataURL();
  };
  const fn=SeasonWorld.prototype.step;
  SeasonWorld.prototype.step=function(...args){if(!window.world)window.world=this;return fn.apply(this,args);};
  step();step(20);
 });
 return p;
}
try{

 const runs=[];
 for(const width of [1440,390,320]){
  const p=await setup(9,width,width===1440?810:width===390?844:568);
  await p.evaluate(()=>{el('#detail').click()});
  const views=await p.evaluate(()=>{
   const port=el('#portrait-canvas'),image=()=>[port.width,port.height,port.dataset.facing,port.toDataURL()];
   const front=image();port.click();const close=image();el('#turn').click();const back=image();
   return [front,close,back];
  });
  for(const [w,h,state,image]of views){assert(w===140&&h===230);save('girl-'+state+'-'+width,image);}
  assert.equal(new Set(views.map(v=>v[3])).size,3);
  await p.evaluate(()=>el('#turn').click());
  await p.waitForTimeout(350);
  await p.screenshot({path:path.join(out,'cards-'+width+'.png')});
  await p.evaluate(()=>{el('#close').click();step();});
  for(const [guest,card,toggle]of [['xue','companion','lyrics'],['gem','gem','gem-lyrics'],['jj','jj','jj-lyrics']]){
   await p.evaluate(card=>{el('#detail').click();el('#'+card+'-toggle').click();el('#close').click();},card);
   await p.waitForFunction(id=>document.body.dataset.companionId===id,guest,{polling:45});
   const data=await p.evaluate(({guest,toggle})=>{
    const phrase=el('#lyric-phrase'),ly=m.lyrics,starts=[],words=[],waits=[],lens=[];
    let prev='',stopped=0;
    for(let i=1;i<=340;i++){
     step(500);const text=phrase.textContent;
     if(text&&text!==prev){
      if(!ly.lines.includes(text)||ly.source!==guest)throw Error('wrong singer');
      if(words.at(-1)===text)throw Error('adjacent duplicate');
      if(stopped)waits.push((i-stopped)*.5);
      starts.push(i*.5);words.push(text);
      const r=phrase.getBoundingClientRect(),btn=el('#seat-action').getBoundingClientRect();
      const arrow=el('#right').getBoundingClientRect();if(r.left<0||r.right>innerWidth+.1||r.top<0||r.bottom>innerHeight+.1||r.bottom>btn.top+1||(innerHeight>innerWidth&&r.bottom+7>arrow.top))throw Error('clipped lyric: '+JSON.stringify([r,btn]));
     }
     if(prev&&!text){stopped=i;lens.push(i*.5-starts.at(-1));}prev=text;
    }
    const b=el('#'+toggle+'-toggle');if(b.getAttribute('aria-pressed')!=='true')throw Error('wrong state');b.click();play(47,.5);if(ly.enabled||phrase.textContent)throw Error('mute');b.click();play(2,.2);
    if(!ly.enabled||!phrase.textContent)throw Error('unmute');
    return {starts,waits,lens,lines:new Set(words).size};
   },{guest,toggle});
   assert(data.starts.length>=3&&data.starts[0]>=2.4&&data.starts[0]<=6.6);
   assert(data.waits.every(v=>v>=14&&v<=52)&&data.lens.every(v=>v>=6&&v<=9.5));
   runs.push({guest,width,...data});console.log(width,guest,data.starts.length,data.waits);
   if(guest==='jj'){
    await p.waitForTimeout(485);
    assert(await p.evaluate(()=>{const q=el('#lyric-phrase'),r=q.getBoundingClientRect();
      return getComputedStyle(q).opacity>.85&&r.width>10&&r.height>10;}),'A visible lyric must remain after the entrance');
    await p.screenshot({path:path.join(out,'verse-'+width+'.png')});
   }
   await p.evaluate(card=>el('#'+card+'-toggle').click(),card);
   assert(await p.evaluate(()=>!m.lyrics.enabled&&!el('#lyric-phrase').textContent));
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'verse-check.json'),JSON.stringify({runs,errors},null,2));
 }finally{await browser.close();} })().catch(e=>{console.error(e);process.exitCode=1});
