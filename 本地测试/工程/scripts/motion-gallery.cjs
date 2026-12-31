'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const here=path.resolve(__dirname,'../verification/motion/current');
const marks={
 walk:{起步:0,收脚:141,转回湖面:194,反向:378,站稳:510},rest:{屈膝:8,起身:386},seat:{走近:42,取消:166,坐下:193,重新落座:318,离座:412},lean:{落座:168,靠肩:226,分开:365},
 lap:{转身:162,坐下:191,上膝:313},pounce:{蓄力:66,跃起:92,落地:121},balloon:{出现:3,单飞:116,猫跳上凳:264,断绳:334,升空:600},
 hair:{接近:214,停驻:282,离开:1117},perch:{长凳:236,起飞:306,落发:452,离开:1240},lotus:{初生:0,舒展:361,花瓣:738},pond:{游动:0,转向:293,荷叶下:515},lake:{跃起:12,水波:180},wind:{第一阵风:7,第二阵风:235},autumn:{湖面:0,落叶:239},snow:{初雪:0,远处:194}
};
const names={lift:'托起',nuzzle:'蹭脸','paw-touch':'碰掌','lap-nap':'趴睡',chin:'揉耳',cuddle:'轻抱',resting:'歇一会'};
const clips=Object.entries(marks).map(([id,starts])=>{
 const {title,total,all}=JSON.parse(fs.readFileSync(path.join(here,id+'.json')));
 assert.equal(all.length,total);assert(fs.statSync(path.join(here,id+'.mp4')).size>1000);
 if(id==='lap'){
  for(const [action,name] of Object.entries(names)){
   const a=all.find(r=>r.cat===action||action==='resting'&&r.atRest);
   if(a)starts[name]=Math.max(a.i-9,0);
  }
  starts['放回地上']=all.findLast(r=>r.lap===1).i-36;
  starts['站起']=all.findLast(r=>r.cel===15).i-6;
 }
 if(id==='hair'||id==='perch'){
  const i=all.findIndex(r=>r.opening>0&&r.opening<.954);if(i>0)starts['轻扇翅膀']=i-12;
 }
 return{id,title,total,marks:Object.entries(starts).sort((a,b)=>a[1]-b[1])};
});
const show='湖畔烟花-完整实录.mp4';
if(fs.existsSync(path.resolve(__dirname,'../../',show))){
 clips.push({id:'fireworks',title:'湖畔烟花',total:4620,w:1920,h:1080,src:'./'+show,marks:[
  ['岸边发射',39,1],['铜金与冰蓝',200,1],['迎光和背光',169,4,.703,.861],['远近接力',531,1],
  ['升空红光',112,1],['二次绽放',350,2,.45,.33],
  ['低空交叉',1246,1],['第一轮齐放',1389,1],['水面倒影',2252,2,.49,.76],['远近同框',2707,1],
  ['人物与长椅受光',3542,4,.703,.861],['压轴金柳',4135,1],['烟散',4445,1],
  ['金丝缓落',300,4,.39,.33],['湖面渐亮',1945,2,.49,.71],
  ['火光接力',2617,4,.48,.29],['余火入林',4360,2,.49,.46],
  ['四秒静场',1674,1],['独弹升空',1917,1],['熄光等待',2061,1],['红玉绽放',2184,1],
  ['湖岸齐放',3508,1],['金蓝回归',3718,1],
  ['升空连闪',1936,2,.508,.46],['冷暖交汇',3432,1]
 ]});
}
const html=fs.readFileSync(path.join(__dirname,'motion-gallery.html'),'utf8').replace('/*DATA*/[]',JSON.stringify(clips));
fs.writeFileSync(path.resolve(__dirname,'../../余晖-动作放大镜.html'),html);
console.log('clips',clips.length,'frames',clips.reduce((s,c)=>s+c.total,0));
