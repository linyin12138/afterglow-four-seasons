'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const stage=process.env.WHOLE_STAGE||'after',dir=path.join(__dirname,'../verification/whole-20261225',stage);
fs.mkdirSync(dir,{recursive:true});
const save=(file,data)=>fs.writeFileSync(path.join(dir,file+'.json'),JSON.stringify(data,null,2)+'\n');
const url=process.env.AFTERGLOW_URL||'http://127.0.0.1:6983/';
const errors=[];
module.exports=async function suite(run){
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 const trace=process.env.TRACE_INPUTS==='1'?{events:{},inventory:{}}:null;
 const contracts=trace&&process.env.CHECK_INPUTS==='1'?{samples:[],failures:[]}:null;
 const identify=()=>{
  const route=b=>b.dataset.debug?'debug:'+b.dataset.debug:b.dataset.season?'season:'+b.dataset.season:b.id||
   (b.closest('#desktop-guide')?'desktop-guide-close':b.closest('#error')?'error-reload':'loading-reload');
  const selector='button,input,select,a[href],[role=button],#scene,.primary-character .character-name';
  function name(b){return b.matches('.primary-character .character-name')?'character-name':route(b)}
  const once=new Set();
  function record(e){
   const b=e.target?.closest?.(selector);if(!b||b.disabled||(!b.isConnected&&!b.id))return;
   if(e.type==='pointerdown'&& !['scene','left','right','season-range'].includes(b.id))return;
   const id=name(b),tag=id+'|'+e.type+'|'+(e.isTrusted?'device':'script');
   if(e.isTrusted)globalThis.monitorInput?.(tag);
   if(!once.has(tag)){once.add(tag);globalThis.auditInput(tag)}
  }
  for(const e of ['input','change','click','pointerdown'])document.addEventListener(e,record,true);
  globalThis.readControls=()=>[...document.querySelectorAll(selector)].map(name);
 };
 const setup=async(w=1366,h=768,month=3,scripted=true,extra=null,target=url,draw=null)=>{
  const phone=w<900;
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:phone?2:1,isMobile:phone,hasTouch:phone});
  p.on('pageerror',e=>{errors.push(e.message);console.error('Browser',e.message)});
  p.setDefaultTimeout(12000);
  await p.addInitScript(({month,scripted,draw})=>{
   Date.prototype.getMonth=()=>month;let rand=10431;Math.random=draw===null?()=>((rand=Math.imul(1664525,rand)+1013904223>>>0)/4294967296):()=>draw;
   HTMLElement.prototype.requestFullscreen=()=>Promise.reject(new Error('CSS fallback'));
   if(scripted){
    let k=0,t=35000;const raf=new Map();
    window.requestAnimationFrame=fn=>{raf.set(++k,fn);return k};
    window.cancelAnimationFrame=id=>raf.delete(id);
    window.outstanding=()=>raf.size;window.step=(ms=17)=>{t+=ms;const a=[...raf.values()];raf.clear();for(const f of a)f(t)};
    window.play=(seconds,dt=.075)=>{for(let i=0;seconds>1e-7&&i<24000;i++,seconds-=dt)step(1000*Math.min(dt,seconds))};
   }
  },{month,scripted,draw});
  if(trace){
   await p.exposeFunction('auditInput',key=>{(trace.events[key]??=[]).push(w)});
   if(contracts){
    await p.exposeFunction('auditContract',sample=>{
     if(sample.failures.length)contracts.failures.push({...sample,w});
     contracts.samples.push([w,sample.tag,sample.phase,sample.model]);
    });
    await p.addInitScript(require('./live-contracts.cjs'));
   }
   await p.addInitScript(identify);
  }
  if(extra)await extra(p);
  await p.goto(target);
  await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.querySelector('#cat-interact:not([hidden])'),null,{polling:50});
  await p.evaluate(()=>{
   window.ctrl=window.SceneEvents.controller;window.m=ctrl.m;window.el=s=>document.querySelector(s);
   window.d=document.body.dataset;window.hit=id=>el('[data-debug="'+id+'"]').click();
   window.key=(type,k)=>window.dispatchEvent(new KeyboardEvent('key'+type,{key:k,cancelable:true}));
   // Real time keeps moving while optional artwork decodes. The virtual
   // display must run a refresh to expose the prompt after decode resolves.
   window.waitForPet=async()=>{
    for(let i=0;i<180&&el('#pet-cat').hidden;i++){
     await new Promise(done=>setTimeout(done,32));
     if(window.step)step(1000/60);
    }
    if(el('#pet-cat').hidden)throw Error('No pet prompt after asset wait. '+[m.cat.state,m.cat.x,m.walk.x,m.walk.state,m.rest.action].join(' '));
   };
   if(window.step){step();step()}
  });
  if(trace)trace.inventory[w]=await p.evaluate(()=>readControls());
  return p;
 };
 try{await run({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup});}
 finally{await b.close();if(contracts)save('contracts-'+path.parse(process.argv[1]).name,contracts);if(trace)save('inputs-'+path.parse(process.argv[1]).name,trace)}
 if(contracts)assert.deepEqual(contracts.failures.slice(0,3),[]);
 assert.deepEqual(errors,[]);
};
