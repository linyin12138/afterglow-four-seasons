'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const views=[[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[740,360],[844,390],[896,414],[768,1024],[1024,768],[1280,720],[1920,1080],[2280,900]];
 const rows=[],bad=[];
 for(const [w,h]of views){
  const p=await setup(w,h,11);
  for(const mode of w<500?['single','rotated']:['single']){
   if(mode==='rotated')await p.evaluate(()=>{el('#four-view').click();step();step();play(4,.18)});
   const info=await p.evaluate(async mode=>{
    const frame=ms=>new Promise(ok=>setTimeout(ok,ms));await frame(310);
    const list=[],misses=[];
    function measure(selector){
     const n=el(selector),r=n.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(n).visibility==='hidden')return;
     const x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);
     const ok=n.contains(hit)&&r.top>=-.1&&r.left>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1;
     if(!ok)misses.push([selector,hit?.id||hit?.tagName,Math.round(x),Math.round(y)]);
     list.push(selector);
    }
    for(const id of ['detail','more-tools','hide','four-view','left','right','cat-interact','seat-action'])measure('#'+id);
    if(mode==='single'){for(const i of [0,1,2,3])measure('[data-season="'+i+'"]');measure('#season-auto');measure('#season-range')}
    el('#more-tools').click();await frame(270);
    for(const id of ['play','photo','fullscreen','desktop-mode','floating-view','local-debug-launch'])measure('#'+id);
    el('#local-debug-launch').click();await frame(250);
    const panel=el('#local-debug-panel'),stage=el('#stage');
    const W=stage.clientWidth,H=stage.clientHeight,S=Math.max(W/960,H/540);
    const player=W*.5+S*(m.walk.x-(+d.cameraX));
    const panelStart=panel.offsetLeft,panelEnd=panelStart+panel.offsetWidth;
    const room=W>=558&&H<W;
    const label=el('.debug-heading label'),close=el('#local-debug-close');
    const free=close.offsetLeft-(label.offsetLeft+label.offsetWidth);
    const hint=getComputedStyle(el('#hint'));const underlyingHint=hint.opacity>.25&&hint.visibility!=='hidden';
    const blocked=room&&player+17*S>panelStart&&player-17*S<panelEnd;
    measure('#local-debug-close');measure('#debug-dismiss');
    return {count:list.length,misses,free,underlyingHint,blocked,panelStart,panelEnd,player,W,H,overflow:panel.scrollWidth-panel.clientWidth};
   },mode);
   const record={w,h,mode,...info};rows.push(record);
   if(info.blocked||info.free<4||info.underlyingHint||info.misses.length||info.overflow>1)bad.push(record);
   if([568,844,390,768,1920].includes(w))await p.screenshot({path:path.join(dir,'layout-'+w+'-'+mode+'.png')});
   await p.evaluate(()=>el('#local-debug-close').click());
  }
  await p.close();
 }
 save('layout',{rows,bad,errors});console.log(rows.length,bad.map(x=>x.w));assert.equal(bad.length,0);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
