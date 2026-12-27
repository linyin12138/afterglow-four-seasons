import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const output=path.resolve(process.env.AFTERGLOW_CHECK_OUTPUT||'verification');
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const errors=[],report={};
const page=await browser.newPage({viewport:{width:1440,height:810}});
page.on('pageerror',e=>errors.push(e.message));
try {
 await page.clock.install();
 await page.goto(process.env.AFTERGLOW_URL||'http://localhost:4173');
 await page.waitForFunction(()=>!document.querySelector('#loading')||document.querySelector('#loading').classList.contains('done'));
 await page.clock.runFor(1500);
 report.pixels=await page.evaluate(async()=>{
  function canvas(){const c=document.createElement('canvas');c.width=960;c.height=540;return c;}
  const flat=canvas();flat.getContext('2d').fillStyle='rgb(80,65,90)';flat.getContext('2d').fillRect(0,0,960,540);
  const probe={width:960,height:540,palettes:[],snowImage:new ImageData(960,540),makeCanvas:canvas,noise:()=>.5,random:()=>.5};
  SeasonWorld.prototype.build.call(probe,flat);
  let shoreJump=0;for(const palette of probe.palettes){const g=palette.getContext('2d');for(const y of [319,320,321,340,341]){const a=g.getImageData(400,y,1,1).data,b=g.getImageData(400,y+1,1,1).data;shoreJump=Math.max(shoreJump,...[0,1,2].map(i=>Math.abs(a[i]-b[i])));}}
  const img=new Image();img.src=window.PIXEL_ASSETS?.background||'assets/dusk-ready.png';await img.decode();const baseCanvas=canvas();baseCanvas.getContext('2d').drawImage(img,0,0,960,540);
  const saved=SeasonWorld.prototype.connectUI;SeasonWorld.prototype.connectUI=function(){};let base;try{base=new SeasonWorld(baseCanvas);}finally{SeasonWorld.prototype.connectUI=saved;}
  const growing=new SeasonEcosystem(base);growing.model=new SeasonGrowth(314,{minX:322,maxX:399});
  const clock={weights:[0,1,0,0],snow:0,ice:0};for(let t=0;t<110;t+=.1)growing.step(.1,clock);
  const fresh=new SeasonEcosystem(base);fresh.model=new SeasonGrowth(314,{minX:322,maxX:399});fresh.model.step(110,clock.weights);
  for(const p of fresh.model.pads.slice().sort((a,b)=>a.y-b.y)){fresh.paint({p,stage:p.stage,kind:'pad'});if(p.flowerStage)fresh.paint({p,stage:p.flowerStage,kind:'lotus'});}
  let ghostPixels=0;for(let layer=1;layer<=2;layer++){const a=growing.contexts[layer].getImageData(0,0,960,540).data,b=fresh.contexts[layer].getImageData(0,0,960,540).data;for(let i=0;i<a.length;i++)if(a[i]!==b[i])ghostPixels++;}
  const worlds=[0,1,2,3].map(i=>base.fork(i));worlds[1].ecology=growing;worlds[1].lastComposition='';const panorama=new SeasonPanorama(worlds);
  // Read the cached tile in world coordinates, exactly where drawPond projected it.
  const flower=growing.contexts[2].getImageData(-growing.pondOffset,0,960,540).data,scene=panorama.g.getImageData(0,0,960,540).data;let pinkPixels=0,colorErrors=0;
  for(let i=0;i<flower.length;i+=4)if(flower[i+3]===255&&flower[i]>flower[i+1]+25&&flower[i+2]>flower[i+1]+10){pinkPixels++;if([0,1,2].some(c=>flower[i+c]!==scene[i+c]))colorErrors++;}
  const compositionReused=panorama.compose()===false;
  const snowBase=base.fork(3),snowPanorama=new SeasonPanorama(worlds);
  // Compare the same settled banks. On first visit the winter fork
  // now starts with a powdering and accumulates snow over time.
  const newlyFallen=snowBase.clock.snow;
  for(let i=0;i<32;i++){worlds[3].clock.step(1);snowBase.clock.step(1);}
  if(!(newlyFallen>0&&newlyFallen<.6&&worlds[3].clock.snow===1&&snowBase.clock.snow===1))throw Error('accumulation failed');
  snowPanorama.compose(snowBase,.5,new SceneProjection(250,540,525));const actualSnow=canvas(),expectedSnow=canvas();snowPanorama.benchSnow(actualSnow.getContext('2d'),678,500,1,1);snowBase.benchSnow(expectedSnow.getContext('2d'),678,500,1,1);const actual=actualSnow.getContext('2d').getImageData(0,0,960,540).data,expected=expectedSnow.getContext('2d').getImageData(0,0,960,540).data;let snowAlphaErrors=0;for(let i=3;i<actual.length;i+=4)if(actual[i]!==expected[i])snowAlphaErrors++;
  const split=new SeasonPanorama(worlds),splitOut=canvas();split.compose(null,1,new SceneProjection(960,540,480));split.benchSnow(splitOut.getContext('2d'),678,500,1,1);const snowLeft=splitOut.getContext('2d').getImageData(665,465,1,1).data[3],snowRight=splitOut.getContext('2d').getImageData(718,465,1,1).data[3];
  const metrics=season=>{const data=worlds[season].canvas.getContext('2d').getImageData(0,0,960,540).data;let light=0,green=0,warm=0,n=0;for(let y=20;y<470;y+=7)for(let x=10;x<950;x+=7){const i=(y*960+x)*4;light+=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;n++;}let m=0;for(let y=510;y<540;y+=2)for(let x=10;x<950;x+=3){const i=(y*960+x)*4;green+=data[i+1]-(data[i]+data[i+2])/2;warm+=data[i]-data[i+2];m++;}return {light:light/n,green:green/m,warm:warm/m};};const springStyle=metrics(0),summerStyle=metrics(1),autumnStyle=metrics(2);
  return {shoreJump,ghostPixels,pinkPixels,colorErrors,snowAlphaErrors,snowLeft,snowRight,springStyle,summerStyle,autumnStyle,springRain:worlds[0].clock.rain,autumnRain:worlds[2].clock.rain,leaves:growing.model.pads.length,lotus:growing.model.stats.lotus,compositionReused,accumulationRepaint:panorama.compose()===true};
 });
 assert(report.pixels.shoreJump<=4,'artificial horizontal vegetation edge');
 assert.equal(report.pixels.ghostPixels,0,'old growth stages must leave no residue');
 assert(report.pixels.pinkPixels>20,'flowers must have visible pink petals');
 assert.equal(report.pixels.colorErrors,0,'panorama tint must not recolor petals');
 assert.equal(report.pixels.lotus,3);assert(report.pixels.leaves<=16);assert(report.pixels.compositionReused&&report.pixels.accumulationRepaint);assert.equal(report.pixels.snowAlphaErrors,0);assert.equal(report.pixels.snowLeft,0);assert(report.pixels.snowRight>70,'only the winter portion of the bench must have snow');assert(report.pixels.summerStyle.light>report.pixels.autumnStyle.light+10,'summer should be clearly brighter');assert(report.pixels.summerStyle.green>report.pixels.autumnStyle.green+8,'summer grass should be greener');assert(report.pixels.autumnStyle.warm>report.pixels.summerStyle.warm+10,'autumn should be warm yellow');assert(report.pixels.autumnRain>.25);assert(report.pixels.summerStyle.light>report.pixels.springStyle.light+18,'spring rain and sunny summer must have distinct luminance');assert(report.pixels.springRain>.58&&report.pixels.autumnRain>.44&&report.pixels.springRain>report.pixels.autumnRain+.12,'distinct drizzle and autumn showers');
 await page.keyboard.down('ArrowRight');await page.clock.runFor(1000);await page.keyboard.up('ArrowRight');assert.equal(await page.locator('body').getAttribute('data-action'),'walking');
 await page.locator('#seat-action').click();await page.clock.runFor(6500);assert.equal(await page.locator('body').getAttribute('data-action'),'seated');
 const beforeReveal=await page.locator('body').getAttribute('data-player-x');await page.locator('#four-view').click();await page.clock.runFor(400);const entering=Number(await page.locator('body').getAttribute('data-season-reveal'));assert(entering>0&&entering<.15,'four seasons must fade in');assert.equal(await page.locator('body').getAttribute('data-player-x'),beforeReveal,'reveal must preserve player position');assert(await page.locator('#season-panel').evaluate(e=>e.inert),'hidden controls must not capture Tab');
 // Locator actionability waits consume time on a busy browser. Measure from
 // the actual reversal, not from a sample before the layout assertions.
 await page.evaluate(()=>document.querySelector('#four-view').addEventListener('click',()=>{
  window.reversalValue=Number(document.body.dataset.seasonReveal);
 },{capture:true,once:true}));
 await page.locator('#four-view').click();
 await page.clock.runFor(200);
 const [atTurn,afterTurn]=await page.evaluate(()=>[window.reversalValue,Number(document.body.dataset.seasonReveal)]);
 assert(atTurn>=entering&&afterTurn<atTurn,'reverse must smoothly fade out '+[entering,atTurn,afterTurn]);
 await page.locator('#four-view').click();await page.clock.runFor(9400);report.entering=entering;report.early=JSON.parse(await page.locator('body').getAttribute('data-growth'));
 await page.screenshot({path:path.join(output,'growing-10s.png')});
 await page.clock.runFor(60000);report.mature=JSON.parse(await page.locator('body').getAttribute('data-growth'));
 assert(report.early[1].leaves<report.mature[1].leaves);assert(report.mature[1].leaves<=16);assert.equal(report.mature[1].lotus,3);assert.equal(report.mature[0].leaves,0);
 await page.screenshot({path:path.join(output,'panorama-desktop.png')});
 await page.keyboard.down('ArrowLeft');await page.clock.runFor(400);assert.equal(await page.locator('body').getAttribute('data-action'),'standing_up');await page.clock.runFor(1200);const movingX=Number(await page.locator('body').getAttribute('data-player-x'));assert(movingX<678);await page.locator('#four-view').click();await page.clock.runFor(400);assert(Number(await page.locator('body').getAttribute('data-player-x'))<movingX,'movement continues while closing');const closing=Number(await page.locator('body').getAttribute('data-season-reveal'));assert(closing>0&&closing<1);await page.locator('#four-view').click();await page.clock.runFor(1000);await page.keyboard.up('ArrowLeft');assert.equal(await page.locator('body').getAttribute('data-action'),'walking');
 await page.locator('#seat-action').click();await page.clock.runFor(6500);assert.equal(await page.locator('body').getAttribute('data-action'),'seated');
 await page.locator('#scene').click({position:{x:504,y:737}});await page.clock.runFor(1400);assert.equal(await page.locator('body').getAttribute('data-action'),'walking','click-to-move works in four seasons');await page.locator('#seat-action').click();await page.clock.runFor(6500);assert.equal(await page.locator('body').getAttribute('data-action'),'seated');report.liveMovement=true;
 const download=page.waitForEvent('download');await page.locator('#more-tools').click();await page.locator('#photo').click();report.download=(await download).suggestedFilename();
 await page.setViewportSize({width:1024,height:768});await page.clock.runFor(200);
 report.narrowWindowSkyColors=await page.evaluate(()=>{const c=document.querySelector('#scene'),row=c.getContext('2d').getImageData(0,20,c.width,1).data,colors=new Set();for(let x=0;x<c.width;x+=8)colors.add([...row.slice(x*4,x*4+3)].join(','));return colors.size;});
 assert(report.narrowWindowSkyColors>=8,'a narrow window must extend the sky instead of leaving an empty band');await page.screenshot({path:path.join(output,'panorama-4x3.png')});await page.setViewportSize({width:1440,height:810});await page.clock.runFor(200);
 await page.keyboard.press('Escape');await page.clock.runFor(3000);assert.equal(await page.locator('body').getAttribute('data-view'),'single');assert.equal(await page.locator('body').getAttribute('data-action'),'seated');
 await page.keyboard.down('ArrowLeft');await page.clock.runFor(400);assert.equal(await page.locator('body').getAttribute('data-action'),'standing_up');await page.clock.runFor(900);await page.keyboard.up('ArrowLeft');assert.equal(await page.locator('body').getAttribute('data-action'),'walking');
 await page.locator('#detail').click();assert(await page.locator('#portrait').evaluate(d=>d.open));await page.locator('#turn').click();await page.locator('#close').click();
 await page.locator('#hide').click();assert(await page.locator('#ui').evaluate(e=>e.classList.contains('quiet')));await page.locator('#wake').click();
 await page.locator('[data-season="1"]').click();await page.clock.runFor(20000);assert.equal(await page.locator('body').getAttribute('data-season'),'夏');
 const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const mobile=await mobileContext.newPage();mobile.on('pageerror',e=>errors.push(e.message));await mobile.addInitScript(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error('native fullscreen unavailable'));});await mobile.clock.install();await mobile.goto(process.env.AFTERGLOW_URL||'http://localhost:4173');await mobile.waitForFunction(()=>document.querySelector('#loading')?.classList.contains('done')||!document.querySelector('#loading'));await mobile.clock.runFor(1500);
 await mobile.locator('#four-view').click();await mobile.clock.runFor(3200);
 report.mobile=await mobile.evaluate(()=>({view:document.body.dataset.view,rotation:getComputedStyle(document.querySelector('#stage')).transform,fullscreen:!!document.fullscreenElement,button:document.querySelector('#four-view').getBoundingClientRect().toJSON()}));
 assert.equal(report.mobile.view,'four-seasons');assert(report.mobile.rotation.startsWith('matrix(0, 1, -1, 0'),'phone must rotate the stage before revealing seasons');assert.equal(report.mobile.fullscreen,false);assert(report.mobile.button.right<=390&&report.mobile.button.bottom<=844);
 const right=await mobile.locator('#right').boundingBox();
 const initialPlayer=Number(await mobile.locator('body').getAttribute('data-player-x'));
 await mobile.mouse.move(right.x+right.width/2,right.y+right.height/2);
 await mobile.mouse.down();await mobile.clock.runFor(800);
 // A voluntary idle crouch can have begun during the 4.7s setup. Only
 // grant the rise interval if the pose is verifiably being released.
 report.wakingDuringRotation=await mobile.evaluate(()=>document.body.dataset.restAction==='crouch'&&document.body.dataset.restRecovering==='true');
 if(report.wakingDuringRotation)await mobile.clock.runFor(1000);
 assert.equal(await mobile.locator('body').getAttribute('data-action'),'walking');
 assert(Number(await mobile.locator('body').getAttribute('data-player-x'))>initialPlayer,'rotated direction button moves the player');
 await mobile.mouse.up();
 const pathPoint=await mobile.evaluate(()=>{const c=document.querySelector('#scene'),r=c.getBoundingClientRect(),v=new SceneProjection(c.width,c.height,Number(document.body.dataset.cameraX)),p=v.worldToScreen(300,490);return {x:r.right-p.y/c.height*r.width,y:r.top+p.x/c.width*r.height};});await mobile.mouse.click(pathPoint.x,pathPoint.y);await mobile.clock.runFor(1300);assert.equal(await mobile.locator('body').getAttribute('data-action'),'walking','phone path tap works');
 await mobile.screenshot({path:path.join(output,'panorama-mobile-portrait.png')});await mobile.locator('#four-view').click();await mobile.clock.runFor(1000);const partial=Number(await mobile.locator('body').getAttribute('data-season-reveal'));assert(partial>0&&partial<1);await mobile.clock.runFor(2200);assert.equal(await mobile.locator('body').getAttribute('data-mobile-view'),'landscape-single');assert.equal(await mobile.locator('body').getAttribute('data-screen-layout'),'landscape-css','second click must retain landscape');assert(!await mobile.locator('#season-panel').evaluate(e=>e.inert));await mobile.locator('[data-season="0"]').click();await mobile.clock.runFor(20000);assert.equal(await mobile.locator('body').getAttribute('data-season'),'春');await mobile.screenshot({path:path.join(output,'single-mobile-landscape.png')});
 await mobile.locator('#four-view').click();await mobile.clock.runFor(1000);assert.equal(await mobile.locator('body').getAttribute('data-screen-layout'),'single');assert.equal(await mobile.locator('body').getAttribute('data-mobile-view'),'portrait');assert.equal(await mobile.locator('#layout-cover').evaluate(e=>getComputedStyle(e).display),'none');await mobile.locator('#four-view').click();await mobile.clock.runFor(3200);assert.equal(await mobile.locator('body').getAttribute('data-view'),'four-seasons');
 await mobile.setViewportSize({width:844,height:390});await mobile.clock.runFor(500);await mobile.screenshot({path:path.join(output,'panorama-mobile-landscape.png')});await mobile.locator('#four-view').click();await mobile.clock.runFor(3200);assert.equal(await mobile.locator('body').getAttribute('data-view'),'single');assert.equal(await mobile.locator('body').getAttribute('data-screen-layout'),'landscape');await mobile.locator('#four-view').click();await mobile.clock.runFor(1000);assert.equal(await mobile.locator('body').getAttribute('data-screen-layout'),'single');report.mobileMovement=true;
 await mobile.reload();await mobile.waitForFunction(()=>document.querySelector('#loading')?.classList.contains('done')||!document.querySelector('#loading'));await mobile.clock.runFor(1500);const quietX=await mobile.locator('body').getAttribute('data-player-x'),quietRight=await mobile.locator('#right').boundingBox();await mobile.locator('#hide').click();assert(await mobile.locator('.touch').evaluate(e=>e.inert));await mobile.mouse.click(quietRight.x+quietRight.width/2,quietRight.y+quietRight.height/2);await mobile.clock.runFor(200);assert.equal(await mobile.locator('body').getAttribute('data-player-x'),quietX,'hidden controls must not move the player');assert(!await mobile.locator('#ui').evaluate(e=>e.classList.contains('quiet')),'tap wakes the interface');report.quietControls=true;
 report.errors=errors;assert.deepEqual(errors,[]);report.passed=true;console.log(JSON.stringify(report,null,2));await fs.writeFile(path.join(output,'browser-report.json'),JSON.stringify(report,null,2));
} finally {await browser.close();}
