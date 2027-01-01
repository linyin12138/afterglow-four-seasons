'use strict';
class SeasonWorld {
 static ease(t){return t<=0?0:t>=1?1:t*t*(3-2*t);}
 constructor(base,bench=678,visibleWidth=960){this.plantRegion=SeasonGrowth.beside(bench,visibleWidth);this.clock=new SeasonCycle();if(this.clock.index===3){this.clock.snow=.27;this.clock.flakes=.41;}this.width=base.width;this.height=base.height;this.time=0;this.windDistance=0;this.refresh=0;this.footprints=[];this.lastFoot=610;this.canvas=this.makeCanvas(false);this.g=this.canvas.getContext('2d');this.g.imageSmoothingEnabled=false;this.snowCanvas=this.makeCanvas(true);this.snowG=this.snowCanvas.getContext('2d');this.snowImage=this.snowG.createImageData(this.width,this.height);this.palettes=[];this.detail=1;this.reduced=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;this.lastComposition='';this.lastSnow='';this.lastBench=-1;this.printVersion=0;this.uiRefresh=0;this.build(base);this.prepareDetails();this.ecology=new SeasonEcosystem(this);this.compose();this.connectUI();}
 makeCanvas(alpha,readable=false){const c=document.createElement('canvas');c.width=this.width;c.height=this.height;c.getContext('2d',readable?{alpha,willReadFrequently:true}:{alpha}).imageSmoothingEnabled=false;return window.SceneSurface?window.SceneSurface.watch(c):c;}
 // Snow colours come from the shared landscape. Mutable pixels and the
 // pressure left by a visitor must belong to just one world.
 useSnowSource(shared){
  this.snowSource=shared.snowSource||shared;
  this.snowCanvas=this.snowG=this.snowImage=null;
  this.benchCaps=this.snowSource.benchCaps.map(c=>{
   const out=document.createElement('canvas');out.width=c.width;out.height=c.height;
   return window.SceneSurface?window.SceneSurface.watch(out):out;
  });
 }
 allocateSnow(){
  this.snowCanvas=this.makeCanvas(true);this.snowG=this.snowCanvas.getContext('2d');
  this.snowImage=this.snowG.createImageData(this.width,this.height);
  if(this.snowSource)this.snowImage.data.set(this.snowSource.snowImage.data);
 }
 restoreGraphics(base,shared=null){
  const model=this.ecology.model;
  this.canvas=this.makeCanvas(false);this.g=this.canvas.getContext('2d');
  if(shared){for(const key of ['palettes','lakePixels','vegetationMask','snowIndices','thresholds','supports','decor','fx','iceSurface','fogSheet','puddles','benchThresholds'])this[key]=shared[key];this.useSnowSource(shared);}
  else{this.allocateSnow();this.palettes=[];this.build(base);this.prepareDetails();}
  this.ecology=new SeasonEcosystem(this,shared?.ecology.autumnLayers);this.ecology.model=model;this.ecology.repaint();this.lastComposition='';this.lastSnow='';this.lastBench=-1;this.compose();
 }
 random(n){let v=Math.sin(n*127.1+93.7)*43758.5453;return v-Math.floor(v);}
 // The four corners of a noise cell are immutable. Pixel shaders over
 // the treeline, snow and fog revisit the same lattice millions of times.
 static lattice=null;
 noise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v),k=ix+173*iy;
  const values=SeasonWorld.lattice??=Float64Array.from({length:80500},(_,i)=>this.random(i));
  if(k>=0&&k+174<values.length)return (values[k]*(1-a)+values[k+1]*a)*(1-b)+(values[k+173]*(1-a)+values[k+174]*a)*b;
  return (this.random(k)*(1-a)+this.random(k+1)*a)*(1-b)+(this.random(k+173)*(1-a)+this.random(k+174)*a)*b;
 }
 build(base){const raw=base.getContext('2d').getImageData(0,0,this.width,this.height),src=raw.data,W=this.width;
 const smooth=(lo,hi,v)=>{const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t);};
 // Rebuild only the near treeline. The distant ridge ends at row 309.
 // Preserve its silhouette and the shoreline, including reflected light.
 if(W===960&&this.height===540)for(let x=479;x<544;x++){
  const blend=smooth(479,498,x)*(1-smooth(518,544,x));
  const canopy=318+Math.round(4*this.noise(x/10,40)+2*this.noise(x/2,21));
  for(let y=329;y>=310;y--){
   const u=blend*(1-smooth(320,329,y));
   const at=(y*W+x)*4;
   // Continue the same row of foothills using the adjacent painted slope.
   const behind=(y*W+548+Math.round((x-479)*.62))*4;
   const detail=(y*W+x-Math.round((1-smooth(320,329,y))*6)*W)*4;
   const trees=smooth(canopy-2,canopy+2,y)*.7;
   for(let ch=0;ch<3;ch++){
    const paint=src[behind+ch]*(1-trees)+src[detail+ch]*trees;
    src[at+ch]+=(paint-src[at+ch])*u;
   }
  }
 }

 // The painting has a two-pixel highlight extending border to border.
 // Reconstruct the *edge*, not just its tint, from the actual trees and
 // their reflected colours. Never repeat the straight grey line on ice.
 if(W===960&&this.height===540&&src[4*(341*W+99)]>src[4*(340*W+99)]+18){
  const before=src.slice((335*W)*4,474*W*4);
  const read=(x,y)=>4*((y-335)*W+x);
  for(let x=0;x<W;x++){
   const edge=341.5+(this.noise(x/54,7)-.5)*3.5+(this.noise(x/8,36)-.5)*1.6+(this.random(x)-.5)*.8;
   const shine=Math.exp(-((x-598)*(x-598))/1020),water=this.noise(x/13,9),exposed=smooth(.52,.87,water);
   for(let y=338;y<=346;y++){
    const id=4*(y*W+x),mix=smooth(edge-2.7,edge+2.2,y),weight=smooth(337,341,y)*(1-smooth(342,347,y));
    const top=read(x,Math.min(339,Math.round(339-(edge-y)*.7))),wet=read(x,Math.max(344,Math.round(344+(y-edge)*.8)));
    const rim=Math.max(0,1-Math.abs(y-edge))*(.2+.8*this.random(x+910))*(exposed*.23+shine*.5);
    for(let k=0;k<3;k++){
     const shore=before[top+k]*(1-mix)+before[wet+k]*mix;
     src[id+k]+=(shore-src[id+k])*weight+rim*[54,40,28][k];
    }
   }
  }
  // Scatter the reflection of each tower about its own foot on the lake.
  // From a low viewing angle the lower half dissolves into the water colour.
  for(const [cx,radius,extent] of [[710,27,105],[111,12,42]]){
   for(let j=0;j<=extent+5;j++){
    const y=344+j,q=j/extent;
    for(let x=cx-radius;x<=cx+radius;x++){
     const inner=1-smooth(radius*.59,radius,Math.abs(x-cx)),mix=inner*smooth(0,.1,q)*(1-smooth(1,1.06,q));
     if(!mix)continue;
     const n=this.noise(x/7+6,j/1.9),m=this.noise(x/15+5,j/3.4);
     const dx=(n-.5)*(.9+q*10)+(m-.5)*2.4;
     const reflected=read(Math.round(x+dx),Math.round(y+q*(4*(1-smooth(.62,1,q)))+(n-.5)*2));
     const water=read(x+(x>cx?1:-1)*Math.round(radius*.78),y);
     const fade=(.06+.32*q+.24*m)*smooth(0,.8,q)+.07*n,at=4*(y*W+x);
     for(let k=0;k<3;k++){
      const wet=before[reflected+k]*(1-fade)+before[water+k]*fade;
      src[at+k]+=(wet-src[at+k])*mix;
     }
    }
   }
  }
 }
 this.vegetationMask=new Float32Array(W*this.height);
 const contour=new Float32Array(W),verge=new Float32Array(W);
 for(let x=0;x<W;x++){
  contour[x]=310+8*(this.noise(x/40,1)-.5)+8*(this.noise(x/12,3)-.5)+2.1*this.random(x+82);
  verge[x]=508+12*(this.noise(x/33,21)-.5)+5*(this.noise(x/4,29)-.5);
  for(let y=292;y<this.height;y++){
   if(y>=349&&y<494)continue;
   const n=y*W+x,i=n*4,l=src[i]*.25+src[i+1]*.55+src[i+2]*.2;
   if(y<350)this.vegetationMask[n]=smooth(contour[x]-8,contour[x]+18,y)*(1-smooth(331,349,y))*(1-smooth(76,149,l));
   else this.vegetationMask[n]=smooth(verge[x]-6,verge[x]+19,y);
  }
 }
 this.lakePixels=[];
 for(let season=0;season<4;season++){const c=this.makeCanvas(false),g=c.getContext('2d'),image=g.createImageData(W,this.height),dst=image.data;
  for(let y=0;y<this.height;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,r=src[i],gr=src[i+1],b=src[i+2],l=r*.25+gr*.55+b*.2;let rr=r,gg=gr,bb=b;
   if(season===0){rr=r*.78+8;gg=gr*.85+13;bb=b*.98+18;}
   else if(season===1){rr=r*1.12+9;gg=gr*1.17+15;bb=b*1.02+8;}
   else if(season===2){
    const overcast=.095+.078*(1-smooth(125,328,y)),light=smooth(134,224,l);
    rr=(r*.925+8)*(1-overcast)+overcast*92+light*12;
    gg=(gr*.824+4)*(1-overcast)+overcast*74+light*11;
    bb=b*.704+11+overcast*39;
   }
   else if(season===3){rr=r*.56+gr*.17+17;gg=gr*.65+b*.15+25;bb=b*.68+r*.22+32;}
   const vegetation=this.vegetationMask[y*W+x];
   if(vegetation>0){const strength=vegetation*.64;if(season===0){
    // The cool haze behind the forest and sun-warmed tips in the meadow
    // have different depth, contrast and chroma.
    const meadow=y>494,k=vegetation*(meadow?.62:.56);
    rr+=((meadow?31+l*.77:40+l*.68)-rr)*k;
    gg+=((meadow?48+l*.95:59+l*.74)-gg)*k;
    bb+=((meadow?35+l*.62:61+l*.72)-bb)*k;
   }else if(season===1){rr=rr*(1-strength)+(14+l*.60)*strength;gg=gg*(1-strength)+(34+l*1.02)*strength;bb=bb*(1-strength)+(14+l*.52)*strength;}else if(season===2){const near=y>494;
    const length=near?33:25,hue=this.noise(x/length,y/7+74);
    const blade=this.noise(x/(near?8:4),y/6+88);
    const body=(.68+.24*blade)*vegetation;
    const patch=(hue-.5)*29+(blade-.5)*16;
    rr+=((near?37:42)+l*(near?.932:.856)+patch-rr)*body;
    gg+=((near?15:21)+l*.663+patch*.72-gg)*body;
    bb+=((near?24:35)+l*.32+patch*.18-bb)*body;
   }else if(season===3){const near=y>494,k=vegetation*(near?.58:.42);
    rr+=((near?29+l*.69:47+l*.62)-rr)*k;
    gg+=((near?32+l*.70:57+l*.61)-gg)*k;
    bb+=((near?51+l*.84:77+l*.72)-bb)*k;}}
   if(y>=473&&y<521&&season===0){const wet=smooth(473,484,y)*(1-smooth(501,521,y));rr*=1-.12*wet;gg*=1-.08*wet;bb*=1-.03*wet;}if(y>=335&&y<479&&season===3){const cold=smooth(335,353,y)*(1-smooth(463,479,y));rr+=(10-rr*.12)*cold;gg+=(9-gg*.06)*cold;bb+=(9+bb*.04)*cold;}
   dst[i]=rr;dst[i+1]=gg;dst[i+2]=bb;dst[i+3]=255;
  }g.putImageData(image,0,0);this.palettes.push(c);this.lakePixels.push(dst.slice(344*W*4,472*W*4));
 }
 // Only two strips can collect snow, 296..346 and 470..539.
 const capacity=W*(51+Math.max(0,this.height-470)),pixels=this.snowImage.data;
 const indices=new Uint32Array(capacity),thresholds=new Float32Array(capacity),supports=new Float32Array(capacity);
 let n=0;
 for(let y=292;y<this.height;y++)for(let x=0;x<W;x++){if(y<296||y>=347&&y<470)continue;const at=y*W+x,i=at*4,l=src[i]*.25+src[i+1]*.55+src[i+2]*.2,j=((y-1)*W+x)*4,above=src[j]*.25+src[j+1]*.55+src[j+2]*.2;let support=0;
  if(y>=470){
   const edge=(this.noise(x/24,5)-.5)*8,blend=smooth(verge[x]-10,verge[x]+22,y);
   const path=.56+this.noise(x/16,y/4)*.25,blade=smooth(44,97,l);
   const grass=.1+.24*blade+.14*smooth(6,34,above-l)+.13*this.noise(x/9,y/11);
   support=(path*(1-blend)+grass*blend)*smooth(469+edge,483+edge*.3,y);
  }else if(y>=296&&y<347){
   const ridge=smooth(contour[x]-13,contour[x]+7,y)*(1-smooth(112,154,l));
   const branch=smooth(1,29,above-l),mass=this.noise(x/15+20,y/4);
   const treetop=.026+.16*branch+.068*smooth(68,117,l)+.045*mass;
   support=(ridge*treetop+.041*branch*smooth(296,310,y))*(1-smooth(334,345,y));
  }
  if(!support)continue;
  const terrainNoise=this.noise(x/28,y/6)*.44+this.noise(x/7+91,y/2.2+71)*.29+this.noise(x/3+13,y/1.35+56)*.14+this.random(at)*.13,sunExposure=Math.max(0,1-Math.abs(x-596)/260),threshold=.09+terrainNoise*.75+sunExposure*.064;
  const shade=this.noise(x/9+4,y/3+7)*8+l*.22;indices[n]=i;thresholds[n]=threshold;supports[n++]=support;
  pixels[i]=165+shade;pixels[i+1]=177+shade;pixels[i+2]=198+shade;
 }
 this.snowIndices=indices.subarray(0,n);this.thresholds=thresholds.subarray(0,n);this.supports=supports.subarray(0,n);
 }
 prepareDetails(){
  this.decor=[null,null,this.makeCanvas(true)];
  let g;
  g=this.decor[2].getContext('2d');for(let i=0;i<43;i++){const x=Math.round(this.random(i+23)*960),y=Math.round(484+this.random(i+35)*23);g.fillStyle=i%4===0?'#dc9c55':i%2?'#b56e47':'#a05949';g.fillRect(x,y,2+i%2,1);if(i%3===0){g.fillStyle='#ebb463';g.fillRect(x+1,y-1,1,1);}}
  const pool=(n,seed)=>Array.from({length:n},(_,i)=>({x:this.random(i+seed)*960,y:this.random(i+seed+100)*540,pick:this.random(i+seed+200),depth:.4+this.random(i+seed+300)*.6,phase:this.random(i+seed+400)*6.28}));
  this.fx={rain:pool(192,180),rings:pool(20,42),leaves:pool(43,420),flies:pool(7,992),snow:pool(132,110),petals:pool(7,1200)};
  // A thin layer over the far trees and two drifting veils just above
  // the lake. Never reaches the path. Built once, shared by panorama forks.
  const fog=this.fogSheet=this.makeCanvas(true);fog.width=1152;fog.height=110;
  const f=fog.getContext('2d'),veil=f.createImageData(1152,110);
  for(let j=0;j<110;j++)for(let x=0;x<1152;x++){
   const n=this.noise(x/77+17,j/19+53),r=this.noise(x/27,j/7+31);
   const ridge=34+4*Math.sin(x*.026)+7*Math.cos(x*.009)+17*(n-.5);
   const band=Math.exp(-(((j-ridge)/21)**2)),water=Math.exp(-(((j-64+6*r)/12.6)**2));
   const feather=Math.min(1,j/14,(109-j)/16);
   const k=(j*1152+x)*4;
   veil.data[k]=211+12*n;veil.data[k+1]=205+17*n;veil.data[k+2]=222+14*r;
   veil.data[k+3]=(band*(.21+.42*n)+water*(.15+.36*r))*feather*(.71+.29*r)*211;
  }
  f.putImageData(veil,0,0);
  // One cached, translucent frost grain shared by all seasons. Edges break
  // around the original reflection so there is no row of floating white bars.
  this.iceSurface=this.makeCanvas(true);this.iceSurface.height=130;
  const smoothIceLead=(x,y,u)=>{
   const sx=(x-605+19*Math.sin(y*.039)+10*(u-.5))/155;
   const sy=(y-65)/63;const z=Math.min(1,Math.max(0,(1-sx*sx-sy*sy)*2.4));
   return z*z*(3-2*z);
  };
  const iceG=this.iceSurface.getContext('2d'),ice=iceG.createImageData(960,130);
  for(let y=0;y<130;y++)for(let x=0;x<960;x++){
   const k=4*(y*960+x),edge=Math.max(0,Math.min(1,y/6,(130-y)/8));
   const u=this.noise(x/64,y/14+13),v=this.noise(x/12,y/2.6+9);
   const fleck=this.random(y*960+x),facet=Math.max(0,v*.78+fleck*.22-.67);
   ice.data[k]=173+24*facet;ice.data[k+1]=197+23*facet;ice.data[k+2]=219+20*facet;
   // Reflected sunlight reaches a meandering lead between the frozen banks.
   const lead=smoothIceLead(x,y,u);
   ice.data[k+3]=edge*(64+38*u+8*v+Math.pow(facet*3,2)*53)*(1-.76*lead);
  }
  iceG.putImageData(ice,0,0);
  this.puddles=Array.from({length:38},(_,i)=>{const x=this.random(i+612)*960,y=482+this.random(i+832)*27;return {x:Math.round(x),y:Math.round(y),w:Math.round(4+this.random(i+932)*18),n:this.noise(x/24,y/7)};});
  this.benchThresholds=Array.from({length:93},(_,i)=>{const x=i-46;return .07+this.noise((x+60)/10,0)*.72+Math.max(0,1-Math.abs(x+18)/50)*.11;});
  this.benchCaps=Array.from({length:1},()=>document.createElement('canvas'));for(const cap of this.benchCaps){cap.width=108;cap.height=44;}
 }
 step(dt,player){this.time+=dt;
  if(this.ecology.verge){this.ecology.verge.time=this.time;this.ecology.verge.still=!!this.reduced;}
  if(this.journey?.state==='playing'){this.journey.sync();this.trackThumb();}
  this.clock.step(dt);this.windDistance+=this.clock.wind*dt;this.ecology.step(dt,this.clock);for(const p of this.footprints)p.life=Math.max(0,p.life-dt/42);while(this.footprints.length&&this.footprints[0].life<=0)this.footprints.shift();if(this.clock.snow>.05&&player.state==='walking'&&Math.abs(player.x-this.lastFoot)>7){this.footprints.push({x:player.x,y:500+(this.footprints.length%2?1:-1),life:1});if(this.footprints.length>80)this.footprints.shift();this.lastFoot=player.x;this.printVersion++;}
  this.refresh+=dt;this.uiRefresh+=dt;if(this.refresh>.11+(1-this.detail)*.1){this.compose();this.refresh=0;}if(this.uiRefresh>.25){this.updateUI();this.uiRefresh=0;}}
 compose(){const c=this.clock,phase=SeasonCycle.wrap(c.phase),key=[this.tint||'',this.ecology.signature,phase.toFixed(3),c.intro?.age.toFixed(2),Math.round(c.snow*250),Math.round(c.ice*200),Math.round(c.bloom*50),Math.round(c.summer*50),Math.round(c.leaves*50),this.printVersion,this.footprints.length?Math.floor(this.time*2):0].join('|');if(this.lastComposition===key)return false;this.lastComposition=key;
  const index=Math.floor(phase),t=phase-index,u=t*t*(3-2*t),g=this.g;g.globalAlpha=1;
  if(c.intro){
   let sum=0;
   for(const [i,w] of c.weights.entries()){
    if(w<=0)continue;
    sum+=w;g.globalAlpha=w/sum;g.drawImage(this.palettes[i],0,0);
   }
   g.globalAlpha=1;
  }else{
   g.drawImage(this.palettes[index],0,0);
   if(u>0){g.globalAlpha=u;g.drawImage(this.palettes[(index+1)%4],0,0);g.globalAlpha=1;}
  }
  if(this.tint){g.fillStyle=this.tint;g.fillRect(0,0,this.width,this.height);}
  const ice=c.ice;if(ice>.005){g.globalAlpha=ice;g.drawImage(this.iceSurface,0,344);g.globalAlpha=1;}
  this.ecology.draw(g,c);const alpha=[0,0,c.leaves*(1-c.snow*.85)*(.25+.75*this.ecology.model.autumn)];for(let i=0;i<3;i++)if(alpha[i]>.005){g.globalAlpha=alpha[i];g.drawImage(this.decor[i],0,0);}g.globalAlpha=1;
  this.paintSnow();if(c.snow>.001)g.drawImage(this.snowCanvas,0,0);
  if(c.melting){g.fillStyle='rgba(161,167,190,'+(Math.min(.55,c.snow*1.5)*.45)+')';for(const p of this.puddles)if(p.n>c.snow)g.fillRect(p.x,p.y,p.w,1);}return true;
 }
 paintSnow(){const pack=this.clock.snow;
  if(!this.snowImage){
   if(pack<.001)return false;
   this.allocateSnow();
  }
  const key=Math.round(pack*250)+':'+this.printVersion+':'+(this.footprints.length?Math.floor(this.time*2):0);if(this.lastSnow===key)return false;this.lastSnow=key;
  if(pack<.001){this.snowG.clearRect(0,292,this.width,this.height-292);return false;}
  const data=this.snowImage.data;for(let k=0;k<this.snowIndices.length;k++){const q=Math.max(0,Math.min(1,(pack-this.thresholds[k])/.48+.5));
   const edge=.31*pack+.69*q*q*(3-2*q)*Math.min(1,pack*5);
   data[this.snowIndices[k]+3]=Math.round(edge*this.supports[k]*255);}
  this.snowG.putImageData(this.snowImage,0,0,0,292,this.width,this.height-292);
  if(this.footprints.length){this.snowG.save();this.snowG.globalCompositeOperation='destination-out';for(const p of this.footprints){this.snowG.fillStyle='rgba(0,0,0,'+(p.life*.88)+')';this.snowG.fillRect(Math.round(p.x)-2,p.y,5,2);}this.snowG.restore();}return true;
 }
 // A rail lies between the viewer and the sitting surface. It never
 // loses its cap. Only loose powder at a contact is compressed and wind
 // fills an older impression gradually, even after a seat change.
 trackSeat(dt,sit,guest){
  if(!this.pressed)this.pressed=[0,0,0];
  const a=this.pressed;
  for(let i=0;i<3;i++){
   const want=i===0?sit:guest===(i===1?0:20)?1:0;
   const pressure=want>a[i]?Math.min(want,a[i]+dt*2.14):Math.max(want,a[i]-dt/25);
   a[i]=this.clock.snow>.012?pressure:0;
  }
  this.pressKey=Math.round(a[0]*256)+257*Math.round(a[1]*256)+66049*Math.round(a[2]*256);
 }
 benchSnow(g,ax,ground,s,sitting,partner=false){
  const pack=this.clock.snow;if(pack<.02)return;
  const hue=Math.round(pack*250);
  const left=Math.max(sitting,this.pressed?.[0]||0);
  const center=this.pressed?.[1]??(partner===0?1:0),right=this.pressed?.[2]??(partner&&partner!==0?1:0);
  const key=hue+':'+Math.round(left*256)+':'+Math.round(center*256)+':'+Math.round(right*256);
  const cap=this.benchCaps[0];
  if(key!==this.lastBench){
   this.lastBench=key;
   const q=cap.getContext('2d',{willReadFrequently:true});
   q.clearRect(0,0,108,44);
   const curve=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
   const press=(x,t)=>{
    if(t<=.53||Math.abs(x)>13)return 0;
    const contact=curve((t-.53-.11*Math.abs(x)/13)/.36);
    return contact*curve((13-Math.abs(x))/6);
   };
   for(let j=0;j<93;j++){
    const x=j-46,drift=this.benchThresholds[j],opacity=curve((pack-drift)/.125);
    if(!opacity)continue;
    q.fillStyle='#e2e8f4';q.globalAlpha=opacity;q.fillRect(x+54,5,1,1);
    q.globalAlpha=opacity*curve((pack-.37-drift*.31)/.33);q.fillRect(x+54,4,1,1);
    const pressure=Math.max(press(x+20,left),press(x,center),press(x-20,right));
    q.globalAlpha=opacity*(.83-pressure*(.39+.22*drift));
    q.fillRect(x+54,17,1,1);
   }
   q.fillStyle='#e5ecf6';q.globalAlpha=pack;
   for(const x of [-49,43]){q.fillRect(x+54,6,6,1);q.globalAlpha=curve((pack-.66)/.34);q.fillRect(x+54,5,6,1);q.globalAlpha=pack;}
   q.globalAlpha=1;
  }
  g.drawImage(cap,ax-54*s,ground-40*s,108*s,44*s);
 }
 drawKoi(g,v,mix=1,mask=null){
  const e=this.ecology,c=this.clock,a=c.summer*(1-c.ice)*mix;
  if(a<.004||e.model.ages[1]<4||this.reduced)return;
  const {ox,oy,s,W}=v,x=ox+e.model.patch.x*s;
  if(x+84*s<0||x-84*s>W)return;
  const tile=e.pond||(e.pond=new KoiWater(e.model));
  tile.render(e,mask,v.lake,v.time);
  g.save();g.globalAlpha=a;
  g.drawImage(tile.canvas,ox+tile.left*s,oy+tile.top*s,168*s,72*s);g.restore();
 }
 flowerTops(g,v,mix=1,weight=null){
  const a=this.clock.bloom*(1-this.clock.snow)*mix;
  if(a<.004||!this.ecology?.verge)return;
  const {ox,oy,s}=v;
  g.save();g.translate(ox,oy);g.scale(s,s);
  this.ecology.verge.drawTips(g,a,-ox/s,(v.W-ox)/s,weight);
  g.restore();
 }
 weather(g,v){const c=this.clock,{ox,oy,s}=v,t=this.time,detail=this.reduced?.55:this.detail,
   drift=this.windDistance,res=v.resolution||1,snap=x=>Math.round(x*res)/res;
  const show=v.show;
  g.save();g.translate(ox,oy);g.scale(s,s);
  if(c.summer>.01&&this.ecology&&typeof WaterLotus!=='undefined')
   WaterLotus.reflection(g,this.ecology.model,this.reduced?0:t,c.summer*(1-c.ice));
  if(c.weights[0]>.01){
   const grad=g.createLinearGradient(0,298,0,366);
   grad.addColorStop(0,'rgba(199,202,217,0)');grad.addColorStop(.55,'rgba(199,202,217,'+c.weights[0]*.125+')');
   grad.addColorStop(1,'rgba(199,202,217,0)');g.fillStyle=grad;g.fillRect(0,298,960,68);
  }
  if(c.fog>.001&&this.fogSheet){
   g.globalAlpha=.76*c.fog;g.drawImage(this.fogSheet,snap(-94+73*Math.sin(t*.021)),290);
   g.globalAlpha=.44*c.fog;g.drawImage(this.fogSheet,snap(-94+88*Math.cos(t*.027+.4)),313,1152,83);
   g.globalAlpha=1;
  }
  // Keep the particles in world space until Canvas covers the final device
  // pixels. Snapping them first makes even a light breeze look like a stutter.
  const bloom=c.bloom*(1-c.snow);
  if(bloom>.05){
   g.globalAlpha=bloom*.75;
   for(let i=0;i<Math.ceil(this.fx.petals.length*detail);i++){
    const p=this.fx.petals[i],turn=t*.88+p.phase;
    const x=(p.x+t*3+drift*5+Math.sin(t*.5+p.phase)*5)%960,y=391+((p.y*.24+t*3.3)%143);
    if(show)g.globalAlpha=bloom*.75*show.detailExposure(x);
    g.fillStyle=i%2?'#e4b0c2':'#efcbd0';
    g.beginPath();g.ellipse(x,y,i%3?1.16:1.43,.44+.27*Math.abs(Math.sin(turn)),.74*Math.cos(turn),0,Math.PI*2);g.fill();
   }
   g.globalAlpha=1;
  }
  if(c.rain>.015){
   if(show)g.globalAlpha=show.detailExposure(480);
   const fall=c.weights[2];
   g.lineWidth=.68+.17*fall;
   g.strokeStyle='rgba(216,223,240,'+(c.rain*(.46+.47*fall))+')';
   g.beginPath();
   for(let i=0;i<Math.min(this.fx.rain.length,Math.ceil((76+115*fall)*detail));i++){
    const p=this.fx.rain[i];if(p.pick>c.rain)continue;
    const x=(p.x+t*(6+5*p.depth)+drift*13)%960,y=(p.y+t*(100+p.depth*45))%540;
    g.moveTo(x,y);g.lineTo(x+.45+c.wind*1.66,y+1.4+p.depth*(2.36+fall*4.6));
   }
   g.stroke();
   g.globalAlpha=1;
   const water=(1-Math.min(1,c.ice/.65))**2;
   if(water>.001&&!this.reduced){
    g.lineWidth=.68;g.strokeStyle='#f2e2d7';
    for(let i=0;i<Math.ceil(this.fx.rings.length*detail);i++){
     const p=this.fx.rings[i],cycle=t*(.52+.21*p.depth)+p.pick,n=Math.floor(cycle),age=cycle-n;
     const x=(p.x+n*157.81)%960,y=352+(p.y*.19+n*41.17)%108;
     const size=(.4+.6*(y-344)/128)*(.35+6.3*(1-(1-age)**2));
     g.globalAlpha=Math.min(1,age*9)*(1-age)**1.35*c.rain*water*.59;
     if(show)g.globalAlpha*=show.detailExposure(x);
     g.beginPath();g.ellipse(x,y,size,size*.28,0,0,Math.PI*2);g.stroke();
    }
    g.globalAlpha=1;
   }
  }
  if(c.leaves>.02){
   const progress=this.ecology.model.autumn,weight=c.leaves*(1-c.snow*.91);
   const colours=['#d58854','#ca764f','#e5a343','#efb463','#c46845','#c28058','#c59350'];
   for(let i=0;i<Math.ceil(this.fx.leaves.length*detail);i++){
    const p=this.fx.leaves[i],d=p.depth;
    const visible=SeasonWorld.ease((.55+progress*.62-p.pick)/.19);
    if(!visible)continue;
    const h=p.y+t*(6.1+10.28*d),age=h%512,cycle=Math.floor(h/512);
    const yaw=Math.cos(t*(1.55+d)+p.phase),wobble=Math.sin(t*(.89+d*.31)+p.phase);
    const x=(p.x+990+t*(2.7+3.1*d)+drift*8+cycle*263+11*wobble+2*yaw)%980-10;
    const y=age-3+Math.sin(t*1.7+p.phase)*3.1+wobble*1.1;
    const v=visible*weight*Math.max(0,Math.min(1,(506-y)/12,(y+3)/22));
    if(v<.01)continue;
    const len=(1.25+1.86*d)*(.51+.49*Math.abs(yaw)),w=.62+1.09*d;
    const angle=.74*wobble+.31*yaw,cx=Math.cos(angle),sy=Math.sin(angle);
    const dx=cx*len,dy=sy*len,bx=-sy*w,by=cx*w;
    g.globalAlpha=v*(.46+.54*d);g.fillStyle=colours[(i+cycle)%7];
    if(show)g.globalAlpha*=show.detailExposure(x);
    g.beginPath();g.moveTo(x-dx,y-dy);g.quadraticCurveTo(x+bx*1.56,y+by*1.56,x+dx,y+dy);
    g.quadraticCurveTo(x-bx*1.28,y-by*1.28,x-dx,y-dy);g.fill();
    if(d>.54){
     g.globalAlpha*=.72;g.strokeStyle='#854237';g.lineWidth=.46;
     g.beginPath();g.moveTo(x-dx*1.24,y-dy*1.24);g.lineTo(x+dx*.62,y+dy*.62);g.stroke();
    }
   }
   g.globalAlpha=1;
  }
  if(c.summer>.03){
   for(let i=0;i<Math.ceil(this.fx.flies.length*detail);i++){
    const p=this.fx.flies[i],x=p.x+Math.sin(t*.27+p.phase)*4,y=452+p.y*.065+Math.sin(t*.42+p.phase)*3;
    const a=c.summer*(.1+.5*Math.max(0,Math.sin(t*.85+p.phase)));
    g.globalAlpha=a;g.fillStyle='#e0ea97';g.beginPath();g.arc(x,y,.65,0,Math.PI*2);g.fill();
    if(a>.29){g.globalAlpha=(a-.29)*.24;g.beginPath();g.arc(x,y,1.85,0,Math.PI*2);g.fill();}
   }
   g.globalAlpha=1;
  }
  if(c.flakes>.015){
   g.fillStyle='#f4f2ff';
   const gust=Math.sin(t*.23)*7+Math.sin(t*.49+2)*2;
   for(let i=0;i<Math.ceil(this.fx.snow.length*detail);i++){
    const p=this.fx.snow[i],d=p.depth,a=Math.max(0,Math.min(1,(c.flakes-p.pick)*8));
    if(!a)continue;
    const x=(p.x+985+(t*.63+drift*4.1+gust*.66)*d+Math.sin(t*(.31+d*.28)+p.phase)*(2.1+d*3.5))%982-11;
    const y=(p.y+t*(2.71+6.6*d*d)+Math.sin(t*.43+p.phase)*1.05)%532-16;
    const size=d>.91?1.48:d>.66?1:.68;
    g.globalAlpha=a*(.17+.55*d*d)*Math.min(1,Math.max(0,(514-y)/16))*(.88+.12*Math.cos(p.phase+t*1.9));
    if(show)g.globalAlpha*=show.detailExposure(x);
    g.beginPath();g.ellipse(x,y,size*.59,size*(.65+.21*d),.28*Math.cos(p.phase+t*.54),0,Math.PI*2);g.fill();
   }
   g.globalAlpha=1;
  }
  g.restore();if(c.weights[3]>.01){g.save();g.fillStyle='rgba(90,119,166,'+(c.weights[3]*.035)+')';g.fillRect(0,0,v.W,v.H);g.restore();}
 }

 fork(index,options={}){
 const world=Object.assign(Object.create(SeasonWorld.prototype),this);world.journey=null;world.clock=new SeasonCycle(index);if(index===3){world.clock.snow=.42;world.clock.flakes=.53;}
 world.canvas=world.makeCanvas(false);world.g=world.canvas.getContext('2d');world.useSnowSource(this);
 world.pressed=index===3&&this.pressed?this.pressed.slice():[0,0,0];
 world.pressKey=index===3?this.pressKey||0:0;
 world.plantRegion=index===1?(options.plantRegion||{minX:322,maxX:399}):undefined;world.ecology=new SeasonEcosystem(world,this.ecology.autumnLayers);world.footprints=[];world.time=0;world.windDistance=0;world.refresh=0;world.uiRefresh=0;world.printVersion=0;world.lastComposition='';world.lastSnow='';world.lastBench=-1;world.updateUI=()=>{};if(!options.deferCompose)world.compose();return world;
 }
 connectUI(){this.range=document.querySelector('#season-range');this.range.value=this.clock.targetIndex*100;this.label=document.querySelector('#season-weather');this.autoButton=document.querySelector('#season-auto');this.buttons=[...document.querySelectorAll('[data-season]')];const panel=document.querySelector('#season-panel');panel.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation()});
 const choose=(value,commit=true)=>{
  this.journey?.cancel();
  this.range.value=value;this.clock.select(value/100);this.updateUI();if(commit)this.onChoice?.();
 };
 this.range.addEventListener('input',()=>choose(Number(this.range.value),false));
 this.range.addEventListener('change',()=>this.onChoice?.());
 this.range.addEventListener('keydown',e=>{
  const n=({ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1})[e.key];
  if(!n)return;
  e.preventDefault();choose(Math.max(0,Math.min(300,Number(this.range.value)+n)));
 });
 // Hand keyboard movement back after a pointer selection. Keyboard users
 // keep their place on the buttons and the range still owns its arrow keys.
 const sceneFocus=()=>document.getElementById('scene')?.focus({preventScroll:true});
 const returnToScene=e=>{if(e.detail>0)sceneFocus();};
 let dragging=null;
 this.range.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)dragging=e.pointerId;});
 const release=e=>{
  if(e.pointerId!==dragging)return;
  dragging=null;
  this.onChoice?.();
  if(document.activeElement===this.range)sceneFocus();
 };
 // A slider drag can end outside the track. Never steal keyboard-only focus.
 if(typeof window.addEventListener==='function'){
  window.addEventListener('pointerup',release,true);
  window.addEventListener('pointercancel',release,true);
  window.addEventListener('blur',()=>{if(dragging!==null){dragging=null;this.onChoice?.();}});
 }
 this.range.addEventListener('click',returnToScene);
 this.buttons.forEach((b,i)=>b.addEventListener('click',e=>{choose(i*100);returnToScene(e);}));
 this.autoButton.addEventListener('click',e=>{this.journey?.toggle();returnToScene(e);});this.updateUI();}
 attachJourney(silence,onError){
  this.journey=new SeasonJourney(this.clock,{
   src:window.PIXEL_ASSETS?.seasonMusic||this.autoButton.dataset.src,
   silence,onError,
   makeAudio:()=>{
    const a=document.createElement('audio');a.id='season-music';a.setAttribute('playsinline','');
    // The portrait stops scene rendering but leaves the music running.
    // Keep the song described by the card in step with the audible season.
    const refreshCard=()=>{
     if(this.journey.state!=='playing'||!document.getElementById('portrait')?.open)return;
     this.journey.sync();this.trackThumb();this.updateUI();this.onChoice?.();
    };
    a.addEventListener('timeupdate',refreshCard);
    a.addEventListener('seeked',refreshCard);
    a.preload='none';document.body.appendChild(a);return a;
   },
   onState:()=>{
    const state=this.journey.state;
    if(state==='playing'||state==='finished'||state==='paused')this.trackThumb(true);
    this.updateUI();
   }
  });
  this.updateUI();
 }
 trackThumb(force=false){
  const value=Math.round(this.clock.phase*1000)/10;
  if(force||value!==this.lastThumb){this.range.value=value;this.lastThumb=value;}
 }
 updateUI(){const c=this.clock,names=['春','夏','秋','冬'],index=c.index,goal=c.targetIndex,pending=Math.abs(c.target-c.phase)>.025;let text=['春 · 野花慢慢生长','夏 · 一隅荷花慢慢开','秋 · 暖黄细雨与落叶','冬 · 飘雪与薄雾'][index];if(pending)text='正缓缓入'+names[goal]+(goal===3?' · 初雪渐落':goal===0?' · 暖意渐生':'');else if(c.melting)text=names[index]+' · 积雪慢慢消融';
 else if(c.ice>c.weights[3]*.65+.015)text=names[index]+' · 湖冰渐融';
 else if(Math.abs(c.target-Math.round(c.target))>.025){const from=Math.floor(SeasonCycle.wrap(c.target));text=names[from]+names[(from+1)%4]+'之交';}
 else if(index===3&&c.snow<.88)text='冬 · 雪渐渐积起来';
 const state=this.journey?.state||'idle',active=this.journey?.active||false;
 const key=[text,index,goal,state,c.snow.toFixed(2),c.melting].join('|');
 if(this.lastUI===key)return;
 this.lastUI=key;
 if(this.label.textContent!==text)this.label.textContent=text;
 this.range.setAttribute('aria-valuetext',pending?names[goal]+'季，场景正在缓慢过渡':names[index]+'季');
 this.buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===goal)));
 const caption=({loading:'取消加载四季音乐',playing:'暂停四季音乐',paused:'继续四季音乐',finished:'重播四季音乐，从春到冬',error:'重新播放四季音乐'})[state]||'播放四季音乐，从春到冬';
 this.autoButton.setAttribute('aria-pressed',String(active));
 this.autoButton.setAttribute('aria-busy',String(state==='loading'));
 this.autoButton.setAttribute('aria-label',caption);this.autoButton.title=caption;
 this.autoButton.dataset.playback=state;
 document.querySelector('#season-auto-path').setAttribute('d',active?'M9 5v14M16 5v14':'m9 5 9 7-9 7Z');
 document.body.dataset.season=names[index];document.body.dataset.snow=c.snow.toFixed(3);document.body.dataset.melting=String(c.melting);document.body.dataset.weather=['drizzle','clear','wind','snow'][index];}

}
window.SeasonWorld=SeasonWorld;

