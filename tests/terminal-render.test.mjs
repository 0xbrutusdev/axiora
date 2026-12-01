import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as React from 'react';
import * as jsx from 'react/jsx-runtime';
import {renderToString} from 'react-dom/server';

// Render the actual captured terminal, using its local adapter and snapshots.
// Header and wallet-library imports are isolated; no browser or RPC is involved.
function fixture(){
 const seed={vol:{}};for(const key of ['markets','health','treasury','stats','capture'])seed[key]=JSON.parse(readFileSync(`data/${key}.json`,'utf8'));
 seed.vol.HYPE=JSON.parse(readFileSync('data/vol-HYPE.json','utf8')).data;
 const registry=new Map(),cache=new Map(),values=new Map();let mounted=false;
 const context=vm.createContext({console,URL,Response,Request,Date,JSON,Math,Promise,Set,Map,structuredClone,crypto:globalThis.crypto,
  localStorage:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)},
  location:{origin:'http://local.test',href:'http://local.test/terminal',pathname:'/terminal'},setInterval:()=>0,
  document:{addEventListener(){}},addEventListener(){},__YUTORI_DATA__:seed,
  fetch:async()=>{throw Error('Render must not make network requests');}
 });
 let walletAddress=null;const account='0x1111111111111111111111111111111111111111';
 context.AxioraWallet={createController:()=>({get address(){return walletAddress;},subscribe(){},disconnect(){walletAddress=null;},cancelPending(){}})};
 context.window=context;
 context.TURBOPACK={push(args){for(let index=1;index<args.length;){const ids=[];while(typeof args[index]!=='function'&&index<args.length)ids.push(args[index++]);const factory=args[index++];for(const id of ids)registry.set(id,factory);}}};
 for(const name of ['demo-model.js','runtime.js'])vm.runInContext(readFileSync(`src/${name}`,'utf8'),context);
 for(const name of ['40ls0_1417bru.js','3jxmbho4-byt8.js'])vm.runInContext(readFileSync(`dist/_next/static/chunks/${name}`,'utf8'),context);
 cache.set(71645,React);cache.set(43476,jsx);
 cache.set(56790,{AppHeader:({children})=>React.createElement('header',null,children)});
 cache.set(47167,{default:{env:{}}});
 for(const id of [9682,85973,10163])cache.set(id,{});
 cache.set(37195,{parseAbi:value=>value});
 const engineSource=readFileSync('dist/_next/static/chunks/3mdz6c-znh1lw.js','utf8');
 const amountSource=engineSource.match(/"amount",0,(function\(e\)\{[\s\S]+?\}),"chainFor"/);
 assert(amountSource,'Captured amount helper changed');
 cache.set(14118,{amount:vm.runInContext('('+amountSource[1]+')',context),useEngine:()=>context.YutoriDemo.useEngine(mounted?{...React,useState:initial=>initial===false?[true,()=>{}]:React.useState(initial)}:React),chainFor:()=>({})});
 function load(id){
  if(cache.has(id))return cache.get(id);
  const exports={};cache.set(id,exports);assert(registry.has(id),`Missing captured module ${id}`);
  registry.get(id)({i:load,s:entries=>{for(let index=0;index<entries.length;index+=3)exports[entries[index]]=entries[index+2];}});
  return exports;
 }
 const shared=load(98030);
 shared.useMarkets=()=>seed.markets.data;
 shared.useCandles=()=>JSON.parse(readFileSync('data/candles-HYPE-1h.json','utf8')).data;
 shared.useVol=()=>seed.vol.HYPE;
 const {Terminal}=load(43809);
 return {model:context.YutoriDemo.model,connect(){walletAddress=account;context.YutoriDemo.model.connect();},disconnect(){walletAddress=null;context.YutoriDemo.model.disconnect();},mount(){mounted=true;},render:()=>renderToString(React.createElement(Terminal))};
}

test('captured terminal renders before and after connecting and across staking tiers',()=>{
 const app=fixture();
 assert.match(app.render(),/Strikes/);
 app.mount();assert.match(app.render(),/Connect a wallet/);
 app.connect();
 assert.match(app.render(),/Vol cushion/);
 assert.equal(app.model.account().tier.realizedMarkup,1.25);
 app.model.stake(10000);assert.match(app.render(),/Vol cushion/);
 assert.equal(app.model.account().tier.realizedMarkup,1.15);
 app.model.stake(100000);assert.match(app.render(),/Vol cushion/);
 assert.equal(app.model.account().tier.realizedMarkup,1.1);
 app.disconnect();assert.match(app.render(),/Connect a wallet/);
});
