import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {fileURLToPath,pathToFileURL} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright'),base=process.env.AFTERGLOW_URL||'http://localhost:4175/';
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
try{const p=await browser.newPage(),html=await fs.readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 await p.route('https://analytics.example.test/probe.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__thirdPartyExecuted=true;'}));
 await p.route(base,r=>r.fulfill({contentType:'text/html',body:html.replace('</body>','<script type="module" src="https://analytics.example.test/probe.js"></script></body>')}));
 await p.goto(base);await p.waitForFunction(()=>document.body.dataset.sceneState==='ready');await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>window.__thirdPartyExecuted===true),false,'hosted build must block injected third-party JS');
 const offline=await browser.newPage();await offline.goto(pathToFileURL(fileURLToPath(new URL('../余晖-离线预览.html',import.meta.url))).href);await offline.waitForFunction(()=>document.body.dataset.sceneState==='ready');
 await offline.locator('#detail').click();await offline.locator('#mystery-toggle').click();await offline.waitForFunction(()=>document.body.dataset.companionId==='mystery');await offline.locator('#song-toggle').click();await offline.waitForFunction(()=>{const a=document.querySelector('#scene-music');return !a.paused&&a.readyState>=2;});
 console.log('Passed: external injected script blocked, hosted scene ready, offline inline scene/companion/music remain functional.');
}finally{await browser.close();}
