'use strict';
// Sample the same landscape, camera and light field for each exposure.
// No post-capture sharpness, histogram remapping or smoothing is used.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const target=process.env.AFTERGLOW_URL||pathToFileURL(path.join(__dirname,'../余晖-离线预览.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  if(target.startsWith('file:'))await p.context().setOffline(true);
  p.on('pageerror',e=>errors.push(e.message));
  if(process.env.TEST_REFERENCE)await p.route('**/app.js*',r=>r.fulfill({path:path.resolve(process.env.TEST_REFERENCE,'app.js'),contentType:'application/javascript'}));
  await p.goto(target);await p.waitForSelector('body[data-scene-state=ready]');
  await p.evaluate(()=>{
   const proto=LakeFireworks.prototype,sky=proto.sky;
   proto.sky=function(g,view,world,landscape){
    window.control={landscape,world};
    return sky.apply(this,arguments);
   };
  });
  await p.locator('#more-tools').click();await p.locator('#fireworks').click();
  await p.waitForFunction(()=>!!window.control);
  const result=await p.evaluate(reference=>{
   const {landscape}=window.control,make=(w,h)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
   };
   const g=make(960,540);
   const summary=(d,x0,y0,w,h)=>{
    let r=0,g=0,b=0,gradient=0,peak=0;
    const l=i=>.258*d[i]+.621*d[i+1]+.121*d[i+2];
    for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
     const i=4*(960*y+x);
     r+=d[i];g+=d[i+1];b+=d[i+2];
     const dy=Math.abs(l(i)-l(i+3840)),dx=Math.abs(l(i)-l(i+4));
     gradient+=dy+dx;peak=Math.max(peak,dy,dx);
    }
    const round=a=>+(a/(w*h)).toFixed(3);
    return {mean:round(.258*r+.621*g+.121*b),r:round(r),g:round(g),b:round(b),edge:round(gradient),strongest:+peak.toFixed(3)};
   };
   const view={ox:0,oy:0,s:1,W:960,H:540,time:7.1};
   const f=new LakeFireworks(),scenes=[],duration=LakeFireworks.duration;
   const legacy=reference&&duration===48;
   if(duration!==76&&!(reference&&[48,64].includes(duration)))throw Error('unexpected display length '+duration);
   for(let season=0;season<4;season++){
    f.start(2529);
    const world={clock:{weights:[0,1,2,3].map(i=>+(season===i))}};
    const exposures=[],cue=t=>f.shots.find(s=>s.cue===t),[first,reprise]=f.shots.filter(s=>s.solo);
    const after=(s,age)=>+(s.at+age*s.stretch).toFixed(3);
    const times=legacy?[0,2.48,2.79,3.23,4.44,5.72,6.83,12.89,32.42,41.78]:[
     0,first.at-.08,...[.23,.67,1.88,3.16,4.27].map(age=>after(first,age)),
     after(cue(11.85),1.04),after(cue(32.16),.26),after(cue(41.64),.14),
     reprise.at-.08,after(reprise,.23),after(f.shots.find(s=>s.last),.67)];
    for(const t of times){
     if(t<f.elapsed||t>=duration)throw Error('out of order exposure '+t);
     f.step(t-f.elapsed,480);g.drawImage(landscape,0,0);f.sky(g,view,world,landscape);
     const d=g.getImageData(0,0,960,540).data;
     exposures.push({t,tower:summary(d,683,205,54,97),cloud:summary(d,71,60,206,154),
      bank:summary(d,242,313,278,26),grass:summary(d,201,494,302,45),
      water:summary(d,331,352,186,109),cables:summary(d,567,241,63,29)});
    }
    scenes.push(exposures);
    if(!f.step(duration-f.elapsed,480)||f.active)throw Error('did not finish at '+duration);
   }
   // Compare both pauses to unlit night scenery from a separate renderer.
   // Subtract the other shots when measuring the featured shell itself.
   const pause=[];
   if(duration===76){
    const world={clock:{weights:[1,0,0,0]}};
    const program=()=>{const fx=new LakeFireworks();fx.start(2529);return fx};
    const full=program(),unlit=program(),withoutRing=program();
    unlit.shots=[];unlit.jets=[];
    withoutRing.shots=withoutRing.shots.filter(s=>s.cue!==21.39);
    const capture=(fx,t)=>{
     fx.step(t-fx.elapsed,480);g.drawImage(landscape,0,0);fx.sky(g,view,world,landscape);
     return g.getImageData(0,0,960,472).data;
    };
    const dark=capture(unlit,25);
    capture(full,26);capture(full,27.9);
    const samples=[...Array.from({length:40},(_,i)=>28+i/10),31.999,
     32.2,32.7,33.3,33.9,34.3,...Array.from({length:20},(_,i)=>34.5+i/10),36.499,
     36.54,36.6,36.8,37,37.3,37.6,38.1];
    for(const t of samples){
     const actual=capture(full,t),hold=t<32||(t>=34.5&&t<36.5);
     const baseline=hold?dark:capture(withoutRing,t);
     let max=0,changed=0,lit=0,water=0,left=960,right=-1,top=344,bottom=-1;
     for(let i=0;i<actual.length;i+=4){
      const r=actual[i]-baseline[i],g=actual[i+1]-baseline[i+1],b=actual[i+2]-baseline[i+2];
      const rise=Math.max(r,g,b);
      if(Math.max(Math.abs(r),Math.abs(g),Math.abs(b))>1)changed++;
      max=Math.max(max,rise);
      if(i>=344*3840){if(rise>6)water++;continue}
      if(rise<=24)continue;
      const x=(i>>2)%960,y=Math.floor(i/3840);
      lit++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
     }
     pause.push({t,max,changed,lit,water,width:lit?right-left+1:0,height:lit?bottom-top+1:0,lights:full.lights.length});
    }
   }
   // Identical surface at the edge of a new lily, first without, then
   // with a rectangular day-time refraction guard. Only actual leaves
   // should affect a reflection and their anti-aliased edges must survive.
   f.start(2529);f.step(legacy?2.85:f.shots[0].at+.29*f.shots[0].stretch,480);
   const basis=LakeSurface.prepare(),clock={weights:[0,1,0,0],summer:1,ice:0};
   const lake=new LakeSurface();lake.free.set(basis.bank);lake.strength.fill(1);
   const leaf=make(960,540),flower=make(960,540);
   leaf.fillStyle='#4f7350';leaf.beginPath();leaf.ellipse(449,397,10,4,0,0,2*Math.PI);leaf.fill();
   flower.fillStyle='#cc746a';flower.fillRect(452,385,1,12);
   const eco={model:{patch:{x:449},waterRevision:1,pads:[{stage:5}]},layers:[null,leaf.canvas,flower.canvas],pondStamp:2};
   const sample=ecology=>{
    g.drawImage(landscape,0,0);
    f.sky(g,{...view,lake},{clock,ecology},landscape);
    return g.getImageData(0,0,960,540).data;
   };
   for(let i=0;i<lake.free.length;i++)lake.power[i]=basis.falloff[Math.floor(i/320)]*lake.free[i];
   const a=sample();
   for(let y=372;y<410;y++)for(let x=425;x<475;x++)lake.power[(y-344)*320+Math.floor(x/3)]=lake.free[(y-344)*320+Math.floor(x/3)]=0;
   const b=sample(),d=sample(eco);
   let rectangle=0,affected=0,bleed=0;
   for(let y=360;y<417;y++)for(let x=407;x<489;x++){
    const i=(y*960+x)*4;
    const diff=(u,v)=>Math.max(...[0,1,2].map(k=>Math.abs(u[i+k]-v[i+k])));
    if(diff(a,b)>1)rectangle++;
    if(diff(d,b)>3){
     affected++;
     if((Math.abs(x-449)>11||Math.abs(y-397)>5)&&(y<384||y>397||Math.abs(x-452)>1))bleed++;
    }
   }
   const padEdges=[],resolution=[];
   if(duration===76){
    f.start(2529);
    for(const t of [28,32,34.5,36.5]){
     f.step(t-.0001-f.elapsed,480);
     const prev=sample(eco);
     f.step(.0002,480);
     const next=sample(eco);
     let delta=0;
     for(let y=383;y<404;y++)for(let x=437;x<462;x++){
      const i=(y*960+x)*4;
      for(let k=i;k<i+3;k++)delta=Math.max(delta,Math.abs(prev[k]-next[k]));
     }
     padEdges.push({t,delta});
    }
    // The same camera on either side of the raster scale threshold.
    // Measure before drawing to the scaled output canvas.
    const sum=a=>a.reduce((s,v,i)=>s+(i%4===3?0:v),0);
    f.finish();f.start(2529);
    for(const t of [1.42,3.18,5.55,20.28,33.25,37.17,48.6,59.27,70.31,73.5]){
     f.step(t-f.elapsed,480);
     const pass=s=>{
      g.save();g.scale(s,s);f.sky(g,{...view,lake},{clock,ecology:eco},landscape);g.restore();
      return [f.field.reduce((s,v)=>s+v,0),sum(f.light.subarray(344*3840)),sum(f.sheen),f.sampleLight(658).level];
     };
     const lo=pass(.949),hi=pass(.951),repeat=pass(.949);
     const drift=Math.max(...hi.map((n,i)=>Math.abs(n-lo[i])/Math.max(.001,n,lo[i])));
     resolution.push({t,lo,hi,drift,stable:lo.every((v,i)=>v===repeat[i])});
    }
   }
   return {scenes,rectangle,affected,bleed,duration,pause,padEdges,resolution};
  },!!process.env.TEST_REFERENCE);
  const dest=path.join(__dirname,'../verification/fireworks',process.env.TEST_REFERENCE?'reference-context.json':target.startsWith('file:')?'offline-context.json':'local-context.json');
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify({...result,errors},null,2));
  const {scenes,rectangle,affected,bleed}=result;
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({rectangle,affected,bleed,edges:scenes.map(([base,dark,lit])=>[dark.tower.edge,dark.cloud.edge,lit.tower.edge,lit.cloud.edge,lit.cloud.mean-dark.cloud.mean,lit.water.mean-dark.water.mean,lit.grass.mean-dark.grass.mean].map(n=>+n.toFixed(2)))}));
  assert.equal(rectangle,0,'a day-refraction tile is showing through the lake light');
  assert(affected>45&&bleed===0,'real leaf, stem and transparent area must remain distinguishable');
  for(const [base,dark,lit,...later] of scenes){
   for(const frame of [dark,lit,...later]){
    assert(frame.tower.edge>base.tower.edge*.31,'tower lattice lost at '+frame.t);
    assert(frame.cloud.edge>base.cloud.edge*.26,'cloud relief lost at '+frame.t);
    assert(frame.bank.edge>base.bank.edge*.3,'shoreline flattened at '+frame.t);
    assert(frame.cables.edge>.55,'cables interrupted by daytime disc');
   }
   assert(lit.cloud.mean>dark.cloud.mean+7&&lit.grass.mean>dark.grass.mean+10,'sky and bank must react together');
   assert(lit.water.mean>dark.water.mean+12,'flash must reach the lake');
   assert(lit.cloud.r-dark.cloud.r>lit.cloud.b-dark.cloud.b,'warm flash must not be a neutral overlay');
   if(result.duration>=64){
    const [before,reprise,finale]=later.slice(-3);
    const returning=result.duration===76?62.12:50.12;
    assert(before.t<returning&&reprise.t>returning&&finale.t>returning+6.48);
    assert(reprise.water.mean>before.water.mean&&reprise.grass.mean>before.grass.mean,
     'returning solo did not reach the shore and water');
   }
  }
  if(result.duration===76){
   assert(result.padEdges.every(p=>p.delta<=1),'pad blink '+JSON.stringify(result.padEdges));
   assert(result.resolution.every(r=>r.stable&&r.drift<.001),'resolution-dependent lake '+JSON.stringify(result.resolution.map(r=>[r.t,r.drift,r.stable])));
   const rest=result.pause.filter(f=>f.t<32),lift=result.pause.filter(f=>f.t>=32&&f.t<34.5);
   const hold=result.pause.filter(f=>f.t>=34.5&&f.t<36.5),burst=result.pause.filter(f=>f.t>36.5);
   assert.equal(rest.length,41);assert.equal(hold.length,21);
   for(const f of rest)assert(!f.changed&&!f.lights,'scene changed in the four-second pause '+JSON.stringify(f));
   assert(lift.some(f=>f.lit>0&&f.water>0),'no visible solitary lift over the lake');
   for(const f of hold)assert(!f.changed&&!f.lights,'scene changed during hold '+JSON.stringify(f));
   assert(burst.some(f=>f.t<=36.6&&f.max>64&&f.lit>60),'no abrupt flash within 100 ms');
   assert(burst.some(f=>f.t>=37&&f.lit>600&&f.width>210&&f.height>100&&f.water>0),'missing broad, reflected flower');
   console.log('PASS',result.pause.length,'composited frames across the two pauses and featured burst');
  }
  console.log('PASS',scenes.flat().length,'matched exposures, 4 seasonal skies, backlit ridge and lattice, photometric response, leaf coverage');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
