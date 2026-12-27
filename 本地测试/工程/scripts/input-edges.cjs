'use strict';
require('./scene-harness.cjs')(async({setup,dir,assert,save,url,fs,path})=>{
 const checks=[],failures=[];
 const record=(key,ok,data)=>{checks.push({key,ok,data});if(!ok)failures.push({key,data})};
 for(const [w,h] of [[1366,768],[390,844],[320,568],[844,390]]){
  const page=await setup(w,h,2,false);
  const tap=async s=>{const t=page.locator(s);if(w<900)await t.tap({timeout:3000});else await t.click({timeout:3000})};
  await page.waitForFunction(()=>!el('#loading'));
  const action=async(k,fn)=>{
   try{await fn()}catch(e){record(w+'-'+k,false,e.message.slice(-320));await page.screenshot({path:path.join(dir,'edges-'+w+'-'+k+'.png')})}
  };
  await action('cat',async()=>{
   await tap('#cat-interact');
   record('cat opens panel '+w,await page.isVisible('#local-debug-panel'));
   if(w>900){
    for(const b of await page.locator('#local-debug-panel input[type=range],#local-debug-panel select').all()){
     const id=await b.getAttribute('id'),range=await b.getAttribute('type')==='range';
     const min=await b.evaluate(b=>b.min||b.options[0].value),max=await b.evaluate(b=>b.max||b.options[b.options.length-1].value);
     await b.focus();
     for(const [key,value] of [['End',max],['Home',min]]){
      await b.press(key);
      record('keyboard '+id+' '+key,(await b.inputValue())===value,{range,value,got:await b.inputValue()});
     }
    }
   }
   await tap('#local-debug-close');
  });
  await action('face',async()=>{
   await tap('#detail');await tap('.primary-character .character-name');
   record('zoom label '+w,await page.getAttribute('#portrait-canvas','data-facing')==='detail');
   await tap('#song-toggle');await tap('#song-toggle');await tap('#close');
   record('double song '+w,await page.evaluate(()=>el('#scene-music').paused));
  });
  await action('season',async()=>{
   for(const i of [3,0,2,1,1,3]){await tap('[data-season="'+i+'"]');await page.waitForTimeout(30)}
   await tap('#season-auto');await tap('#season-auto');
   const states=await page.evaluate(()=>[el('#season-auto').getAttribute('aria-pressed'),el('#scene-music').paused,d.sceneState]);
   record('tour stop '+w,states[0]!=='true'&&states[1]&&states[2]==='ready',states);
  });
  if(w<500)await action('arrows',async()=>{
   const session=await page.context().newCDPSession(page);
   for(const id of ['right','left']){
    const q=await page.locator('#'+id).boundingBox();
    const x=await page.evaluate(()=>m.walk.x);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:q.x+q.width/2,y:q.y+q.height/2}]});
    await page.waitForTimeout(430);
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(320);
    const y=await page.evaluate(()=>m.walk.x);
    record(id+' held '+w,(y-x)*(id==='left'?-1:1)>1,{x,y});
   }
  });
  await action('quiet',async()=>{
   await tap('#hide');
   if(w<500){await tap('#portrait-fullscreen');await page.waitForTimeout(150)}
   await tap('#wake');
   record('restore '+w,await page.isVisible('#detail'));
  });
  const menu=async id=>{await tap('#more-tools');await tap('#'+id)};
  await action('desktop',async()=>{
   if(w<900){
    await tap('#more-tools');
    record('Windows-only actions hidden '+w,!await page.isVisible('#desktop-mode')&&!await page.isVisible('#floating-view'));
    await tap('#more-tools');return;
   }
   await menu('desktop-mode');
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:5500}),tap('#desktop-download')]);
   const file=await download.path(),size=fs.statSync(file).size;
   const original=fs.readFileSync('dist/downloads/afterglow-wallpaper-x64.zip');
   record('wallpaper '+w,fs.readFileSync(file).equals(original),size);await tap('#desktop-guide button');
   record('guide close '+w,!await page.isVisible('#desktop-guide'));
  });
  await action('save',async()=>{
   await menu('play');await menu('play');
   const expected=await page.evaluate(()=>{const c=el('#scene');return [Math.round(c.width*1080/c.height),1080]});
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:6500}),menu('photo')]);
   const buffer=fs.readFileSync(await download.path());
   const {width,height,data}=require('pngjs').PNG.sync.read(buffer);
   const hues=new Set();for(let n=0;n<data.length;n+=4*113)hues.add(data.readUInt32LE(n));
   record('scene photo '+w,width===expected[0]&&height===expected[1]&&hues.size>300,{width,height,expected,hues:hues.size});
  });
  await action('screen',async()=>{
   await menu('fullscreen');
   await page.waitForTimeout(150);if(await page.isVisible('#wake'))await tap('#wake');
   await tap('#four-view');await page.waitForTimeout(360);
   record('four '+w,await page.evaluate(()=>d.view==='four-seasons'));
  });
  await page.close();save('edges',{checks,failures});
 }
 // WebView bridge capture. This is a contract test, never a request to the user's desktop.
 const q=await setup(1366,768,3,false,p=>p.addInitScript(()=>{
  window.afterglowDesktop=true;window.commands=[];const host=new EventTarget();
  host.postMessage=x=>{commands.push(x);host.dispatchEvent(new MessageEvent('message',{data:x==='float'?'floating':x==='restore'?'standard':x}))};window.chrome.webview=host;
 }));
 for(const name of ['window-return','window-close']){
  await q.click('#more-tools');await q.click('#floating-view');await q.click('#'+name);
 }
 const seq=await q.evaluate(()=>commands);
 record('native bridge',seq.join(',')==='float,restore,float,close',seq);
 await q.close();
 if(url.startsWith('http'))for(const js of [true,false]){
  const p=await setup(390,844,5,false);
  let fail=true;
  await p.route('**/*.js',async r=>{
   if(fail&&(!js||r.request().url().endsWith('/app.js')))await r.abort();else await r.continue();
  });
  await p.goto(url);fail=false;
  await p.tap((js?'#error':'#loading')+' .reload-link');
  await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');
  record('cold retry '+js,await p.isVisible('#scene'));await p.close();
 }
 save('edges',{checks,failures});console.log('checks',checks.length,'failed',failures.length,failures.map(x=>x.key));assert.equal(failures.length,0);
}).catch(e=>{console.error(e);process.exitCode=1})
