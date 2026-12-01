(function (root) {
 'use strict';
 const seed=root.__YUTORI_DATA__;
 const intervals={ '15m':900000,'1h':3600000,'4h':14400000,'1d':86400000 };
 const markets=seed?.markets?.data??[];
 const marketsByCoin=new Map(markets.map(market=>[market.group==='crypto'?market.symbol:`xyz:${market.symbol}`,market]));
 const contexts=new Map(),prices=new Map();
 let socket=null,stopped=false,retry=0,decodeQueue=Promise.resolve(),selection='',chartBars=[],chartRequest=0,chartError=false,metricsError=false;
 let status='connecting',modelTimer=0,paintFrame=0,lastMessage=0;
 const api={get status(){return status;},assetName:market=>market.group==='crypto'?market.symbol:`xyz:${market.symbol}`};
 root.AxioraLiveMarkets=api;

 function emitStatus(next){
  if(status===next)return;
  status=next;
  root.dispatchEvent(new CustomEvent('axiora:live-status',{detail:{status,chartError,metricsError}}));
 }
 function dispatchMarket(market){
  updateLandingTape(market);
  root.dispatchEvent(new CustomEvent('axiora:market-data',{detail:{market}}));
 }
 function number(value){const parsed=Number(value);return Number.isFinite(parsed)?parsed:null;}
 function updateLandingTape(market){
  const mark=number(market.mark),change=number(market.change24h);
  if(mark===null||change===null||!root.document)return;
  for(const ticker of root.document.querySelectorAll('.ax-market[data-market-symbol]')){
   if(ticker.getAttribute('data-market-symbol')!==market.symbol)continue;
   const [price,percent]=ticker.querySelectorAll(':scope > span');
   if(price)price.textContent=mark.toLocaleString('en-US',{maximumFractionDigits:2});
   if(percent){
    percent.textContent=`${change>=0?'+':''}${(change*100).toFixed(2)}%`;
    percent.classList.toggle('ax-positive',change>=0);
    percent.classList.toggle('ax-negative',change<0);
   }
  }
 }
 function priceText(value){
  return new Intl.NumberFormat('en-US',{maximumSignificantDigits:7}).format(value);
 }
 function usdText(value){
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1}).format(value);
 }
 function applyContext(coin,partial){
  const market=marketsByCoin.get(coin);
  if(!market||!partial||typeof partial!=='object')return;
  const context={...(contexts.get(coin)??{}),...partial};
  contexts.set(coin,context);
  const mark=number(context.markPx??context.midPx);
  if(mark!==null&&mark>0){
   market.mark=mark;
   prices.set(market.symbol,mark);
  }
  const previous=number(context.prevDayPx);
  if(previous!==null&&previous>0&&market.mark>0)market.change24h=market.mark/previous-1;
  const funding=number(context.funding);
  if(funding!==null)market.fundingHourly=funding;
  const volume=number(context.dayNtlVlm);
  if(volume!==null)market.volume24h=volume;
  const openInterest=number(context.openInterest);
  if(openInterest!==null&&market.mark>0)market.openInterestUsd=openInterest*market.mark;
  dispatchMarket(market);
  schedulePaint();
  scheduleModelUpdate();
 }
 function scheduleModelUpdate(){
  if(modelTimer)return;
  modelTimer=setTimeout(()=>{
   modelTimer=0;
   root.YutoriDemo?.model.updateMarketMarks(Object.fromEntries(prices));
  },1000);
 }
 function formatPercent(value,digits=2){
  return `${value>=0?'+':''}${(value*100).toFixed(digits)}%`;
 }
 function currentSelection(){
  const chart=document.querySelector('[aria-label="Chart"]');
  if(!chart)return null;
  const symbol=document.querySelector('span.font-serif.text-xl.leading-none')?.textContent.trim();
  const market=markets.find(item=>item.symbol===symbol);
  if(!market)return null;
  const active=[...chart.querySelectorAll('button')].find(button=>intervals[button.textContent.trim()]&&button.classList.contains('text-accent'));
  return {market,coin:api.assetName(market),interval:intervals[active?.textContent.trim()]?active.textContent.trim():'1h'};
 }
 function updateHeader(){
  const selected=currentSelection();
  if(!selected)return;
  const {market}=selected;
  const bar=document.querySelector('span.font-serif.text-2xl')?.parentElement;
  if(!bar)return;
  const mark=number(market.mark);
  const price=bar.querySelector('span.font-serif.text-2xl');
  if(price&&mark!==null)price.textContent=priceText(mark);
  for(const metric of bar.querySelectorAll(':scope > span.flex.flex-col')){
   const label=metric.children[0],value=metric.children[1];
   if(!label||!value)continue;
   const name=label.textContent.trim().toLowerCase();
   if(name==='24h'&&number(market.change24h)!==null){
    value.textContent=formatPercent(market.change24h);
    value.classList.toggle('text-gain',market.change24h>=0);
    value.classList.toggle('text-loss',market.change24h<0);
   }else if(name==='funding 1h'&&number(market.fundingHourly)!==null){
    value.textContent=formatPercent(market.fundingHourly,4);
   }else if(name==='volume 24h'&&number(market.volume24h)!==null){
    value.textContent=usdText(market.volume24h);
   }else if(name==='open interest'&&number(market.openInterestUsd)!==null){
    value.textContent=usdText(market.openInterestUsd);
   }else if(name.includes('derive iv')){
    label.textContent='Vol · IV snapshot';
    value.title='Captured reference value; not streamed live';
   }
  }
  const ticket=document.querySelector('[aria-label="Order ticket"]');
  for(const label of ticket?.querySelectorAll('dt')??[]){
   if(label.textContent.trim()==='Volatility'&&label.nextElementSibling?.textContent.includes('Derive IV')){
    label.nextElementSibling.textContent=label.nextElementSibling.textContent.replace('Derive IV','snapshot IV');
   }else if(label.textContent.trim()==='Realized (HL)'){
    label.textContent='Realized (HL) · snapshot';
   }
  }
 }
 function normalizeBar(bar){
  const t=number(bar.t),o=number(bar.o),h=number(bar.h),l=number(bar.l),c=number(bar.c);
  if([t,o,h,l,c].some(value=>value===null)||h<l)return null;
  return {t,o,h,l,c};
 }
 function mergeBar(bar){
  const normalized=normalizeBar(bar);
  if(!normalized)return;
  const index=chartBars.findIndex(item=>item.t===normalized.t);
  if(index>=0)chartBars[index]=normalized;
  else chartBars.push(normalized);
  chartBars.sort((a,b)=>a.t-b.t);
  chartBars=chartBars.slice(-120);
  paintChart();
 }
 function axisText(value){
  return new Intl.NumberFormat('en-US',{maximumSignificantDigits:6}).format(value);
 }
 function paintChart(){
  const svg=document.querySelector('svg[aria-label="Price chart"]');
  if(!svg||!chartBars.length)return;
  const groups=[...svg.children].filter(element=>element.tagName.toLowerCase()==='g');
  const isLine=element=>element?.tagName.toLowerCase()==='line';
  const isText=element=>element?.tagName.toLowerCase()==='text';
  const grid=groups.filter(group=>group.children.length===2&&isLine(group.children[0])&&isText(group.children[1])&&number(group.children[1].textContent.replace(/,/g,''))!==null);
  const candles=groups.filter(group=>group.children.length===2&&isLine(group.children[0])&&group.children[1].tagName.toLowerCase()==='rect');
  const current=groups.find(group=>group.children.length===3&&isLine(group.children[0])&&group.children[1].tagName.toLowerCase()==='rect'&&isText(group.children[2]));
  if(!grid.length||!candles.length)return;
  const data=chartBars.slice(-candles.length),offset=candles.length-data.length;
  const low=Math.min(...data.map(bar=>bar.l)),high=Math.max(...data.map(bar=>bar.h));
  const spot=number(currentSelection()?.market.mark);
  const rawRange=Math.max(high-low,Math.abs(high)*0.001,1e-8),padding=rawRange*.06;
  const min=low-padding,max=high+padding;
  const yValues=grid.map(group=>number(group.children[0].getAttribute('y1'))).filter(value=>value!==null);
  if(yValues.length!==grid.length)return;
  const top=Math.min(...yValues),bottom=Math.max(...yValues),range=max-min;
  const y=price=>bottom-(price-min)/range*(bottom-top);
  grid.sort((a,b)=>number(a.children[0].getAttribute('y1'))-number(b.children[0].getAttribute('y1')));
  grid.forEach((group,index)=>{
   const line=group.children[0],text=group.children[1],tick=max-(max-min)*index/(grid.length-1||1),position=top+(bottom-top)*index/(grid.length-1||1);
   line.setAttribute('y1',position);line.setAttribute('y2',position);text.setAttribute('y',position+4);
   text.textContent=axisText(tick);
  });
  candles.forEach((group,index)=>{
   const bar=data[index-offset];
   group.style.display=bar?'':'none';
   if(!bar)return;
   const wick=group.children[0],body=group.children[1],up=bar.c>=bar.o,color=up?'var(--gain)':'var(--loss)';
   wick.setAttribute('y1',y(bar.h));wick.setAttribute('y2',y(bar.l));wick.setAttribute('stroke',color);
   body.setAttribute('y',Math.min(y(bar.o),y(bar.c)));body.setAttribute('height',Math.max(1,Math.abs(y(bar.o)-y(bar.c))));body.setAttribute('fill',color);
  });
  for(const group of groups){
   if(group.children.length!==2||!isLine(group.children[0])||!isText(group.children[1]))continue;
   const text=group.children[1],match=/^(Strike|Breakeven)\s+([\d,.]+)/.exec(text.textContent.trim());
   if(!match)continue;
   const value=number(match[2].replace(/,/g,''));
   if(value===null)continue;
   group.children[0].setAttribute('y1',y(value));group.children[0].setAttribute('y2',y(value));text.setAttribute('y',y(value)-6);
  }
  if(current&&spot!==null){
   const line=current.children[0],box=current.children[1],text=current.children[2],position=y(spot);
   line.setAttribute('y1',position);line.setAttribute('y2',position);
   box.setAttribute('y',position-10);text.setAttribute('y',position+4);text.textContent=priceText(spot);
  }
  const chart=document.querySelector('[aria-label="Chart"]');
  const ohlc=chart?.querySelector('p.absolute');
  const latest=data.at(-1);
  if(ohlc&&latest){
   const values=[latest.o,latest.h,latest.l,latest.c];
   [...ohlc.children].forEach((item,index)=>{
    const value=item.querySelector('span');
    if(value&&values[index]!==undefined)value.textContent=priceText(values[index]);
   });
  }
 }
 function schedulePaint(){
  if(paintFrame)return;
  paintFrame=requestAnimationFrame(()=>{paintFrame=0;updateHeader();paintChart();});
 }
 function setChartError(value){
  chartError=value;
  root.dispatchEvent(new CustomEvent('axiora:live-status',{detail:{status,chartError,metricsError}}));
 }
 function setMetricsError(value){
  metricsError=value;
  root.dispatchEvent(new CustomEvent('axiora:live-status',{detail:{status,chartError,metricsError}}));
 }
 async function loadAssetContexts(dex){
  const response=await root.fetch('https://api.hyperliquid.xyz/info',{
   method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({type:'metaAndAssetCtxs',dex})
  });
  if(!response.ok)throw Error(`Market stats service returned ${response.status}`);
  const payload=await response.json();
  if(!Array.isArray(payload)||!Array.isArray(payload[0]?.universe)||!Array.isArray(payload[1]))throw Error('Market stats service returned an invalid response');
  payload[0].universe.forEach((asset,index)=>applyContext(asset.name,payload[1][index]));
 }
 async function refreshAssetContexts(){
  try{
   await Promise.all([loadAssetContexts(''),loadAssetContexts('xyz')]);
   setMetricsError(false);
  }catch(error){
   setMetricsError(true);
   throw error;
  }
 }
 async function loadCandles(selected){
  const request=++chartRequest;
  chartBars=[];setChartError(false);
  const endTime=Date.now(),startTime=endTime-intervals[selected.interval]*120;
  const response=await root.fetch('https://api.hyperliquid.xyz/info',{
   method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({type:'candleSnapshot',req:{coin:selected.coin,interval:selected.interval,startTime,endTime}})
  });
  if(!response.ok)throw Error(`Candle service returned ${response.status}`);
  const payload=await response.json();
  if(!Array.isArray(payload))throw Error('Candle service returned an invalid response');
  if(request!==chartRequest)return;
  chartBars=payload.map(normalizeBar).filter(Boolean).slice(-120);
  if(!chartBars.length)throw Error('No live candles were returned for this market');
  setChartError(false);paintChart();
 }
 function send(subscription,method='subscribe'){
  if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({method,subscription}));
 }
 function syncSelection(){
  const selected=currentSelection();
  if(!selected)return;
  const key=`${selected.coin}:${selected.interval}`;
  if(key===selection)return;
  if(selection){
   const coin=selection.slice(0,selection.lastIndexOf(':'));
   const interval=selection.slice(selection.lastIndexOf(':')+1);
   send({type:'activeAssetCtx',coin},'unsubscribe');
   send({type:'candle',coin,interval},'unsubscribe');
  }
  selection=key;
  send({type:'activeAssetCtx',coin:selected.coin});
  send({type:'candle',coin:selected.coin,interval:selected.interval});
  loadCandles(selected).catch(error=>{
   if(key!==selection)return;
   console.error('Unable to load live market candles:',error);
   setChartError(true);
  });
 }
 async function receiveFastAssetCtxs(encoded){
  if(typeof encoded!=='string')throw Error('Unexpected live market payload');
  const bytes=Uint8Array.from(atob(encoded),character=>character.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const updates=JSON.parse(await new Response(stream).text());
  for(const [coin,partial] of Object.entries(updates))applyContext(coin,partial);
  lastMessage=Date.now();
  if(status!=='live')emitStatus('live');
 }
 function connect(){
  if(stopped||typeof WebSocket==='undefined'){emitStatus('unavailable');return;}
  emitStatus(retry?'reconnecting':'connecting');
  socket=new WebSocket('wss://api.hyperliquid.xyz/ws');
  socket.addEventListener('open',()=>{
   retry=0;
   send({type:'fastAssetCtxs'});
   syncSelection();
  });
  socket.addEventListener('message',event=>{
   let message;
   try{message=JSON.parse(event.data);}catch(error){console.error('Invalid live market message:',error);return;}
   if(message.channel==='fastAssetCtxs'){
    decodeQueue=decodeQueue.then(()=>receiveFastAssetCtxs(message.data)).catch(error=>{
     console.error('Unable to decode live market updates:',error);emitStatus('error');
    });
   }else if(message.channel==='activeAssetCtx'){
    const data=message.data;
    if(data?.coin&&data.ctx)applyContext(data.coin,data.ctx);
   }else if(message.channel==='candle'){
    mergeBar(message.data);
   }
  });
  socket.addEventListener('close',()=>{
   if(stopped)return;
   selection='';
   emitStatus('reconnecting');
   retry=Math.min(retry+1,8);
   setTimeout(connect,Math.min(1000*2**retry,30000));
  });
  socket.addEventListener('error',()=>emitStatus('error'));
 }
 function start(){
  if(!seed||!markets.length)return;
  connect();
  syncSelection();
  setInterval(syncSelection,500);
  refreshAssetContexts().catch(error=>console.error('Unable to refresh live market stats:',error));
  setInterval(()=>refreshAssetContexts().catch(error=>console.error('Unable to refresh live market stats:',error)),15000);
  setInterval(()=>{
   if(lastMessage&&Date.now()-lastMessage>30000)emitStatus('stale');
  },5000);
  root.addEventListener('pagehide',()=>{stopped=true;socket?.close();},{once:true});
 }
 if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
 }
})(globalThis);
