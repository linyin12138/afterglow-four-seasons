'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const out='verification/holistic/',url=pathToFileURL(path.resolve('../余晖-全景复测.html')).href;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),rows=[];
 try{
 for(const width of [1280,390,320]){
  const p=await b.newPage({viewport:{width,height:width===1280?860:844},isMobile:width<500,hasTouch:width<500});
  const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await p.context().setOffline(true);p.setDefaultTimeout(3500);await p.goto(url);
  assert.equal(await p.locator('#control tr').count(),98);
  assert.equal(await p.locator('#shots button').count(),9);
  assert(await p.evaluate(()=>Array.from(document.links).every(a=>a.protocol==='file:')));
  const paths=await p.evaluate(()=>Array.from(document.links,a=>a.href));for(const link of paths)assert(fs.existsSync(new URL(link)));
  const shot=await p.evaluate(async()=>{const r=[];for(const opt of document.querySelectorAll('#shots button')) {
    opt.click();await document.querySelector('#crop').decode();
    const image=document.querySelector('#crop');r.push([image.naturalWidth,image.naturalHeight]);
  } return r});
  assert(shot.every(([w,h])=>w===420&&h===214));
  for(let n=0;n<4;n++){
   const button=p.locator('#zooms button').nth(n);
   if(width<500)await button.tap();else await button.click();
   assert.equal(await p.locator('#crop').evaluate(el=>el.offsetWidth),420*(n+1));
  }
  await p.locator('#shots button').first().click();await p.locator('#zooms button').nth(width===1280?1:0).click();
  await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:out+'report-'+width+'.png'});
  const query=p.locator('#filter');await query.fill('气球');
  const results=await p.locator('#control tr:visible').count();assert(results>=3&&results<98);
  await query.fill('nonexistent');assert.equal(await p.locator('#control tr:visible').count(),0);
  await query.fill('');assert.equal(await p.locator('#control tr:visible').count(),98);
  await p.evaluate(()=>Array.from(document.querySelectorAll('details'),d=>d.open=true));
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  assert.equal(overflow,0);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  rows.push({width,overflow,shots:shot.length,results,links:paths.length,errors,external});await p.close();
 }
 }finally{await b.close()}
 console.log(rows);fs.writeFileSync(out+'report-check.json',JSON.stringify(rows,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
