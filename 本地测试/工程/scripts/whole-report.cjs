'use strict';
require('./whole-receipt.cjs');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const r=JSON.parse(fs.readFileSync('../本地交付检查.json','utf8'));
const root='verification/whole-20261225/after/',stage='verification/gesture-20261221/whole-final/';
const out='本轮检查-画面与交互.html';
const tag=(file,alt,attrs='')=>{
 const p=fs.readFileSync(file+'.png');
 assert(p.subarray(1,4).toString()==='PNG');
 return '<img alt="'+alt+'" '+attrs+' width="'+p.readUInt32BE(16)+'" height="'+p.readUInt32BE(20)+'" src="data:image/png;base64,'+p.toString('base64')+'">';
};
const seasons={wide:'同屏',spring:'春季',summer:'夏季',autumn:'秋季',winter:'冬季'};
const tiles=Object.entries(seasons).map(([id,name],i)=>tag(root+'scene-'+id,name+'实测截图','data-name="'+id+'" '+(i?'hidden':''))).join('');
const choices=Object.entries(seasons).map(([id,name],i)=>'<button data-name="'+id+'" aria-pressed="'+(i===0)+'">'+name+'</button>').join('');
const draw=r=>'<div class="metric"><span>'+seasons[r.id]+'</span><span class="bars" aria-hidden="true">'+r.p95.map(v=>'<i style="width:'+(v/6*100).toFixed(2)+'%"></i>').join('')+'</span><span>'+r.p95.map(v=>v.toFixed(1)).join(' → ')+'</span></div>';
const items={
 scenes:tiles,scenebtns:choices,pose:tag(stage+'figure-scale','女孩从站立到蹲稳，从独坐到靠肩'),
 turn:['1','2'].map((k,i)=>tag(stage+'study-turn-'+k,i?'转向左侧':'侧身回望')).join(''),
 field:tag(stage+'field-1440-0','远近花丛与路面'),
 pond:tag(stage+'pond-grown','锦鲤游过荷塘'),fish:tag(stage+'koi-turn','锦鲤逆向弧线转弯的十二帧'),
 timing:['travel','still'].map((m,i)=>'<div '+(i?'hidden':'')+' data-name="'+m+'">'+r.times.filter(t=>t.mode===m).map(draw).join('')+'</div>').join('')
};
const html=fs.readFileSync(path.join(__dirname,'whole-visual.html'),'utf8').replace(/<!--(\w+)-->/g,(_,n)=>{assert(items[n]);return items[n]});
fs.writeFileSync('../'+out,html);
console.log(out,Buffer.byteLength(html));
