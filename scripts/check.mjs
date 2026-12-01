import {readFile,readdir,access} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
const root=path.resolve('dist'),missing=new Set();let scripts=0;
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);out.push(...e.isDirectory()?await walk(p):[p]);}return out;}
for(const file of await walk(root)){
 if(!/\.(html|css|js)$/.test(file))continue;
 const text=await readFile(file,'utf8');
 if(file.endsWith('.js')){if(file.endsWith('vendor'+path.sep+'three.js')||file.endsWith('vendor'+path.sep+'three.core.js')){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(result.status!==0)throw Error(result.stderr);}else new vm.Script(text,{filename:file});scripts++;}
 if(!/\.(html|css)$/.test(file))continue;
 const refs=[...text.matchAll(/(?:src|href)=["']([^"']+)["']/g),...text.matchAll(/url\(["']?([^\s"')]+)["']?\)/g)];
 for(const m of refs){const ref=m[1];if(/^(https?:|data:|blob:|mailto:|#|%23)/.test(ref)||ref.includes('favicon.ico?'))continue;
  const url=ref.split('?')[0];if(!url)continue;
  const p=url.startsWith('/')?path.join(root,url):path.resolve(path.dirname(file),url);
  try{await access(p);}catch{missing.add(path.relative(root,p));}
 }
}
const capture=JSON.parse(await readFile('data/capture.json','utf8'));
if(capture.failures.length)throw Error('Missing market snapshots: '+JSON.stringify(capture.failures));
if(missing.size)throw Error('Missing assets: '+[...missing].join(', '));
console.log(`Parsed ${scripts} JavaScript assets; all rendered local asset references and ${capture.markets} market snapshots verified.`);
