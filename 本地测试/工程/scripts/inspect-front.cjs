'use strict';
require('./scene-harness.cjs')(async({setup,fs,path,dir})=>{
 const p=await setup(1280,720);
 const atlas=await p.evaluate(async()=>{
  const i=new Image();i.src=window.PIXEL_ASSETS?.character||'assets/person-ready.png';await i.decode();
  const c=document.createElement('canvas');c.width=560;c.height=940;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#685363';g.fillRect(0,0,560,940);
  g.drawImage(i,224+56,768+20,112,235,0,0,560,940);
  g.fillStyle='#ffffff';g.font='12px sans-serif';
  for(let x=60;x<164;x+=5)g.fillText(String(x),(x-56)*5,13);
  for(let y=25;y<251;y+=5)g.fillText(String(y),2,(y-20)*4);
  return c.toDataURL();
 });
 fs.writeFileSync(path.join(dir,'front.png'),Buffer.from(atlas.split(',')[1],'base64'));
});
