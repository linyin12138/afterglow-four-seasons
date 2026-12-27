'use strict';
// Regenerate only from a complete, matching local test run. Never builds or publishes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const local=path.resolve(__dirname,'../..'),project=path.resolve(__dirname,'..');
process.chdir(project);
const P='../',V='verification/whole-20261225/',G='verification/gesture-20261221/whole-final/',L='verification/local-20261218/',W='verification/waterlife/';
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),json=file=>JSON.parse(read(file+'.json'));
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const artifact=f=>({file:f,bytes:fs.statSync(f).size,sha256:sha(f)});
const marker=json(P+'LOCAL_ONLY_DO_NOT_DEPLOY');
assert.equal(marker.publish_allowed,false);assert.equal(marker.deepseek_sync_allowed,false);assert(marker.local_build.startsWith('2026-12-25'));
const html='点我打开-余晖本地后台测试版.html',entry=artifact(P+html),bundle=artifact('dist/app.js');
assert.equal(entry.sha256,sha('余晖-离线预览.html'));
const official=json(L+'checklist'),zip=json(L+'zip'),zipFile=path.resolve(local,'..',zip.file);
assert.equal(entry.sha256,official.html);assert.equal(bundle.sha256,official.bundle);
assert.equal(Object.keys(official.checks).length,26);assert(Object.values(official.checks).every(code=>code===0));
assert(sha(zipFile)===zip.sha256.toLowerCase()&&fs.statSync(zipFile).size===zip.bytes);
assert.equal(zip.verified,12);assert.equal(zip.files.length,12);
for(const file of zip.files) {
 assert.equal(sha(P+file.file),file.sha256.toLowerCase(),file.file);
 assert.equal(fs.statSync(P+file.file).size,file.bytes);
}
const runs={};
for (const [f,n] of [['offline-motion',45],['full-scene',20],['final-archive',3]]){
 const a=json(V+f+'-status');
 assert.equal(a.html.toLowerCase(),entry.sha256);assert.equal(a.bundle.toLowerCase(),bundle.sha256);
 assert.equal(a.cases.length,n);assert(a.cases.every(c=>c.exit===0));
 assert.equal(new Set(a.cases.map(c=>c.label)).size,n);runs[f]=a;
}
const noErrors=x=>{assert(!x.errors?.length);assert(!x.bad?.length);assert(!x.rows?.some(r=>r.ok===false));return x};
const checked=f=>noErrors(json(f)),report=(id,mode='after')=>checked(V+mode+'/'+id);
const all=Object.fromEntries('bench cloth water pacing interruptions panel panorama controls recovery touch postures window layout mixed audio'.split(' ').map(k=>[k,report(k)]));
const {bench,cloth,water,pacing,interruptions,panel,panorama,controls,recovery,touch,postures,window:win,layout,mixed,audio}=all;
for (const [a,n] of [[interruptions,15],[controls,12],[recovery,11],[touch,47],[postures,61],[win,13],[layout,18],[audio,39],[report('recovery','offline'),3]])assert.equal(a.rows.length,n);
assert(panorama.result.isolated&&panorama.result.kept);
const okPanels=s=>{assert.equal(s.result.length,4);return s.result.map(r=>{
 const ids=new Set(r.actions.map(e=>e.id));assert.equal(r.actions.length,61);assert.equal(ids.size,40);
 return {screen:[r.w,r.h],clicks:r.actions.length,ids:[...ids]};
})};
const screens=okPanels(panel);
const passAudio=data=>{const proof=data.rows.filter(r=>r.test==='paused zero no overlap').map(r=>r.proof.stats);
 assert.equal(proof.length,3);assert(proof.every(r=>!r.stack&&!r.errors&&!r.stalls&&r.plays>0));return proof};
