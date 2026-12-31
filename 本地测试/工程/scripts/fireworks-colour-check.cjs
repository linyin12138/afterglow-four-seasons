'use strict';
// From the project directory, with the local dist server on 7786:
// node scripts/fireworks-colour-check.cjs --before   (record the archived build)
// node scripts/fireworks-colour-check.cjs            (compare the served build)
// Optionally set FW_BEFORE to the old dist directory, or the folder containing
// that dist. All outputs stay in work/lake-fireworks-depth-20261228/chroma/qa.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{chromium}=require('playwright');
const origin='http://127.0.0.1:7786';
// --afterlight compares the immediately preceding edition at flash, overlap and decay.
// --seasons replays both editions through all four seasons, with separate seeds.
// --wake checks the venting pass against its own preceding build and cache.
const ember=process.argv.includes('--ember');
const wake=ember||process.argv.includes('--wake');
const seasons=process.argv.includes('--seasons');
const glimmer=wake||seasons||process.argv.includes('--glimmer');
const afterlight=process.argv.includes('--afterlight')||glimmer;
const root=path.resolve(__dirname,'../../../../work/lake-fireworks-depth-20261228',ember?'ember':wake?'wake':glimmer?'glimmer':afterlight?'afterlight':'chroma');
const source=path.resolve(process.env.FW_BEFORE||path.join(root,'before'));
const archive=fs.existsSync(path.join(source,'app.js'))?source:path.join(source,'dist');
const current=path.resolve(__dirname,'../dist'),out=path.join(root,'qa');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const write=(name,data)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(data,null,2));
const round=x=>+x.toFixed(4);
const groups={
 opening:[2.88,3.46,4.22,5.15],
 early:[9.8,11.45,15.45,19.75,22.55,24.16],
 quiet:[28,29,30,31,31.999],
 ascent:Array.from({length:50},(_,i)=>(3200+5*i)/100).concat(34.49),
 hold:[34.5,34.501,34.6,34.8,35,35.2,35.4,35.6,35.8,36,36.2,36.4,36.499],
 reveal:[36.58,36.84,37.28,37.68,38.31],
 middle:[40.55,42.36,43.7,45.8,47.88,49.6],
 late:[52.34,54.71,56.65,57.88,58.72,59.49],
 reprise:[62.44,63.02,63.78,64.71],
 finale:[69.04,69.71,70.65,71.64]
};
if(afterlight)Object.assign(groups,{
 flash:[2.69,2.83,3.16,15.81,36.61,37.17,37.33,47.75,62.33],
 overlap:[55.96,56.67,58.08,58.25,58.42,58.6,58.87,59.17,59.33,59.42],
 fade:[71.9,72.45,72.75,73,73.25,73.5,73.75,74,74.2]
});
const schedule=Object.entries(groups).flatMap(([group,times])=>times.map(t=>({group,t}))).sort((a,b)=>a.t-b.t);

