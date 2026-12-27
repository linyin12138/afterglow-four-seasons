'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL,fileURLToPath}=require('node:url');
const root=path.resolve(__dirname,'../..'),url=pathToFileURL(path.join(root,'本轮检查-画面与交互.html')).href;
const output=path.resolve(__dirname,'../verification/whole-20261225/report');fs.mkdirSync(output,{recursive:true});
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),rows=[],errors=[],network=[];
try{
 for(const [width,height] of [[1366,850],[390,844],[320,568],[844,390]]){
  const touch=width!==1366,p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);const press=async sel=>p.locator(sel).first()[touch?'tap':'click']();
  await p.evaluate(()=>Promise.all([...document.images].map(e=>e.decode())));
  const links=await p.evaluate(()=>[...document.links].map(e=>e.href));assert.equal(links.length,5);links.forEach(a=>assert(fs.existsSync(fileURLToPath(a))));
  await p.screenshot({path:path.join(output,'start-'+width+'.png')});
  for(const item of ['winter','autumn','summer','spring','wide']){
   await press('#season-tabs [data-name='+item+']');assert.equal(await p.locator('#seasons img:visible').count(),1);assert.equal(await p.locator('#seasons img:visible').getAttribute('data-name'),item);
  }
  await press('summary');assert.equal(await p.locator('details img:visible').count(),2);
  for(const mode of ['still','travel']){
   await press('#speed-tabs [data-name='+mode+']');assert.equal(await p.locator('#measure [data-name='+mode+'] .metric:visible').count(),5);
  }
  const bounds=await p.evaluate(()=>({page:document.documentElement.scrollWidth,imgs:document.images.length,fails:[...document.images].filter(x=>!x.naturalWidth).length,pressed:document.querySelectorAll('button[aria-pressed=true]').length}));
  assert(bounds.page<=width&&bounds.imgs===11&&!bounds.fails&&bounds.pressed===2);
  rows.push({width,height,...bounds});await p.locator('#measure').screenshot({path:path.join(output,'timings-'+width+'.png')});
  if(width===1366||width===320){
   await press('a.go');await p.waitForSelector('body[data-scene-state=ready]');await p.waitForSelector('#loading',{state:'detached',timeout:5000});
   await press('#more-tools');await p.locator('#tool-drawer').waitFor({state:'visible',timeout:2800});
   assert.equal(await p.locator('#more-tools').getAttribute('aria-expanded'),'true');
   await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getTiming()?.iterations)).map(a=>a.finished.catch(()=>{}))));await p.screenshot({path:path.join(output,'open-'+width+'.png')});
  }
  await p.close();
 }
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);console.log('Report passed on',rows.map(r=>r.width));
}finally{await b.close();fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({rows,errors,network},null,2))}
})().catch(e=>{console.error(e);process.exitCode=1});
