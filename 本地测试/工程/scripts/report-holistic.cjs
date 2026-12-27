'use strict';
// Compile a local, offline evidence viewer. Samples are direct subrectangles of the tested canvas.
// Keep the audit separate from the downloadable app, and never modify runtime assets here.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{PNG}=require('pngjs');
process.chdir(path.resolve(__dirname,'..'));
const base='verification/whole-20261225/holistic-',dir=base+'complete/',out='verification/holistic/',local='verification/local-20261218/';
const load=file=>JSON.parse(fs.readFileSync(file+'.json','utf8').replace(/^\uFEFF/,'')),data=id=>load(dir+id);
const sum=a=>a.reduce((x,y)=>x+y,0),median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1],mean=a=>sum(a)/a.length,uniq=a=>[...new Set(a)];
const fmt=x=>x.toLocaleString('en-US'),round=x=>Number(x).toFixed(3),pct=(a,b)=>((1-b/a)*100).toFixed(1)+'%';
const before=process.env.AFTERGLOW_BEFORE||'../../../work/afterglow-audit-20261226/before';
const checks=load(local+'checklist'),zip=load(local+'zip');
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const entry='点我打开-余晖本地后台测试版.html';
assert.equal(checks.html,digest('../'+entry));assert.equal(checks.bundle,digest('dist/app.js'));
assert.equal(zip.sha256.toLowerCase(),digest('../../'+zip.file));assert.equal(zip.verified,13);
assert.equal(zip.files.find(v=>v.file===entry).sha256.toLowerCase(),checks.html);
assert(Object.values(checks.checks).every(code=>!code));
const inv=data('input-report'),tests=data('adversarial'),props=data('control-properties'),mixed=data('mixed'),cloth=data('cloth').res,water=data('water').res,cat=data('cel-audit'),parity=data('parity');
const proof=load(out+'lemmas'),loop=load(base+'soak-d/endurance'),winter=load(out+'paired-winter-matched');
assert.equal(inv.device,inv.inventory);assert.equal(tests.bad.length+mixed.bad.length+props.failures.length+data('edges').failures.length,0);
assert(loop.passed&&loop.stopped&&loop.screens.at(-1).loops>=1);assert(winter.length===12&&winter.every(r=>r.controlled));
assert.equal(cat.differences+water.pixels+cloth.pixels+cloth.alpha,0);
assert(proof.results.every(v=>v.status==='unsat'));
const modes=['before','after'];
const launch=modes.map(mode=>load(out+'launch-'+mode)),bench=['','phone-'].map(kind=>modes.map(mode=>load(base+kind+mode+'/bench').results));
const loadTime=(width,kind,field)=>launch.map(rows=>{
 const g=rows.filter(v=>v.width===width&&(v.offline?'file':v.cold?'cold':'warm')===kind);
 assert.equal(g.length,3);assert(g.every(v=>v.errors.length===0));return Math.round(median(g.map(v=>v[field])));
});
const weights=[before,'.'].map(root=>{
 const size=name=>fs.statSync(path.join(root,'dist',name)).size;
 return [sum(fs.readdirSync(path.join(root,'dist')).filter(n=>n.endsWith('.js')&&n!=='app.js').concat('index.html').map(size)),sum(['index.html','boot-guard.js','app.js'].map(size)),fs.statSync(path.join(root==='.'?'..':root,entry)).size];
});
const targets=[
 ['盘腿逗猫','spring-visit',1543,963,'看猫爪和手掌的接触，裤脚与鞋底有无断开。'],
 ['迈步','spring-step',1167,927,'注意鞋底、高度和摆臂。'],
 ['停步转向','spring-turn',1167,927,'看肩线、袖口和发梢。这里选取的是转向前段。'],
 ['下蹲','spring-rest',1167,944,'看双腿并拢和鞋底接地。'],
 ['春花','spring-bloom',560,973,'观察花冠边缘与路面间的留白。'],
 ['荷塘','summer-pond',1114,786,'两朵高低错开的荷花、一枚花苞和水面下的锦鲤。'],
 ['独坐','autumn-seat',1340,924,'长凳横木在前，腿在后。'],
 ['冬日','winter-initial',1218,928,'看发梢、肩线、裤脚与雪地。'],
 ['手机同屏','small-four',959,887,'320 像素宽触控视口下的同屏画布中央。']
];
const snaps=targets.map(([name,id,cx,cy,note])=>{
 const shot=PNG.sync.read(fs.readFileSync(dir+id+'.png'));
 const w=420,h=214,x=Math.max(0,Math.min(shot.width-w,cx-w/2)),y=Math.max(0,Math.min(shot.height-h,cy-h/2));
 const sample=new PNG({width:w,height:h});PNG.bitblt(shot,sample,x,y,w,h,0,0);
 return {name,id,note,x,y,f:shot.width+' × '+shot.height,img:'data:image/png;base64,'+PNG.sync.write(sample).toString('base64')};
});
const names='轻点小猫|女主名字|关闭人物详情|薛之谦|自动蹲下|气球种类|触发后收起|鱼跃方向|鱼跃高度|鱼跃位置|随机鱼跃|歌词来源|选择伙伴|休息短句|休息时长|出现气球|春花盛开|花海微风|蓝蝶|小猫追蝶|蝴蝶飞远|蝴蝶落发间|翠蝶|蝴蝶停驻|猫洗脸|猫跳下|猫跳上|猫趴下|猫挠痒|猫伸展|猫散步|猫张望|清除气球|靠肩|蹲下|鱼跃|切换同屏|荷塘锦鲤|显示歌词|召唤伙伴|气球破裂|放飞一只|猫断绳|春季预览|夏季预览|秋季预览|冬季预览|入座|站起|隐藏歌词|结束休息|无风|向左吹风|向右吹风|冬雾|下载动态壁纸|关闭桌面说明|桌面模式|人物细节|出错重载|悬浮窗|四季同屏|全屏|邓紫棋歌词|邓紫棋|邓紫棋转身|沉浸模式|林俊杰歌词|林俊杰|林俊杰转身|左移|加载中重载|关闭测试后台|打开测试后台|薛之谦歌词|更多工具|神秘美男子|薛之谦转身|逗猫|拍照|自动漫步|人物面部|竖屏全屏|重试画布|右移|场景|季节播放|季节进度|春|夏|秋|冬|入座与起身|播放歌曲|女主转身|唤醒界面|关闭窗口|返回窗口'.split('|');
assert.equal(names.length,inv.rows.length);
const contracts=['contracts','contracts-b'].map(stage=>load(base+stage+'/input-invariants'));
for(const r of contracts){assert.equal(r.controls,inv.inventory);assert.equal(r.paired-r.modeled,3);}
const entries=inv.rows.map((r,i)=>{const trusted=r.observations.filter(o=>o.via==='device');return [names[i],r.item,sum(contracts.map(t=>t.proof[r.item].before)),uniq(trusted.map(a=>a.event)).join(' · '),uniq(trusted.flatMap(o=>o.widths)).sort((a,b)=>a-b).join(' / '),uniq(trusted.map(a=>a.test)).join(' · ')]});
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const rows=(r,t='td')=>r.map(row=>'<tr>'+row.map(txt=>'<'+t+'>'+escape(txt)+'</'+t+'>').join('')+'</tr>').join('');
const grid=(head,r,id='')=>'<div class="scroll"><table><thead>'+rows([head],'th')+'</thead><tbody id="'+id+'">'+rows(r)+'</tbody></table></div>';
const showtime=(x,k='paint')=>x.map(n=>k==='critical'?fmt(n):round(n/1000)+' s').join(' → ');
const starts=['首次访问','再次打开','离线单文件','首次高清就绪','首次关键传输量（B）'].map((n,i)=>{
 const field=i===4?'critical':i===3?'hd':'paint';
 return [n,...[1366,390].map(w=>showtime(loadTime(w,['cold','warm','file','cold','cold'][i],field),field))];
});
const bytes=['可读运行源码','网页代码交付量','离线 HTML'].map((name,i)=>{
 const [a,b]=weights.map(g=>g[i]);return [name,fmt(a),fmt(b),b<=a?'减少 '+pct(a,b):'增加 '+fmt(b-a)+' B'];
});
const pair=(g,k,f=round)=>g.map(x=>f(x[k])).join(' → ');
const namesBySeason={spring:'春',summer:'夏',autumn:'秋',winter:'冬',wide:'同屏'};
const parts=bench.map((set,phone)=>set[0].map(({id,mode},i)=>{
 const g=set.map(a=>a[i]);assert(g.every(q=>q.id===id&&q.mode===mode));
 return [(phone?'触控 ':'桌面 ')+namesBySeason[id]+(mode==='still'?' 无输入':' 行走'),pair(g,'avg',n=>n.toFixed(2)),pair(g,'p95',n=>n.toFixed(2)),pair(g,'fps',n=>n.toFixed(1)),pair(g,'overBudget',String)];
})).flat();
const metrics=bench.map((a,i)=>[i?'触控模拟':'桌面',...['avg','p95','fps','mutations','overBudget'].map(k=>a.map(g=>{
 const ns=g.map(q=>q[k]);return k==='overBudget'?sum(ns):mean(ns).toFixed(k==='avg'?3:k==='mutations'?0:2);
}).join(' → '))]);
const winterRows=[false,true].map(phone=>[phone?'触控模拟':'桌面',...['early','late'].map(f=>modes.map(version=>round(median(winter.filter(r=>r.phone===phone&&version===r.version).map(r=>r[f].ms)))).join(' → '))]);
const testsMap=[
 ['脚跟悬空、松键后倒退、袖子错接','换向、短按、停止后再走，随机改变帧率，核对脚跟、支点和服装像素。','walk-stop-reverse-seat · check-sole-contact · whole-cloth'],
 ['地面、凳沿与人物穿插','入座途中取消、起身途中坐回。只有神秘伙伴触发靠肩。','rest-seat-lean · check-bench-contact · whole-postures'],
 ['蹲下和起身','有效秒的余量、5.21% 的概率边界、休息中移动和入座。','idle-second-boundary · idle-probability · check-rest-input'],
 ['逗猫动作和双鞋','落地、抚摸、收手、中止、左右接近与重入。对照整套动作图集。','cat-pounce · pet-lap-loop · crossed-legs · lap-stroke-rest-and-reach · visit-ground'],
 ['四季同屏拉宽丢失荷塘','改变视口、花苞数、高低错位、锦鲤路径有界、羽化接缝和天空遮罩。','growth-koi-reframe · lotus-tier-bud · mask-conservation · property-resize'],
 ['蝴蝶、追蝶、风和单飞','头发位置、停留时长、振翅次数、放飞概率、猫断绳和数量守恒。','hair-visit · companion-release-cat · check-tether-wind · check-perched-wings'],
 ['湖岸闪烁、雪层消失','替换水面层、结冰、雪地、镜头裁切和不同刷新率。','lake-pure-after-transition · lake-replace-layers · whole-pacing · check-lake-weather'],
 ['台词重复、切歌乱序','重复播放与停止、季节巡游、切换伙伴、同屏、离线与异步回调。','lyric-memory · late-audio-callback · whole-audio · check-verse-card'],
 ['按键卡住、手势误触','多指松开、取消拖动、失焦、弹窗、沉浸、物理旋转和普通尺寸变化。','projection-touch · whole-touch · whole-interruptions · input-edges'],
 ['首屏没有恢复入口','丢图、脚本不可达、慢加载、后台计时、画布失效、重试和旧回调。','audit-loading-check · whole-recovery · adversarial-users'],
 ['全屏、悬浮和桌面模式','拒绝授权、关闭后恢复、单音源、壁纸包与桌面桥接模拟。','check-floating-display · whole-window · verify-wallpaper']
];
const risk=[
 ['画面还没准备好就按空格','加载时界面不可操作，键盘也不能提前启动漫步。'],
 ['打开人物卡，图片很慢又换了伙伴','卡片加载提示只占卡片，失效回调不能遮住整屏。'],
 ['拖动季节，未抬手就切到别处','取消拖动和失焦都重新同步歌曲名、季节与控制状态。'],
 ['查看面部时长按空格','过滤键盘重复，按一次只切换一次。'],
 ['等伙伴出现时又决定往别处走','移动、入座、路径点击等新指令使旧请求失效，迟到的加载结果不能覆盖选择。'],
 ['时间步异常，锦鲤更新可能卡住','拒绝非有限和负时间步，检查角色、猫、鱼、天气等状态是否保持不变。']
];
const plain={version:'2026-12-27',checks,zip,starts,bytes,metrics,parts,winterRows,proof,parity,contracts,entries,issues:risk,families:testsMap,pose:{frames:cloth.frames,pixels:cloth.pixels,alpha:cloth.alpha},runs:{seed:props.seed,actions:props.results.map(r=>r.trace.length),mixed:mixed.results.map(g=>[g.group,g.n,g.steps]),loop:loop.screens.at(-1)}};
fs.writeFileSync(out+'delivery.json',JSON.stringify(plain,null,2));
const html=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>余晖 · 全景复测</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f4ed;color:#332f37;font:16px/1.75 "Microsoft YaHei UI",system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:24px clamp(14px,4vw,46px) 70px}
header{background:linear-gradient(125deg,#292336,#463049 56%,#653a46);color:#fffcf1;border-radius:24px;padding:clamp(21px,4vw,46px)}h1,h2{font-family:Georgia,"Songti SC","SimSun",serif;letter-spacing:.02em;margin:.3em 0;font-weight:700;line-height:1.3}h1{font-size:clamp(34px,6vw,58px)}h2{font-size:28px;margin-top:1.7em;color:#543843}header p{max-width:49em;margin:14px 0}header a{color:#ffdaaa;text-underline-offset:4px}small,.note,figcaption{font-size:14px;color:#655f65}header small{color:#ffdda7;letter-spacing:.11em}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-top:26px}.metrics div{background:#ffffff13;padding:13px 17px;border-radius:13px;font-size:14px}.metrics strong{display:block;font-size:27px;color:#ffe2b6;font-variant-numeric:tabular-nums}
section{min-width:0}figure{margin:14px 0 20px;border-radius:16px;padding:14px;background:#ebe4db}#stage{height:clamp(270px,42vw,450px);background:#302537;overflow:auto;border-radius:10px;display:flex;overscroll-behavior:contain}#stage img{margin:auto;display:block;image-rendering:pixelated;flex:none}figcaption{padding:12px 0 0}button,input{color:inherit;border:1px solid #c2b7b3;border-radius:10px;background:#fffaf1;font:inherit;font-size:14px;min-height:44px;padding:5px 13px}input{width:min(98%,410px);margin:10px 12px 10px 0}button{cursor:pointer}button:hover{background:#f6e1cf}button[aria-pressed=true]{background:#643d50;color:white;border-color:#643d50}button:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid #bd5818;outline-offset:2px}nav{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}a{color:#704353}
.scroll{overflow:auto;background:#fffdf9;border:1px solid #e3dcd4;border-radius:12px;margin:.85em 0;max-height:560px}
table{border-spacing:0;width:100%;text-align:left;line-height:1.55;font-size:14px;font-variant-numeric:tabular-nums}td,th{vertical-align:top;padding:12px 14px}th{background:#ebe3da;color:#58424b;position:sticky;top:0;white-space:nowrap}td{border-top:1px solid #ece6df;min-width:130px;overflow-wrap:anywhere}tr:nth-child(even){background:#faf7f0}details{background:#efe9e0;border-radius:12px;margin-top:14px;padding:12px 16px}summary{cursor:pointer;font-weight:600;color:#573946}code{font-family:Consolas,monospace;font-size:.93em;overflow-wrap:anywhere}li{margin:10px 0}footer{margin-top:30px;padding-top:18px;border-top:1px solid #c8bfb5}#control tr td:last-child{min-width:180px}#control tr td:first-child{min-width:115px}
@media(max-width:600px){body{font-size:15px}main{padding-top:12px}.metrics{grid-template-columns:1fr 1fr}.metrics div{padding:10px;font-size:12px}.metrics strong{font-size:22px}td,th{padding:9px}td{min-width:111px}details,figure{padding:10px}h2{font-size:24px}nav{gap:5px}button{padding:4px 10px}}
</style>
<main><header><small>余晖 · 四季漫步　/　2026.12.27</small><h1>本地全景复测</h1><p>本页保留逗猫节奏调整前的检查记录。<a href="./余晖-动作放大镜.html">打开新版动作放大镜</a>，可以连续慢放、放大或逐帧查看。</p>
<p>首次访问的等待时间明显缩短，常规场景的帧耗时基本持平。这里保留了表现变差的样本，也标出了自动测试还不能判断的地方。</p>
<div class="metrics"><div>桌面首次出画<strong>${showtime(loadTime(1366,'cold','paint')).split(' → ')[1]}</strong></div><div>手机模拟首次出画<strong>${showtime(loadTime(390,'cold','paint')).split(' → ')[1]}</strong></div><div>有输入记录的控件<strong>${inv.device} / ${inv.inventory}</strong></div><div>人物纹理对比<strong>${fmt(cloth.frames)} 帧</strong></div></div>
<p><a href="./点我打开-余晖本地后台测试版.html">打开本地测试版</a>　 <a href="#controls">查控件</a>　 <a href="#proof">看证明边界</a></p></header>
<section><h2>像素放大镜</h2>
<p>以下是本轮测试画布中的原始像素。选一个位置，再放大或拖动画面检查。放大只显示原有细节。</p>
<nav aria-label="切换细节" id="shots"></nav><figure><div id="stage" tabindex="0" aria-label="可以滚动查看放大细节"><img id="crop" alt=""></div>
<nav id="zooms" aria-label="放大倍数"></nav><figcaption id="caption" aria-live="polite"></figcaption></figure>
<p>对照上一版本，${fmt(cloth.frames)} 帧动作的服装纹理和透明度逐像素一致。逗猫图集 ${cat.frames.length} 帧和水面 ${water.frames} 帧无差异。另对比 ${data('pacing').res.comparisons} 次不同刷新率和镜头裁切下的水面更新。</p>
<p>整幅画面比对覆盖 ${parity.length} 个场景、${fmt(sum(parity.map(r=>r.pixels)))} 个像素。部分颜色发生微小变化，最大单通道差值为 ${Math.max(...parity.map(v=>v.peak))}/255。像素接近只能检查有没有引入新的变化，不能证明原来的手脚和猫咪动作一定自然。</p>
<details><summary>查看各场景的差异</summary>${grid(['画面','原始画布','变化像素','最大差值','差值大于 2'],parity.map(r=>[r.key,r.w+' × '+r.h,fmt(r.count),r.peak,r.over]))}</details></section>
<section><h2>从打开到看清</h2>
<p>本机 Edge 通过回环地址测试，桌面为 1366 × 768，手机为 390 × 844 的触控模拟。网络限为每秒 500,000 字节，延迟 110 毫秒。每组取 3 次的中位数，箭头左侧是上版，右侧是本版。</p>
${grid(['测量内容','桌面','手机模拟'],starts)}
<p class="note">计时从导航开始，场景就绪后再等两次浏览器绘制回调作为首次出画。高清就绪单独取自画质标志。两项的先后可能相差几毫秒。首次传输量统计场景就绪前已完成的请求。离线单文件不经过限速网络。</p>
<p>先加载背景和角色需要的图块，等待画面可用后再加载其他资源。构建时预处理高清背景与逗猫图集，本地服务支持压缩和缓存验证。首次关键传输量降低 ${pct(...loadTime(1366,'cold','critical'))}。公网托管的缓存策略、链路和时延会改变这些数字。</p>
${grid(['体积口径','上版 / B','本版 / B','变化'],bytes)}
<p class="note">源码统计 dist 下的 HTML 和 JS，排除重复打包的 app.js。代码交付量按 index.html、boot-guard.js 和 app.js 在传输压缩前的合计大小计算。保留原始素材和可维护源码，未达到源码减半或整套提速 100 倍的目标。</p></section>
<section><h2>流畅度与慢帧</h2>
<p>桌面 1440 × 810 和触控模拟分别测四个单季与同屏，各含无输入、走动两种状态。列出的帧耗时、P95、回调频率和页面变更次数是十种场景的均值。末列统计绘制计时超过 8.34 毫秒的帧数总和。浏览器回调频率不能代表屏幕实际显示帧率。</p>
${grid(['环境','帧耗时 / ms','P95 / ms','回调 / 秒','页面变更','超时帧'],metrics)}
<p>行走与转向的同一批人物绘制样本从 ${round(cloth.avg[0])} 降到 ${round(cloth.avg[1])} 毫秒。常规场景整体差异小，两组测试的超时帧都有增加。冬季无输入时，桌面从 0.89 升至 1.05 毫秒，触控模拟从 0.79 升至 0.97 毫秒。</p>
<details><summary>展开 20 组原始场景数据</summary>${grid(['场景','帧耗时 / ms','P95 / ms','回调 / 秒','超时帧'],parts)}</details>
<h3>为什么又测了冬天</h3>
<p>自动蹲下会改变固定时间内重绘人物的次数。另做三轮前后交替测试，关闭自动蹲下，在就绪后 3.3 秒发出下蹲指令。比较 0.5 至 3.2 秒及 3.3 至 4.9 秒两段内的每帧平均耗时，再取三轮的中位数。</p>
${grid(['环境','站立 / ms','下蹲 / ms'],winterRows)}
<p class="note">动作对齐后差异很小。以上结果仍受浏览器调度影响，保留未对齐的结果以便复查。</p></section>
<section><h2>故意把顺序打乱</h2>
${grid(['试着反着操作','现在检查的行为'],risk)}
<p>初测记录了 13 条失败路径，慢速人物卡专项又发现 12 条。部分是同一个问题在不同尺寸复现。修复后 ${tests.rows.length} 条反向用例和 ${data('edges').checks.length} 条输入边界检查通过。${Object.keys(checks.checks).length} 项主检查通过，包含运行目录语法与 Node 测试。</p>
<ul><li>四种视口乱序执行 ${sum(props.results.map(r=>r.trace.length))} 次控件操作，随机种子为 ${props.seed}。三组混合操作共 ${fmt(sum(mixed.results.map(r=>r.n)))} 次指令，推进 ${fmt(sum(mixed.results.map(r=>r.steps)))} 个模拟步骤。</li>
<li>${uniq(data('layout').rows.map(r=>r.W+'x'+r.H)).length} 种宽高、${data('layout').rows.length} 个布局样本，另检查 ${data('resize').samples.length} 组同屏尺寸变化、${data('touch').rows.length} 项触控、${data('postures').rows.length} 个姿态记录和 ${data('pets').results.length} 项小猫互动。四种视口分别操作全部 40 个后台触发按钮。</li>
<li>${data('audio').rows.length} 项音频检查。冬季歌曲按正常速率连续运行 ${Math.floor(loop.screens.at(-1).elapsed)} 秒，经过一次曲尾回绕，恢复播放，停止后归零。${data('recovery').rows.length} 条恢复检查覆盖丢图、延迟返回和画布异常。</li></ul>
<details><summary>聊天中反复出现的问题对应哪些检查</summary>${grid(['关注点','此次核验行为','属性或脚本名称'],testsMap)}</details>
<details><summary>反向操作用例清单</summary>${grid(['测试标识','本版'],tests.rows.map(r=>[r.id,r.ok?'通过':'复查']))}</details></section>
<section id="controls"><h2>控件输入记录</h2>
<p>从页面、后台和故障恢复状态收集按钮、选择框、链接、触控区等。每项都至少收到一次浏览器自动化产生的可信事件。输入记录只证明该控件被触达，不能代替对全部后续状态的验证。桌面集成部分使用模拟桥接。</p>
<p>随后单独使用种子 ${contracts.map(t=>t.seed).join(' 和 ')} 打乱人物与后台操作，搭配故障、触控和逗猫用例重跑两轮。共为 ${fmt(sum(contracts.map(t=>t.paired)))} 次输入配对核查操作前后状态，窗口关闭时在页面退出前取样。每个控件在每轮都有记录。</p>
<p>这些检查限制了伙伴、歌词来源和同时播放的音源数量，并验证滑杆范围。场景可用时额外检查坐姿和下蹲进度、逗猫与入座互斥、气球数量、画布尺寸。两轮中有 6 次输入发生于重载或画布恢复阶段，另由恢复用例核对最终状态。</p>
<label for="filter">查找控件　</label><input id="filter" type="search" placeholder="例如 气球、歌词、390" autocomplete="off"><span id="count" role="status"></span>
${grid(['入口','标识','配对次数','浏览器事件','记录到的宽度','对应脚本'],entries,'control')}</section>
<section id="proof"><h2>哪些可以证明</h2>
<p>生成式检查采用种子 20261227、521、122712，每轮运行 26 组、5,029 个样本。补充检查包含异常时钟、季节跨周期和羽化舍入边界，共 29,959 次断言。有限穷举覆盖 10,000 个等距概率输入中的 521 个命中点等取值域。</p>
<p>Z3 先确认每组前提存在可行输入，再求解结论的否定。下面九个模型在所列前提下，均不存在能够推翻结论的解。</p>
${grid(['模型','成立的前提和范围'],proof.results.map(r=>[r.name,r.scope]))}
<p><strong>一个能复现的反例</strong>　旧请求编号为 0，用户已发出编号 1 的移动指令，编号 0 的请求此时才加载成功。只检查成功标记会让旧入座操作覆盖移动。现在提交时还要匹配最新指令编号，浏览器另测了点击路径和连续起坐等情况。</p>
<p class="note">实数及整数模型有明确前提。它们无法替代对浮点舍入、设备驱动、页面时序和主观观感的测试。没有完整历史缺陷库，不能确认每个历史问题都已转成属性，或已找出系统的全部不变量。</p></section>
<details><summary>复查数据和本地包校验值</summary>
<p>本地工程保留测试、脚本和未经合并的原始记录。压缩包仅包含运行所需文件。完整解压后可打开网页或 Windows 入口。桌面壳依赖 WebView2，未作代码签名。</p>
<p><a href="工程/verification/holistic/delivery.json">汇总 JSON</a>　 <a href="工程/verification/whole-20261225/holistic-complete/input-report.json">输入分布</a>　 <a href="工程/verification/whole-20261225/holistic-contracts/input-invariants.json">第一轮操作</a>　 <a href="工程/verification/whole-20261225/holistic-contracts-b/input-invariants.json">第二轮操作</a>　 <a href="工程/verification/holistic/lemmas.json">求解记录</a>　 <a href="工程/verification/holistic/paired-winter-matched.json">冬季对齐记录</a></p>
<p>工程内用 <code>npm test</code> 检查 Node 测试，<code>npm run test:proof</code> 运行证明，<code>npm run test:audit</code> 串行调用交互检查。后者需要已有构建、依赖和冻结的对照工程。将 <code>AFTERGLOW_URL</code> 指向本地 HTTP 服务后，用 <code>node scripts/audit-inputs.cjs</code> 独立复跑控件前后检查，可通过 <code>CONTROL_SEED</code> 更换种子。可用 <code>AFTERGLOW_BEFORE</code> 指向对照工程根目录，用 <code>BROWSER_EXECUTABLE</code> 指定浏览器。单独计时请使用 <code>scripts/measure-launch.cjs</code>、<code>scripts/whole-bench.cjs</code> 及 <code>scripts/paired-winter.cjs --matched</code>。本次按套件分别运行。更新原始图片后需先运行 <code>npm run bake</code> 再构建。</p>
<p>ZIP 解压后逐文件核对 ${zip.verified} 项。<br><code>${zip.file}<br>SHA-256　${zip.sha256}</code></p><p>本地 HTML<br><code>SHA-256　${checks.html}</code></p></details>
<footer class="note">本地独立测试 · 浏览器为 Windows Edge · 手机为触控视口模拟 · 未发布到公网</footer>
</main>
<script>
const shots=${JSON.stringify(snaps)},el=id=>document.getElementById(id);
let index=0,zoom=1;
function render(){
 const s=shots[index],img=el('crop'),stage=el('stage');
 img.src=s.img;img.width=420*zoom;img.height=214*zoom;img.alt=s.name;
 el('caption').textContent=s.note+'  原画布 '+s.f+'，取样起点 ('+s.x+', '+s.y+')。';
 for(const [id,n] of [['shots',index],['zooms',zoom-1]])Array.from(el(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
 stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
}
function button(label,fn,place){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();render()};el(place).append(b)}
shots.forEach((s,i)=>button(s.name,()=>index=i,'shots'));for(let z=1;z<=4;z++)button(z+'×',()=>zoom=z,'zooms');
const stage=el('stage');let drag;
el('crop').draggable=false;
stage.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag=[e.clientX+stage.scrollLeft,e.clientY+stage.scrollTop];stage.setPointerCapture(e.pointerId)};
stage.onpointermove=e=>{if(drag){stage.scrollLeft=drag[0]-e.clientX;stage.scrollTop=drag[1]-e.clientY}};
stage.onlostpointercapture=()=>drag=null;
function filter(){
 const q=el('filter').value.toLowerCase().trim(),list=Array.from(el('control').rows);
 list.forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q));
 el('count').textContent=list.filter(r=>!r.hidden).length+' / '+list.length;
}
el('filter').oninput=filter;render();filter();
</script></html>`;
fs.writeFileSync('../余晖-全景复测.html',html);console.log('Created report',Buffer.byteLength(html),{shots:snaps.length,inputs:inv.device,zip:zip.verified});
