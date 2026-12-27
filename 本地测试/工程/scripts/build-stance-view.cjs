'use strict';
// An isolated, offline motion loupe. No code or controls are added to the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const root=path.resolve(__dirname,'..'),main=path.resolve(root,'../点我打开-余晖本地后台测试版.html');
const dir=path.join(root,'verification/waterlife/stance'),target=path.resolve(root,'../面向夕阳-逐帧慢放.html');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const walk=read('dist/interaction.js'),rig=read('dist/pixel-rig.js'),texture=fs.readFileSync(path.join(root,'dist/assets/rear-ready.png')).toString('base64');
const entry=fs.readFileSync(main,'utf8');
assert(entry.includes(rig)&&entry.includes(walk),'First build the actual offline edition');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  await p.addInitScript(()=>{Math.random=()=>.57;Date.prototype.getMonth=()=>9;});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.context().setOffline(true);
  await p.goto(pathToFileURL(main).href);
  await p.waitForSelector('[data-scene-state="ready"][data-quality="detail"]');
  await p.waitForSelector('#cat-interact:visible');
  await p.waitForTimeout(1200);
  const still=await p.evaluate(async()=>{
   // Preserve the camera coordinates. Omit only the live character for this
   // one background frame, then restore normal drawing.
   const draw=PixelRig.prototype.draw,board=document.querySelector('#scene');
   let origin=null,rail=null;
   const person=new Image();person.src=window.PIXEL_ASSETS.character;await person.decode();
   const crop=document.createElement('canvas');crop.width=224;crop.height=256;
   crop.getContext('2d').drawImage(person,672,768,224,256,0,0,224,256);
   // The second bench surface is the foreground rail rendered by the game.
   const ctx=board.getContext('2d'),drawImage=ctx.drawImage,cast=ShoreShadow.prototype.draw;
   ctx.drawImage=function(src,...args){
    if(origin&&src.width===128&&src.height===64&&args.length===4&&!rail)rail=src.toDataURL();
    return drawImage.call(this,src,...args);
   };
   // The still must not contain a second silhouette at the old starting point.
   ShoreShadow.prototype.draw=function(){};
   PixelRig.prototype.draw=function(ctx,x,y,h,pose){
    if(pose.fold&&ctx.canvas===board){
     const m=ctx.getTransform(),pt=m.transformPoint(new DOMPoint(x,y));
     origin={x:pt.x,y:pt.y,h:h*m.d};return;
    }
    return draw.apply(this,arguments);
   };
   try{
    for(let j=0;j<18&&!origin;j++)await new Promise(requestAnimationFrame);
    if(!origin)throw new Error('Standing rig missing');
    const c=document.createElement('canvas');c.width=528;c.height=240;
    const dx=Math.round(origin.x)-170,dy=Math.round(origin.y)-201;
    c.getContext('2d').drawImage(board,dx,dy,c.width,c.height,0,0,c.width,c.height);
    if(!rail)throw Error('Missing foreground rail');
    return {back:c.toDataURL(),x:origin.x-dx,y:origin.y-dy,h:origin.h,rail,side:crop.toDataURL()};
   }finally{PixelRig.prototype.draw=draw;ctx.drawImage=drawImage;ShoreShadow.prototype.draw=cast;}
  });
  assert(still.h===150&&errors.length===0);
  const file=read('scripts/stance-view.html').replace('/*@RIG@*/',()=>rig+'\n'+walk)
   .replace('/*@ASSETS@*/',()=>JSON.stringify({...still,image:'data:image/png;base64,'+texture}));
  fs.writeFileSync(target,file);
  fs.writeFileSync(path.join(dir,'plate.png'),Buffer.from(still.back.split(',')[1],'base64'));
  console.log('Built motion view from the tested local rig:',still.x,still.y,still.h,file.length);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
