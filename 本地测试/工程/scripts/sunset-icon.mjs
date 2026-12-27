import fs from 'node:fs';
// An original 16px sunset, with discrete pixel tiers for the Windows tray.
const colors=['654872','875579','b86176','e57569','fa8d67','ffae6d','ffc271','eda263','6e526d','493652','b46072','ed8364','b66171','77516f','4f395f','392b47'];
function pixel(x,y){
 if(Math.min(x,15-x)+Math.min(y,15-y)<3)return null;
 let c=colors[y];
 if((x-8.5)**2+(y-6.5)**2<=5)c='fff1ac';
 if(y===4&&x<6||y===2&&x>11)c='ffac80';
 if(y===8&&[0,1,2,3,5,12,14,15].includes(x)||y===7&&[1,2,14,15].includes(x))c='493652';
 if(y===8&&x>=6&&x<=11)c='ce7867';
 if(y>=10&&y<15&&Math.abs(x-8.5)<=[2,1,2,1,2][y-10])c=y>12?'f79768':'ffdc7d';
 return parseInt(c,16);
}
function bitmap(n){
 const buf=Buffer.alloc(40+n*n*4+Math.ceil(n/32)*4*n);
 buf.writeUInt32LE(40,0);buf.writeUInt32LE(n,4);buf.writeUInt32LE(n*2,8);buf.writeUInt16LE(1,12);buf.writeUInt16LE(32,14);buf.writeUInt32LE(n*n*4,20);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const c=pixel(Math.floor(16*x/n),Math.floor(16*y/n));
  if(c!==null)buf.writeUInt32LE(0xff000000+c,40+((n-y-1)*n+x)*4);
  else buf[40+4*n*n+(n-y-1)*Math.ceil(n/32)*4+(x>>3)]|=128>>(x%8);
 }
 return buf;
}
const sizes=[16,24,32,48,64,128],frames=sizes.map(bitmap),header=Buffer.alloc(6+sizes.length*16);
header.writeUInt16LE(1,2);header.writeUInt16LE(frames.length,4);let pos=header.length;
for(let j=0;j<frames.length;j++){
 const at=6+16*j;header[at]=header[at+1]=sizes[j];header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);header.writeUInt32LE(frames[j].length,at+8);header.writeUInt32LE(pos,at+12);pos+=frames[j].length;
}
fs.writeFileSync(new URL('../desktop/sunset.ico',import.meta.url),Buffer.concat([header,...frames]));
