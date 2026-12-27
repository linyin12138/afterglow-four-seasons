'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const rows=[],bad=[];
 const check=(test,ok,proof)=>{const row={test,ok,proof};rows.push(row);if(!ok)bad.push(row)};
 for(const prefix of [true,false]){
  const p=await setup(390,844,6,false,page=>page.addInitScript(prefix=>{
   const active=prefix?'webkitFullscreenElement':'fullscreenElement';
   const enter=prefix?'webkitRequestFullscreen':'requestFullscreen';
   const exit=prefix?'webkitExitFullscreen':'exitFullscreen';
   const notify=prefix?'webkitfullscreenchange':'fullscreenchange';
   const html=document.documentElement;
   window.stats={calls:0,leaves:0,directions:[],unlock:0};
   window.screenActive=null;
   if(prefix){
    Object.defineProperty(HTMLElement.prototype,'requestFullscreen',{value:undefined,configurable:true});
    Object.defineProperty(document,'exitFullscreen',{value:undefined,configurable:true});
    Object.defineProperty(document,'fullscreenElement',{get:()=>null,configurable:true});
   }
   Object.defineProperty(document,active,{get:()=>screenActive,configurable:true});
   Object.defineProperty(HTMLElement.prototype,enter,{value:function(){
    stats.calls++;screenActive=this;document.dispatchEvent(new Event(notify));return prefix?undefined:Promise.resolve();
   },configurable:true});
   Object.defineProperty(document,exit,{value:function(){
    stats.leaves++;screenActive=null;document.dispatchEvent(new Event(notify));return prefix?undefined:Promise.resolve();
   },configurable:true});
   Object.defineProperty(screen.orientation,'lock',{value:async v=>{stats.directions.push(v)}});
   Object.defineProperty(screen.orientation,'unlock',{value:()=>stats.unlock++});
  },prefix));
  const act=async id=>{await p.evaluate(id=>el('#'+id).click(),id);await p.waitForTimeout(110)};
  const state=()=>p.evaluate(()=>({...stats,pressed:el('#fullscreen').getAttribute('aria-pressed'),active:!!screenActive,layout:d.screenLayout,mode:d.mobileView}));
  await act('fullscreen');const a=await state();
  check('enter '+prefix,a.active&&a.pressed==='true'&&a.directions[0]==='portrait',a);
  await act('fullscreen');const z=await state();
  check('exit '+prefix,!z.active&&z.leaves===1&&z.pressed==='false',z);
  await act('hide');await act('portrait-fullscreen');await act('wake');
  await act('four-view');const q=await state();
  check('reuse portrait '+prefix,q.active&&q.directions.at(-1)==='landscape'&&q.calls===2,q);
  await act('four-view');const c=await state();
  check('retain landscape '+prefix,c.active&&c.layout==='landscape-css',c);
  await act('four-view');await p.waitForTimeout(1210);const r=await state();
  check('portrait restored '+prefix,!r.active&&r.layout==='single'&&r.pressed==='false',r);
  await p.close();
 }
 const p=await setup(1366,768,4,false);
 const result=await p.evaluate(async()=>{
  const frame=document.createElement('iframe');frame.style.cssText='position:absolute;left:0;top:0;width:760px;height:408px';
  document.body.append(frame);
  const w=frame.contentWindow;let input=0,keys=0;
  const a=new FloatingDisplay({canvas:el('#scene'),onPoint:()=>input++,onKey:()=>keys++,onChange:()=>{},onBlur:()=>{}});
  a.attach(w);
  const r=a.mirror.getBoundingClientRect(),tap=button=>a.mirror.dispatchEvent(new PointerEvent('pointerdown',{button,clientX:r.left+r.width*.45,clientY:r.top+r.height*.72,cancelable:true}));
  tap(2);tap(1);const context=input;tap(0);
  for(const e of [{key:'d',ctrlKey:true},{key:'a',metaKey:true},{key:'ArrowLeft',altKey:true},{key:'d',isComposing:true}])w.dispatchEvent(new KeyboardEvent('keydown',{...e,cancelable:true}));
  const modifiers=keys;
  for(const type of ['keydown','keyup'])w.dispatchEvent(new KeyboardEvent(type,{key:'ArrowRight',cancelable:true}));
  const sound=w.document.querySelectorAll('audio').length;
  a.detach(w);frame.remove();return {input,context,modifiers,keys,sound};
 });
 check('mirror right and middle click inert',!result.context&&result.input===1,result);
 check('mirror respects Ctrl/Alt and composition',!result.modifiers&&result.keys===2,result);
 check('single soundtrack',!result.sound,result);
 await p.close();save('window',{rows,bad,errors});console.log(rows.length,bad.map(x=>x.test));assert.deepEqual(bad,[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