const music=passAudio(audio);
for(const mode of ['portable','unpacked']){okPanels(report('panel',mode));passAudio(report('audio',mode))}
assert.equal(report('touch','unpacked').rows.length,47);
const mixedViews=mixed.results.map(r=>{assert(!r.fail.length&&!Object.keys(r.issues).length);return {group:r.group,steps:r.steps,actions:r.n,states:r.states}});
assert.equal(mixedViews.length,3);assert.equal(mixedViews.reduce((s,r)=>s+r.actions,0),1080);
const actions=layout.rows.reduce((s,r)=>s+r.count,0);assert.equal(actions,344);assert(layout.rows.every(r=>!r.misses.length&&!r.blocked&&!r.overflow));
const standalone=checked(L+'package/standalone'),portable=checked(L+'portable/standalone'),wall=checked(W+'download'),wallFiles=json(W+'archive-contents');
for(const r of [standalone,portable])assert(r.passed&&!r.externalRequests.length&&r.stopResets);
for(const f of [W+'download-browser.zip',W+'download-offline.zip','dist/downloads/afterglow-wallpaper-x64.zip'])assert.equal(sha(f),wall.hash.toLowerCase());
assert.equal(wallFiles.hash.toLowerCase(),wall.hash.toLowerCase());assert.equal(wallFiles.entries.length,13);assert(wall.ambient);
for(const e of wallFiles.entries)assert.equal(sha(path.join(W+'wallpaper-build',e.path)),e.sha256.toLowerCase());
const stress=checked(L+'suite/stability-check/stability-report'),perf=checked(V+'playback/playback-performance-report');
assert(stress.passed&&perf.passed);assert.deepEqual(stress.toggleStress.initial,stress.toggleStress.after);
const tour=checked(G+'journey-live');assert(!tour.checks.stalls&&!tour.checks.backwards&&tour.checks.ended===1&&tour.state.state==='finished');
const journey={samples:tour.rows.map(r=>({at:r.seconds,month:r.month,value:r.slider})),duration:tour.state.duration,final:tour.state.month,networkRequests:tour.requests,stalls:tour.checks.stalls,reverse:tour.checks.backwards};
const body={turns:checked(G+'fit-study').scan,shoulder:json(G+'shoulder-flow').summary,stride:checked(G+'natural-stride').summary,loupe:checked(W+'stance/loupe').passed,comparison:checked(G+'compare-view')};
assert(body.loupe&&body.shoulder.openTorso===0&&body.shoulder.noBridge===0&&body.stride.seam===0);
const old=report('bench','before'),times=bench.results.map((r,i)=>{
 const prev=old.results[i];assert(prev.id===r.id&&prev.mode===r.mode&&r.num>50);
 return {id:r.id,mode:r.mode,samples:r.num,fps:r.fps,average:[prev.avg,r.avg],p95:[prev.p95,r.p95],gap95:r.gap95,worstGap:r.worst,overBudget:r.overBudget};
});
assert.equal(times.length,10);assert.equal(cloth.res.frames,604);assert.equal(cloth.res.pixels+cloth.res.alpha,0);
assert.equal(water.res.pixels+water.res.colours,0);assert.equal(pacing.res.comparisons,350);assert.equal(pacing.res.diffFrames,0);
const avg120=[0,1].map(i=>{const a=pacing.res.runs.filter(r=>r.rate===120);return a.reduce((s,r)=>s+r.pair[i].p95,0)/a.length});
const endurance=checked(V+'endurance');
assert(endurance.passed&&endurance.stopped&&endurance.stats.loops===1);
assert(endurance.screens.every(x=>x.active&&x.ready==='ready'&&x.track==='winter'&&x.rate===1));
const events=endurance.stats.media,loopWait=events.findIndex(e=>e.t==='waiting'&&e.elapsed>0);
const waitLength=loopWait<0?null:1000*(events.slice(loopWait+1).find(e=>e.t==='playing').elapsed-events[loopWait].elapsed);
const summary={endurance,waitLengthMs:waitLength,date:'2026-12-25',marker,entry,bundle,zip,viewer:[artifact(P+'转身逐帧对照.html'),artifact(P+'面向夕阳-逐帧慢放.html')],
 official,runs,standalone,portable,wall,wallFiles,body,journey,music,stress,perf,times,avg120,
 exact:{poses:cloth.res,water:water.res,waves:pacing.res},panorama:panorama.result,controls:{screens,actions,mixedViews},
 limits:['Microsoft Edge 无头浏览器，触控与方向受控仿真。','未运行 Windows 本机启动器。','计时依赖设备和负载，不能作为实机帧率保证。']};
