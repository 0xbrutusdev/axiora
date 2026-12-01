import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/live-market-data.js',import.meta.url),'utf8');
const markets=JSON.parse(readFileSync(new URL('../data/markets.json',import.meta.url),'utf8')).data;
const context={};
vm.runInNewContext(source,context);
const {assetName}=context.AxioraLiveMarkets;

test('all supported markets map to unique Hyperliquid symbols',()=>{
 const names=markets.map(assetName);
 assert.equal(new Set(names).size,markets.length);
 assert.ok(names.includes('BTC'));
 assert.ok(names.includes('HYPE'));
 assert.ok(names.includes('xyz:NVDA'));
 assert.ok(names.includes('xyz:GOLD'));
});

test('live market updates refresh every duplicate homepage ticker entry',()=>{
 const createTicker=symbol=>{
  const price={textContent:'67.34'},classes=new Set(['ax-positive']);
  const percent={textContent:'+1.64%',classList:{toggle(name,active){if(active)classes.add(name);else classes.delete(name);}}};
  return {price,percent,getAttribute:name=>name==='data-market-symbol'?symbol:null,querySelectorAll:()=>[price,percent]};
 };
 const tickers=[createTicker('HYPE'),createTicker('HYPE'),createTicker('BTC')];
 const callbacks={};
 const socket={readyState:1,addEventListener:(name,callback)=>{callbacks[name]=callback;},send(){}};
 class WebSocketMock{static OPEN=1;constructor(){return socket;}}
 const context={
  WebSocket:WebSocketMock,
  document:{
   readyState:'loading',
   addEventListener:(name,callback)=>{callbacks[name]=callback;},
   querySelector:()=>null,
   querySelectorAll:()=>tickers
  },
  __YUTORI_DATA__:{markets:{data:markets}},
  addEventListener(){},
  dispatchEvent(){},
  CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},
  fetch:async()=>({ok:true,json:async()=>[{universe:[]},[]]}),
  requestAnimationFrame(){return 1;},
  setInterval(){return 1;},
  setTimeout(){return 1;},
  console
 };
 vm.runInNewContext(source,context);
 callbacks.DOMContentLoaded();
 callbacks.open();
 callbacks.message({data:JSON.stringify({channel:'activeAssetCtx',data:{coin:'HYPE',ctx:{markPx:'70',prevDayPx:'65'}}})});
 for(const ticker of tickers.slice(0,2)){
  assert.equal(ticker.price.textContent,'70');
  assert.equal(ticker.percent.textContent,'+7.69%');
 }
 assert.equal(tickers[2].price.textContent,'67.34');
});
