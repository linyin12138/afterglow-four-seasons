'use strict';
require('./scene-harness.cjs')(async({chromium,fs,path,assert,stage,dir,save,url,errors,b,setup})=>{

 const reference=(process.env.AUDIT_REFERENCE||path.resolve(__dirname,'../../../../work/afterglow-motion-20261227/before/dist'));
 assert(reference,'provide an unmodified dist via AUDIT_REFERENCE');
 const prior=n=>fs.readFileSync(path.join(reference,n+'.js'),'utf8').replace(/if\(typeof module!=='undefined'\)[^]+$/,'');
 const code='(()=>{'+prior('pixel-rig')+';window.PriorRig=PixelRig;})();';
 const p=await setup(1300,735,8,true,page=>page.addInitScript({content:code}));
 const priorArt=['rear','person'].map(name=>'data:image/png;base64,'+fs.readFileSync(path.join(reference,'assets',name+'-ready.png')).toString('base64'));
 const res=await p.evaluate(async ({files,trials})=>{
  const load=async src=>{const image=new Image();image.src=src;await image.decode();return image};
  const raw=(image,x,y)=>({original:{image,x,y,width:224,height:256}});
  const sheet=await load(window.PIXEL_ASSETS?.traveller||'assets/traveller-ready.png');
  const ref=raw(sheet,0,0),side=raw(sheet,224,256);
  const [back,profile]=await Promise.all(files.map(load));
  const before=new PriorRig(raw(back,0,0)),after=new PixelRig(ref);before.prepareTravel(raw(profile,672,768));after.prepareTravel(side);
  const poses=[],w=new BenchWalk();
  for(const [d,n,t]of [[1,137,1],[-1,210,2],[0,300,2],[1,128,3],[0,247,3]]){
   for(let i=0;i<n;i++){
    w.step(1/120,d,t);
    if(i%2===0&&w.movingPose)poses.push(PixelPose.walk(w));
   }
  }
  let state=2409;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  for(let t=0;t<trials;t++){
   const d=rnd()<.22?0:rnd()>.5?1:-1;
   for(let n=1+Math.floor(rnd()*38);n>0;n--){
    w.step(1/[24,30,50,60,90,120,144][(rnd()*7)|0],d,t+4);
    if(w.movingPose&&n%2===1)poses.push(PixelPose.walk(w));
   }
  }
  const travel=poses.length;
  for(let i=0;i<=36;i++){
   poses.push(PixelPose.seated(i/36,75));
   poses.push(PixelPose.seated(1,75,i/36));
   poses.push(PixelPose.crouch(i/36));
  }
  const diff={frames:0,pixels:0,alpha:0,largest:0,affected:[],timings:[]};
  for(let i=0;i<poses.length;i++){
   const a=poses[i];before.winter=after.winter=i%5*.25;
   before.raster(a);after.raster(a);
   const A=before.cloth.texels,B=after.cloth.texels;let mismatches=0;
   if(!A||!B)throw Error('missing buffer');
   for(let j=0;j<A.length;j+=4){
    if(A[j+3]!==B[j+3])diff.alpha++;
    if(A[j]===B[j]&&A[j+1]===B[j+1]&&A[j+2]===B[j+2])continue;
    mismatches++;diff.pixels++;
    diff.largest=Math.max(diff.largest,Math.abs(A[j]-B[j]),Math.abs(A[j+1]-B[j+1]),Math.abs(A[j+2]-B[j+2]));
   }
   if(mismatches)diff.affected.push([i,mismatches]);
   diff.frames++;
  }
  for(let i=0;i<4;i++){
   const time=rig=>{const start=performance.now();rig.winter=0;const count=Math.min(travel,500);for(let j=0;j<count;j+=2)rig.raster(poses[j]);return 2*(performance.now()-start)/count};
   const order=i%2?[before,after]:[after,before],timing=order.map(time);if(! (i%2))timing.reverse();diff.timings.push(timing);
  }
  diff.avg=[0,1].map(i=>diff.timings.reduce((sum,p)=>sum+p[i]/4,0));
  return diff;
 },{files:priorArt,trials:+(process.env.CLOTH_TURNS||0)});
 save('cloth',{res,errors});const {affected,timings,...summary}=res;console.log(JSON.stringify({...summary,affected:affected.length}));
 assert(res.frames>=400);assert.equal(res.alpha,0);assert.equal(res.pixels,0);
 
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
