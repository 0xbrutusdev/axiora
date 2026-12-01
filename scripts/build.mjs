import {cp,mkdir,readFile,writeFile,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {buildDocs} from './docs-page.mjs';
const root=path.resolve('dist');
await mkdir(root,{recursive:true});
await cp('reference/dist',root,{recursive:true});
await mkdir('dist/fork',{recursive:true});
await cp('data','dist/data',{recursive:true});
for(const name of ['demo-model.js','runtime.js','fork.css','landing.css','landing.js','sculpture.js','mark.svg','brand.css'])await cp(`src/${name}`,`dist/fork/${name}`);
await cp('src/fonts','dist/fork/fonts',{recursive:true});
await cp('src/typography.css','dist/fork/typography.css');
for(const name of ['docs.css','docs.js'])await cp(`src/${name}`,`dist/fork/${name}`);
for(const name of ['entrance.css','entrance.js'])await cp(`src/${name}`,`dist/fork/${name}`);
for(const name of ['fonts.css','editorial.css'])await cp(`src/${name}`,`dist/fork/${name}`);
await cp('src/landing-v2.css','dist/fork/landing-v2.css');
await mkdir('dist/fork/vendor',{recursive:true});
for(const [from,to] of [['three/build/three.module.js','three.js'],['three/build/three.core.js','three.core.js'],['gsap/dist/gsap.min.js','gsap.js'],['gsap/dist/ScrollTrigger.min.js','ScrollTrigger.js'],['lenis/dist/lenis.js','lenis.js']])await cp(`node_modules/${from}`,`dist/fork/vendor/${to}`);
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
  const injection='<link rel="stylesheet" href="/fork/fork.css"><script src="/fork/seed.js"></script><script src="/fork/demo-model.js"></script><script src="/fork/runtime.js"></script>';
  // Meta CSP also applies when served by a plain static host.
  const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\' \'unsafe-eval\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; font-src \'self\' data:; connect-src \'self\'; frame-src \'self\'; worker-src \'self\' blob:; object-src \'none\'; base-uri \'self\'; form-action \'self\'">';
  source=source.replace('<head>','<head>'+csp+injection);
  source=source.replace('</head>','<link rel="stylesheet" href="/fork/brand.css"><link rel="stylesheet" href="/fork/fonts.css"></head>');
  source=source.replace(/<link[^>]+rel="canonical"[^>]*>/g,'');
 }
 await writeFile(file,source);
}
if(hooks!==1||balances!==1)throw Error(`Expected one engine and balance patch; got ${hooks}, ${balances}`);
await writeFile('dist/index.html',await readFile('src/landing.html','utf8'));
await writeFile('dist/docs/index.html',buildDocs(await readFile('reference/dist/docs/index.html','utf8'),seed.treasury));
await writeFile('dist/_headers','/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n');
console.log(`Built five routes, ${seed.markets.data.length} markets, isolated engine, and captured animations.`);
