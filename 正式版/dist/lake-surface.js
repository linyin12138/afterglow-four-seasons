'use strict';
// Surface normals travel in world coordinates. A cached colour strip is refracted
// per pixel instead of moving entire rows of the painting. The normal field is
// shared across seasons, so changing palettes never restarts or redirects a wave.
class LakeSurface {
 static width=960;
 static top=344;
 static rows=128;
 static columns=320;
 static basis=null;
 static sunX=598;
 static towerX=710;
 static smooth(t){return t<=0?0:t>=1?1:t*t*(3-2*t);}
 static prepare(){
  if(this.basis)return this.basis;
  const n=this.columns,h=this.rows,count=n*h,table=new Float32Array(count*8);
  const falloff=new Float32Array(h),sun=new Float32Array(count),iceGap=new Float32Array(count),tube=new Float32Array(count);
  for(let j=0;j<h;j++){
   const d=j/(h-1),z=58*Math.log1p(j*.028),w=14+28*d;
   falloff[j]=this.smooth(j/7)*this.smooth((h-1-j)/10)*(.46+.54*Math.sqrt(d));
   for(let i=0;i<n;i++){
    const x=(i+.5)*3,id=j*n+i,k=id*8;
    const xx=(x-this.sunX)/w;
    sun[id]=Math.exp(-xx*xx)*(.58+.42*Math.sin(1.3+1.74*d));
    tube[id]=Math.exp(-(((x-this.towerX)/23)**2))+.52*Math.exp(-(((x-111)/13)**2));
    const lead=(x-610+14*Math.sin(j*.039)+6*Math.sin(x*.041+j*.14))/157;
    iceGap[id]=this.smooth((1-lead*lead-((j-65)/63)**2)*2.4);
    const a=z*.69+x*.064+1.48*Math.sin(x*.038+z*.022)+.62*Math.sin(x*.012-z*.19);
    const b=z*1.21-x*.095+.92*Math.sin(x*.035+z*.13)+1.16*Math.cos(x*.021-z*.07);
    const c=z*1.94+x*.143+1.42*Math.cos(x*.078-z*.085)+.72*Math.sin(x*.028);
    const e=z*.36-x*.034+1.26*Math.sin(x*.019-z*.21);
    table[k]=Math.sin(a)*.39;table[k+1]=Math.cos(a)*.39;
    table[k+2]=Math.sin(b)*.26;table[k+3]=Math.cos(b)*.26;
    table[k+4]=Math.sin(c)*.17;table[k+5]=Math.cos(c)*.17;
    table[k+6]=Math.sin(e)*.18;table[k+7]=Math.cos(e)*.18;
   }
  }
  const bank=new Float32Array(320*128).fill(1);
  // The reed plumes in the foreground are rooted in the bank, not in the
  // reflected sky. The last waves taper behind them before reaching shore.
  for(let i=0;i<320;i++){
   const x=(i+.5)*3;
   let edge=469;
   for(const [center,spread,height] of [[39,39,23],[237,16,18],[526,21,9],[896,26,23],[937,19,14]]){
    edge=Math.min(edge,470-height*LakeSurface.smooth((spread-Math.abs(x-center))/13));
   }
   for(let j=90;j<128;j++)bank[j*320+i]=LakeSurface.smooth((edge-344-j)/8);
  }
  return this.basis={bank,table,falloff,sun,iceGap,tube};
 }
 static open(clock){return (1-this.smooth(clock.ice/.65))*(.91+.36*clock.wind);}
 constructor(){
  const {columns:n,rows:h}=LakeSurface;
  this.field=LakeSurface.prepare();this.strength=new Float32Array(n);
  this.gap=new Float32Array(n);this.free=new Float32Array(n*h);
  this.power=new Float64Array(n*h);this.alpha=new Uint8ClampedArray(n*h);
  this.tone=new Uint8ClampedArray(960*128*4);this.colourColumns=new Float32Array(960*7);this.priorColumns=new Float32Array(960*7);this.ranges=new Int16Array(962);this.reset();
 }
 reset(){
  this.waterImage=null;this.cacheKey=null;this.whole=false;this.layers=null;this.maskKey=null;this.energyDirty=true;this.frame=this.future=this.tween=this.futureG=this.tweenG=null;this.lastProfile=null;this.stamp=this.previewTime=this.preparing=this.previousTime=-1;this.nextRow=1;
  this.firstColumn=Infinity;this.endColumn=-1;this.f=this.fieldData=null;
 }
 profiles(world){
  const single=world.base||world,others=world.worlds,blend=others?world.amount:0;
  const core=LakeSurface.open(single.clock),ice=single.clock.ice/.65;
  const key=(others?world.viewKey:'solo')+'|'+Math.round(core*1000)+'|'+Math.round(ice*512)+'|'+Math.round(blend*500);
  if(this.lastProfile===key)return true;
  this.lastProfile=key;this.energyDirty=true;
  const zones=others?.map(w=>LakeSurface.open(w.clock)),scratch=[0,0,0,0];
  for(let i=0;i<this.strength.length;i++){
   let v=core,cold=ice;
   if(others){
    const p=SeasonPanorama.weights(((i+.5)*3-world.left)/world.width,scratch);
    v+=(p[0]*zones[0]+p[1]*zones[1]+p[2]*zones[2]+p[3]*zones[3]-core)*blend;
    cold+=(p[3]-ice)*blend;
   }
   this.strength[i]=v;this.gap[i]=.61*cold;
  }return true;
 }
 // Mix only the two active palettes outside a panorama. This cache belongs
 // to the lake, independent of footprints, flowers or particles in the sky.
 colours(world){
  const base=world.base||world,others=world.worlds,amount=others?world.amount:0;
  const weights=base.clock.weights||[0,0,1,0],whole=!!others&&amount===1;
  const layers=base.lakePixels||others?.[0]?.lakePixels;
  if(!others){
   const index=weights.findIndex(v=>v>.99999);
   if(index>=0){this.cacheKey=layers[index];this.whole=false;this.ref=layers[index];return;}
  }
  const key=whole?'panorama|'+world.viewKey:weights.map(w=>Math.round(w*200)).join(',')+'|'+(others?world.viewKey:'single')+'|'+Math.round(amount*150);
  if(this.cacheKey===key&&this.layers===layers)return;
  this.cacheKey=key;
  const incremental=whole&&this.whole&&this.layers===layers;
  this.layers=layers;this.whole=whole;
  const [a,b,c,d]=layers,t=this.tone;
  // Across a uniform two-season blend the column weights are constant.
  // Preserve the Float32 quantisation and byte rounding of the panorama.
  if(!others){
   const active=weights.map((w,i)=>w?i:-1).filter(i=>i>=0);
   if(active.length===2){
    const [i,j]=active,left=layers[i],right=layers[j],u=Math.fround(weights[i]),v=Math.fround(weights[j]);
    for(let n=0;n<t.length;n+=4){
     t[n]=left[n]*u+right[n]*v;
     t[n+1]=left[n+1]*u+right[n+1]*v;
     t[n+2]=left[n+2]*u+right[n+2]*v;
    }
    this.ref=t;return;
   }
  }
  // Camera motion changes only the three feather bands. Compare the
  // actual weights so large pans, resizes and non-integer edges also work.
  const prev=this.colourColumns,columns=this.priorColumns,ranges=this.ranges,scratch=[0,0,0,0];
  this.colourColumns=columns;this.priorColumns=prev;
  let count=0,open=false;
  if(!others)columns.fill(0);
  for(let x=0;x<960;x++){
   const loc=others?SeasonPanorama.weights((x+.5-world.left)/world.width,scratch):null,k=x*7;
   for(let i=0;i<4;i++)columns[k+i]=(1-amount)*weights[i]+(loc?loc[i]*amount*(i===1?.975:i===3?.89:.90):0);
   if(loc){
    columns[k+4]=amount*(16.7*loc[0]+5.83*loc[1]+9.7*loc[2]+14.08*loc[3]);
    columns[k+5]=amount*(18.2*loc[0]+5.83*loc[1]+6.1*loc[2]+17.82*loc[3]);
    columns[k+6]=amount*(21.5*loc[0]+4.2*loc[1]+2.8*loc[2]+23.65*loc[3]);
   }
   const changed=!incremental||prev[k]!==columns[k]||prev[k+1]!==columns[k+1]||prev[k+2]!==columns[k+2]||prev[k+3]!==columns[k+3];
   if(changed!==open){ranges[count++]=x;open=changed;}
  }
  if(open)ranges[count++]=960;
  for(let i=0;i<count;i+=2){
   const start=ranges[i],end=ranges[i+1];
   for(let y=0;y<128;y++)for(let x=start,j=(y*960+start)*4,k=start*7;x<end;x++,j+=4,k+=7){
    const wa=columns[k],wb=columns[k+1],wc=columns[k+2],wd=columns[k+3];
    t[j]=a[j]*wa+b[j]*wb+c[j]*wc+d[j]*wd+columns[k+4];
    t[j+1]=a[j+1]*wa+b[j+1]*wb+c[j+1]*wc+d[j+1]*wd+columns[k+5];
    t[j+2]=a[j+2]*wa+b[j+2]*wb+c[j+2]*wc+d[j+2]*wd+columns[k+6];
   }
  }
  this.ref=t;
 }
 // Keep the stems, flowers and edges of lily pads out of the refraction.
 protect(world){
  const base=world.base||world,summer=world.worlds?.[1],blend=summer?world.amount:0;
  const key=(base.ecology.model.waterRevision??base.ecology.model.revision)+'|'+Math.round(base.clock.summer*30)+'|'+(summer?.ecology.model.waterRevision??summer?.ecology.model.revision??-1)+'|'+Math.round(blend*30);
  if(this.maskKey===key&&this.maskBase===base.ecology.model&&this.maskSummer===summer?.ecology.model)return;
  this.maskBase=base.ecology.model;this.maskSummer=summer?.ecology.model;
  this.maskKey=key;this.energyDirty=true;this.free.set(this.field.bank);
  this.exclude(base.ecology.model.pads,base.clock.summer*(1-blend));
  if(summer)this.exclude(summer.ecology.model.pads,blend);
 }
 exclude(pads,visibility){
  if(visibility<.01)return;
  const {columns:n,top,rows:h}=LakeSurface;
  for(const p of pads){
   if(p.stage<=0)continue;
   const cx=(p.x+.5)/3-.5,cy=p.y-top,
    w=Math.max(p.flowerStage?14:0,2+p.radius*Math.sqrt(p.stage/16)),high=p.flowerStage?34:13;
   for(let j=Math.max(0,cy-high-3);j<=Math.min(h-1,cy+7);j++){
    const ey=Math.max(0,j-cy-3,cy-j-high);
    for(let i=Math.max(0,Math.floor(cx-6));i<=Math.min(n-1,Math.ceil(cx+6));i++){
     const edge=Math.max(ey,Math.abs(i-cx)*3-w),idx=j*n+i;
     this.free[idx]=Math.min(this.free[idx],1-visibility*(1-LakeSurface.smooth(edge/3)));
    }
   }
  }
 }
 fieldAt(t,begin=0,end=LakeSurface.columns,firstRow=1,lastRow=LakeSurface.rows-1){
  const {columns:n,rows:h}=LakeSurface,{table,falloff,sun,tube,iceGap}=this.field;
  const strength=this.strength,gap=this.gap,free=this.free,buffer=this.fieldData.data,src=this.ref;
  const powers=this.power,alphas=this.alpha;
  // Read each neighboring RGBA texel once. An explicit little-endian view
  // makes the channel shifts independent of host byte order and alignment.
  const rgba=new DataView(src.buffer,src.byteOffset,src.byteLength);
  // Cache opacity and force only until the light, ice or the plant mask changes.
  if(this.energyDirty){
   for(let y=1;y<h-1;y++)for(let x=0,i=y*n;x<n;x++,i++){
    const power=powers[i]=(strength[x]+gap[x]*iceGap[i])*falloff[y]*free[i];
    alphas[i]=Math.min(239,265*power)*Math.min(1,free[i]*2.2);
   }
   this.energyDirty=false;
  }
  const a=Math.cos(t*1.54),b=-Math.sin(t*1.54),c=Math.cos(t*2.12),d=Math.sin(t*2.12),
   e=Math.cos(t*2.83),f=-Math.sin(t*2.83),u=Math.cos(t*.82),v=-Math.sin(t*.82);
  for(let y=firstRow;y<lastRow;y++){
   let lastX=0,lastY=0,lastGlint=0;
   const dy=1.25+y*.0125,dx=1.43+y*.017;
   for(let ix=begin,j=y*n+begin;ix<end;ix++,j++){
    const k=j<<3;
    const power=powers[j],q=j*12|0;
    if(power<.003){buffer[q+3]=buffer[q+7]=buffer[q+11]=0;lastX=lastY=lastGlint=0;continue;}
    const t2=table[k+2],t3=table[k+3],shine=sun[j];
    const first=table[k]*a+table[k+1]*b,second=t2*c+t3*d,
     third=table[k+4]*e+table[k+5]*f,fourth=table[k+6]*u+table[k+7]*v;
    const wave=first+second+third+fourth;
    const mx=power*(first-second+third*.77-fourth*1.45)*(dx+3.55*tube[j]);
    const my=power*wave*dy;
    const face=wave*.83+(t3*c-t2*d)*.7+.26*fourth;
    const sparkle=Math.max(0,face-.31+.145*shine);
    const lum=power*(face*(6+11*shine)+sparkle*sparkle*(63+310*shine));
    const alpha=alphas[j];
    if(ix===begin){lastX=mx;lastY=my;lastGlint=lum;}
    const sx=(mx-lastX)/3,sy=(my-lastY)/3,sl=(lum-lastGlint)/3;
    // Each cell spans exactly three pixels. Unroll in order so the three
    // floating point increments and Uint8ClampedArray rounding stay intact.
    {
     const x=ix*3,at=q;
     lastX+=sx;lastY+=sy;lastGlint+=sl;
     const px=Math.max(0,Math.min(958.99,x+lastX)),py=Math.max(0,Math.min(126.99,y+lastY));
     const col=px|0,row=py|0,srcAt=(col+row*960)<<2,fx=px-col,fy=py-row;
     const left=1-fx,top=1-fy,p00=top*left,p01=top*fx,p10=fy*left,p11=fy*fx;
     const z0=rgba.getInt32(srcAt,true),z1=rgba.getInt32(srcAt+4,true),
      z2=rgba.getInt32(srcAt+3840,true),z3=rgba.getInt32(srcAt+3844,true);
     buffer[at]=p00*(z0&255)+p01*(z1&255)+p10*(z2&255)+p11*(z3&255)+lastGlint;
     buffer[at+1]=p00*(z0>>>8&255)+p01*(z1>>>8&255)+p10*(z2>>>8&255)+p11*(z3>>>8&255)+lastGlint*.92;
     buffer[at+2]=p00*(z0>>>16&255)+p01*(z1>>>16&255)+p10*(z2>>>16&255)+p11*(z3>>>16&255)+lastGlint*.72;
     buffer[at+3]=alpha;
    }
    {
     const x=ix*3+1,at=q+4;
     lastX+=sx;lastY+=sy;lastGlint+=sl;
     const px=Math.max(0,Math.min(958.99,x+lastX)),py=Math.max(0,Math.min(126.99,y+lastY));
     const col=px|0,row=py|0,srcAt=(col+row*960)<<2,fx=px-col,fy=py-row;
     const left=1-fx,top=1-fy,p00=top*left,p01=top*fx,p10=fy*left,p11=fy*fx;
     const z0=rgba.getInt32(srcAt,true),z1=rgba.getInt32(srcAt+4,true),
      z2=rgba.getInt32(srcAt+3840,true),z3=rgba.getInt32(srcAt+3844,true);
     buffer[at]=p00*(z0&255)+p01*(z1&255)+p10*(z2&255)+p11*(z3&255)+lastGlint;
     buffer[at+1]=p00*(z0>>>8&255)+p01*(z1>>>8&255)+p10*(z2>>>8&255)+p11*(z3>>>8&255)+lastGlint*.92;
     buffer[at+2]=p00*(z0>>>16&255)+p01*(z1>>>16&255)+p10*(z2>>>16&255)+p11*(z3>>>16&255)+lastGlint*.72;
     buffer[at+3]=alpha;
    }
    {
     const x=ix*3+2,at=q+8;
     lastX+=sx;lastY+=sy;lastGlint+=sl;
     const px=Math.max(0,Math.min(958.99,x+lastX)),py=Math.max(0,Math.min(126.99,y+lastY));
     const col=px|0,row=py|0,srcAt=(col+row*960)<<2,fx=px-col,fy=py-row;
     const left=1-fx,top=1-fy,p00=top*left,p01=top*fx,p10=fy*left,p11=fy*fx;
     const z0=rgba.getInt32(srcAt,true),z1=rgba.getInt32(srcAt+4,true),
      z2=rgba.getInt32(srcAt+3840,true),z3=rgba.getInt32(srcAt+3844,true);
     buffer[at]=p00*(z0&255)+p01*(z1&255)+p10*(z2&255)+p11*(z3&255)+lastGlint;
     buffer[at+1]=p00*(z0>>>8&255)+p01*(z1>>>8&255)+p10*(z2>>>8&255)+p11*(z3>>>8&255)+lastGlint*.92;
     buffer[at+2]=p00*(z0>>>16&255)+p01*(z1>>>16&255)+p10*(z2>>>16&255)+p11*(z3>>>16&255)+lastGlint*.72;
     buffer[at+3]=alpha;
    }
    lastX=mx;lastY=my;lastGlint=lum;
   }
  }
  if(lastRow===h-1)this.f.putImageData(this.fieldData,0,0,begin*3,0,(end-begin)*3,h);
 }
 draw(ctx,world,detail,ox,oy,zoom,time,viewport=Infinity){
  const {width,top,rows:h}=LakeSurface;
  this.profiles(world);this.protect(world);this.colours(world);
  if(!this.frame){
   this.frame=SceneSurface.watch(document.createElement('canvas'));
   this.frame.width=width;this.frame.height=h;
   this.f=this.frame.getContext('2d');this.fieldData=this.f.createImageData(width,h);
   this.tween=SceneSurface.watch(document.createElement('canvas'));
   this.future=SceneSurface.watch(document.createElement('canvas'));
   this.tween.width=this.future.width=width;this.tween.height=this.future.height=h;
   this.tweenG=this.tween.getContext('2d');this.futureG=this.future.getContext('2d');
  }
  // Keep a four-cell border so the first visible pixel has the same
  // upstream slope and interpolation as the unculled 960-pixel field.
  const begin=Number.isFinite(viewport)?Math.max(0,Math.floor(-ox/(zoom*3))-4):0;
  const end=Math.min(LakeSurface.columns,Math.ceil((viewport-ox)/(zoom*3))+4);
  if(begin>=end)return;
  // Keep two short-lived samples of the same continuous wave field.
  // The fastest ripple advances by only 0.094 radians in 1/30 s. Blend
  // premultiplied pixels, including the transparent rim and the frozen bays.
  // Never blend across a new palette, camera cut, mask revision or time jump.
  const stale=this.firstColumn>begin||this.endColumn<end||this.lastMask!==this.maskKey||
   this.lastArea!==this.lastProfile||this.lastColour!==this.cacheKey;
  const period=1/30,elapsed=time-this.stamp,delta=time-this.previousTime;
  this.previousTime=time;
  // A skipped frame may overrun the next cached sample. Re-anchor
  // once at the new time rather than displaying a stale intermediate.
  if(stale||elapsed<0||elapsed>=(this.previewTime>0?2:1)*period-1e-7){
   if(stale||this.stamp!==time){
    this.firstColumn=Math.max(0,begin-1);this.endColumn=Math.min(LakeSurface.columns,end+1);
    this.fieldAt(time,this.firstColumn,this.endColumn);
    this.stamp=time;this.previewTime=this.preparing=-1;this.nextRow=1;
    this.lastMask=this.maskKey;this.lastArea=this.lastProfile;this.lastColour=this.cacheKey;
   }
  }else{
   if(this.previewTime>0&&time>=this.previewTime-1e-7){
    const page=this.frame,tmp=this.f;
    this.frame=this.future;this.f=this.futureG;this.future=page;this.futureG=tmp;
    this.stamp=this.previewTime;this.previewTime=-1;
   }
   if(time>this.stamp+.000001&&this.previewTime<0){
    this.previewTime=this.stamp+period;
    const g=this.f;this.f=this.futureG;
    this.fieldAt(this.previewTime,this.firstColumn,this.endColumn,
     this.preparing===this.previewTime?this.nextRow:1);
    this.f=g;this.preparing=-1;this.nextRow=1;
   }else if(delta>0&&delta<period&&this.nextRow<h-2){
    // Each wave row uses only the original reflection and its own upstream
    // sample. Spend spare time between keyframes on the following field.
    // Never upload partial rows or carry them across a mask / camera change.
    this.preparing=(this.previewTime>0?this.previewTime:this.stamp)+period;
    const until=Math.min(h-2,this.nextRow+Math.max(1,Math.round((h-2)*delta/period)));
    this.fieldAt(this.preparing,this.firstColumn,this.endColumn,this.nextRow,until);
    this.nextRow=until;
   }
   if(time>this.stamp+.000001){
    const alpha=Math.min(1,(time-this.stamp)/period);
    const g=this.tweenG,left=this.firstColumn*3,span=this.endColumn*3-left;
    g.globalCompositeOperation='copy';g.globalAlpha=1-alpha;
    g.drawImage(this.frame,left,0,span,h,left,0,span,h);
    g.globalCompositeOperation='lighter';g.globalAlpha=alpha;
    g.drawImage(this.future,left,0,span,h,left,0,span,h);
    this.waterImage=this.tween;
    ctx.drawImage(this.tween,ox,oy+top*zoom,width*zoom,h*zoom);
    return;
   }
  }
  this.waterImage=this.frame;
  ctx.drawImage(this.frame,ox,oy+top*zoom,width*zoom,h*zoom);
 }
}
// A small response to a deliberate touch. World coordinates keep the point
// on the lake as the camera follows a walker. No timer or ambient emitter.
class LakeTouch{
 constructor(){this.points=[];this.last=-Infinity;}
 touch(x,y,t,ice,reduced=false){
  if(!(x>=1&&x<959&&y>351&&y<451)||t-this.last<.105)return false;
  this.last=t;
  if(this.points.length===4)this.points.shift();
  this.points.push({x,y,at:t,ice:ice>.31,still:reduced,depth:.70+(y-351)*.004,
   end:reduced?.62:ice>.31?1.32:1.82});
  return true;
 }
 draw(g,v){
  if(!this.points.length)return;
  const {ox,oy,s,time}=v;
  g.save();g.translate(ox,oy);g.scale(s,s);
  g.beginPath();g.rect(0,345,960,119);g.clip();
  for(let i=this.points.length-1;i>=0;i--){
   const p=this.points[i],t=(time-p.at)/p.end;
   if(t>=1){this.points.splice(i,1);continue;}
   const fade=Math.min(t*13,1)*(1-t*t);
   if(fade<=0)continue;
   g.save();g.translate(p.x,p.y);g.scale(p.depth,p.depth);
   if(p.ice){
    // Six-sided frost glints seen at a shallow angle across the surface.
    g.scale(1,.61);g.rotate(.21+Math.sin(p.x)*.24);
    const r=p.still?5:2+7*(1-(1-t)**4);
    g.beginPath();
    for(let k=0;k<6;k++){
     g.moveTo(.4,0);g.lineTo(r,0);
     for(const sign of [-1,1]){g.moveTo(r*.51,0);g.lineTo(r*.72,sign*r*.21)}
     g.rotate(Math.PI/3);
    }
    g.strokeStyle='#edf7ff';g.globalAlpha=.83*fade;g.lineWidth=.93;g.stroke();
    g.fillStyle='#fff3df';g.globalAlpha=fade;g.fillRect(-1.1,-1.1,2.2,2.2);
   }else{
    const gold=Math.abs(p.x-LakeSurface.sunX)<47;
    for(let k=0;k<(p.still?1:2);k++){
     const age=(t-k*.146)/(1-k*.146);if(age<=0)continue;
     const a=fade*(1-age)*Math.min(1,age*12)*(k?.58:1);
     const rx=p.still?7:1+(k?22:28)*(1-(1-age)**2.1),ry=rx*(.157+.079*p.depth);
     const offset=p.still?0:Math.sin(p.y/7+t*4+k)*.58;
     g.beginPath();g.ellipse(offset,.68,rx,ry,0,.12,Math.PI-.09);
     g.strokeStyle='#4e3b61';g.globalAlpha=a*.51;g.lineWidth=1.0;g.stroke();
     g.beginPath();
     for(const [l,h] of [[-.41,.52],[.72,2.31],[2.48,3.78],[4.07,5.45],[5.64,5.78]]){
      g.moveTo(offset+rx*Math.cos(l),ry*Math.sin(l));g.ellipse(offset,0,rx,ry,0,l,h);
     }
     g.strokeStyle=gold?'#fff0b7':'#ffe1cb';g.globalAlpha=a*.89;g.lineWidth=.88;g.stroke();
    }
   }
   g.restore();
  }
  g.restore();
 }
}
if(typeof module!=='undefined')module.exports=LakeSurface;else{window.LakeSurface=LakeSurface;window.LakeTouch=LakeTouch;}
