'use strict';
require('./scene-harness.cjs')(async({setup,fs,path,assert})=>{
 const p=await setup(1200,720,2);
 const {png,shape,pairs}=await p.evaluate(async()=>{
  const art=new Image();art.src=window.PIXEL_ASSETS?.visit||'assets/lap.webp';await art.decode();
  const sheet=document.createElement('canvas');sheet.width=8*100;sheet.height=14*102;
  const g=sheet.getContext('2d');g.fillStyle='#604654';g.fillRect(0,0,sheet.width,sheet.height);
  const c=document.createElement('canvas');c.width=224;c.height=256;
  const m=c.getContext('2d',{willReadFrequently:true});
  const frames=[],shape=[],pairs=[];
  for(let id=0;id<112;id++){
   m.clearRect(0,0,224,256);
   m.drawImage(art,id%8*224,(id>>3)*256,224,256,0,0,224,256);
   const a=m.getImageData(0,0,224,256).data;
   g.drawImage(c,14,62,196,192,id%8*100,(id>>3)*102,99,98);
   g.fillStyle='white';g.font='11px monospace';g.fillText(id,id%8*100+2,(id>>3)*102+14);
   let n=0,j=0,Y=0,d=0,tx=0,ty=0,top=256,cx=0;
   const intensity=new Uint8ClampedArray(224*256);
   for(let i=0;i<a.length;i+=4){
    const h=i/4,y=Math.floor(h/224),x=h%224,L=intensity[h]=a[i+3]<100?85:(2*a[i]+3*a[i+1]+a[i+2])/6;
    if(a[i+3]<100)continue;
    n++;top=Math.min(top,y);cx+=x;
    if(y<213){Y+=L;j++}
    if(y<top+28&&L<109){d++;tx+=x;ty+=y}
   }
   shape.push([id,n,top,+(tx/d).toFixed(2),+(ty/d).toFixed(2),+(cx/n).toFixed(2),+(Y/j).toFixed(2)]);
   frames.push(intensity);
  }
  for(let i=0;i<112;i++){
   const row=[];
   for(let j=0;j<i;j++){
    let err=0;
    for(let k=0;k<224*220;k++)err+=Math.abs(frames[i][k]-frames[j][k]);
    row.push(Math.round(err/1000))
   }
   pairs.push(row)
  }
  return{png:sheet.toDataURL(),shape,pairs};
 });
 assert(shape.every(a=>a[1]>100));
 fs.writeFileSync('verification/motion/meter-cels.png',Buffer.from(png.split(',')[1],'base64'));
 fs.writeFileSync('verification/motion/meter-cels.json',JSON.stringify({shape,pairs}));await p.close()
});
