'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const rows=[],bad=[];
 for(const [w,h,month,wide,reduced] of [[1366,768,3,0,0],[1280,720,11,0,0],[390,844,3,0,0],[320,568,11,0,0],[390,844,3,1,0],[1440,810,5,1,0],[1280,720,8,0,1]]){
  const p=await setup(w,h,month,true,page=>page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'}));
  const check=(test,ok,proof)=>{const item={w,h,month,wide,reduced,test,ok,proof};rows.push(item);if(!ok)bad.push(item)};
  const first=await p.evaluate(wide=>{
   if(wide){el('#four-view').click();step();step();play(4.5);}
   return {layout:d.screenLayout,x:m.walk.x,points:m.waterTouch?.points.length,season:el('#season-range').value};
  },wide);
  await p.waitForTimeout(920);
  const click=async(fx,fy)=>{
   const point=await p.evaluate(([fx,fy])=>{
    const r=el('#scene').getBoundingClientRect(),turned=d.screenLayout==='landscape-css';
    const x=turned?r.right-fy*r.width:r.left+fx*r.width,y=turned?r.top+fx*r.height:r.top+fy*r.height;
    return {x,y,hit:document.elementFromPoint(x,y)?.id};
   },[fx,fy]);
   if(w<880)await p.touchscreen.tap(point.x,point.y);
   else await p.mouse.click(point.x,point.y);
   return point;
  };
  const advance=sec=>p.evaluate(t=>{play(t,.035);return {x:m.walk.x,touches:m.waterTouch?.points.map(q=>[q.x,q.y,q.ice]),active:m.walk.state,season:el('#season-range').value,sound:[...document.querySelectorAll('audio')].filter(a=>!a.paused).length}},sec);
  const sky=await click(.49,.46);const skyState=await advance(.25);
  check('sky quiet',sky.hit==='scene'&&skyState.touches?.length===0,[sky,skyState]);
  const tap=await click(.28,.72),a=await advance(.39);
  check('lake contact',tap.hit==='scene'&&a.touches?.length===1&&!!a.touches[0][2]===(month===11),[tap,a]);
  if(wide){const target=await click(.88,.70),second=await advance(.34);check('panorama ice',target.hit==='scene'&&second.touches?.length===2&&second.touches[1][2],[target,second])}
  if(!reduced){
   const png=await p.evaluate(()=>el('#scene').toDataURL('image/png').split(',')[1]);
   fs.writeFileSync(path.join(dir,'touch-'+w+'-'+month+'-'+wide+'.png'),Buffer.from(png,'base64'));
  }
  const strip=[];
  for(let n=0;n<11;n++){strip.push((await click(.33+n*.027,.665)).hit);await advance(.14)}
  check('unobstructed water strip',strip.every(x=>x==='scene'),strip);
  const max=await advance(.07);check('bounded',max.touches?.length>0&&max.touches.length<=4,max);
  const retired=await advance(2.1);
  check('quiet cleanup',!retired.sound&&retired.x===first.x&&retired.touches?.length===0&&retired.season===first.season,retired);
  if(!wide){
   await p.evaluate(()=>el('#hide').click());await p.waitForTimeout(460);
   await click(.28,.7);const wake=await advance(.15);check('first tap wakes',wake.touches?.length===0&&!await p.evaluate(()=>el('#ui').classList.contains('quiet')),wake)
  }
  if(!wide){
   await p.waitForTimeout(360);
   const r=await p.locator('#seat-action').boundingBox();
   const x=r.x+r.width*.5,y=r.y+r.height*.5;
   if(w<880)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
   const sat=await advance(4.6);
   check('seat takes precedence',sat.active==='seated'&&sat.touches?.length===0,sat);
  }
  await p.close();
 }
 save('touch',{rows,bad,errors});console.log(rows.length,bad.map(v=>[v.w,v.test]));assert.deepEqual(bad,[]);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
