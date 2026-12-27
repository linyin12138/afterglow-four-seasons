'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/waterlife/stance');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const results={errors:[],cases:[]};
 try{
  for(const [width,height]of [[1280,720],[390,844]]){
   const touch=width<800;
   const p=await b.newPage({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch});
   await p.context().setOffline(true);
   const log={width,height,tests:[]};results.cases.push(log);
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>results.errors.push(e.message));
   await p.goto(process.env.AFTERGLOW_URL);
   await p.waitForSelector('body[data-scene-state="ready"][data-quality="detail"] #cat-interact:visible');
   const tap=async id=>touch?p.tap(id):p.click(id);
   await p.evaluate(()=>{
    const {walk,rest}=LocalDebug.controller.m;
    window.testRest={walk,rest,samples:[],reading:false};
    function sample(){
     if(testRest.reading)testRest.samples.push([performance.now(),walk.x,rest.bend,rest.phrase,walk.state,rest.action]);
     requestAnimationFrame(sample);
    }
    sample();
   });
   const start=async(seconds,key)=>{
    await p.waitForFunction(()=>testRest.walk.state==='idle'&&Math.abs(testRest.walk.velocity)<.01&&!testRest.rest.action);
    await tap('#cat-interact');
    if(!await p.isChecked('#debug-dismiss'))await tap('#debug-dismiss');
    await p.locator('#debug-rest-time').focus();await p.keyboard.press(seconds===5?'Home':'End');
    await p.selectOption('#debug-rest-phrase',seconds===15?'累了':'我好累啊');
    await p.evaluate(()=>{testRest.samples=[];testRest.reading=true});
    await tap('[data-debug=crouch]');
    await p.waitForSelector('#local-debug-panel',{state:'hidden'});
    await p.waitForFunction(()=>testRest.rest.bend>.012);
    const status=await p.evaluate(()=>[testRest.rest.hold,testRest.walk.x]);
    assert.equal(status[0],seconds,key);
    return status[1];
   };
   const read=async(key,x)=>{
    const data=await p.evaluate(([key,x])=>{
     testRest.reading=false;
     const rows=testRest.samples,trace=rows.filter(r=>r[2]>.001),text=rows.filter(r=>!!r[3]),firstMove=rows.find(r=>Math.abs(r[1]-x)>.1);
     return {key,x,xEnd:testRest.walk.x,count:rows.length,maxBend:Math.max(...trace.map(r=>r[2])),maxDrift:Math.max(...trace.map(r=>Math.abs(r[1]-x))),message:text.map(r=>r[3])[0]||'',
      shownMs:text.length?Math.round(text.at(-1)[0]-text[0][0]):0,walkedBeforeUp:!!firstMove&&firstMove[2]>.001,
      last:rows.at(-1)[4],slip:trace.some(r=>r[4]!=='idle'),wrongMessage:rows.some(r=>r[2]<.99&&r[3])};
    },[key,x]);
    assert(!data.walkedBeforeUp&&!data.slip&&!data.wrongMessage&&data.maxDrift===0&&data.count>15,key+JSON.stringify(data));
    log.tests.push(data);console.log(width,key,data.count,data.maxDrift,data.shownMs,data.last);
    return data;
   };
   let x=await start(5,'walk on descent');
   await p.waitForFunction(()=>testRest.rest.bend>.28);
   const d=touch?await p.context().newCDPSession(p):null;
   if(touch){
    const rect=await p.locator('#right').boundingBox();
    await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
   }else await p.keyboard.down('ArrowRight');
   await p.waitForFunction(x=>testRest.walk.x>x+7,x);
   if(touch)await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up('ArrowRight');
   await p.waitForFunction(()=>testRest.walk.state==='idle');await read('walk on descent',x);
   x=await start(15,'path during pause');await p.waitForFunction(()=>testRest.rest.phrase==='累了');
   const target=await p.evaluate(()=>{
    const board=document.querySelector('#scene'),box=board.getBoundingClientRect(),W=board.width/2;
    const v=new SceneProjection(W,540,+document.body.dataset.cameraX).worldToScreen(testRest.walk.x-30,488);
    const x=box.left+v.x*box.width/W,y=box.top+v.y*box.height/540;
    return [x,y,document.elementFromPoint(x,y).id];
   });
   assert.equal(target[2],'scene');
   if(touch)await p.touchscreen.tap(target[0],target[1]);else await p.mouse.click(target[0],target[1]);
   await p.waitForFunction(x=>testRest.walk.x<x-20&&testRest.walk.state==='idle',x);
   assert.equal((await read('path during pause',x)).maxBend,1);
   x=await start(5,'seat during pause');await p.waitForFunction(()=>testRest.rest.phrase==='我好累啊');
   await tap('#seat-action');await p.waitForFunction(()=>testRest.walk.state==='seated');
   assert.equal((await read('seat during pause',x)).xEnd,658);
   await tap('#seat-action');await p.waitForFunction(()=>testRest.walk.state==='idle');
   x=await start(15,'15 s hold');await p.waitForFunction(()=>!testRest.rest.action,null,{timeout:24000});
   const end=await read('15 s hold',x);
   assert.equal(end.message,'累了');assert.equal(end.xEnd,x);assert(Math.abs(end.shownMs-15000)<450);
   await p.close();
  }
  assert.deepEqual(results.errors,[]);results.passed=true;
 }finally{fs.writeFileSync(path.join(out,'user-input.json'),JSON.stringify(results,null,2));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
