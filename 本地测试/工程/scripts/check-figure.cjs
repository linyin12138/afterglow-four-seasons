const fs=require('fs'),path=require('path'),{pathToFileURL}=require("url"),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),assert=require('assert/strict');
const out=path.join(__dirname,'../verification/gesture-20261221',process.env.STAGE||'current');fs.mkdirSync(out,{recursive:true});
const save=(n,b)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(b.split(',')[1],'base64'));
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true}),errors=[];
async function setup(month,width=1440,height=810){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width<900?2:1,isMobile:width<900,hasTouch:width<900});
 p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
 await p.addInitScript(m=>{
  Date.prototype.getMonth=()=>m;let seed=17809;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  let q=0,t=22000;const frames=new Map();
  window.requestAnimationFrame=f=>{frames.set(++q,f);return q;};window.cancelAnimationFrame=k=>frames.delete(k);
  window.step=(ms=17)=>{t+=ms;const a=[...frames.values()];frames.clear();a.forEach(f=>f(t));};
  window.play=(seconds,dt=.25)=>{for(let i=0;seconds>1e-7&&i<12000;i++,seconds-=dt)step(1000*Math.min(dt,seconds));};
 },month);
 await p.goto(process.env.AFTERGLOW_URL);
 await p.waitForFunction(()=>document.body.dataset.sceneState==='ready'&&document.body.dataset.quality==='detail'&&document.querySelector('#cat-interact:not([hidden])'),null,{timeout:16000,polling:50});
 await p.evaluate(()=>{
  window.ctrl=LocalDebug.controller;window.m=ctrl.m;window.el=s=>document.querySelector(s);window.canvas=el('#scene');
  window.grab=(x,y,w,h,scale=1)=>{
   const d=document.createElement('canvas'),r=canvas.height/540;d.width=w*scale;d.height=h*scale;
   const g=d.getContext('2d');g.imageSmoothingEnabled=scale<r;
   const left=+document.body.dataset.cameraX-canvas.width/(2*r);
   g.drawImage(canvas,Math.round((x-left)*r),Math.round(y*r),w*r,h*r,0,0,d.width,d.height);
   return d.toDataURL();
  };
  const fn=SeasonWorld.prototype.step;
  SeasonWorld.prototype.step=function(...args){if(!window.world)window.world=this;return fn.apply(this,args);};
  step();step(20);
 });
 return p;
}
try{
 const p=await setup(9);
 await p.evaluate(()=>{
  const draw=PixelRig.prototype.draw;
  PixelRig.prototype.draw=function(...args){
   const v=draw.apply(this,args);if(this.frame.original){window.bodyRig=this;window.lastPose=args[4];}return v;
  };
  window.figures=[];window.cards=[];
  window.capture=label=>{
   const A=bodyRig.parts,ctx=A.getContext('2d'),px=ctx.getImageData(0,0,224,256).data;
   const rows=[];
   for(let y=0;y<256;y++){
    let min=224,max=0,count=0,light=0,heel=0;
    for(let x=0;x<224;x++){
     const n=4*(y*224+x);if(px[n+3]<128)continue;
     min=Math.min(min,x);max=Math.max(max,x);count++;light+=px[n+1];
     if(x>=96&&x<=102)heel+=px[n+1]/7;
    }
    rows.push({span:count?max-min+1:0,count,light:Math.round(light/(count||1)),heel:Math.round(heel)});
   }
   const top=rows.findIndex(v=>v.count),bottom=rows.findLastIndex(v=>v.count),sub=(a,b)=>rows.slice(top+a,top+b);
   const size=(a,b)=>Math.max(...sub(a,b).map(v=>v.span)),p=lastPose,form=p.seat?PixelPose.onBench(p):p;
   const col={label,top,bottom,head:size(6,26),shoulders:size(37,57),
    skirt:size(70,119),feet:rows.slice(bottom-15,bottom+1).map(v=>v.heel),
    headX:form.head?.x||0,bend:p.bend,seat:p.seat,pitch:form.pitch,holes:sub(0,bottom-top).filter(v=>!v.count).length};
   figures.push(col);
   cards.push({label,scene:grab(m.walk.x-33,417,82,92,3),rig:A.toDataURL()});
  };
  step();capture('站立');
  ctrl.crouch(5);play(.52,.04);capture('屈膝');play(.33,.03);capture('下蹲');
  play(1.15,.04);capture('蹲稳');ctrl.wake();play(.52,.04);capture('起身');play(1,.04);
  m.walk.sitDown();for(let n=0;n<160&&m.walk.state!=='sitting_down';n++)step(40);
  if(m.walk.state!=='sitting_down')throw Error('missed seat');
  play(.22,.02);capture('将坐');play(.21,.02);capture('落座');play(.72,.03);capture('独坐');
  el('#mystery-toggle').click();
 });
 await p.waitForFunction(()=>document.body.dataset.companionId==='mystery',null,{polling:40});
 const result=await p.evaluate(async()=>{
  play(1.3,.04);capture('靠近');play(3.7,.04);capture('靠肩');
  const wrap=async(rig=false)=>{
   const width=rig?222:246,height=rig?368:276,margin=4,offset=rig?0:3;
   const board=document.createElement('canvas');board.width=5*(width+margin)-margin;board.height=2*(height+34+margin)-margin;
   const ctx=board.getContext('2d');ctx.imageSmoothingEnabled=false;
   ctx.fillStyle='#282033';ctx.fillRect(0,0,board.width,board.height);
   ctx.textAlign='center';ctx.font='16px "Microsoft YaHei",sans-serif';
   for(const [i,{label,rig:raw,scene}] of cards.entries()){
    const x=(i%5)*(width+margin),y=(i/5|0)*(height+34+margin);
    const im=new Image();im.src=rig?raw:scene;await im.decode();
    if(rig){
     ctx.fillStyle='#745761';ctx.fillRect(x,y,width,height);
     ctx.drawImage(im,38,9,148,244,x,y,222,366);
    }else ctx.drawImage(im,x,y);
    ctx.fillStyle='#eddacd';ctx.fillText(label,x+width/2,y+height+22);
   }
   return board.toDataURL();
  };
  return {board:await wrap(),detail:await wrap(true),figures};
 });
 save('figure-scale',result.board);save('figure-material',result.detail);
 const entries=result.figures;
 fs.writeFileSync(path.join(out,'figure.json'),JSON.stringify({entries,errors},null,2));
 assert.equal(entries.length,10);assert.deepEqual(errors,[]);
 for(const row of entries){assert.equal(row.holes,0);assert(Math.abs(row.head-entries[0].head)<=5);assert(row.shoulders/row.head>=1.35);}
 assert.equal(entries[3].bend,1);assert.equal(entries[7].seat,1);
 assert(entries[0].top<entries[7].top&&entries[7].top<entries[3].top);
 console.log('Ten real poses at the same scale',entries.map(x=>[x.label,x.top,x.bottom,x.head,x.shoulders]));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
