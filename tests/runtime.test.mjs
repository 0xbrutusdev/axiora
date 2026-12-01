import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

test('runtime serves captured data locally, blocks production requests and exposes compatible hooks',async()=>{
 const seed={vol:{}};for(const name of ['markets','health','treasury','stats','capture'])seed[name]=JSON.parse(await readFile(`data/${name}.json`,'utf8'));
 const values=new Map(),requests=[],effects=[],listeners=[];
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const context=vm.createContext({console,URL,Response,Request,Date,JSON,Math,Promise,Set,Map,structuredClone,crypto:globalThis.crypto,localStorage:storage,location:{origin:'http://local.test',href:'http://local.test/terminal',pathname:'/terminal'},setInterval:()=>0,
  document:{addEventListener:()=>{}},addEventListener:()=>{},__YUTORI_DATA__:seed,
  fetch:async(...args)=>{requests.push(args);return new Response('{"data":[]}');}
 });
 context.window=context;
 for(const name of ['demo-model.js','wallet.js','runtime.js'])vm.runInContext(await readFile(`src/${name}`,'utf8'),context);
 const markets=await context.fetch('/api/markets').then(r=>r.json());assert.equal(markets.data.length,49);assert.equal(requests.length,0);
 const health=await context.fetch('/demo-engine/health').then(r=>r.json());assert.equal(health.data.network,'paper');assert.equal(health.data.token.chainId,31337);
 await context.fetch('/api/candles?symbol=HYPE&interval=1h');assert.equal(requests[0][0],'/data/candles-HYPE-1h.json');
 await context.fetch('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'candleSnapshot'})});
 await context.fetch('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'metaAndAssetCtxs',dex:'xyz'})});
 await assert.rejects(context.fetch('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'order'})}),/External/);
 await assert.rejects(context.fetch('https://engine-production-d9a23d08.up.railway.app/health'),/External/);
 await assert.rejects(context.fetch('https://rpc.elysium.kinetiq.xyz',{method:'POST'}),/External/);
 await assert.rejects(context.fetch('/anything',{method:'POST'}),/writes/);
 const React={useState:x=>[x,()=>{}],useEffect:fn=>effects.push(fn)};
 const hook=context.YutoriDemo.useEngine(React);assert.equal(hook.user,null);assert.equal(hook.wallet,null);assert.equal(hook.ready,false);
 for(const name of ['open','close','stake','depositFuel','withdrawFuel','requestExit','withdrawStake','claimRewards','connect','disconnect'])assert.equal(typeof hook[name],'function');
 assert.equal(await hook.open({}),false);assert.equal(context.YutoriDemo.model.snapshot().positions.length,0);
 assert.equal(health.data.token.addresses.testToken,true);
});
