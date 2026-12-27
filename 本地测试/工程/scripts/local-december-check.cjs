'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const root=path.resolve(__dirname,'..'), url=process.env.AFTERGLOW_URL||pathToFileURL(path.join(root,'余晖-离线预览.html')).href;
const out=path.join(root,'verification','local-20261218');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const reports=[],errors=[];
try{
for(const [width,height,mobile,month] of [[1440,810,false,12],[390,844,true,3],[320,568,true,6],[844,390,true,9],[960,540,false,12]]){
const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});p.on('pageerror',e=>errors.push(String(e)));
await p.clock.setFixedTime(new Date(2026,month-1,16,15,30));await p.goto(url);await p.waitForSelector('body[data-scene-state="ready"]');await p.waitForTimeout(950);
const snapshot=()=>p.evaluate(()=>{const q=s=>document.querySelector(s),active=Array.from(q('.tools').querySelectorAll('button')).filter(b=>b.getBoundingClientRect().width&&getComputedStyle(b).visibility!=='hidden'&&!b.closest('[inert]'));return {season:document.body.dataset.season,snow:document.body.dataset.snow,range:q('#season-range').value,tools:active.map(b=>b.id),hit:active.map(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.id}),manual:!!q('#local-debug-launch')};});
const start=await snapshot(),tag=(process.argv.includes('baseline')?'before':'after')+'-'+width;
await p.screenshot({path:path.join(out,tag+'.png')});
if(width===1440){await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=192;c.id='crop';c.style='position:fixed;inset:0;z-index:99999';document.body.append(c);const q=c.getContext('2d');q.imageSmoothingEnabled=false;const a=document.querySelector('#scene'),s=a.height/540;q.drawImage(a,360*s,297*s,300*s,48*s,0,0,1200,192);});await p.locator('#crop').screenshot({path:path.join(out,tag+'-shore.png')});await p.locator('#crop').evaluate(c=>c.remove());}
if(process.argv.includes('baseline')){console.log(start);break;}
assert.deepEqual(start.tools,['detail','hide','four-view','more-tools']);assert.deepEqual(start.hit,start.tools);assert(start.manual);const index=(Math.floor(month/3)+3)%4;assert.equal(start.season,'春夏秋冬'[index]);assert.equal(+start.range,index*100);if(index===3)assert(+start.snow>=.26&&+start.snow<.60,'snow develops on the path after opening');
await p.click('#more-tools');await p.waitForTimeout(300);
const menu=await p.evaluate(()=>{const main=document.querySelector('#more-tools').getBoundingClientRect();return Array.from(document.querySelectorAll('#tool-drawer button')).map(b=>{const r=b.getBoundingClientRect();return {id:b.id,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.id,x:r.x+r.width/2-main.left-main.width/2,y:r.top-main.bottom,width:r.width};}).filter(x=>x.width);});
assert(menu.length>=3);for(const item of menu){assert.equal(item.id,item.hit);assert(Math.abs(item.x)<2);assert(item.y>0);}
await p.screenshot({path:path.join(out,tag+'-open.png')});await p.keyboard.press('Escape');assert.equal(await p.locator('#more-tools').getAttribute('aria-expanded'),'false');
await p.click('#more-tools');await p.click('#play');assert.equal(await p.locator('#play').getAttribute('aria-pressed'),'true');await p.click('#more-tools');await p.click('#play');
await p.click('#hide');assert(!await p.locator('#local-debug-launch').isVisible());await p.click('#wake');await p.click('#detail');await p.click('#close');await p.click('#more-tools');await p.click('#local-debug-launch');await p.click('#local-debug-close');
await p.click('[data-season="1"]');assert.equal(await p.inputValue('#season-range'),'100');await p.waitForTimeout(400);assert.equal(await p.inputValue('#season-range'),'100');
await p.click('#four-view');await p.waitForTimeout(600);assert.equal(await p.locator('#four-view').getAttribute('aria-pressed'),'true');await p.click('#more-tools');await p.waitForTimeout(300);await p.click('#play');await p.click('#four-view');if(mobile){await p.waitForTimeout(700);await p.click('#four-view');await p.waitForTimeout(1100);assert.equal(await p.locator('body').getAttribute('data-screen-layout'),'single');}
reports.push({width,height,start,menu});await p.close();
}
assert.deepEqual(errors,[]);if(!process.argv.includes('baseline'))fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify({reports,errors},null,2));console.log('Checked layouts',reports.length,errors);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
