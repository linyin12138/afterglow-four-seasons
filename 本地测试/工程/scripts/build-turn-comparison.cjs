'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const folder=path.resolve(__dirname,'../..'),root=path.join(__dirname,'../verification/gesture-20261221');
const data=s=>JSON.parse(fs.readFileSync(path.join(root,s,'fit-study.json')));
const from=process.env.TURN_BEFORE||'flow-reference',to=process.env.STAGE||'current',sets=[data(from),data(to)];
const name='转身逐帧对照',target=path.join(folder,name+'.html');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
  const tools=await b.newPage();
  const view={};let frames=0;
  for(const [id,poses] of Object.entries(sets[1].data)){
   const count=poses.length;assert.equal(sets[0].data[id].length,count);
   assert(poses.every((p,i)=>p.t===sets[0].data[id][i].t),'mismatched samples '+id);
   frames+=count;const tiles=[];
   for(const s of [from,to]){
    const frames=[];
    for(let off=0;off<count;off+=18){
     const input=fs.readFileSync(path.join(root,s,'study-'+id+'-'+Math.floor(off/18)+'.png'),'base64');
     const output=await tools.evaluate(async ([src,n])=>{
      const im=new Image;im.src='data:image/png;base64,'+src;await im.decode();
      const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
      const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
      for(let i=0;i<n;i++){
       const x=i%6*228,y=(i/6|0)*484;
       const img=g.getImageData(x,y,228,484),a=img.data;
       // Remove the test sheet's numbering and alternating mattes once.
       // Only flood pixels connected to the swatch at the frame boundary.
       const r=i%2?121:135,m=i%2?93:103,b=i%2?96:105;
       const cells=new Int32Array(228*472);
       let top=0;
       function queue(j){
        const a0=j*4;
        if(a[a0]!==r||a[a0+1]!==m||a[a0+2]!==b)return;
        a[a0]=115;a[a0+1]=87;a[a0+2]=94;cells[top++]=j;
       }
       queue(0);queue(227);
       while(top){
        const k=cells[--top],xx=k%228;
        if(xx)queue(k-1);if(xx<227)queue(k+1);
        if(k>=228)queue(k-228);if(k<228*471)queue(k+228);
       }
       g.putImageData(img,x,y);g.fillStyle='#73575e';g.fillRect(x,y,40,24);
      }
      return c.toDataURL().split(',')[1];
     },[input,Math.min(18,count-off)]);
     frames.push(output);
    }
    tiles.push(frames);
   }
   view[id]={count,tiles};
  }
  fs.writeFileSync(target,fs.readFileSync(path.join(__dirname,'turn-compare.html'),'utf8').replace('__COMPARISON_DATA__',()=>JSON.stringify(view)));
  await tools.close();
  const errors=[],files=[];
  for(const [width,height] of [[1300,890],[390,844],[320,568],[844,390]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900});
   await p.context().setOffline(true);p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.url().startsWith('http'))errors.push('external request');});
   await p.goto(pathToFileURL(target).href);
   const ready=key=>p.waitForFunction(k=>document.body.dataset.ready===k,key);
   await ready('turn');
   if(width===1300)await p.locator('main').screenshot({path:path.join(folder,name+'.png')});
   if(width<600)await p.screenshot({path:path.join(root,to,'compare-'+width+'.png')});
   await p.keyboard.press('ArrowRight');assert.equal(await p.inputValue('#frame'),'36');
   await p.click('[data-zone="top"]');await p.click('#stepBack');assert.equal(await p.inputValue('#frame'),'35');
   await p.click('#toggle');await p.waitForTimeout(360);await p.click('#toggle');assert(+await p.inputValue('#frame')>35);
   await p.click('[data-zone="feet"]');await p.click('#dir');await ready('left-turn');
   await p.click('[data-zone="all"]');
   await p.selectOption('#action','start');await ready('left-start');
   await p.selectOption('#action','walk');await ready('walk-left');
   await p.click('#dir');await ready('walk');
   await p.selectOption('#action','look');await ready('look');
   if(width===1300){
    await p.click('#dir');await ready('left-look');await p.click('#dir');await ready('look');
    await p.selectOption('#action','start');await ready('start');
   }
   const report=await p.evaluate(()=>{
    const c=q('#current'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let light=0;for(let i=0;i<d.length;i+=4)if(d[i]>157)light++;
    return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,light};
   });
   assert(report.overflow===0&&report.light>250);
   files.push(report);await p.close();
  }
  assert.deepEqual(errors,[]);
  const result={frames,bytes:fs.statSync(target).size,files,errors,target:name+'.html'};
  fs.writeFileSync(path.join(root,to,'compare-view.json'),JSON.stringify(result,null,2));console.log(result);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
