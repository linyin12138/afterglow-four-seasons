'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 for(const width of [1280,390]){
  const p=await b.newPage({viewport:{width,height:width===390?844:720}});
  await p.addInitScript(()=>{
   Date.prototype.getMonth=()=>5;Math.random=()=>.48;
   window.timings=[];
   function wrap(obj,name){const f=obj[name];if(!f)return;obj[name]=function(...a){const t=performance.now(),r=f.apply(this,a);timings.push([name,+((performance.now()-t).toFixed(1)),Math.round(t)]);return r}}
   window.traceInit=()=>{
    for(const k of ['build','prepareDetails','compose','connectUI'])wrap(SeasonWorld.prototype,k);
    wrap(PixelRig.prototype,'prepareTravel');wrap(PixelRig.prototype,'prepareCloth');wrap(LakeSurface,'prepare');wrap(SeasonEcosystem.prototype,'repaint')
   }
  });
  await p.route('**/app.js',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace('/* pixel-seat.js */','traceInit();')})});
  await p.goto(process.argv[2]||process.env.AFTERGLOW_URL);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');
  console.log(width,await p.evaluate(()=>timings.slice(0,12)));await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
