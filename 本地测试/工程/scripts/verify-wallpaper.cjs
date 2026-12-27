'use strict';
const path=require('node:path'),fs=require('node:fs'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.join(__dirname,'../verification/waterlife'),zip=path.resolve(__dirname,'../dist/downloads/afterglow-wallpaper-x64.zip');
const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const local=pathToFileURL(path.join(__dirname,'../../点我打开-余晖本地后台测试版.html')).href;
(async()=>{const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
const report={hash:digest(zip),bytes:fs.statSync(zip).size,errors:[]};
try{
 for(const [key,url] of [['offline',local],['browser',process.env.AFTERGLOW_URL]]){
  if(!url)throw Error('Local preview server required');
  assert(key==='offline'||url.startsWith('http://127.0.0.1:'),'only local testing');
  const p=await b.newPage({viewport:{width:1280,height:720},acceptDownloads:true});
  p.on('pageerror',e=>report.errors.push(e.message));p.setDefaultTimeout(13000);
  if(key==='offline')await p.context().setOffline(true);
  await p.goto(url);await p.waitForSelector('body[data-scene-state="ready"]');
  await p.locator('#more-tools').click();await p.locator('#desktop-mode').click();await p.waitForTimeout(450);
  await p.screenshot({path:path.join(out,'download-'+key+'.png')});
  const event=p.waitForEvent('download');await p.locator('#desktop-download').click();const dl=await event;
  const dest=path.join(out,'download-'+key+'.zip');await dl.saveAs(dest);
  assert.equal(digest(dest),report.hash);report[key]=dl.suggestedFilename();
  assert.equal(await p.locator('#desktop-guide').isVisible(),true);
  await p.keyboard.press('Escape');await p.close();
 }
 const page=await b.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>report.errors.push(e.message));await page.context().setOffline(true);
 const entry=path.join(out,'wallpaper-build/资源/余晖-动态壁纸.html');
 assert(!/测试后台|LocalDebug|local-debug|data-debug=/.test(fs.readFileSync(entry,'utf8')));
 await page.goto(pathToFileURL(entry).href);await page.waitForSelector('body[data-build-edition="wallpaper"][data-scene-state="ready"]');
 await page.click('#detail');await page.click('#jj-lyrics-toggle');await page.click('#close');await page.waitForFunction(()=>document.querySelector('#lyric-phrase').textContent.length>1);
 await page.click('#detail');await page.click('#jj-lyrics-toggle');await page.click('#close');
 await page.waitForFunction(()=>document.querySelector('#lyric-phrase').textContent.length===0);report.ambient=true;
 assert.deepEqual(report.errors,[]);fs.writeFileSync(path.join(out,'download.json'),JSON.stringify(report,null,2));console.log(report);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
