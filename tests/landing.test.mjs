import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('landing calculator updates calls and puts across captured assets and rejects invalid budgets',async()=>{
 const seed={};for(const key of ['markets','capture','treasury'])seed[key]=JSON.parse(await readFile(`data/${key}.json`,'utf8'));
 seed.vol={};for(const symbol of ['BTC','ETH','SOL','HYPE'])seed.vol[symbol]=JSON.parse(await readFile(`data/vol-${symbol}.json`,'utf8')).data;
 const fields={asset:'BTC',side:'call',days:'7',budget:'500',strike:'100'},nodes=new Map(),events={};let valid=true;
 const element=()=>({textContent:'',value:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;},replaceChildren(){},append(){},addEventListener(k,fn){events[k]=fn;}});
 const document={querySelector(selector){if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);},createElement:element,head:{append(){}}};
 document.getElementById=id=>document.querySelector('#'+id);
 const form=document.querySelector('#sim-form');form.checkValidity=()=>valid;
 const context=vm.createContext({document,window:{__YUTORI_DATA__:seed},matchMedia:()=>({matches:true}),FormData:class{get(k){return fields[k];}},Intl,Date,setTimeout(){}});
 vm.runInContext(await readFile('src/demo-model.js','utf8'),context);
 vm.runInContext(await readFile('src/landing.js','utf8'),context);
 assert.equal(document.querySelector('#protocol-volume').textContent,'$5,553.20');
 assert.equal(document.querySelector('#protocol-fees').textContent,'$2.90');
 assert.equal(document.querySelector('#protocol-burned').textContent,'1,222.58 YTR');
 for(const asset of ['BTC','ETH','SOL','HYPE'])for(const side of ['call','put'])for(const days of ['1','7','14','30']){
  Object.assign(fields,{asset,side,days});events.input();
  const exposure=document.querySelector('#quote-exposure').textContent;
  assert.equal(exposure.startsWith('-'),side==='put');
  assert.doesNotMatch(document.querySelector('#payoff-path').attrs.d,/NaN|Infinity/);
  assert.match(document.querySelector('#payoff-title').textContent,new RegExp(`${asset} ${side}, ${days} days`));
  assert.match(document.querySelector('#sim-note').textContent,/captured volatility/);
 }
 fields.budget='1000';events.input();assert.equal(document.querySelector('#quote-budget').textContent,'$1,000');
 valid=false;events.input();assert.equal(document.querySelector('#quote-premium').textContent,'—');assert.equal(document.querySelector('#payoff-path').attrs.d,'');
});
