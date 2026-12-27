'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const p=await b.newPage();
  const src=fs.readFileSync('dist/assets/visit-ready.png').toString('base64');
  const pages=await p.evaluate(async src=>{
   const a=new Image();a.src='data:image/png;base64,'+src;await a.decode();
   function page(ids,zoom,cols,top,w,bottom){
    const g=document.createElement('canvas').getContext('2d');g.canvas.width=cols*w*zoom;g.canvas.height=Math.ceil(ids.length/cols)*(bottom-top)*zoom;
    g.scale(zoom,zoom);g.imageSmoothingEnabled=false;
    ids.forEach((i,j)=>{
     const x=(j%cols)*w,y=Math.floor(j/cols)*(bottom-top);
     g.fillStyle=j%2?'#674958':'#785a66';g.fillRect(x,y,w,bottom-top);
     g.fillStyle='#bc938d';g.fillRect(x,y+244-top,w,1);
     g.drawImage(a,i%8*224+112-w/2,Math.floor(i/8)*256+top,w,bottom-top,x,y,w,bottom-top);
     g.fillStyle='white';g.font='10px sans-serif';g.fillText(i,x+4,y+12);
    });
    return g.canvas.toDataURL().split(',')[1];
   }
   const range=(from,n)=>Array.from({length:n},(_,i)=>i+from);
   return [page(range(0,16),1,8,10,184,248),page(range(16,80),1,8,98,144,248),page([64,65,66,67,70,71,80,81,82,83,15,64,17,97,98,18,108,32,77,102,101,100,104,32],1,6,96,148,248),page([24,25,26,27,28,29,30,31,92,93,94,95,83,17,77,107],2,4,166,144,235),page([13,14,15,17,18,32,42,47,52,61,68,72,77,82,90,93],2,4,174,158,248),page(range(96,16),1.5,4,127,156,246)];
  },src);
  pages.forEach((data,i)=>fs.writeFileSync(path.join(process.argv[2],(process.argv[3]||'grid')+i+'.png'),Buffer.from(data,'base64')));
 }finally{await b.close()}
})();
