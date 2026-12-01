(function () {
 'use strict';
 const seed=window.__YUTORI_DATA__;
 const realFetch=window.fetch.bind(window);
 const priceUsd=seed.health.data.token.priceUsd;
 function volatility(symbol,expiry){
  const rows=seed.vol[symbol]??[];
  if(rows.length){const sorted=[...rows].sort((a,b)=>a.expiry-b.expiry);return (sorted.find(r=>r.expiry>=expiry)??sorted.at(-1)).atmIv;}
  return ['GOLD','SILVER','SP500','XYZ100'].includes(symbol)?0.25:0.8;
 }
 const model=window.YutoriDemoModel.createModel({storage:localStorage,markets:seed.markets.data,priceUsd,volatility});
 let busy=null,error=null;
 const listeners=new Set();
 const notify=()=>{updateWalletButtons();for(const fn of listeners)fn();};
 model.subscribe(notify);
 const wallet=window.AxioraWallet.createController({storage:localStorage});
 // Discard the old synthetic connection flag; only an exposed provider account identifies a user.
 try{if(!wallet.address&&model.snapshot().connected)model.disconnect();}catch(e){error=e.message;}
 wallet.subscribe(()=>{try{if(wallet.address&&!model.snapshot().connected)model.connect();else if(!wallet.address&&model.snapshot().connected)model.disconnect();}catch(e){error=e.message;}notify();});
 window.addEventListener('storage',e=>{if(e.key===window.YutoriDemoModel.KEY)model.reload();});
 function updateWalletButtons(){
  for(const button of document.querySelectorAll?.('[data-connect-wallet]')??[]){
   button.dataset.walletLabel??=button.textContent;
   button.textContent=wallet.address?wallet.address.slice(0,6)+'\u2026'+wallet.address.slice(-4):button.dataset.walletLabel;
   if(wallet.address)button.setAttribute('title',wallet.address);else button.removeAttribute('title');
  }
 }
 const token={...seed.health.data.token,chainId:31337,addresses:{...seed.health.data.token.addresses,chainId:31337,token:null,vault:null,fuel:null,flywheel:null,stream:null,symbol:"AXR",testToken:true}};
 // Keep engine hooks on this origin; allow only read-only Hyperliquid market requests.
 window.fetch=async function(input,options){
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.origin);
  const method=String(options?.method??input?.method??'GET').toUpperCase();
  const json=(data,status=200)=>Promise.resolve(new Response(JSON.stringify({data}),{status,headers:{'content-type':'application/json'}}));
  let liveMarketRequest=false;
  if(url.origin==='https://api.hyperliquid.xyz'&&url.pathname==='/info'&&method==='POST'){
   if(typeof options?.body!=='string')throw Error('Live market requests must use a JSON read-only market body');
   let payload;
   try{payload=JSON.parse(options.body);}catch(error){throw Error(`Invalid live market request: ${error.message}`);}
   liveMarketRequest=payload.type==='candleSnapshot'||payload.type==='metaAndAssetCtxs';
  }
  if(url.origin!==location.origin&&!liveMarketRequest)throw Error('External requests are disabled in this demo fork');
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
  if(method!=='GET'&&method!=='HEAD'&&!liveMarketRequest)throw Error('Network writes are disabled in demo mode');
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
   dialog.setAttribute('aria-labelledby','wallet-title');
   const connected=!!wallet.address;
   dialog.innerHTML='<form method="dialog"><button class="demo-close" aria-label="Close wallet dialog" value="cancel">&times;</button><img class="wallet-brand" src="/brand/axiora-mark.svg" alt="AXIORA" width="54" height="54"><h2 id="wallet-title">Connect to AXIORA</h2><div class="wallet-providers"><button type="button" class="wallet-provider" data-provider="MetaMask"><img src="/brand/metamask.svg" width="28" height="28" alt=""><span>MetaMask</span></button><button type="button" class="wallet-provider" data-provider="Phantom"><img src="/brand/phantom.svg" width="28" height="28" alt=""><span>Phantom</span></button><button type="button" class="wallet-provider" data-provider="Other wallets"><span class="wallet-other" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M15 10h6v5h-6a2.5 2.5 0 0 1 0-5Z"/></svg></span><span>Other wallets</span></button></div><div class="wallet-other-providers" hidden></div><button type="button" class="wallet-back" hidden>Back to wallet choices</button><p class="wallet-status" role="status" aria-live="polite" hidden></p><button class="wallet-disconnect" type="button">Disconnect wallet</button><p class="wallet-agreement" id="wallet-agreement">By logging in I agree to the terms &amp; policy</p></form>';
   dialog.querySelector('.wallet-disconnect').hidden=!connected;
   document.body.append(dialog);
   const close=()=>{wallet.cancelPending();dialog.remove();previous?.focus();resolve();};
   dialog.addEventListener('close',close,{once:true});
   dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();});
   const status=dialog.querySelector('.wallet-status'),choices=dialog.querySelector('.wallet-providers'),other=dialog.querySelector('.wallet-other-providers'),back=dialog.querySelector('.wallet-back');
   const say=(text,failed=false)=>{status.textContent=text;status.hidden=!text;status.classList.toggle('is-error',failed);};
   async function connectProvider(provider){
    dialog.setAttribute('aria-busy','true');for(const button of dialog.querySelectorAll('.wallet-provider,.wallet-back'))button.disabled=true;
    say('Confirm account access in your wallet.');
    try{await wallet.connect(provider);if(dialog.isConnected)dialog.close();}
    catch(e){if(dialog.isConnected)say(e.message||'Unable to connect. Try again.',true);}
    finally{if(dialog.isConnected){dialog.removeAttribute('aria-busy');for(const button of dialog.querySelectorAll('.wallet-provider,.wallet-back'))button.disabled=false;}}
   }
   for(const button of dialog.querySelectorAll('[data-provider]'))button.addEventListener('click',()=>{
    const kind=button.dataset.provider;if(kind!=='Other wallets'){connectProvider(kind);return;}
    const providers=wallet.refresh();if(!providers.length){say('No Ethereum wallet was found. Install or enable a browser wallet, then try again.',true);return;}
    other.replaceChildren();for(const provider of providers){const row=document.createElement('button');row.type='button';row.className='wallet-provider';const icon=dialog.querySelector('.wallet-other').cloneNode(true),label=document.createElement('span');label.textContent=provider.name;row.append(icon,label);row.addEventListener('click',()=>connectProvider(provider));other.append(row);}
    choices.hidden=true;other.hidden=false;back.hidden=false;say('Choose an installed wallet.');
   });
   back.addEventListener('click',()=>{choices.hidden=false;other.hidden=true;back.hidden=true;say('');});
   dialog.querySelector('.wallet-disconnect').addEventListener('click',()=>{wallet.disconnect();dialog.close();});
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
   const mounted=useStore(React),state=model.snapshot(),connected=mounted&&!!wallet.address;
   return {online:mounted?true:null,user:connected?wallet.address:null,state:connected?{network:'paper',agent:{approved:true,feeApproved:true},positions:state.positions}:null,ready:!!connected,needsFee:false,needsRenewal:false,approvalEnds:null,busy:mounted?busy:null,error:mounted?error:null,builder:seed.health.data.builder,token:mounted?token:null,account:connected?model.account():null,limits:mounted?limits:null,
    connect:()=>run('connect',showConnect),disconnect:()=>wallet.disconnect(),approveAgent:()=>run('approve',()=>{if(!wallet.address)throw Error('Connect a wallet first');model.connect();}),...actions,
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
  updateWalletButtons();
  if(location.pathname!=='/docs'){
   function initSectionMenu(){
    const sections=document.querySelector('.ax-app-shell header nav[aria-label="Sections"]'),header=sections?.parentElement;
    const walletButton=[...(header?.querySelectorAll('button')??[])].find(button=>/connect wallet/i.test(button.textContent));
    if(!sections||!header||!walletButton?.parentElement)return false;
    const existing=document.querySelector('.ax-mobile-nav-toggle');
    if(existing?.getAttribute('aria-controls')===sections.id)return true;
    existing?.remove();
    sections.id='ax-sections-menu';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='ax-mobile-nav-toggle';toggle.setAttribute('aria-controls',sections.id);toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');
    toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    walletButton.parentElement.insertBefore(toggle,walletButton);
    const setOpen=(open,restoreFocus=false)=>{header.toggleAttribute('data-section-menu-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');if(restoreFocus)toggle.focus();};
    toggle.addEventListener('click',()=>setOpen(toggle.getAttribute('aria-expanded')!=='true'));
    sections.addEventListener('click',event=>{if(event.target.closest('a'))setOpen(false);});
    header.addEventListener('keydown',event=>{if(event.key==='Escape'&&header.hasAttribute('data-section-menu-open'))setOpen(false,true);});
    document.addEventListener('click',event=>{if(header.hasAttribute('data-section-menu-open')&&!header.contains(event.target))setOpen(false);});
    window.addEventListener('resize',()=>{if(innerWidth>700)setOpen(false);});
    return true;
   }
   let settleTimer;
   const observer=new MutationObserver(()=>{if(initSectionMenu()&&!settleTimer)settleTimer=setTimeout(()=>observer.disconnect(),2000);});
   observer.observe(document.documentElement,{childList:true,subtree:true});
   if(initSectionMenu())settleTimer=setTimeout(()=>observer.disconnect(),2000);
  }
  const badge=document.createElement('div');badge.className='demo-badge';
  function updateBadge(event){
   const liveStatus=event?.detail?.status??window.AxioraLiveMarkets?.status;
   badge.textContent=liveStatus==='live'?'AXIORA DEMO · LIVE MARKETS · HYPERLIQUID':liveStatus==='reconnecting'?'AXIORA DEMO · LIVE FEED RECONNECTING':liveStatus==='error'||liveStatus==='unavailable'?'AXIORA DEMO · MARKET FEED UNAVAILABLE':'AXIORA DEMO · CONNECTING LIVE MARKETS';
   if(event?.detail?.chartError)badge.textContent+=' · CHART DELAYED';
   if(event?.detail?.metricsError)badge.textContent+=' · STATS DELAYED';
   badge.title='Market prices, active-market statistics, and chart candles stream from Hyperliquid. Trades, balances, staking, and rewards remain simulated; public aggregate stats are captured reference data.';
  }
  window.addEventListener('axiora:live-status',updateBadge);
  updateBadge();
  document.body.append(badge);
  new MutationObserver(()=>{if(!badge.isConnected)document.body.append(badge);}).observe(document.body,{childList:true});
 });
})();
