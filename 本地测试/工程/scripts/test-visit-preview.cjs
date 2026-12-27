'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const folder=path.join(__dirname,'../verification/whole-20261225',process.env.WHOLE_STAGE||'preview');
const html=pathToFileURL(path.resolve(process.env.LOCAL_PREVIEW_ROOT||path.join(__dirname,'../..'),'和小猫坐一会-逐帧预览.html')).href;
(async()=>{
 fs.mkdirSync(folder,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const report=[],errors=[];
  for(const [width,height] of [[1280,720],[390,844],[320,568],[844,390]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900});
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   p.setDefaultTimeout(4300);
   await p.goto(html);
   await p.waitForFunction(()=>window.document.querySelector('output').value.includes('/'));
   const read=()=>p.evaluate(()=>({idx:index,group:selected,duration:length,count:line.length,caption:find('#caption').textContent,
    side,rate,running,overflow:document.documentElement.scrollWidth-innerWidth,art:g.getImageData(480,390,2,2).data[3]}));
   const set=t=>p.evaluate(t=>{slider.value=String(t);slider.dispatchEvent(new Event('input'))},t);
   const base=await read();
   assert(base.duration>47&&base.duration<81&&base.count>260&&base.overflow===0&&base.art===255,JSON.stringify(base));
   await set(2330);
   await p.screenshot({path:path.join(folder,'preview-'+width+'.png'),fullPage:true});
   for(let id=0;id<6;id++){
    await p.locator('[data-id="'+id+'"]').click();
    await set(4800);
    const a=await read();assert(a.count>=13&&a.idx>1&&!a.running&&a.group===id);
    await p.locator('#prev').click();assert.equal((await read()).idx,a.idx-1);
    await p.keyboard.press('ArrowRight');assert.equal((await read()).idx,a.idx);
    if(id===3&&width===1280)await p.screenshot({path:path.join(folder,'singular.png'),fullPage:true});
   }
   await set(0);
   await p.locator('#prev').click();assert.equal((await read()).idx,(await read()).count-1);
   await p.locator('#next').click();assert.equal((await read()).idx,0);
   for(const rate of [.5,.25,1]){await p.locator('#speed').click();assert.equal((await read()).rate,rate)}
   await p.locator('#side').click();
   await set(770);const side=await read();
   assert(side.group===-1&&side.side===1&&!side.running);
   await p.locator('#play').click();assert((await read()).running);
   await p.locator('#all').click();assert.equal((await read()).group,-1);
   await set(10000);assert.equal(await p.locator('#play').textContent(),'重播');
   await p.locator('#play').click();await p.waitForFunction(()=>index<20);
   assert((await read()).running);
   report.push({width,...base});await p.close();
  }
  fs.writeFileSync(path.join(folder,'preview.json'),JSON.stringify({report,errors},null,2));
  assert.deepEqual(errors,[]);console.log('preview',report.map(r=>[r.width,r.count,r.duration]));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
