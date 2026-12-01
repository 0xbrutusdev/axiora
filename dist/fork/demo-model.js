/* Browser-local balance and position simulation. Wallet identity is managed separately. */
(function (root) {
 'use strict';
 const DAY=86400000,YEAR=365*DAY,KEY='AXIORA.fork.demo.v1';
 const initial=()=>({version:1,connected:false,positions:[],usdc:10000,ytr:1000000,hype:10,staked:0,fuel:100000,rewardsHype:0.125,exit:null});
 function read(storage){
  try {const value=JSON.parse(storage.getItem(KEY));if(!value||value.version!==1)return initial();
   if(!Array.isArray(value.positions)||value.positions.some(p=>!p||!Number.isFinite(p.budget)||!Number.isFinite(p.units)||!Number.isFinite(p.entryMark)))return initial();
   for(const k of ['usdc','ytr','hype','staked','fuel','rewardsHype'])if(!Number.isFinite(value[k])||value[k]<0)return initial();
   if(value.exit&&(!Number.isFinite(value.exit.tokens)||!Number.isFinite(value.exit.readyAt)))return initial();
   return {...initial(),...value,connected:value.connected===true};
  }catch{return initial();}
 }
 function normal(x){const t=Math.abs(x)/Math.SQRT2,r=1/(1+0.3275911*t);const erf=1-r*(0.254829592+r*(-0.284496736+r*(1.421413741+r*(-1.453152027+1.061405429*r))))*Math.exp(-t*t);return x>=0?0.5*(1+erf):0.5*(1-erf);}
 function option(side,spot,strike,years,vol){
  if(years<=0||vol<=0)return {price:Math.max(side==='call'?spot-strike:strike-spot,0),delta:side==='call'?+(spot>strike):-(spot<strike)};
  const d1=(Math.log(spot/strike)+0.5*vol*vol*years)/(vol*Math.sqrt(years)),d2=d1-vol*Math.sqrt(years);
  return side==='call'?{price:spot*normal(d1)-strike*normal(d2),delta:normal(d1)}:{price:strike*normal(-d2)-spot*normal(-d1),delta:normal(d1)-1};
 }
 function positive(value){if(!Number.isFinite(value)||value<=0)throw Error('Enter a positive amount');return value;}
 function tier(staked,price){const usd=staked*price,volMultiplier=usd>=100?1.1:usd>=10?1.15:1.25;return {name:usd>=100?'core':usd>=10?'staker':'open',volMultiplier,realizedMarkup:volMultiplier};}
 function createModel({storage,markets,priceUsd=0.0012,volatility=()=>0.8,now=()=>Date.now(),uuid=()=>root.crypto.randomUUID()}){
  let state=read(storage);const listeners=new Set();
  function commit(next){storage.setItem(KEY,JSON.stringify(next));state=next;for(const listener of listeners)listener();}
  function mutate(fn){const next=structuredClone(state);const result=fn(next);commit(next);return result;}
  function requireUser(){if(!state.connected)throw Error('Connect the demo wallet first');}
  function account(){return {token:true,tier:tier(state.staked,priceUsd),staked:state.staked,stakeUsd:state.staked*priceUsd,fuel:state.fuel,rewardsHype:state.rewardsHype,exit:state.exit,priceUsd};}
  function closePosition(next,p,reason,time,mark=p.lastMark){
   if(p.status!=='open')return;
   p.lastMark=mark;p.status='closed';p.closedAt=time;p.closeReason=reason;p.held=0;
   const remaining=option(p.side,mark,p.strike,Math.max(0,(p.expiry-time)/YEAR),p.vol).price;
   p.pnl=Math.max(-p.budget,p.units*remaining-p.budget-p.fees);
   next.usdc+=p.budget+p.pnl;p.log.push({t:time,text:`Demo position closed: ${reason}`,pnl:p.pnl,mark});
  }
  return {
   subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},
   snapshot:()=>state,account,
   reload(){state=read(storage);for(const listener of listeners)listener();},
   updateMarketMarks(updates){
    let changed=false;
    for(const market of markets){
     const mark=updates?.[market.symbol];
     if(Number.isFinite(mark)&&mark>0&&market.mark!==mark){market.mark=mark;changed=true;}
    }
    if(!changed)return false;
    const time=now();
    for(const p of state.positions)if(p.status==='open'){
     const market=markets.find(item=>item.symbol===p.symbol);
     if(!market)continue;
     p.lastMark=market.mark;
     const quote=option(p.side,market.mark,p.strike,Math.max(0,(p.expiry-time)/YEAR),p.vol);
     p.held=p.units*quote.delta;
     p.pnl=Math.max(-p.budget,p.units*quote.price-p.budget-p.fees);
    }
    for(const listener of listeners)listener();
    return true;
   },
   connect(){mutate(s=>{s.connected=true;});},disconnect(){mutate(s=>{s.connected=false;});},
   open(request){requireUser();const market=markets.find(m=>m.symbol===request.symbol);if(!market)throw Error('Choose a market');
    positive(request.budget);if(!['call','put'].includes(request.side))throw Error('Choose call or put');
    if(!Number.isFinite(request.moneyness)||request.moneyness<0.8||request.moneyness>1.2)throw Error('Strike must be between 80% and 120%');
    if(!['cross','isolated'].includes(request.margin))throw Error('Choose isolated or cross margin');
    if(!Number.isFinite(request.leverage)||request.leverage<1||request.leverage>market.maxLeverage)throw Error('Invalid leverage');
    const time=now(),expiry=request.expiry??time+positive(request.days)*DAY;
    if(!Number.isFinite(expiry)||expiry<=time||expiry>time+370*DAY)throw Error('Choose a future expiry within one year');
    if(!request.expiry&&request.days>30)throw Error('Days must be between 1 and 30');
    if(state.positions.some(p=>p.symbol===request.symbol&&p.status==='open'))throw Error('There is already an open option on this market');
    if(request.budget>state.usdc)throw Error('Not enough demo USDC');
    const vol=request.demoVol??volatility(request.symbol,expiry),strike=market.mark*request.moneyness;
    if(!Number.isFinite(vol)||vol<=0||vol>10)throw Error('Invalid volatility');
    const quote=option(request.side,market.mark,strike,(expiry-time)/YEAR,vol),units=request.budget/quote.price;
    if(!Number.isFinite(units)||units*market.mark>request.budget*50)throw Error('Strike too far for this expiry');
    const fuel=units*market.mark*0.0002*((expiry-time)/DAY)/priceUsd;
    const premium=request.hardFloor?request.budget*0.02/priceUsd:0;
    if(state.fuel<fuel+premium)throw Error('Add more demo fuel before opening');
    return mutate(s=>{s.usdc-=request.budget;s.fuel-=fuel+premium;
     const p={id:uuid(),symbol:market.symbol,coin:market.symbol,side:request.side,margin:request.margin,leverage:request.leverage,strike,units,vol,volSource:'snapshot',budget:request.budget,openedAt:time,expiry,entryMark:market.mark,lastMark:market.mark,held:units*quote.delta,fees:0,funding:0,pnl:0,hardFloor:!!request.hardFloor,fuelBurned:fuel,premiumPaid:premium,covered:0,tier:account().tier.name,protocolFees:0,status:'open',anchors:[],log:[{t:time,text:'Opened in demo mode',mark:market.mark,held:units*quote.delta,pnl:0}]};
     s.positions.unshift(p);return p;
    });
   },
   close(id){requireUser();const p=state.positions.find(p=>p.id===id);if(!p)throw Error('Position not found');if(p.status!=='open')return;mutate(s=>closePosition(s,s.positions.find(p=>p.id===id),'manual',now()));},
   settle(){const time=now();if(!state.positions.some(p=>p.status==='open'&&p.expiry<=time))return;mutate(s=>{for(const p of s.positions)if(p.status==='open'&&p.expiry<=time)closePosition(s,p,'expiry',time);});},
   depositFuel(value){requireUser();positive(value);if(value>state.ytr)throw Error('Not enough demo $AXR');mutate(s=>{s.ytr-=value;s.fuel+=value;});},
   withdrawFuel(value){requireUser();positive(value);if(value>state.fuel)throw Error('Not enough fuel');mutate(s=>{s.fuel-=value;s.ytr+=value;});},
   stake(value){requireUser();positive(value);if(state.exit)throw Error('Complete the pending exit first');if(value>state.ytr)throw Error('Not enough demo $AXR');mutate(s=>{s.ytr-=value;s.staked+=value;});},
   requestExit(value){requireUser();positive(value);if(state.exit)throw Error('An exit is already pending');if(value>state.staked)throw Error('Amount exceeds your stake');mutate(s=>{s.exit={tokens:value,readyAt:now()+7*DAY};});},
   withdrawStake(){requireUser();if(!state.exit||state.exit.readyAt>now())throw Error('The seven-day exit is not ready');mutate(s=>{s.ytr+=s.exit.tokens;s.staked-=s.exit.tokens;s.exit=null;});},
   claimRewards(){requireUser();if(!state.rewardsHype)throw Error('No rewards to claim');mutate(s=>{s.hype+=s.rewardsHype;s.rewardsHype=0;});},
   faucet(value){requireUser();positive(value);mutate(s=>{s.ytr+=value;});},
   balances:()=>({usdc:state.usdc,hype:state.hype,ytr:state.ytr})
  };
 }
 root.YutoriDemoModel={createModel,option,normal,initial,KEY,DAY,YEAR};
})(globalThis);
