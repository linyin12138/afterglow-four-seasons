'use strict';
// Check the negation of each stated lemma over mathematical integers or reals.
// These are specifications, not a translation of JS, WebView or the renderer.
const {init}=require('z3-solver'),assert=require('node:assert/strict'),fs=require('node:fs');
async function main(){
 // Emscripten serialises its program label as ASCII, including on Windows.
 const original=process.argv[1];let Context;
 try{process.argv[1]='prove-holistic.cjs';({Context}=await init())}finally{process.argv[1]=original}
 const {Solver,And,Or,Not,If,Int,Real,Bool}=new Context('afterglow');
 const results=[];
 async function lemma(name,domain,claim,scope){
  const q=new Solver();q.add(domain);
  assert.equal(await q.check(),'sat',name+' empty domain');
  q.add(Not(claim));const status=await q.check();
  const example=status==='sat'?String(q.model()):null;
  results.push({name,scope,status,example});assert.equal(status,'unsat',name+' '+example);
 }
 const t=Real.const('t'),dt=Real.const('dt'),one=Real.val(1),zero=Real.val(0);
 const bounded=x=>And(x.ge(0),x.le(1));
 const r=Real.const('elapsed'),sum=r.add(dt),roll=If(sum.ge(1),one,zero),tail=sum.sub(roll);
 await lemma('有效秒判定保持余量',And(r.ge(0),r.lt(1),dt.ge(0),dt.le('1/2')),
   And(tail.ge(0),tail.lt(1),tail.add(roll).eq(sum)),'从余量 0 开始，每步 0 至 0.5 秒，未触发休息且保持有效，实数模型。');
 await lemma('蹲下停留时间范围',And(t.ge(0),t.lt(1)),And(t.mul(10).add(5).ge(5),t.mul(10).add(5).lt(15)),'均匀数取值在左闭右开单位区间。');
 const s=t.mul(t).mul(Real.val(3).sub(t.mul(2)));
 await lemma('羽化两侧总权重为一',bounded(t),And(bounded(s),bounded(one.sub(s)),one.sub(s).add(s).eq(1)),'单个羽化区间内，光滑曲线的实数值。');
 const x=Real.const('first255'),a=Int.const('roundedFirst'),b=Int.const('roundedSecond');
 const near=(n,v)=>And(v.add('1/2').ge(n),v.add('1/2').lt(n.add(1)));
 const remain=Int.val(255).sub(a),other=If(b.lt(remain),b,remain);
 await lemma('两层遮罩整字节守恒',And(x.ge(0),x.le(255),near(a,x),near(b,Real.val(255).sub(x))),
   And(a.ge(0),other.ge(0),a.add(other).eq(255)),'非负互补权重，向最近整数舍入，半整数向上，第二层受余量约束。');
 const gap=Real.const('absoluteGap'),k=Int.const('cycles'),shift=k.mul(4);
 await lemma('选择季节的最短路径',And(gap.ge(0),gap.sub(2).le(shift),gap.sub(2).gt(shift.sub(4))),
   And(gap.sub(shift).ge(-2),gap.sub(shift).le(2)),'以四季为一周期，k 为 (绝对偏差−2)/4 的上取整。');
 const clamp=x=>If(x.lt(0),zero,If(x.gt(3),Real.val(3),x));
 await lemma('季节巡游不逆行',dt.ge(0),clamp(t.add(dt).div(30)).ge(clamp(t.div(30))),'音轨时间单调时，进度为时间除以 30 并限制在 0 至 3。');
 const n=Int.const('count'),last=Int.const('last'),i=Int.const('i'),next=If(i.ge(last),i.add(1),i);
 await lemma('同歌手相邻歌词不重复',And(n.ge(2),last.ge(0),last.lt(n),i.ge(0),i.lt(n.sub(1))),
  And(next.ge(0),next.lt(n),next.neq(last)),'至少两条不同歌词，已有上一条记录。');
 const held=Int.const('tied'),flying=Int.const('air'),released=Int.const('letGo');
 await lemma('气球转移不增生',And(held.ge(0),flying.ge(0),held.add(flying).le(8),released.ge(0),released.le(held)),
   And(held.sub(released).ge(0),flying.add(released).le(8),held.sub(released).add(flying.add(released)).eq(held.add(flying))),'单飞和猫断绳。生成、清除、飞远、破裂各自另测。');
 const pending=Int.const('pending'),rev=Int.const('rev'),valid=Bool.const('success');
 await lemma('旧指令不能提交',rev.gt(pending),Not(And(valid,pending.eq(rev))),'新意图增加版本号，不溢出，异步回调提交前核对版本。');
 const old=new Solver();old.add(rev.gt(pending),pending.ge(0),valid);assert.equal(await old.check(),'sat');
 const before=String(old.model());
 fs.mkdirSync('verification/holistic',{recursive:true});
 fs.writeFileSync('verification/holistic/lemmas.json',JSON.stringify({results,counterexample:{name:'旧版只检查加载成功',model:before}},null,2));
 console.log('Checked',results.length,'nonempty domains. All negations UNSAT. Old condition SAT:',before);
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
