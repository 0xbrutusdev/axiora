import {renderDocs} from '../src/docs.mjs';
import {brand} from '../src/brand.mjs';
import {cp,mkdir,readFile,writeFile,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
const configuredContractAddress=(process.env.NEXT_PUBLIC_AXR_CONTRACT_ADDRESS??'').trim();
const contractAddress=configuredContractAddress||'0xdd7Bc45a26eC3cf15B3fd28a0666Be9b3688a50A';
if(contractAddress&&!/^0x[a-fA-F0-9]{40}$/.test(contractAddress))throw Error('NEXT_PUBLIC_AXR_CONTRACT_ADDRESS must be an EVM address with 0x followed by 40 hexadecimal characters');
function renderConfiguredDocs(address){
 let html=renderDocs();
 if(!address)return html;
 const escaped=address.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const short=`${address.slice(0,6)}…${address.slice(-4)}`;
 return html
  .replace('<strong>CA: coming soon</strong>',`<code class="contract-address" style="font-size:12px;overflow-wrap:anywhere">${escaped}</code>`)
  .replace('<span class="doc-pill">Not available yet</span>','<span class="doc-pill">Published</span>')
  .replace('The AXR contract address is coming soon. Official updates are shared through',`The official AXR contract address is <code class="contract-address">${escaped}</code>. Verify it through official channels before interacting with it. Updates are shared through`)
  .replace('No public contract address is provided here.','The address is shown for reference only. Verify it through official channels before sending assets.')
  .replace("AXR's contract address is coming soon;","The published AXR address is shown in the token section;")
  .replaceAll('CA: coming soon',`CA: ${short}`);
}
const root=path.resolve('dist');
await mkdir(root,{recursive:true});
await cp('reference/dist',root,{recursive:true});
await mkdir('dist/fork',{recursive:true});
await cp('data','dist/data',{recursive:true});
await cp('src/brand','dist/brand',{recursive:true});
for(const name of ['demo-model.js','wallet.js','market-menu.js','runtime.js','live-market-data.js','fork.css','docs.css','docs.js','app.css'])await cp(`src/${name}`,`dist/fork/${name}`);
const seed={};for(const name of ['markets','health','treasury','stats','capture'])seed[name]=JSON.parse(await readFile(`data/${name}.json`,'utf8'));
seed.vol={};for(const market of seed.markets.data){try{seed.vol[market.symbol]=JSON.parse(await readFile(`data/vol-${encodeURIComponent(market.symbol)}.json`,'utf8')).data??[];}catch{seed.vol[market.symbol]=[];}}
await writeFile('dist/fork/seed.js','window.__YUTORI_DATA__='+JSON.stringify(seed).replaceAll('<','\\u003c')+';');
async function walk(dir){const out=[];for(const entry of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);out.push(...entry.isDirectory()?await walk(p):[p]);}return out;}
let hooks=0,balances=0;
for(const file of await walk(root)){
 if(!/\.(html|js|css)$/.test(file))continue;
 let source=await readFile(file,'utf8');
 if(file.endsWith('.css'))source=source.replaceAll('url(/assets/home/cloud-bank.png)','linear-gradient(#0000,#000)');
 if(file.endsWith('.js')&&file.includes(`${path.sep}_next${path.sep}`)){
  source=source.replaceAll('https://engine-production-d9a23d08.up.railway.app','/demo-engine');
  // The captured engine hook is a final export; keep all shared math/formatting exports.
  const start='"useEngine",0,function(){',end='}],14118)}]);';
  const index=source.indexOf(start),last=source.indexOf(end,index);
  if(index>=0){if(last<0)throw Error('Engine export boundary changed');source=source.slice(0,index)+start+'return window.YutoriDemo.useEngine(s)'+source.slice(last);hooks++;}
  // Replace the one UI balance hook, which would otherwise invoke an RPC client.
  const bStart='let a=function(e){let[t,a]=(0,s.useState)({usdc:null,hype:null,ytr:null})',bEnd='}(e),[n,r]=(0,s.useState)(!1)';
  const bi=source.indexOf(bStart),be=source.indexOf(bEnd,bi);
  if(bi>=0){if(be<0)throw Error('Balance hook boundary changed');source=source.slice(0,bi)+'let a=window.YutoriDemo.useBalances(s,e),[n,r]=(0,s.useState)(!1)'+source.slice(be+bEnd.length);balances++;}
  source=source.replace('await p.open({symbol:e.symbol','await p.open({demoVol:n.vol,symbol:e.symbol');
 }
 if(file.endsWith('index.html')){
  const injection='<link rel="stylesheet" href="/fork/fork.css"><script src="/fork/seed.js"></script><script src="/fork/demo-model.js"></script><script src="/fork/wallet.js"></script><script src="/fork/runtime.js"></script><script src="/fork/live-market-data.js"></script><script src="/fork/market-menu.js" defer></script>';
  // Meta CSP also applies when served by a plain static host.
  const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\' \'unsafe-eval\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; font-src \'self\' data:; connect-src \'self\' https://api.hyperliquid.xyz wss://api.hyperliquid.xyz; frame-src \'self\'; worker-src \'self\' blob:; object-src \'none\'; base-uri \'self\'; form-action \'self\'">';
  source=source.replace('<head>','<head>'+csp+injection);
  source=source.replace(/<link[^>]+rel="canonical"[^>]*>/g,'');
 }
 await writeFile(file,brand(source,file,contractAddress));
}
if(hooks!==1||balances!==1)throw Error(`Expected one engine and balance patch; got ${hooks}, ${balances}`);
await writeFile('dist/docs/index.html',renderConfiguredDocs(contractAddress));
for(const [source,target] of [['favicon.svg','favicon.svg'],['favicon.ico','favicon.ico'],['icon-16.png','favicon-16x16.png'],['icon-32.png','favicon-32x32.png'],['icon-180.png','apple-icon-180x180.png'],['icon-192.png','android-icon-192x192.png'],['icon-512.png','android-icon-512x512.png']])await cp('src/brand/'+source,'dist/'+target);
await writeFile('dist/manifest.json',JSON.stringify({name:'AXIORA',short_name:'AXIORA',description:'Perp-powered options. Define your risk. Keep the upside.',start_url:'/',display:'standalone',background_color:'#f0f4e9',theme_color:'#103c2d',icons:[{src:'/android-icon-192x192.png?v=axr-2',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/android-icon-512x512.png?v=axr-2',sizes:'512x512',type:'image/png',purpose:'any'}]},null,2));
await writeFile('dist/_headers','/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n');
console.log(`Built five routes, ${seed.markets.data.length} markets, isolated engine, and captured animations.`);
