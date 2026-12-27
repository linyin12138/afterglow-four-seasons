'use strict';
// Verify the actual screen transform, not just the value returned by the model.
require('./scene-harness.cjs')(async({assert,setup,save,dir,path})=>{
 const reports=[];
 for(const [w,h] of [[1280,720],[390,844],[320,568],[844,390]]){
  const p=await setup(w,h,2);
  await p.evaluate(()=>{el('#debug-auto-rest').click();m.walk.walkTo(725);play(8);});
  await p.evaluate(()=>waitForPet());
  const result=await p.evaluate(()=>{
   let reading,feather;
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,ellipse=proto.ellipse;
   proto.drawImage=function(img,x,y,w,h,...extra){
    if(this.canvas===el('#scene')&&m.rest.visit&&img.width===224&&img.height===256&&!extra.length&&w>0){
     const u=w/75;
     reading={sole:(y+h*244/256)/u,age:m.rest.visit.age,load:m.rest.bend,u};
    }
    if(this.canvas===el('#scene')&&m.rest.visit?.lap===1&&reading&&img.width===96&&img.height===96&&!extra.length&&this.globalAlpha>0){
     const t=this.getTransform(),u=reading.u;
     const radius=w/2/u,height=h/2/u*Math.hypot(t.c,t.d)/Math.hypot(t.a,t.b);
     if(radius>14&&radius<26&&radius>height*2.4){
      if(!feather){
       const pixels=img.getContext('2d').getImageData(0,48,96,1).data;
       feather=[0,10,22,48].map(i=>pixels[4*i+3]*this.globalAlpha);
      }
      contact.push([radius,height,(y+h/2)/u-reading.sole]);
     }
    }
    return draw.call(this,img,x,y,w,h,...extra);
   };
   const contact=[];
   proto.ellipse=function(x,y,a,b,...extra){
    if(this.canvas===el('#scene')&&m.rest.visit?.lap===1&&reading&&a>14*reading.u&&a<26*reading.u){
     // The contact patch is a unit circle squashed in the current transform.
     const t=this.getTransform(),height=b*Math.hypot(t.c,t.d)/Math.hypot(t.a,t.b);
     if(a>height*2.4)contact.push([a/reading.u,height/reading.u]);
    }
    return ellipse.call(this,x,y,a,b,...extra);
   };
   const collected=[],view=[];
   el('#pet-cat').click();
   for(let step=0;step<180;step++){
    play(.05,.025);
    if(reading)collected.push(reading);
    if(m.rest.visit)view.push(Math.abs(m.walk.x-m.walk.bench));
    if(m.rest.visit?.lap===1&&m.rest.visit.clock>1.2)break;
   }
   proto.drawImage=draw;proto.ellipse=ellipse;
   const settled=collected.filter(s=>s.load===1).map(e=>e.sole);
   return {first:collected.at(0),final:collected.at(-1),samples:collected.length,
    feather,contact:contact.at(-1),minClearance:Math.min(...view),
    drift:Math.max(...settled)-Math.min(...settled),
    advance:settled.at(-1)-collected.at(0)?.sole};
  });
  reports.push({w,...result});
  await p.screenshot({path:path.join(dir,'floor-'+w+'.png')});
  await p.close();
 }
 save('support',reports);
 for(const r of reports){
  assert(r.samples>=30&&r.minClearance>=84,JSON.stringify(r));
  assert(r.advance>2.45&&r.advance<5.2,'feet on ground '+JSON.stringify(r));
  if(r.feather){
   const [edge,outer,inner,center]=r.feather;
   assert(edge<outer&&outer<inner&&inner<center&&center>10,'flat or invisible shadow');
   assert(Math.abs(r.contact[2])<r.contact[1],'shadow displaced from ground');
  }
  assert(r.drift<.05,'sliding base');assert(r.contact?.[0]>15&&r.contact[1]<6,'missing contact');
 }
 console.log('floor',reports.map(r=>[r.w,r.advance,r.drift]));
}).catch(e=>{console.error(e);process.exitCode=1});
