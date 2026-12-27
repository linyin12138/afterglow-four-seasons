'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE);
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE}),results=[];
 try{
 for(const mode of ['host','win-web','mobile']){
  const mobile=mode==='mobile',p=await b.newPage({viewport:mobile?{width:320,height:568}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  if(mode==='host')await p.addInitScript(()=>{window.afterglowDesktop=true;window.commands=[];window.chrome.webview=new EventTarget();chrome.webview.postMessage=v=>commands.push(v);});
  await p.goto(process.env.AFTERGLOW_URL);await p.waitForSelector('body[data-scene-state="ready"]');await p.click('#more-tools');
  assert.equal(await p.isVisible('#desktop-mode'),!mobile);
  if(!mobile){
   await p.click('#desktop-mode');
   if(mode==='host'){
    assert.deepEqual(await p.evaluate(()=>commands),['desktop']);
    for(const [message,hidden] of [['desktop',true],['standard',false],['floating',true],['standard',false]]){
     await p.evaluate(data=>chrome.webview.dispatchEvent(new MessageEvent('message',{data})),message);
     assert.equal(await p.isVisible('.tools'),!hidden);
    }
    assert(!await p.evaluate(()=>document.querySelector('#ui').inert));
   }else{
    assert(await p.isVisible('#desktop-guide'));await p.keyboard.press('Escape');assert(!await p.isVisible('#desktop-guide'));
   }
  }
  results.push({mode,errors});assert.deepEqual(errors,[]);await p.close();
 }
 console.log(results);fs.writeFileSync('verification/local-20261218/desktop-ui.json',JSON.stringify(results,null,2));
 } finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
