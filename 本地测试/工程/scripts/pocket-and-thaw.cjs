'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{fileURLToPath,pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/local-20261218/pocket');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const target=new URL(process.env.AFTERGLOW_URL||pathToFileURL(path.resolve(__dirname,'../余晖-离线预览.html')));
 assert(['file:','http:','https:'].includes(target.protocol),'Unsupported preview protocol');
 const url=target.href;
 const result={url,sha:target.protocol==='file:'?crypto.createHash('sha256').update(fs.readFileSync(fileURLToPath(target))).digest('hex'):null,cases:[],errors:[]};
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
 for(const [w,h,m] of [[390,844,11],[320,844,2],[375,812,8],[390,844,9],[320,568,6]]){
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.on('pageerror',e=>result.errors.push(e.message));p.setDefaultTimeout(6000);
  await p.addInitScript(month=>{
   Date.prototype.getMonth=()=>month;const list=new Map();let id=0,now;
   window.requestAnimationFrame=cb=>{list.set(++id,cb);return id;};window.cancelAnimationFrame=i=>list.delete(i);
   window.advance=n=>{for(let k=0;k<n;k++){now=(now||performance.now())+500;const items=[...list.values()];list.clear();items.forEach(f=>f(now));}};
  },m);
  await p.goto(url);
  await p.waitForFunction(()=>document.body.dataset.quality==='detail'&&!document.getElementById('cat-interact').hidden,null,{polling:30});
  const measurement=await p.evaluate(()=>{
   const real=SeasonWorld.prototype.step;SeasonWorld.prototype.step=function(...args){window.world=this;return real.apply(this,args);};advance(6);
   const cat=document.querySelector('#cat-interact').getBoundingClientRect(),x=cat.left+cat.width/2;
   const v=LocalDebug.controller.environment(),offset=v.left;
   return {width:innerWidth,height:innerHeight,catX:x,margin:innerWidth-x,playerX:(610-offset)/v.width*innerWidth,season:document.body.dataset.season,ice:world.clock.ice};
  });
  const hit=await p.evaluate(()=>{
   const get=id=>document.querySelector('#'+id).getBoundingClientRect();
   const controls=['left','right','cat-interact','seat-action'],valid=controls.map(id=>{
    const r=get(id);return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.id===id;});
   const gap=(a,b)=>Math.max(a.top-b.bottom,b.top-a.bottom,a.left-b.right,b.left-a.right);
   return {valid,gaps:['left','right'].map(id=>Math.min(gap(get(id),get('cat-interact')),gap(get(id),get('seat-action'))))};
  });
  assert(hit.valid.every(Boolean)&&hit.gaps.every(v=>v>0),'separate touch targets '+JSON.stringify(hit));
  measurement.touch=hit;
  assert(measurement.playerX>=w*.21);assert(measurement.margin>=21,'resting cat clear of edge '+JSON.stringify(measurement));
  await p.waitForTimeout(820);await p.screenshot({path:path.join(out,w+'-'+h+'-'+m+'.png'),scale:'css'});
  if(w===390){
   measurement.mid=await p.evaluate(()=>{
    const range=document.querySelector('#season-range');
    range.value='250';range.dispatchEvent(new Event('input',{bubbles:true}));advance(120);
    return {phase:world.clock.phase,ice:world.clock.ice,snow:world.clock.snow,selected:range.value,label:document.getElementById('season-weather').textContent};
   });
   assert.equal(measurement.mid.phase,2.5);assert.equal(measurement.mid.ice,.325);assert.equal(measurement.mid.selected,'250');assert.equal(measurement.mid.label,'秋冬之交');
   await p.screenshot({path:path.join(out,'half-'+m+'.png'),scale:'css'});
  }
  console.log(w,h,m,measurement.margin,measurement.mid?.ice);result.cases.push(measurement);await p.close();
 }
 assert.deepEqual(result.errors,[]);result.passed=true;fs.writeFileSync(path.join(out,'check.json'),JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

