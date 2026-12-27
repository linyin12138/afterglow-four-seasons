'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const out=path.resolve(__dirname,'../verification/natural');
const root=path.resolve(__dirname,'../dist');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 const page=await browser.newPage(),log=[];page.on('pageerror',e=>{throw e;});
 const source=fs.readFileSync(path.join(__dirname,'../tests/dusk.rgba')).subarray(344*960*4,472*960*4).toString('base64');
 await page.addScriptTag({content:['season-cycle.js','season-panorama.js'].map(n=>fs.readFileSync(path.join(root,n),'utf8')).join('\n;\n')});
 for(const [which,where] of [['before',process.env.AFTERGLOW_BASELINE],['current',root]]){
  if(!where)continue;
  await page.addScriptTag({content:'(()=>{'+fs.readFileSync(path.join(where,'lake-surface.js'),'utf8')+'\n})();'});
  const report=await page.evaluate(async({which,source})=>{
   const src=Uint8ClampedArray.from(atob(source),c=>c.charCodeAt(0));
   const make=i=>({lakePixels:[src,src,src,src],clock:new SeasonCycle(i),ecology:{model:{pads:[],revision:0}}});
   const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
   const g=canvas.getContext('2d'),w=make(2),worlds=[0,1,2,3].map(make);
   const quad={base:w,worlds,amount:1,viewKey:'a',left:442,width:250};
   const results=[];
   for(const [id,world,width,x,rate] of [['autumn',w,960,0,120],['portrait',w,250,428,120],['autumn60',w,960,0,60],['winter',worlds[3],960,0,120],['pan',quad,250,442,120]]){
    const surface=new LakeSurface(),cost=[],calls=[];
    const orig=surface.fieldAt;let n=0;surface.fieldAt=function(...args){n++;return orig.apply(this,args);};
    for(let i=0;i<230;i++){
     if(id==='pan'){quad.left=x+i/5;quad.viewKey='v'+Math.round(quad.left/2);}
     const t=performance.now();
     surface.draw(g,world,null,-2*(id==='pan'?quad.left:x),0,2,6+i/rate,width*2);
     const spent=performance.now()-t;
     if(i===29)n=0;
     if(i>=30)cost.push(spent);
     if(i%40===0)await new Promise(r=>setTimeout(r,1));
    }
    const avg=cost.reduce((a,b)=>a+b)/cost.length;cost.sort((a,b)=>a-b);
    results.push({which,id,rate,draws:cost.length,updates:n,avg:+avg.toFixed(3),p95:+cost[190].toFixed(2)});
   }
   return results;
  },{which,source});
  log.push(...report);console.table(report);
 }
 fs.writeFileSync(path.join(out,'lake-perf.json'),JSON.stringify(log,null,2));assert(log.length>=5);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
