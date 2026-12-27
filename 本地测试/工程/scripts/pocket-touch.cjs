'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {fileURLToPath}=require('node:url'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/local-20261218/pocket');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const url=process.env.AFTERGLOW_URL,data={sha:crypto.createHash('sha256').update(fs.readFileSync(fileURLToPath(url))).digest('hex'),cases:[]};
 try{
 for(const [width,height] of [[320,568],[320,844],[390,844],[430,932]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12500);
  await p.goto(url);
  await p.waitForSelector('body[data-scene-state="ready"][data-quality="detail"] #cat-interact:visible');
  await p.waitForTimeout(850);
  const x=async()=>Number(await p.getAttribute('body','data-player-x'));
  const original=await x();await p.tap('#cat-interact',{timeout:3800});
  await p.waitForSelector('#local-debug-panel');
  await p.tap('#local-debug-close');assert.equal(original,await x());
  const d=await p.context().newCDPSession(p);
  const press=async(id,ms)=>{
   const r=await p.locator('#'+id).boundingBox();
   await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});await p.waitForTimeout(ms);
   await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await press('right',410);await p.waitForTimeout(420);const move=await x();
  assert(move>original+5);assert(!(await p.isVisible('#local-debug-panel')));
  await p.tap('#seat-action');await p.waitForSelector('body[data-action="seated"]');
  assert.equal(await x(),658);
  await p.tap('#seat-action');await p.waitForSelector('body[data-action="idle"]');
  await press('left',450);await p.waitForTimeout(500);
  const back=await x();assert(back<653);
  assert.deepEqual(errors,[]);data.cases.push({width,height,original,move,seat:658,back,catTap:true,errors});
  console.log(width,height,original,move,back);await p.close();
 }
 data.passed=true;fs.writeFileSync(path.join(out,'touch.json'),JSON.stringify(data,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

