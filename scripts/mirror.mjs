import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
const origin='https://yutori.trade';
const root=path.resolve('dist');
const seen=new Set(), queue=['/','/terminal','/stake','/docs','/stats','/brand/cyanotype.html','/manifest.json','/favicon.ico'];
function enqueue(s){s=s.replaceAll('\\/','/');if(s.startsWith('/_next/')||s.startsWith('/assets/')||s.startsWith('/brand/')||s.match(/^\/[\w-]+\.(png|svg|ico)$/))if(!seen.has(s))queue.push(s);}
function scan(text){for(const m of text.matchAll(/(?:src|href)=["']([^"']+)["']/g))enqueue(m[1]);for(const m of text.matchAll(/["'`(](\/(?:_next|assets|brand)\/[^\s"'`<>\\)]+)/g))enqueue(m[1]);for(const m of text.matchAll(/url\(["']?([^\s"')]+)["']?\)/g)){const u=m[1];if(u.startsWith('/'))enqueue(u);else if(u.startsWith('../media/'))enqueue('/_next/static/media/'+u.slice(9));}}
let failures=[];
async function download(url){seen.add(url);try{const res=await fetch(origin+url);if(!res.ok)throw Error(res.status);let body=Buffer.from(await res.arrayBuffer());let type=res.headers.get('content-type')||'';if(/text|javascript|json/.test(type))scan(body.toString());const clean=url.split('?')[0];const file=clean==='/'?'index.html':!path.extname(clean)?clean.slice(1)+'/index.html':clean.slice(1);const target=path.resolve(root,file);if(!target.startsWith(root+path.sep))throw Error('Unsafe path');await mkdir(path.dirname(target),{recursive:true});await writeFile(target,body);}catch(e){failures.push({url,error:String(e)});}}
while(queue.length){const batch=[...new Set(queue.splice(0,12))].filter(x=>!seen.has(x));await Promise.all(batch.map(download));if(seen.size%30<12)console.log(`${seen.size} public assets inspected; ${queue.length} queued`);}
await writeFile('mirror-report.json',JSON.stringify({origin,downloaded:seen.size,failures},null,2));
console.log(JSON.stringify({downloaded:seen.size,failures}));
