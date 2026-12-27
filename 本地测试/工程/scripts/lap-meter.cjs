'use strict';
require('./scene-harness.cjs')(async({setup,assert,fs,path,errors})=>{
 const out=path.resolve('verification/motion'),pass=process.env.MOTION_PASS||'final',report=[];
 const cases=[[1920,1080,2,72,-1,60],[390,844,11,109,1,30],[320,568,5,72,-1,24],[844,390,8,109,1,60]];
 for(const [width,height,month,cat,side,hz] of cases){
  const delay=Number(process.env.VISIT_LAG_MS||0);
  const p=await setup(width,height,month,true,delay?p=>p.addInitScript(ms=>{
   const decode=HTMLImageElement.prototype.decode;
   HTMLImageElement.prototype.decode=async function(){
    await decode.call(this);
    if(this.naturalWidth===1792&&this.naturalHeight===3584){
     await new Promise(ok=>setTimeout(ok,ms));window.petWaited=ms;
    }
   };
  },delay):null);
  await p.evaluate(({cat})=>{if(el('#debug-auto-rest').checked)el('#debug-auto-rest').click();m.cat.x=cat;m.walk.x=m.walk.bench+cat-19;play(4,.1)},{cat});
  await p.evaluate(()=>waitForPet());
  if(delay)assert.equal(await p.evaluate(()=>window.petWaited),delay);
  const result=await p.evaluate(({hz,side,full})=>{
   // Compare the rendered sprite including the real shading and scale. Keep all
   // consecutive frames and check the GUI independently of the artwork.
   const rows=[],buf=document.createElement('canvas');buf.width=224;buf.height=256;
   const g=buf.getContext('2d',{willReadFrequently:true}),draw=PixelRig.prototype.draw;
   let last=null,prior=null,sprite,offset,dim;
   PixelRig.prototype.draw=function(...args){
    if(args[5]){sprite=args[5];offset=args[2];dim=args[3]}
    return draw.apply(this,args);
   };
   const sample=(i)=>{
    const v=m.rest.visit,b=el('#pet-cat'),cel=v?LapDuet.pose(v,m.rest.bend):-1;
    const r={i,t:i/hz,cel,side:v?.side||0,phase:v?.cycle,style:v?.style,atRest:v?.restLeft>0,lap:v?.lap,
     hint:b.hidden?'':b.textContent,x:m.walk.x,heading:m.walk.heading,offset,dim,cat:d.catAction,flip:m.cat.sample().flip};
    if(sprite){
     g.clearRect(0,0,224,256);g.drawImage(sprite,0,0,224,256);
     const a=g.getImageData(0,0,224,256).data;
     const crown=new Uint32Array(256);let top=-1,count=0;
     let n=0,y=0,l=0,h=0,lum=0,dark=0,br=0,s=0,centre=0,area=0,diff=0,absolute=0;
     for(let k=0;k<a.length;k+=4){
      if(a[k+3]>100){
       const light=(2*a[k]+3*a[k+1]+a[k+2])/6;
       if(top<0)top=k;
       if(k<top+36*224*4){crown[light|0]++;count++}
       lum+=light;dark+=+(light<84);br+=+(light>191);
       n++;centre+=(k/4)%224;
       if(a[k]>a[k+1]&&a[k+1]-a[k+2]<39&&light>107){s++;y+=light}
       if(last&&last[k+3]>100){
        const d=light-(2*last[k]+3*last[k+1]+last[k+2])/6;
        area++;diff+=d;absolute+=Math.abs(d);
       }
      }
      if(last&&prior&&Math.abs(a[k+3]-last[k+3])>128&&Math.abs(prior[k+3]-last[k+3])>128)h++;
     }
     const rank=p=>{let n=p*count;for(let j=0;j<256;j++){n-=crown[j];if(n<=0)return j}};
     const q=v=>Math.round(v*100)/100;
     Object.assign(r,{shadow:rank(.15),hair:rank(.35),rim:rank(.9),area:n,center:q(centre/n),luma:q(lum/n),high:q(br/n),dark:q(dark/n),cloth:q(y/s),change:q(diff/area),abs:q(absolute/area),blink:h});
     prior=last;last=a;
    }
    rows.push(r);
   };
   let started=-1,stop=-1;
   for(let i=0;i<hz*(full?99:14);i++){
    if(i===3)el('#pet-cat').click();
    const v=m.rest.visit;
    if(v&&started===-1)started=i;
    if(v&&stop<0&&(full?v.cycle>=6:v.age>=5.5)){stop=i;el('#pet-cat').click()}
    step(1000/hz);sample(i);
    if(stop>=0&&!m.rest.visit&&i>stop+hz*2.6)break;
   }
   return {rows,started,stop,side,states:[...new Set(rows.map(r=>r.cat))]};
  },{hz,side,full:width===1920});
  const {rows,stop,started,states}=result;
  const exchanges=rows.filter((r,i)=>i&&r.cel!==rows[i-1].cel);
  const arrivals=exchanges.filter(r=>r.cel>=0&&r.cel<16&&r.i<stop);
  const stats={width,height,hz,side,states,frames:rows.length,started,stop,entry:arrivals.map(r=>r.cel),exit:exchanges.filter(r=>r.i>stop&&r.cel<16&&r.cel>=0).map(r=>r.cel),
    pulses:rows.filter(r=>r.blink>80).length,changes:arrivals.map(r=>r.change),peak:Math.max(...arrivals.map(r=>Math.abs(r.change))),blank:rows.filter(r=>!(r.area>5200)).length};
  fs.writeFileSync(path.join(out,'lap-'+pass+'-'+width+'.json'),JSON.stringify(result));
  console.log(width,hz,states.length,rows.length,stats.peak,stats.pulses,stats.blank);
  report.push(stats);
  assert(started>=0&&stop>started);assert.equal(rows.at(-1).cel,-1);
  await p.close();
 }
 fs.writeFileSync(path.join(out,'lap-metrics-'+pass+'.json'),JSON.stringify(report,null,2));assert(!errors.length);
});
