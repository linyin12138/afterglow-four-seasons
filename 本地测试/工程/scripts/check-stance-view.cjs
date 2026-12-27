'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/waterlife/stance'),dir=path.resolve(__dirname,'../..');
const entry=n=>pathToFileURL(path.join(dir,n)).href;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),report={errors:[],external:[],sizes:[],walk:[]};
 const test=async(width,height)=>{
  const p=await b.newPage({viewport:{width,height},hasTouch:width<850,isMobile:width<850,reducedMotion:'reduce'});
  await p.context().setOffline(true);
  p.on('pageerror',e=>report.errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url().slice(0,70));});
  await p.goto(entry('面向夕阳-逐帧慢放.html'));
  await p.waitForSelector('body[data-ready="1"]',{timeout:6500});
  const tap=async sel=>width<850?p.tap(sel):p.click(sel);
  await tap('[data-jump="2.30"]');await tap('#guide');await p.waitForTimeout(330);
  assert.equal(await p.locator('#phase').innerText(),'抱膝');
  assert.equal(await p.locator('#guide').getAttribute('aria-pressed'),'true');
  const state=await p.evaluate(()=>({width:document.documentElement.clientWidth,content:document.documentElement.scrollWidth,view:document.querySelector('#view').getBoundingClientRect().toJSON(),time:+document.querySelector('#seek').value}));
  report.sizes.push(state);assert(state.width===state.content&&state.time===276);
  await p.screenshot({path:path.join(out,'loupe-'+width+'.png'),fullPage:true});
  await tap('#next');assert.equal(await p.locator('#seek').inputValue(),'277');
  await p.keyboard.press('ArrowLeft');assert.equal(await p.locator('#seek').inputValue(),'276');
  await tap('[data-jump="1.10"]');await tap('[data-rate=".25"]');await tap('#play');await p.waitForTimeout(430);await tap('#play');
  const offset=+(await p.locator('#seek').inputValue())-132;assert(offset>=8&&offset<36,'slow motion delta '+offset);
  await tap('[data-jump="7.36"]');await tap('[data-rate="1"]');await tap('#play');await p.waitForFunction(()=>document.querySelector('#play').textContent==='重播',null,{timeout:3200});
  await tap('#play');await p.waitForTimeout(130);await tap('#play');assert(+(await p.locator('#seek').inputValue())<70);
  if(width===1280){
   report.loupe=await p.evaluate(()=>{
    const signatures=[];
    for(const f of [0,12,33,84,142,168,432,765,805,866,901]){
     scrub(48+f);const a=rig.parts.getContext('2d').getImageData(0,0,224,256).data;
     let n=0;for(let i=0;i<a.length;i++)n=Math.imul(n,31)+a[i]|0;signatures.push(n);
    }return signatures;
   });
  }
  await tap('#walk');
  await tap('#phasejump button:nth-child(2)');await p.waitForTimeout(90);
  assert.equal(await p.locator('#phase').innerText(),'转身');
  const walk=await p.evaluate(()=>{
   const start=+document.querySelector('#seek').value;
   const result={width:innerWidth,start,order:Object.keys(markers),length:route.length};
   const stop=markers.收步,turn=markers.回望;
   if(!route.some(f=>f.sit===1)||!(stop>markers.起身&&turn>stop+140))throw Error('Incomplete trip');
   const rest=route.slice(stop,turn),finalX=route.at(-1).x;
   if(!(finalX<610&&finalX>=601&&rest.some(f=>f.x!==finalX)))throw Error('No free braking after key release');
   if(rest.slice(-136).some(f=>f.x!==finalX||f.pose.yaw!==-1))throw Error('No stationary pause before looking back');
   const shoes=[Infinity,Infinity];
   for(const f of rest){
    f.pose.ankles.forEach((a,i)=>{
     const x=f.x-a.z*75/112;
     if(x>shoes[i]+.09)throw Error('retreating slipper at stop');
     shoes[i]=Math.min(shoes[i],x);
    });
   }
   if(route.at(-1).pose!==rig.stance||!route.some(f=>f.state==='回望湖面')||route.filter(f=>f.state==='停步').length<139)throw Error('Missing hold and return');
   result.rail=0;result.outside=0;
   let colors=null;
   for(let j=0;j<route.length;j+=13){
    scrub(j);
    const v=picture.getBoundingClientRect(),r=document.querySelector('#frame').getBoundingClientRect();
    const a=v.x+(assets.x+2*(route[j].x-610))*v.width/528;
    if(a-r.x<15||r.right-a<15)result.outside++;
    const row=g.getImageData(244,157,52,1).data.join(',');
    if(!colors)colors=row;else if(row!==colors)result.rail++;
   }
   result.content=document.documentElement.scrollWidth;
   return result;
  });
  report.walk.push(walk);assert.equal(walk.outside,0);assert.equal(walk.content,width);assert.equal(walk.rail,0);
  assert.deepEqual(walk.order,['漫步','转身','入座','起身','收步','回望']);
  await tap('#phasejump button:nth-child(3)');await p.waitForTimeout(120);
  await p.screenshot({path:path.join(out,'turn-'+width+'.png'),fullPage:true});
  await tap('#phasejump button:nth-child(4)');assert.equal(await p.locator('#phase').innerText(),'起身');
  await tap('#phasejump button:nth-child(5)');assert.equal(await p.locator('#phase').innerText(),'收步');
  await tap('#phasejump button:nth-child(6)');assert.equal(await p.locator('#phase').innerText(),'回望湖面');
  await tap('#rest');assert.equal(await p.locator('#phase').innerText(),'站立');
  await p.close();
 };
 try{
  await test(1280,800);await test(390,844);await test(320,568);await test(844,390);
  const p=await b.newPage({viewport:{width:1280,height:720}});
  await p.context().setOffline(true);
  // Match the autumn light in the fixed motion view. Winter bounce is pose-dependent.
  await p.addInitScript(()=>{Date.prototype.getMonth=()=>9;});
  await p.goto(entry('点我打开-余晖本地后台测试版.html'));
  await p.waitForSelector('[data-scene-state=ready][data-quality=detail]');
  await p.waitForTimeout(1550);
  report.engine=await p.evaluate(async()=>{
   const draw=PixelRig.prototype.draw;
   let base=null;
   PixelRig.prototype.draw=function(g,x,y,h,pose){if(pose.fold)base=this;return draw.apply(this,arguments);};
   for(let n=0;n<16&&!base;n++)await new Promise(requestAnimationFrame);
   PixelRig.prototype.draw=draw;
   if(!base)throw Error('No standing rig');
   LocalDebug.controller.crouch(5,'累了');
   const rest=LocalDebug.controller.m.rest,c=document.createElement('canvas');c.width=300;c.height=300;
   const g=c.getContext('2d'),signatures=[];
   for(let i=0;i<=901;i++){
    if(i)rest.step(1/120,true);
    if(![0,12,33,84,142,168,432,765,805,866,901].includes(i))continue;
    const pose=rest.bend>0?PixelPose.crouch(rest.bend,rest.rise,rest.settle):base.stance;
    base.draw(g,150,250,150,pose);
    const a=base.parts.getContext('2d').getImageData(0,0,224,256).data;
    let n=0;for(let j=0;j<a.length;j++)n=Math.imul(n,31)+a[j]|0;signatures.push(n);
   }
   return signatures;
  });
  assert.deepEqual(report.engine,report.loupe);assert.deepEqual(report.external,[]);assert.deepEqual(report.errors,[]);
  report.passed=true;console.log('Verified controls, offline and 11 pose buffers on',report.sizes.map(s=>s.width));
 }finally{fs.writeFileSync(path.join(out,'loupe.json'),JSON.stringify(report,null,2));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
