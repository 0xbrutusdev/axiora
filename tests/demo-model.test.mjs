import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/demo-model.js';
const {createModel,option,KEY,DAY}=globalThis.YutoriDemoModel;
function fixture(){
 const values=new Map();let time=1796083200000,n=0;
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const config={storage,markets:[{symbol:'HYPE',mark:40,maxLeverage:10}],now:()=>time,uuid:()=>`0000000${++n}-0000-4000-8000-000000000000`};
 const model=createModel(config);model.connect();
 return {model,storage,config,advance:days=>{time+=days*DAY;}};
}
const order={symbol:'HYPE',side:'call',moneyness:1,days:7,budget:150,margin:'isolated',leverage:5,hardFloor:true};
test('Black-Scholes put-call parity and delta bounds',()=>{
 for(const spot of [20,40,80])for(const vol of [.2,.8,1.5]){
  const call=option('call',spot,40,7/365,vol),put=option('put',spot,40,7/365,vol);
  assert.ok(Math.abs(call.price-put.price-(spot-40))<1e-8);
  assert.ok(call.delta>=0&&call.delta<=1);assert.ok(put.delta>=-1&&put.delta<=0);
 }
});
test('opening reserves budget, burns fuel and charges cover; closing releases balance once',()=>{
 const {model}=fixture(),before=model.snapshot();const p=model.open(order),opened=model.snapshot();
 assert.equal(opened.usdc,9850);assert.ok(opened.fuel<before.fuel-150*.02/.0012);assert.equal(opened.ytr,before.ytr);
 assert.ok(p.held>0);assert.equal(p.log[0].text,'Opened in demo mode');
 assert.throws(()=>model.open(order),/already an open/);
 model.close(p.id);const after=model.snapshot().usdc;
 assert.ok(Math.abs(after-10000)<1e-7);model.close(p.id);assert.equal(model.snapshot().usdc,after);
});
test('put has negative delta, expiry settles and cannot lose beyond budget',()=>{
 const {model,advance}=fixture();const p=model.open({...order,side:'put'});assert.ok(p.held<0);
 advance(8);model.settle();const settled=model.snapshot().positions[0];
 assert.equal(settled.status,'closed');assert.equal(settled.closeReason,'expiry');assert.equal(settled.pnl,-150);assert.equal(model.snapshot().usdc,9850);
});
test('live market marks update open-position value and closing price',()=>{
 const {model,config}=fixture(),p=model.open(order);
 assert.equal(model.updateMarketMarks({HYPE:45}),true);
 assert.equal(config.markets[0].mark,45);
 assert.equal(p.lastMark,45);
 assert.equal(p.pnl,p.units*option('call',45,p.strike,7/365,p.vol).price-p.budget-p.fees);
 model.close(p.id);
 assert.equal(model.snapshot().positions[0].lastMark,45);
 assert.equal(model.updateMarketMarks({HYPE:0}),false);
});
test('validates disconnected, invalid and unaffordable orders without changing balances',()=>{
 const {model}=fixture();const before=JSON.stringify(model.snapshot());
 for(const change of [{budget:NaN},{budget:Infinity},{budget:-5},{budget:10001},{moneyness:1.3},{days:31},{days:-1},{expiry:0},{leverage:50},{margin:'other'},{side:'sell'}])assert.throws(()=>model.open({...order,...change}));
 assert.equal(JSON.stringify(model.snapshot()),before);model.disconnect();assert.throws(()=>model.open(order),/Connect/);
});
test('staking, tier, delayed exit, fuel transfers and claims conserve local balances',()=>{
 const {model,advance}=fixture();const start=model.snapshot();
 model.stake(100000);assert.equal(model.account().tier.name,'core');assert.equal(model.snapshot().ytr,start.ytr-100000);
 model.requestExit(100000);assert.throws(()=>model.withdrawStake(),/not ready/);assert.throws(()=>model.requestExit(1),/pending/);
 advance(7);model.withdrawStake();assert.equal(model.snapshot().staked,0);assert.equal(model.snapshot().ytr,start.ytr);
 model.depositFuel(300);model.withdrawFuel(300);assert.equal(model.snapshot().ytr,start.ytr);assert.equal(model.snapshot().fuel,start.fuel);
 model.claimRewards();assert.equal(model.snapshot().hype,start.hype+start.rewardsHype);assert.equal(model.account().rewardsHype,0);
 assert.throws(()=>model.depositFuel(Infinity));assert.throws(()=>model.withdrawFuel(1e9));assert.throws(()=>model.stake(-1));
});
test('state survives reload; corrupt or unavailable storage cannot silently consume funds',()=>{
 const {model,config,storage}=fixture();model.open(order);assert.equal(createModel(config).snapshot().positions.length,1);
 storage.setItem(KEY,'not json');assert.equal(createModel(config).snapshot().connected,false);
 storage.setItem(KEY,JSON.stringify({...model.snapshot(),usdc:-1}));assert.equal(createModel(config).snapshot().usdc,10000);
 const blocked=createModel({...config,storage:{getItem:()=>null,setItem:()=>{throw Error('Quota exceeded');}}});
 assert.throws(()=>blocked.connect(),/Quota/);assert.equal(blocked.snapshot().connected,false);
});
