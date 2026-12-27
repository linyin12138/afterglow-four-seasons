'use strict';
// Paired cold / warm launches in fresh browser contexts. Timing starts at navigation.
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const before=process.argv[2]==='before', web=before?'http://127.0.0.1:7507/':process.env.AFTERGLOW_URL;
const file=pathToFileURL(path.resolve(before?process.env.AFTERGLOW_BEFORE:'..','点我打开-余晖本地后台测试版.html')).href;
const results=[],out='verification/holistic/launch-'+(before?'before':'after')+'.json';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 for(const [width,height] of [[1366,768],[390,844]])for(const offline of [false,true]){
  for(let pass=0;pass<3;pass++){
   const page=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,isMobile:width===390,hasTouch:width===390});
   const cd=await page.context().newCDPSession(page),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await cd.send('Network.enable');
   if(!offline)await cd.send('Network.emulateNetworkConditions',{offline:false,latency:110,downloadThroughput:500000,uploadThroughput:200000,connectionType:'cellular4g'});
   await page.addInitScript(()=>{
    Date.prototype.getMonth=()=>5; Math.random=()=>.48;
    const d=window.data={};let observer=new MutationObserver(()=>{
     if(document.body?.dataset.sceneState==='ready'&&!d.ready){d.ready=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>d.paint=performance.now()))}
     if(document.body?.dataset.quality==='detail'&&!d.hd)d.hd=performance.now();
     if(d.ready&&!document.querySelector('#cat-interact')?.hidden&&!d.cat)d.cat=performance.now();
     if(d.hd&&d.cat)observer.disconnect();
    });observer.observe(document,{attributes:true,subtree:true,attributeFilter:['data-scene-state','data-quality','hidden']});
   });
   for(const cold of (offline?[true]:[true,false])){
    await page.goto(offline?file:web,{waitUntil:'commit'});
    await page.waitForFunction(()=>window.data?.paint&&data.hd&&data.cat,null,{timeout:45000});
    const row=await page.evaluate(()=>{const timing=performance.getEntriesByType('navigation')[0],rs=performance.getEntriesByType('resource');return {...data,html:timing.transferSize,dcl:timing.domContentLoadedEventEnd,items:rs.map(r=>[r.name.split('/').pop(),r.transferSize,r.responseEnd]),critical:rs.filter(r=>r.responseEnd<=data.ready).reduce((s,r)=>s+r.transferSize,timing.transferSize)}});
    const round=v=>Math.round(v);console.log(width,offline?'file':cold?'cold':'warm',round(row.paint),round(row.hd),row.critical);
    results.push({width,offline,cold,pass,...row,errors});fs.writeFileSync(out,JSON.stringify(results,null,2));assert.deepEqual(errors,[]);
   }
   await page.close();
  }
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
