/* Financial estimates reuse the existing demo model; no execution requests. */
(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const money=(n,d=2)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:d}).format(n);
 const seed=window.__YUTORI_DATA__,form=document.querySelector('#sim-form');
 const markets=seed.markets.data.filter(m=>['BTC','ETH','SOL','HYPE'].includes(m.symbol));
 document.querySelector('#asset').replaceChildren(...markets.map(m=>{const el=document.createElement('option');el.value=m.symbol;el.textContent=`${m.symbol} / ${m.name}`;return el;}));
 document.querySelector('#market-ticker').replaceChildren(...markets.map(m=>{const el=document.createElement('div');el.className='ticker-item';const name=document.createElement('b'),price=document.createElement('span');name.textContent=m.symbol;price.textContent=money(m.mark);el.append(name,price);return el;}));
 const treasury=seed.treasury?.data;
 if(treasury){
  document.querySelector('#protocol-volume').textContent=money(treasury.volumeUsd);
  document.querySelector('#protocol-fees').textContent=money(treasury.protocolFeesUsd);
  document.querySelector('#protocol-burned').textContent=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(treasury.chain.fuelBurned)+' YTR';
 }
 function update(){
  if(!form.checkValidity()){document.querySelector('#sim-note').textContent='Enter a risk budget between 10 and 100,000 USDC to calculate an estimate.';for(const id of ['quote-premium','quote-exposure','quote-budget'])document.getElementById(id).textContent='—';document.querySelector('#payoff-path').setAttribute('d','');document.querySelector('#payoff-fill').setAttribute('d','');return;}
  const data=new FormData(form),market=markets.find(m=>m.symbol===data.get('asset')),side=data.get('side'),days=Number(data.get('days')),budget=Number(data.get('budget')),ratio=Number(data.get('strike'))/100,strike=market.mark*ratio;
  // Match the captured runtime's expiry selection and demo model pricing.
  const surface=seed.vol[market.symbol]??[],target=Date.parse(seed.capture.capturedAt??'2026-11-30T00:00:00Z')+days*86400000;
  const valid=surface.filter(v=>Number.isFinite(v.atmIv)&&v.atmIv>0).sort((a,b)=>a.expiry-b.expiry);
  let vol=.8;
  if(valid.length)vol=(valid.find(v=>v.expiry>=target)??valid.at(-1)).atmIv;
  const quote=YutoriDemoModel.option(side,market.mark,strike,days/365,vol),units=budget/quote.price;
  document.querySelector('#strike-value').value=`${Math.round(ratio*100)}%`;
  document.querySelector('#spot-value').textContent=`${market.symbol} ${money(market.mark)}`;
  document.querySelector('#quote-premium').textContent=money(quote.price);
  document.querySelector('#quote-exposure').textContent=money(units*quote.delta*market.mark,0);
  document.querySelector('#quote-budget').textContent=money(budget,0);
  const values=Array.from({length:81},(_,i)=>{const spot=market.mark*(.8+i*.005);return units*YutoriDemoModel.option(side,spot,strike,0,vol).price-budget;});
  const min=-budget*1.2,max=Math.max(budget,Math.max(...values))*1.12,y=v=>265-(v-min)/(max-min)*220;
  const points=values.map((v,i)=>`${45+i/80*585},${y(v)}`);
  document.querySelector('#payoff-path').setAttribute('d','M'+points.join('L'));
  document.querySelector('#payoff-fill').setAttribute('d','M'+points.join('L')+`L630,${y(0)}L45,${y(0)}Z`);
  document.querySelector('#zero-line').setAttribute('y1',y(0));document.querySelector('#zero-line').setAttribute('y2',y(0));
  document.querySelector('#payoff-title').textContent=`${market.symbol} ${side}, ${days} days, strike ${money(strike)}, target budget ${money(budget)}. Theoretical expiry P&L ranges from ${money(Math.min(...values))} to ${money(Math.max(...values))} across minus to plus 20 percent underlying movement.`;
  document.querySelector('#sim-note').textContent=`Existing demo pricing model · ${valid.length?'captured volatility':'demo volatility assumption of 80%'} · snapshot prices, not a live quote. Excludes fees, funding, slippage, and execution gaps. Target budget is not a guaranteed loss cap.`;
 }
 form.addEventListener('input',update);form.addEventListener('submit',e=>e.preventDefault());update();
 if(!reduced&&window.gsap&&window.ScrollTrigger){
  gsap.registerPlugin(ScrollTrigger);
  if(window.Lenis){const lenis=new Lenis({duration:.85,smoothWheel:true,anchors:true});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);}
  for(const section of document.querySelectorAll('.section'))gsap.from(section.querySelectorAll('h2,.editorial,.risk-copy>p,.protocol-copy'),{y:30,opacity:0,duration:.85,stagger:.09,ease:'power2.out',scrollTrigger:{trigger:section,start:'top 85%',toggleActions:'play none none reverse'}});
  gsap.from('.market-curve',{strokeDasharray:1600,strokeDashoffset:1600,scrollTrigger:{trigger:'.curve-stage',start:'top 90%',end:'bottom 35%',scrub:1}});
  gsap.from('.payoff-line',{strokeDasharray:700,strokeDashoffset:700,scrollTrigger:{trigger:'.risk',start:'top 65%',end:'center 45%',scrub:1}});
 }
 const loadScene=()=>{const script=document.createElement('script');script.src='/fork/sculpture.js';script.async=true;document.head.append(script);};
 if('requestIdleCallback' in window)requestIdleCallback(loadScene,{timeout:1000});else setTimeout(loadScene,100);
})();
