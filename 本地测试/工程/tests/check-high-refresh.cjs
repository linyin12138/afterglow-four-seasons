const assert=require('node:assert/strict'),Budget=require('../dist/render-budget.js');
for(const hz of [30,60,90,120,144,165,240]){
 const budget=new Budget();let draws=0;
 for(let i=0;i<hz*10;i++){const ts=Math.round(i*10000/hz)/10;if(budget.paintDue(ts))draws++;assert(!budget.paintDue(ts),'never redraw a timestamp twice');}
 assert(Math.abs(draws/10-Math.min(hz,120))<.2,'display '+hz+' produced '+draws/10);
}
console.log('High refresh: display cadence through 120Hz, bounded above 120Hz.');
