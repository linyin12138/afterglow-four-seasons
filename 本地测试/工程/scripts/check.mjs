import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const commands=[...fs.readdirSync(path.join(root,'dist')).filter(f=>f.endsWith('.js')).map(f=>['--check',path.join(root,'dist',f)]),...fs.readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('.cjs')).map(f=>[path.join(root,'tests',f)])];
for(const args of commands){const result=spawnSync(process.execPath,args,{stdio:'inherit',cwd:root});if(result.status!==0)process.exit(result.status||1);}console.log('All checks passed.');
