(function () {
 'use strict';
 const seed=window.__YUTORI_DATA__;
 const capturedAt=Date.parse(seed.capture.capturedAt),realFetch=window.fetch.bind(window);
 const priceUsd=seed.health.data.token.priceUsd;
 function volatility(symbol,expiry){
  const rows=seed.vol[symbol]??[];
  if(rows.length){const sorted=[...rows].sort((a,b)=>a.expiry-b.expiry);return (sorted.find(r=>r.expiry>=expiry)??sorted.at(-1)).atmIv;}
  return ['GOLD','SILVER','SP500','XYZ100'].includes(symbol)?0.25:0.8;
 }
 const model=window.YutoriDemoModel.createModel({storage:localStorage,markets:seed.markets.data,priceUsd,volatility});
 let busy=null,error=null;
 const listeners=new Set();
 const notify=()=>{for(const fn of listeners)fn();};
 model.subscribe(notify);
 window.addEventListener('storage',e=>{if(e.key===window.YutoriDemoModel.KEY)model.reload();});
 const token={...seed.health.data.token,chainId:31337,addresses:{...seed.health.data.token.addresses,chainId:31337,token:null,vault:null,fuel:null,flywheel:null,stream:null,symbol:"AXR",testToken:true}};
 // Keep engine hooks and all background reads on this origin.
 window.fetch=async function(input,options){
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.origin);
  const method=String(options?.method??input?.method??'GET').toUpperCase();
  const json=(data,status=200)=>Promise.resolve(new Response(JSON.stringify({data}),{status,headers:{'content-type':'application/json'}}));
  if(url.origin!==location.origin)throw Error('External requests are disabled in this demo fork');
  if(url.pathname==='/api/markets')return json(seed.markets.data);
  if(url.pathname==='/api/candles'||url.pathname==='/api/vol'){
   const symbol=url.searchParams.get('symbol');
   if(!seed.markets.data.some(m=>m.symbol===symbol))return json(null,404);
   if(url.pathname==='/api/vol')return json(seed.vol[symbol]??[]);
   const interval=url.searchParams.get('interval')??'1h';
   if(!['15m','1h','4h','1d'].includes(interval))return json(null,400);
   return realFetch(`/data/candles-${encodeURIComponent(symbol)}-${interval}.json`);
  }
  if(url.pathname.startsWith('/demo-engine/')){
   if(method!=='GET')return json({error:'Use the local demo engine'},405);
   switch(url.pathname.slice(13)){
    case 'health':return json({...seed.health.data,network:'paper',token});
    case 'margin':return json({free:model.balances().usdc});
    case 'treasury':return json(seed.treasury.data);
    case 'stats':return json(seed.stats.data);
    case 'account':return json(model.account());
    case 'positions':return json({network:'paper',agent:{approved:true,feeApproved:true},positions:model.snapshot().positions});
    default:return json(null,404);
   }
  }
  if(method!=='GET'&&method!=='HEAD')throw Error('Network writes are disabled in demo mode');
  return realFetch(input,options);
 };
 function useStore(React){
  const [mounted,setMounted]=React.useState(false),[,refresh]=React.useState(0);
  React.useEffect(()=>{setMounted(true);const fn=()=>refresh(n=>n+1);listeners.add(fn);return()=>listeners.delete(fn);},[]);
  return mounted;
 }
 async function run(name,fn){
  if(busy)return false;
  busy=name;error=null;notify();
  try {await fn();return true;}catch(e){error=e.message??String(e);return false;}finally{busy=null;notify();}
 }
 function showConnect(){
  if(document.querySelector('#demo-wallet'))return Promise.resolve();
  return new Promise(resolve=>{
   const previous=document.activeElement,dialog=document.createElement('dialog');
   dialog.id='demo-wallet';dialog.className='demo-wallet wallet-picker';
   dialog.setAttribute('aria-labelledby','wallet-title');dialog.setAttribute('aria-describedby','wallet-description');
   const connected=model.snapshot().connected;
   dialog.innerHTML='<form method="dialog"><button class="demo-close" aria-label="Close wallet dialog" value="cancel">&times;</button><img class="wallet-brand" src="/brand/axiora-mark.svg" alt="AXIORA" width="54" height="54"><h2 id="wallet-title">Connect to AXIORA</h2><p id="wallet-description">Choose a wallet style for your demo session.</p><div class="wallet-providers"><button type="button" class="wallet-provider" data-provider="MetaMask"><img src="/brand/metamask.svg" width="28" height="28" alt=""><span>MetaMask</span><small>Demo</small></button><button type="button" class="wallet-provider" data-provider="Phantom"><img src="/brand/phantom.svg" width="28" height="28" alt=""><span>Phantom</span><small>Demo</small></button><button type="button" class="wallet-provider" data-provider="Other wallets"><span class="wallet-other" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M15 10h6v5h-6a2.5 2.5 0 0 1 0-5Z"/></svg></span><span>Other wallets</span><small>Demo</small></button></div><p class="wallet-session" id="wallet-session"></p><button class="wallet-disconnect" type="button">Disconnect wallet</button><small class="wallet-disclaimer">Demo connection only. No wallet extension, signature, or real funds. AXR CA: coming soon.</small></form>';
   dialog.querySelector('#wallet-session').textContent=connected?'Demo session '+model.user.slice(0,8)+'...'+model.user.slice(-6):'Browser-local session';
   dialog.querySelector('.wallet-disconnect').hidden=!connected;
   document.body.append(dialog);
   const close=()=>{dialog.remove();previous?.focus();resolve();};
   dialog.addEventListener('close',close,{once:true});
   dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();});
   for(const button of dialog.querySelectorAll('[data-provider]'))button.addEventListener('click',()=>{model.connect();dialog.close();});
   dialog.querySelector('.wallet-disconnect').addEventListener('click',()=>{model.disconnect();dialog.close();});
   dialog.showModal();
  });
 }
 const actions=Object.fromEntries(['open','close','depositFuel','withdrawFuel','stake','requestExit','withdrawStake','claimRewards','faucet'].map(name=>[name,(...args)=>run({depositFuel:'fuel',withdrawFuel:'unfuel',requestExit:'unstake',withdrawStake:'withdraw',claimRewards:'claim'}[name]??name,()=>model[name](...args))]));
 const limits={minBudget:1,maxBudget:null,maxDays:30,maxOpenPerUser:null,quarterlies:[]};
 // Generate quarterly dates so a captured build remains usable later.
 const today=new Date();for(let year=today.getUTCFullYear();year<=today.getUTCFullYear()+1;year++)for(const month of [2,5,8,11]){
  const date=new Date(Date.UTC(year,month+1,0,8));date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+2)%7);
  if(date.getTime()>Date.now()&&date.getTime()<Date.now()+365*86400000)limits.quarterlies.push(date.getTime());
 }
 window.YutoriDemo={
  model,
  useBalances(React,engine){const mounted=useStore(React);return mounted&&engine.user?model.balances():{usdc:null,hype:null,ytr:null};},
  useEngine(React){
   const mounted=useStore(React),state=model.snapshot(),connected=mounted&&state.connected;
   return {online:mounted?true:null,user:connected?model.user:null,state:connected?{network:'paper',agent:{approved:true,feeApproved:true},positions:state.positions}:null,ready:!!connected,needsFee:false,needsRenewal:false,approvalEnds:null,busy:mounted?busy:null,error:mounted?error:null,builder:seed.health.data.builder,token:mounted?token:null,account:connected?model.account():null,limits:mounted?limits:null,
    connect:()=>run('connect',showConnect),disconnect:()=>model.disconnect(),approveAgent:()=>run('approve',()=>model.connect()),...actions,
    fundReserve:()=>run('fund',()=>{throw Error('Reserve funding is unavailable in this demo');}),pullReserve:()=>run('pull',()=>{throw Error('Reserve withdrawal is unavailable in this demo');}),
    signed:async()=>{throw Error('External signing is disabled in this demo');},onTokenChain:async()=>{throw Error('On-chain transactions are disabled in this demo');},run,wallet:null};
  }
 };
 setInterval(()=>{try{model.settle();}catch(e){error=e.message;notify();}},10000);
 // Static route documents keep each route's captured server component payload intact.
 document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-connect-wallet]')){e.preventDefault();run('connect',showConnect);return;}
  const a=e.target.closest?.('a[href]');if(!a)return;
  const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;
  if(u.pathname.startsWith('/p/')){e.preventDefault();e.stopImmediatePropagation();showPosition(u.pathname);return;}
  if(['/','/terminal','/stake','/docs','/stats'].includes(u.pathname)&&u.pathname!==location.pathname&&a.target!=='_blank'&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();location.assign(u.pathname+u.search+u.hash);}
 },true);
 function showPosition(path){
  const id=path.split('-').at(-1),p=model.snapshot().positions.find(p=>p.id.startsWith(id));
  if(!p)return;
  const dialog=document.createElement('dialog');dialog.className='demo-wallet';
  const form=document.createElement('form');form.method='dialog';
  const close=document.createElement('button');close.className='demo-close';close.textContent='×';close.setAttribute('aria-label','Close position');form.append(close);
  const title=document.createElement('h2');title.textContent=`${p.symbol} · ${p.side}`;form.append(title);
  const details=document.createElement('p');details.textContent=`${p.status.toUpperCase()} · Strike $${p.strike.toFixed(2)} · Budget $${p.budget.toFixed(2)} · P&L $${p.pnl.toFixed(2)}`;form.append(details);
  const text=document.createElement('small');text.textContent='Demo position saved in this browser.';form.append(text);
  dialog.append(form);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const badge=document.createElement('div');badge.className='demo-badge';
  badge.textContent=`AXIORA DEMO · MARKET SNAPSHOT ${new Date(capturedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/New_York'})}`;
  badge.title='All trades, staking, fuel and rewards are simulated in this browser. Public aggregate stats are captured reference data.';
  document.body.append(badge);
 });
})();
