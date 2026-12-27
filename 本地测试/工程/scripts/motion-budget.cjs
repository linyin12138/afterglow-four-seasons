'use strict';
// Real RAF intervals and timings for the first move, quick reversals and seating.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
(async()=>{
 const dir=path.resolve(__dirname,'../verification/motion-20261220',process.env.STAGE||'current');fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});const data=[];
 try{
  for(const width of [1440,390]){
   const mobile=width===390,p=await b.newPage({viewport:{width,height:mobile?844:810},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.AFTERGLOW_URL);
   await p.waitForSelector('body[data-quality="detail"][data-scene-state="ready"]');
   await p.waitForTimeout(580);
   const stats=await p.evaluate(async()=>{
    const w=LocalDebug.controller.m.walk,proto=PixelRig.prototype;
    const time={turn:[],stride:[],flip:[],bench:[]},dt=[],active=[],order=[],frames={};
    let lastFacing=0;
    const method=proto.foldDown;
    proto.foldDown=function(g,pose){
     const t=performance.now(),v=method.call(this,g,pose),cost=performance.now()-t;
     if(this.frame.original){
      if(pose.seat)time.bench.push(cost);
      if(pose.drive!==undefined){
       time[pose.drive<.999?'turn':'stride'].push(cost);
       if(lastFacing&&pose.facing&&pose.facing!==lastFacing)time.flip.push(cost);
       if(pose.facing)lastFacing=pose.facing;
      }
     }
     return v;
    };
    const t=performance.now();
    let before=0,n=0,at=0,seat=false;
    w.walkTo(548);
    await new Promise((ok,no)=>{
     const f=now=>{
      const sec=(now-t)*.001;
      if(before){dt.push(now-before);if(w.turn&&Math.abs(w.turn)<1)active.push(now-before);}
      if(order.at(-1)!==w.state)order.push(w.state);
      frames[w.state]=(frames[w.state]||0)+1;before=now;
      if(n===0&&sec>1.04){n++;w.sitDown();}
      if(n===1&&w.seated){at=sec;n++;seat=true;}
      if(n===2&&sec-at>.6){n++;w.walkTo(780);}
      if(n===3&&w.x>688){ok();return;}
      if(sec>13){no(Error('Cannot complete scene: '+[w.state,w.x]));return;}
      requestAnimationFrame(f);
     };requestAnimationFrame(f);
    });
    const metrics=a=>{
     if(!a.length)return null;
     const first=a[0],n=a.length,mean=a.reduce((v,w)=>v+w,0)/n;
     a.sort((x,y)=>x-y);return {n,first:+first.toFixed(2),avg:+mean.toFixed(3),p95:+a[Math.floor(.95*n)].toFixed(2),max:+a.at(-1).toFixed(2)};
    };
    return {order,frames,seat,interval:metrics(dt),turnInterval:metrics(active),turn:metrics(time.turn),flip:metrics(time.flip),stride:metrics(time.stride),bench:metrics(time.bench)};
   });
   data.push({width,...stats,errors});console.log(width,stats);assert(stats.seat&&stats.turn.n>15&&stats.stride.n>50&&stats.turn.avg<7&&stats.stride.avg<7);assert.deepEqual(errors,[]);await p.close();
  }
 }finally{fs.writeFileSync(path.join(dir,'timings.json'),JSON.stringify(data,null,2));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