// Runs in a disposable browser context. Read the game's own rendered scene
// immediately after sky(), before UI, insects or foreground sprites can enter
// the picture. The control includes dusk, terrain and unlit summer foliage. Moving water, sun and clouds therefore cannot count as sparks.
function measure({schedule,seed}){
 const F=window.LakeFireworks,P=F.prototype,{start,step,sky}=P;
 const scene=document.querySelector('#scene'),frames=[];
 const w=scene.width,h=scene.height,k=w/960;
 if(w*9!==h*16||F.duration!==76)throw Error('Unexpected viewport or show duration');
 const dark=document.createElement('canvas');dark.width=w;dark.height=h;
 const base=dark.getContext('2d',{alpha:false,willReadFrequently:true});
 const r=x=>+x.toFixed(4),skyEnd=w*Math.round(344*k),waterEnd=w*Math.round(472*k);
 const sheet=document.createElement('canvas'),thumb=sheet.getContext('2d');
 const picks=schedule.some(s=>s.group==='flash')?[2.83,4.22,37.17,37.68,47.75,56.67,58.42,59.33,62.33,69.71,71.64,72.75,73.5,74.2]:[3.46,4.22,15.45,22.55,32.85,33.5,35.4,37.28,42.36,47.88,58.72,63.78,69.71,70.65];
 sheet.width=2*384;sheet.height=picks.length/2*216;
 // A continuous hot trail may contain many local maxima. Count distinct
 // eight-connected glints separately, excluding the stationary launch pad.
 const extra=new Uint8Array(skyEnd),seen=new Uint8Array(skyEnd),stack=new Int32Array(skyEnd);
 function islands(){
  const result=[],end=w*Math.round(326*k);
  const offsets=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
  seen.fill(0);
  for(let j=0;j<end;j++){
   if(!extra[j]||seen[j])continue;
   let left=w,right=0,top=h,bottom=0,area=0,lift=0,x=0,y=0,n=1;
   stack[0]=j;seen[j]=1;
   while(n){
    const i=stack[--n],xx=i%w,yy=Math.floor(i/w),v=extra[i];
    area++;
    if(v>lift){lift=v;x=xx;y=yy}
    left=Math.min(left,xx);right=Math.max(right,xx);top=Math.min(top,yy);bottom=Math.max(bottom,yy);
    for(const d of offsets){
     const q=i+d;
     if(q>=0&&q<end&&extra[q]&&!seen[q]&&Math.abs(q%w-xx)<=1){seen[q]=1;stack[n++]=q}
    }
   }
   // Retain only highlights covering at least one world pixel in area.
   if(lift<155||area<k*k)continue;
   const span=(Math.max(right-left,bottom-top)+1)/k;
   result.push({x:x/k,y:y/k,lift,area,span});
  }
  return result;
 }
 function measureFrame(model,g,group,t){
  const pixels=g.getImageData(0,0,w,h).data,control=base.getImageData(0,0,w,h).data;
  const hueBins=Array(12).fill(0),energy=[0,0,0];
  let clipped=0,whiteHot=0,bright=0,vivid=0,nonGold=0,white=0,sat=0,maxDelta=0,changed=0;
  let cores=0,tinted=0,colourCores=0,coolCores=0,missing=0;
  const quiet=group==='quiet'||group==='hold';
  const rising=group==='ascent';
  for(let i=0,j=0;i<pixels.length;i+=4,j++){
   const red=pixels[i],green=pixels[i+1],blue=pixels[i+2];
   const dr=red-control[i],dg=green-control[i+1],db=blue-control[i+2];
   const lift=Math.max(dr,dg,db,0);
   if(rising&&j<skyEnd)extra[j]=lift>=85?lift:0;
   if(quiet&&Math.min(dr,dg,db)<-2)missing++;
   if(!lift)continue;
   maxDelta=Math.max(maxDelta,lift);
   if(lift>2)changed++;
   energy[j<skyEnd?0:j<waterEnd?1:2]+=Math.max(0,dr)+Math.max(0,dg)+Math.max(0,db);
   if(j>=skyEnd||lift<75)continue;
   const peak=Math.max(red,green,blue);
   if(peak<164)continue;
   bright++;
   const lo=Math.min(red,green,blue),span=peak-lo;
   if(lo>=227)white++;
   if(peak>=254)clipped++;
   if(lo>=215&&peak>=250)whiteHot++;
   sat+=span/peak;
   const core=peak>=198&&lift>=125;
   if(core)cores++;
   if(span<60||span/peak<.31)continue;
   vivid++;
   const hue=(360+60*(peak===red?(green-blue)/span:peak===green?2+(blue-red)/span:4+(red-green)/span))%360;
   hueBins[Math.floor(hue/30)]++;
   const coloured=hue<15||hue>=55;
   if(coloured)nonGold++;
   if(core){
    tinted++;
    if(coloured)colourCores++;
    if(hue>=90&&hue<285)coolCores++;
   }
  }
  const row={group,t,clipped,whiteHot,bright,vivid,nonGold,cores,tinted,colourCores,coolCores,white,saturation:r(sat/(bright||1)),hueBins,
   sky:r(energy[0]/(3*skyEnd)),water:r(energy[1]/(3*(waterEnd-skyEnd))),
   shore:r(energy[2]/(3*(w*h-waterEnd))),bank:r(model.sampleLight(658).level),
   lights:model.lights.length,maxDelta,changed,missing};
  if(rising){
   const patches=islands().sort((a,b)=>b.lift-a.lift);
   row.peaks=[];
   for(const p of patches)if(p.span<=10&&row.peaks.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=4))row.peaks.push(p);
   row.trails=patches.filter(p=>p.span>10);
   row.topY=patches.length?Math.min(...patches.map(p=>p.y)):null;
  }
  const pick=picks.indexOf(t);
  if(pick>=0){
   const x=pick%2*384,y=Math.floor(pick/2)*216;
   thumb.drawImage(scene,x,y,384,216);
   thumb.fillStyle='#fff';thumb.font='12px monospace';thumb.fillText(t+' s',x+9,y+17);
  }
  return row;
 }
 return new Promise((resolve,reject)=>{
  P.start=function(){return start.call(this,seed)};
  P.step=function(dt,eye){return step.call(this,Math.max(0,schedule[frames.length].t-this.elapsed),eye)};
  P.sky=function(g,v,world,landscape){
   const {t,group}=schedule[frames.length];
   try{
    if(g.canvas!==scene||v.ox!==0||v.oy!==0||v.s!==1)throw Error('Unexpected camera');
    if(Math.abs(t-this.elapsed)>1e-5)return sky.call(this,g,v,world,landscape);
    base.drawImage(scene,0,0);
    // Seek the lake's ripples together with the show, independent of CPU load.
    sky.call(this,g,{...v,time:t},world,landscape);
    base.save();base.setTransform(g.getTransform());
    this.dusk(base,world);this.occlude(base);
    // Dusk on its own retains a little colour in the leaves. A control without
    // them falsely flags their detail as a flash and misses leaves going dark.
    if(world.ecology||world.base?.ecology||world.worlds){
     const unlit=Object.assign(Object.create(this),{lights:[],patches:[],pondTiles:[]});
     unlit.pondReceiver(base,world);
    }
    base.restore();
    frames.push(measureFrame(this,g,group,t));
    if(frames.length===schedule.length){
     Object.assign(P,{start,step,sky});
     resolve({w,h,season:document.body.dataset.season,frames,thumbs:sheet.toDataURL('image/jpeg',.90).split(',')[1]});
    }
   }catch(e){Object.assign(P,{start,step,sky});reject(e)}
  };
  document.querySelector('#more-tools').click();document.querySelector('#fireworks').click();
  setTimeout(()=>reject(Error('Timed out at '+frames.length+' frames')),120000);
 });
}