const human=`余晖 · 四季漫步    本地后台测试版    2026.12.25

双击「${html}」开始。展开右上角「…」，点双滑杆打开后台。小屏可勾选「触发后收起」。
未更新公网，未发送给 DeepSeek。压缩包仅含本地预览所需文件，复核报告和转身对照页放在工程旁边。

建议亲手试的五件事
1. 快速轻按方向键。再试试蹲下、独坐或靠肩时只点一下方向键，观察起身后的第一步。
2. 走向长凳时点「取消入座」，或起身时点「坐回去」。神秘伙伴在场时女孩会靠肩。
3. 轻点湖面，水波随落点散开。冬天等湖水冻结再点，冰上会短暂闪过霜花。沉浸时第一下用于唤回控件。
4. 在后台试试春蝶、跳鱼和锦鲤，连点放飞、猫跳和阵风。切回单季时看冬季座面压雪是否还在。
5. 拖动季节条后按方向键行走，或用 Tab 聚焦滑块并用键盘调节季节。打开人物卡播放歌曲，再试四季同屏。

人物与场景
转身共检查 ${body.turns.turns} 轮 ${body.turns.frames} 帧。肩袖检查取 ${body.shoulder.poses} 个姿态，肩袖连接缺失 ${body.shoulder.noBridge}，躯干断口 ${body.shoulder.openTorso}。漫步检查取 ${body.stride.frames} 帧。姿势的主观观感可在「转身逐帧对照.html」和「面向夕阳-逐帧慢放.html」查看。
春季花海、花丛微风、凤蝶访花与落发、夏季荷叶和荷花、锦鲤弧线转向和水下遮挡、秋季雨叶、冬雾与化雪、长凳及日落影子、气球和猫均有专项或组合检查。四季各自保留座面压雪，冰雪画面资源按需创建。

交互与恢复
26 项原有检查和 45 项离线专项通过。另跑 20 项场景与故障检查，最终解压目录再跑 3 项检查。各组含重复验证。
后台 40 种操作分 4 种视口检查，共 244 次点按。18 种布局核对 ${actions} 处命中位置。桌面、手机竖屏和横屏共执行 1080 次组合操作。
模拟前后台、图层丢失、资源失败后联网、切屏和窗口拒绝等情况。模拟运行 ${stress.browserSimulatedMinutes} 分钟、${stress.toggleStress.toggles} 次切换，画布创建数 ${stress.toggleStress.initial.created} → ${stress.toggleStress.after.created}，页面节点数 ${stress.toggleStress.initial.nodes} → ${stress.toggleStress.after.nodes}。
播放进度实测约 ${journey.duration.toFixed(2)} 秒，春、夏、秋、冬依次经过约 0、30、60、90 秒，曲终停在冬天。三种视口做了 39 项音频检查。人物卡按单季换歌，四季同屏沿用秋季曲目。压测期间未记录双轨重叠或媒体停滞事件。\n从最终解压目录启动，冬季歌曲以正常速度实播 ${endurance.screens.at(-1).elapsed.toFixed(1)} 秒。期间漫步、靠肩、起身并点击湖面，曲终自然循环 ${endurance.stats.loops} 次，停止后回到开头，未发生页面报错。曲尾回跳时触发了 ${endurance.stats.waits} 次 waiting 事件，计时约 ${waitLength?.toFixed(1)??0} 毫秒后恢复 playing。上述数据取自浏览器事件，未做扬声器听测。

绘制耗时
同设备、同脚本对照。人物绘制抽样 ${cloth.res.frames} 个姿态，优化前后像素差为零，平均耗时 ${cloth.res.avg[0].toFixed(2)} → ${cloth.res.avg[1].toFixed(2)} 毫秒。
镜头移动时只更新受影响的湖面颜色，局部计算平均 ${water.res.avg[0].toFixed(2)} → ${water.res.avg[1].toFixed(2)} 毫秒。水面分段计算后仅提交整幅结果，在五种采样频率下对比 ${pacing.res.comparisons} 组画面，差异 ${pacing.res.diffFrames} 组。
120 Hz 模拟时钟下，三轮水面计算的第 95 百分位耗时平均 ${avg120[0].toFixed(2)} → ${avg120[1].toFixed(2)} 毫秒。下表为整个场景绘制的第 95 百分位耗时，单位为毫秒，越低越好。
${times.map(r=>({spring:'春季',summer:'夏季',autumn:'秋季',winter:'冬季',wide:'同屏'}[r.id])+'  '+(r.mode==='travel'?'行走':'静止')+'    '+r.p95[0].toFixed(1)+' → '+r.p95[1].toFixed(1)).join('\n')}
单次采样有波动。冬季静止时本次略高，行走时持平。实机流畅度还取决于设备、屏幕刷新率和负载。

交付核验
${zip.file} 共 ${zip.verified} 个文件，逐项解压校验。入口拍照输出 ${portable.savedPicture.join(' × ')}，离线检测对外请求数为 ${portable.externalRequests.length}。壁纸包从网页与离线入口各下载一次，13 个文件逐个核对。
浏览器为本机 Microsoft Edge。触摸、横竖屏、部分窗口接口和长时间场景使用仿真。原生启动器本轮未执行，壁纸检查范围为下载、包内容与浏览器渲染。
主入口 SHA256  ${entry.sha256}
压缩包 SHA256  ${zip.sha256.toLowerCase()}
完整数据可看「本地交付检查.json」及「工程/verification/whole-20261225」。`;
const out=(file,content)=>fs.writeFileSync(path.join(local,file),content+'\n','utf8');
out('检查结果.txt','\uFEFF'+human);
out('本地交付检查.json',JSON.stringify(summary,null,2));
console.log('Local build verified',zip.verified,entry.sha256,zip.bytes,zip.sha256);
