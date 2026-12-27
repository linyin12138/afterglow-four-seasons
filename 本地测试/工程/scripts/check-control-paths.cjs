const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];

const address=process.env.AFTERGLOW_URL;
try{
 const results=[];
 for(const [width,height] of [[1280,720],[390,844],[320,568],[844,390]]){
  const phone=width<960;
  const p=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1});
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>errors.push(e.message));
  if(address.startsWith('file:'))await p.context().setOffline(true);
  await p.addInitScript(()=>{Date.prototype.getMonth=()=>3;window.el=s=>document.querySelector(s);});
  await p.goto(address);await p.waitForSelector('body[data-scene-state="ready"]',{timeout:15000});
  await p.waitForSelector('#cat-interact:not([hidden])');await p.waitForSelector('#loading',{state:'detached'});
  const record=(name,passed,d='')=>{results.push({width,name,passed,d});if(!passed)console.log('MISS',width,name,d);};
  const hit=s=>phone?p.tap(s):p.click(s);
  const open=async()=>{await hit('#more-tools');await hit('#local-debug-launch');};
  const value=()=>p.evaluate(()=>{const a=LocalDebug.controller.m.walk;return {x:a.x,s:a.state,dir:a.intent,focus:document.activeElement.id,target:a.target,quiet:el('#ui').classList.contains('quiet'),panel:!el('#local-debug-panel').hidden};});
  const run=async key=>{await p.keyboard.down(key);await p.waitForTimeout(335);let z=await value();await p.keyboard.up(key);return z;};
  const settle=()=>p.waitForFunction(()=>{let w=LocalDebug.controller.m.walk;return !w.target&&w.state==='idle'&&w.velocity===0;});
  await hit('#more-tools');await hit('#play');
  await p.waitForFunction(()=>{const w=LocalDebug.controller.m.walk;return w.auto&&w.dock-w.x<12;},null,{timeout:7000});
  await hit('#more-tools');await hit('#play');
  await p.waitForTimeout(1680);
  const halted=await p.evaluate(()=>{const w=LocalDebug.controller.m.walk;return {x:w.x,auto:w.auto,sit:w.sit,state:w.state,seat:w.wantSeat};});
  record('pause at bench',halted.state==='idle'&&!halted.auto&&!halted.sit&&!halted.seat,halted);
  await hit('[data-season="1"]');
  const x=await value(),b=await run('ArrowLeft');record('walk after season',b.x<x.x-.15&&b.dir===-1,b);
  await settle();
  await p.focus('#season-range');let u=+await p.inputValue('#season-range'),f=await value();await p.keyboard.press('ArrowRight');await p.waitForTimeout(150);
  record('keyboard slider',+await p.inputValue('#season-range')===u+1&&(await value()).x===f.x);
  await p.focus('#scene');await p.keyboard.down('Control');const c=await run('a');await p.keyboard.up('Control');
  record('reserved key',c.dir===0&&Math.abs(c.x-f.x)<.01,c);await settle();
  await p.mouse.click(width*.32,height*.882,{button:'right'});
  await p.waitForTimeout(185);const right=await value();
  record('secondary click',right.target===null&&right.dir===0,right);
  if(right.target!==null){await p.keyboard.down('a');await p.keyboard.up('a');await p.evaluate(()=>LocalDebug.controller.m.walk.setAuto(false));await settle();}
  await open();await hit('[data-debug="wind-calm"]');await p.keyboard.press('Escape');
  let z=await value();record('escape after command',!z.panel,z);
  if(z.panel)await hit('#local-debug-close');
  if(!phone){
   await open();await hit('#hide');z=await value();
   record('immersion hides panel',z.quiet&&!z.panel,z);await hit('#wake');
   if(z.panel)await hit('#local-debug-close');
   await hit('#more-tools');await p.keyboard.press('ArrowDown');await p.keyboard.press('End');
   record('drawer arrows',(await value()).focus==='local-debug-launch');await p.keyboard.press('Escape');
   record('escape drawer',await p.isHidden('#tool-drawer')&&(await value()).focus==='more-tools');
  }
  await hit('#detail');await p.keyboard.press('Escape');record('portrait escape',!(await p.locator('#portrait').isVisible()));
  await hit('#cat-interact');record('cat panel',(await value()).panel);await hit('#local-debug-close');
  if(phone){
   const cd=await p.context().newCDPSession(p),r=await p.locator('#left').boundingBox();
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:12,x:r.x+r.width/2,y:r.y+r.height/2}]});await p.waitForTimeout(260);
   const start=await value();
   await p.setViewportSize({width:height,height:width});await p.waitForTimeout(820);
   const mid=await value();await p.waitForTimeout(275);const end=await value();
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cd.detach();
   record('turn phone while held',start.dir===-1&&end.dir===0&&Math.abs(mid.x-end.x)<.01,{start,mid,end});
  }
  console.log(width,results.filter(r=>r.width===width&&r.passed).length);
  await p.close();
 }
 fs.writeFileSync(path.join(out,'control-paths.json'),JSON.stringify({errors,results},null,2));
 assert.deepEqual(errors,[]);assert(!results.some(x=>!x.passed),'input routing');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
