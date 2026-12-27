'use strict';
// Local recordings from the actual engine clock. Capture from the scene surface,
// not a sequence of generated stills. Only the camera crop is enlarged 2x (4x for the pond detail).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/waterlife/clips');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  for(const kind of process.argv.length>2?process.argv.slice(2):['rest','walk','balloons','spring','meadow','koi']){
   assert(['rest','walk','balloons','spring','meadow','koi'].includes(kind));
   const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(month=>{Date.prototype.getMonth=()=>month;},kind==='rest'||kind==='spring'||kind==='meadow'?3:kind==='koi'?6:9);
   await p.context().setOffline(true);
   await p.goto(process.env.AFTERGLOW_URL);
   await p.waitForSelector('body[data-scene-state="ready"][data-quality="detail"]');
   await p.waitForSelector('#cat-interact:visible');
   if(kind==='koi'){
    await p.evaluate(()=>{
     const fn=SeasonWorld.prototype.step;
     SeasonWorld.prototype.step=function(...args){window.pond=this.ecology.model;return fn.apply(this,args);};
     document.querySelector('[data-debug="koi"]').click();
     LocalDebug.controller.m.walk.sitDown();
    });
    await p.waitForFunction(()=>window.pond?.stats.lotus===3&&document.body.dataset.action==='seated');
   }
   if(kind==='meadow'){
    await p.evaluate(()=>document.querySelector('[data-debug="bloom"]').click());
   }
   if(kind==='balloons'){
    await p.click('#more-tools');await p.click('#local-debug-launch');await p.click('[data-debug="couple"]');
    await p.click('#local-debug-close');await p.waitForSelector('body[data-action=seated]');
    await p.evaluate(()=>LocalDebug.controller.clearBalloons());
   }
   await p.click('#hide');await p.waitForTimeout(850);
   const meta=await p.evaluate(async kind=>{
    const source=document.querySelector('#scene'),canvas=document.createElement('canvas'),controller=LocalDebug.controller;
    if(source.width!==1920||source.height!==1080)throw new Error('Use original scene resolution.');
    const x=kind==='koi'?Math.round(pond.patch.x*2)-144:kind==='meadow'?920:kind==='spring'?1050:kind==='rest'?991:kind==='walk'?1042:1040,y=kind==='koi'?Math.round(pond.patch.y*2)-104:kind==='meadow'?720:kind==='rest'?714:kind==='walk'?735:kind==='spring'?708:672;
    const wide=kind==='balloons'||kind==='spring'||kind==='meadow',w=kind==='koi'?288:wide?640:576,h=kind==='koi'?162:wide?360:324;
    const zoom=kind==='koi'?4:2;canvas.width=w*zoom;canvas.height=h*zoom;
    const g=canvas.getContext('2d',{alpha:false});g.imageSmoothingEnabled=false;
    const draw=()=>g.drawImage(source,x,y,w,h,0,0,w*zoom,h*zoom);
    draw();const stream=canvas.captureStream(60);
    const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.420020',videoBitsPerSecond:9700000});
    const chunks=[],done=new Promise((ok,no)=>{rec.onstop=ok;rec.onerror=no;});
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    const events=[],model=controller.m,record=(what,t)=>events.push([what,+t.toFixed(2)]);
    let clicks=0,frames=0,ended=0,lastBend=0,popTime=0,idleLeft=0;
    const start=performance.now();
    rec.start(1000);
    try{
     await new Promise((ok,no)=>{
      const paint=ts=>{
       try{
        const t=(ts-start)/1000;
        if(kind==='rest'){
         if(!clicks&&t>.75){controller.crouch(5,'累了');record('开始屈膝',t);clicks++;}
         if(clicks===1&&t>1.05){if(!model.butterflies.flock.some(f=>f.perch&&f.state!=='leave'))controller.butterfly('perch');clicks++;}
         if(clicks===2&&model.rest.bend===1){record('抱膝休息',t);clicks++;}
         if(clicks===3&&t>3.7){controller.fish({height:17,direction:1,position:.598});record('鱼跃',t);clicks++;}
         if(clicks===4&&lastBend===1&&model.rest.bend<1){record('起身',t);clicks++;}
         if(clicks===5&&!model.rest.action){ended=t;record('站直',t);clicks++;}
         if(clicks===6&&t-ended>.55){model.walk.sitDown();clicks++;}
         if(clicks===7&&model.walk.state==='seated'){ended=t;record('坐稳',t);clicks++;}
         lastBend=model.rest.bend;
        }else if(kind==='koi'){
         if(t>=clicks*4){
          const a=pond.shoal.fish.map(f=>[Math.round(f.x),Math.round(f.y),+f.depth.toFixed(2)]);
          record(a,t);clicks++;
         }
        }else if(kind==='meadow'){
         const visitors=model.butterflies.visitors;
         if(!clicks){
          controller.butterfly('blue');record('蓝蝶访花',t);clicks++;
         }
         if(clicks===1&&t>.91){
          controller.butterfly('jade');record('翡翠凤蝶',t);clicks++;
         }
         if(clicks===2&&visitors.some(v=>v.state==='nectar')){
          record('停在花梢',t);clicks++;
         }
         if(clicks===3&&visitors.filter(v=>v.state==='nectar').length===2){
          ended=t;record('双蝶开合',t);clicks++;
         }
         if(clicks===4&&t-ended>.24){
          document.querySelector('[data-debug="breeze"]').click();record('微风过花丛',t);clicks++;
         }
         if(clicks===5&&visitors.some(v=>v.state==='leave')){
          ended=t;record('向湖面飞去',t);clicks++;
         }
        }else if(kind==='spring'){
         const wave=model.butterflies.flock.find(f=>f.kind==='seated'&&f.state!=='leave');
         if(!clicks&&t>.42){
          if(!model.butterflies.flock.some(f=>f.kind==='idle'))controller.butterfly('hair');
          clicks++;record('绕飞',t);
         }
         if(clicks===1&&document.body.dataset.hairWing==='idle'){ended=t;clicks++;record('右上方停留',t);}
         if(clicks===2&&!idleLeft&&!model.butterflies.flock.some(b=>b.kind==='idle'&&b.state==='hair')&&t-ended>9.9){idleLeft=t;record('展翅离开',t);}
         if(clicks===2&&idleLeft&&t-idleLeft>1.45){model.walk.sitDown();clicks++;record('走向长凳',t);}
         if(clicks===3&&model.walk.seated){clicks++;record('坐稳',t);}
         if(clicks===4&&wave?.state==='rail'){clicks++;record('停在长凳',t);}
         if(clicks===5&&wave?.state==='hair'){ended=t;clicks++;record('发间停留',t);}
         if(clicks===6&&t-ended>2.1){
          document.querySelector('#mystery-toggle').click();clicks++;record('伙伴出现',t);
         }
         if(clicks===7&&t-ended>3.85&&model.cat.state==='rest'&&model.butterflies.flock.length<5){
          if(!model.butterflies.flock.some(b=>b.kind==='chase'&&b.state!=='leave'))controller.butterfly('chase');
          clicks++;record('小猫追蝶',t);
         }
         if(clicks===8&&!wave&&t-ended>9.9){clicks++;ended=t;record('飞远',t);}
        }else if(kind==='walk'){
         const w=model.walk;
         if(!clicks&&t>.4){w.walkTo(748);record('向右漫步',t);clicks++;}
         if(clicks===1&&w.x>=695){record('经过长凳',t);clicks++;}
         if(clicks===2&&w.x>=728){w.sitDown();record('转身',t);clicks++;}
         if(clicks===3&&w.state==='sitting_down'){record('屈膝落座',t);clicks++;}
         if(clicks===4&&w.seated){ended=t;record('坐稳',t);clicks++;}
         if(clicks===5&&t-ended>1.1){w.walkTo(602);record('起身',t);clicks++;}
         if(clicks===6&&w.x<=602&&w.turn===0){ended=t;record('停步',t);clicks++;}
         if(clicks===7&&t-ended>1.1&&w.onAxis){ended=t;record('回望夕阳',t);clicks++;}
        }else{
         if(!clicks&&t>.7){
          if(!model.couple.tethered.length)controller.balloons();
          record('气球',t);clicks++;
         }
         if(clicks===1&&t>3.1){
          if(!model.couple.flying.length)controller.release('random');
          controller.pop();record('放飞',t);clicks++;
         }
         if(clicks===2&&model.couple.popEvents>0){record('无声破裂',t);popTime=t;clicks++;}
         if(clicks===3&&t>popTime+1.1){controller.catAction('jump-up');record('起跳',t);clicks++;}
         if(clicks===4&&model.cat.surface==='bench'&&!model.couple.tethered.length){ended=t;clicks++;record('散飞',t);}
        }
        draw();frames++;
        if((kind==='koi'&&t>=24)||(kind==='meadow'&&clicks===6&&t-ended>6.4)||(kind==='spring'&&clicks===9&&t-ended>3.7)||(kind==='walk'&&clicks===8&&t-ended>.62)||(kind==='rest'&&clicks===8&&t-ended>1.15)||(kind==='balloons'&&clicks===5&&t-ended>6.9)){ok();return;}
        if(t>(kind==='spring'?67:38))throw new Error('Incomplete sequence '+JSON.stringify(events));
        requestAnimationFrame(paint);
       }catch(e){no(e);}
      };requestAnimationFrame(paint);
     });
    }finally{rec.stop();await done;stream.getTracks().forEach(t=>t.stop());}
    const blob=new Blob(chunks,{type:'video/mp4'}),v=document.createElement('video');v.muted=true;v.playsInline=true;
    v.src=URL.createObjectURL(blob);document.body.append(v);await v.play();
    await new Promise(ok=>setTimeout(ok,420));
    const metrics={size:blob.size,duration:v.duration,width:v.videoWidth,height:v.videoHeight,playback:v.currentTime,drawCount:frames,events,season:document.body.dataset.season};
    v.pause();URL.revokeObjectURL(v.src);v.remove();
    window.gameClip=blob;return metrics;
   },kind);
   const filename=kind==='koi'?'荷下锦鲤-实录.mp4':kind==='meadow'?'凤蝶访花与微风-实录.mp4':kind==='spring'?'春蝶落发间-实录.mp4':kind==='rest'?'面向夕阳-蹲起与漫步-实录.mp4':kind==='walk'?'转身漫步与落座-实录.mp4':'气球放飞与小猫-实录.mp4',file=path.resolve(__dirname,'../../',filename);
   assert(meta.playback>.14&&meta.duration>10&&meta.width>=1152&&meta.events.length>=5);
   assert.deepEqual(errors,[]);
   const data=[];
   for(let i=0;i<meta.size;i+=1800000){
    const part=await p.evaluate(from=>new Promise((resolve,reject)=>{
     const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(gameClip.slice(from,from+1800000));
    }),i);
    data.push(Buffer.from(part,'base64'));
   }
   fs.writeFileSync(file,Buffer.concat(data));assert(fs.statSync(file).size===meta.size);
   fs.writeFileSync(path.join(out,kind+'.json'),JSON.stringify({...meta,filename,errors},null,2));console.log(meta);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