async function capture(browser,name,dir,month=3,seed=2529){
 const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   if(dir===current)return route.continue();
   const file=path.resolve(dir,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
   if(!file.startsWith(dir+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
   return route.fulfill({path:file});
  });
  await p.clock.setFixedTime(new Date(2026,month-1,12,18));
  await p.addInitScript(()=>{let seed=8304;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)});
  const bundle=p.waitForResponse(resp=>new URL(resp.url()).pathname==='/app.js');
  await p.goto(origin+'/');
  const app=hash(await (await bundle).body());
  assert.equal(app,hash(fs.readFileSync(path.join(dir,'app.js'))),'Unexpected bundle served on 7786');
  await p.waitForSelector('body[data-scene-state="ready"]');
  await p.locator('#seat-action').click();
  await p.waitForSelector('body[data-action="seated"]');
  await p.waitForTimeout(620);
  const {thumbs,...result}=await p.evaluate(measure,{schedule,seed});
  assert.deepEqual(errors,[]);
  const data={source:dir,app,seed,month,script:hash(fs.readFileSync(__filename)),browser:browser.version(),...result};
  fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(thumbs,'base64'));
  write(name,data);
  return data;
 }finally{await p.close()}
}

function summarize(data){
 const result={};
 for(const group of Object.keys(groups)){
  const frames=data.frames.filter(f=>f.group===group);
  const sum=key=>frames.reduce((s,f)=>s+f[key],0),mean=key=>round(sum(key)/frames.length);
  const row=result[group]={n:frames.length,clipped:sum('clipped'),whiteHot:sum('whiteHot'),bright:sum('bright'),vivid:sum('vivid'),nonGold:sum('nonGold'),
   cores:sum('cores'),tinted:sum('tinted'),colourCores:sum('colourCores'),coolCores:sum('coolCores'),
   // The former 'vivid' count also includes copper and yellow-gold.
   // Count bright cyan (150–210°) and pink (300–360°) separately.
   contrastPair:frames.reduce((sum,f)=>sum+f.hueBins[5]+f.hueBins[6]+f.hueBins[10]+f.hueBins[11],0),
   colourCoreShare:round(sum('colourCores')/(sum('cores')||1)),
   vividShare:round(sum('vivid')/(sum('bright')||1)),saturation:mean('saturation'),white:sum('white'),
   sky:mean('sky'),water:mean('water'),shore:mean('shore'),bank:mean('bank')};
  if(group==='quiet'||group==='hold'){
   row.maxDelta=Math.max(...frames.map(f=>f.maxDelta));
   row.lights=sum('lights');row.changed=sum('changed');row.missing=sum('missing');
  }
  if(group==='ascent'){
   let longest=0,consecutive=0,adjacent=0;
   for(const [i,f] of frames.entries()){
    const prev=frames[i-1]?.peaks||[];
    if(f.peaks.length>=2){
     longest=Math.max(longest,++consecutive);
     // Two different peaks must continue from two different predecessors.
     const links=f.peaks.map(p=>prev.filter(q=>Math.hypot(p.x-q.x,p.y-q.y)<=9)).filter(a=>a.length);
     if(links.length>=2&&new Set(links.flat()).size>=2)adjacent++;
    }else consecutive=0;
   }
   const y=frames.map(f=>f.topY).filter(v=>v!==null);
   Object.assign(row,{multi:frames.filter(f=>f.peaks.length>=2).length,longest,adjacent,
    maxPeaks:Math.max(...frames.map(f=>f.peaks.length)),totalPeaks:frames.reduce((s,f)=>s+f.peaks.length,0),
    rise:y.length?y[0]-y.at(-1):0});
  }
 }
 return result;
}
function validate(data){
 assert.equal(data.frames.length,schedule.length);
 for(const f of data.frames){
  if(f.group==='quiet'||f.group==='hold'){
   assert(!f.lights&&!f.changed&&!f.bank,'residual light at '+f.t);
  }else if(f.group!=='ascent'||(f.t>32.1&&f.t<34.16)){
   assert(f.bright&&f.sky&&f.water&&f.bank,'missing visible light at '+f.t);
  }
 }
}
function natural(old,now){
 for(const key of ['opening','reveal','reprise','finale']){
  assert(now[key].bright>=old[key].bright*.92&&now[key].saturation>=old[key].saturation*.94,'lost anchor '+key);
 }
 for(const key of ['early','middle','late','overlap']){
  const a=now[key],b=old[key];
  assert(a.water>b.water*.75&&a.shore>b.shore*.75&&a.bright>b.bright*.76,'lost illumination '+key);
  assert(a.saturation>.25&&a.colourCores>0&&a.coolCores>0,'missing hues '+key);
 }
 assert(now.overlap.contrastPair<old.overlap.contrastPair*.45,'pink or cyan wash');
 assert(now.overlap.saturation<old.overlap.saturation*.96,'unbroken saturated colour');
 assert(now.overlap.white<old.overlap.white,'new white bloom');
 assert(now.ascent.multi>=27&&now.ascent.longest>=17);
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?
  {executablePath:process.env.BROWSER_EXECUTABLE}:fs.existsSync(chromium.executablePath())?{}:{channel:'chrome'})});
 try{
  if(seasons){
   const matrix=[];
   for(const [month,seed,expected] of [[4,1451,'春'],[7,12767,'夏'],[10,56343,'秋'],[12,80911,'冬']]){
    const tag='month-'+month+'-';
    const before=await capture(browser,tag+'before',archive,month,seed);
    const after=await capture(browser,tag+'after',current,month,seed);
    validate(before);validate(after);
    assert.equal(after.season,expected);
    assert(!after.frames.some(f=>f.missing),'scene detail lost during pause '+expected);
    assert.deepEqual([before.season,before.w,before.h],[expected,after.w,after.h]);
    const old=summarize(before),now=summarize(after);
    const data={season:expected,month,seed,before:before.app,after:after.app,old,now};
    matrix.push(data);write('seasons',matrix);
    console.log(expected,'white',old.overlap.white,now.overlap.white,'saturation',old.overlap.saturation,now.overlap.saturation,
     'water',old.overlap.water,now.overlap.water,'rise',now.ascent.rise,'multi',now.ascent.multi);
    assert(now.ascent.rise>120&&now.ascent.multi>=27&&now.ascent.adjacent>=22,'broken ascent '+expected);
    if(ember){natural(old,now);continue}
    for(const key of ['opening','early','reveal','middle','late','reprise','finale','overlap','flash','fade']){
     const a=now[key],b=old[key];
     assert(a.bright>b.bright*.91&&a.water>b.water*.925&&a.shore>b.shore*.92,'scene light '+expected+key);
     assert(a.saturation>=b.saturation*.955,'colour loss '+expected+key);
    }
    assert(now.overlap.white<old.overlap.white,'white spread in '+expected);
   }
   console.log('PASS',matrix.length,'season pairs',schedule.length,'frames/build');return;
  }
  const baselineOnly=process.argv.includes('--before'),cache=path.join(out,'before.json');
  let before=!baselineOnly&&fs.existsSync(cache)?JSON.parse(fs.readFileSync(cache,'utf8')):null;
  if(!before||before.source!==archive||before.script!==hash(fs.readFileSync(__filename))||before.browser!==browser.version()||
     before.app!==hash(fs.readFileSync(path.join(archive,'app.js'))))before=await capture(browser,'before',archive);
  const old=summarize(before);
  const fields=['bright','colourCores','coolCores','saturation','water','shore','bank'];
  if(baselineOnly){console.table(old,fields);validate(before);console.log('PASS baseline',schedule.length,'frames',out);return}
  const after=await capture(browser,'after',current),now=summarize(after),changePercent={};
  for(const [group,b] of Object.entries(old)){
   const a=now[group],row=changePercent[group]={};
   for(const key of ['clipped','whiteHot','bright','vivid','nonGold','cores','tinted','colourCores','coolCores','saturation','white','sky','water','shore','bank']){
    row[key]=b[key]?round(100*(a[key]/b[key]-1)):null;
   }
   row.vividSharePoints=round(100*(a.vividShare-b.vividShare));
   row.colourCoreSharePoints=round(100*(a.colourCoreShare-b.colourCoreShare));
  }
  const definitions={
   clipped:'Bright with highest channel >=254. WhiteHot also tracks near-white cores with lowest channel >=215 and highest >=250.',
   bright:'Sky pixels with peak RGB >=164 and peak gain >=75 over same-frame dusk.',
   vivid:'Bright pixels with RGB range >=60 and HSV saturation >=31%.',
   cores:'Bright pixels with peak RGB >=198 and peak gain >=125.',
   colourCores:'Vivid core pixels outside the orange/gold hue range [15,55) degrees.',
   coolCores:'Vivid core pixels in [90,285) degrees. Counts are pixels, not individual fireworks.',
   water:'Mean positive RGB lift per channel across the entire lake band, world y=[344,472).',
   shore:'Mean positive RGB lift per channel below the lake band. Bank is the incident light level at x=658.',
   ascent:'Every 50 ms plus 34.49 s. Compact bright islands above y=326, >=4 world units apart. '+
    'Multi counts frames with >=2 points. Longest counts consecutive multi frames. Adjacent counts pairs of frames '+
    'with >=2 distinct points each moving <=9 world units. Rise compares highest detected patch peaks.',
   changePercent:'Relative to old, null if old was zero. SharePoints are absolute percentage-point changes.'
  };
  write('comparison',{before:before.app,after:after.app,definitions,old,now,changePercent});
  console.log('Changes (%) vs archive. Null means a zero baseline.');
  console.table(changePercent,fields);
  console.table({before:old.ascent,after:now.ascent},['multi','longest','adjacent','maxPeaks','totalPeaks','rise']);
  assert.deepEqual([before.w,before.h,before.season],[after.w,after.h,after.season]);
  validate(before);validate(after);
  if(ember)natural(old,now);
  else if(glimmer){
   for(const key of ['opening','early','reveal','middle','late','overlap','flash','fade']){
    const a=now[key],b=old[key];
    assert(a.white<b.white*1.25+120&&a.saturation>=b.saturation*.955,'colour washed out '+key);
    assert(a.bright>b.bright*.91&&a.water>b.water*.925&&a.shore>b.shore*.92,'lost scene light '+key);
   }
   assert(now.ascent.multi>=27&&now.ascent.longest>=17);
  }else if(afterlight){
   for(const key of ['flash','overlap']){
    assert(now[key].white<old[key].white*.65,'white wash at '+key);
    assert(now[key].clipped<old[key].clipped*.72,'clipped colour at '+key);
    assert(now[key].saturation>=old[key].saturation*.97,'lost colour at '+key);
    assert(now[key].bright>=old[key].bright*.58,'lost highlights at '+key);
    assert(now[key].water>old[key].water*.72&&now[key].shore>old[key].shore*.73,'lost scene response at '+key);
   }
   const tail=run=>run.frames.filter(f=>f.group==='fade'&&f.t>=73.5).reduce((a,f)=>a+f.bright,0);
   assert(tail(after)>tail(before)*1.1,'willow tips cut short');
   assert(now.ascent.multi>=27&&now.ascent.longest>=17,'lost pilot glints');
  }else if(before.app!==after.app){
   // A solid bright tracer or one huge glow must not pass the bead test.
   assert(now.ascent.multi>=27&&now.ascent.adjacent>=22&&now.ascent.longest>=17,'ascent has no sustained train of points');
   assert(now.ascent.rise>120&&now.ascent.maxPeaks>=4,'stationary or merged pilot beads');
   for(const id of ['opening','early','reveal','middle','late','reprise','finale']){
    assert(now[id].saturation>old[id].saturation*1.04,'weak colour in '+id);
    assert(now[id].bright>old[id].bright*.85,'colour gain came from losing the bright tips in '+id);
    assert(now[id].water>old[id].water*.93&&now[id].shore>old[id].shore*.90,'lighting lost contact with the scene in '+id);
   }
  }
  console.log('PASS',schedule.length,'frames/build, controls and illumination.',out);
  if(before.app===after.app)console.warn('Same app.js on both sides. This is a repeatability check.');
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error.stack?.slice(0,1000));process.exitCode=1});
