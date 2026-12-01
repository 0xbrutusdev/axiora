/* An artistic entrance, not a network-loading indicator. Never locks scrolling. */
(() => {
  'use strict';
  const root=document.documentElement;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const key='kyrion.entrance.v1';
  const state={phase:'ready',revealAt:-Infinity,play:null};
  window.KyrionEntrance=state;
  let seen=false;
  try{seen=sessionStorage.getItem(key)==='seen';}catch{/* Storage is optional. */}
  if(!motion.matches&&!seen&&!location.hash)root.classList.add('intro-active');
  // Independent of DOM readiness, the overlay can never cover the page indefinitely.
  const failSafe=setTimeout(()=>{root.classList.remove('intro-active','entrance-leaving');},3600);
  document.addEventListener('DOMContentLoaded',()=>{
    const overlay=document.querySelector('#entrance');
    const canvas=document.querySelector('#entrance-glyphs');
    const context=canvas.getContext('2d');
    const replay=document.querySelector('.scene-replay');
    let frame=0,revealTimer=0,cleanupTimer=0,startedAt=0;
    const polygon=[[67,40],[137,40],[137,151],[249,40],[326,40],[184,187],[326,320],[239,320],[137,225],[137,320],[67,320]];
    function inside(x,y){let hit=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const [xi,yi]=polygon[i],[xj,yj]=polygon[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;}return hit;}
    function paint(now){
      if(state.phase!=='forming'||!context||document.hidden)return;
      const progress=Math.min(1,(now-startedAt)/1450),size=Math.min(560,innerWidth*(innerWidth<=700?.78:.66));
      const dpr=Math.min(devicePixelRatio||1,1.5);
      if(canvas.width!==Math.round(size*dpr)){canvas.width=Math.round(size*dpr);canvas.height=Math.round(size*dpr);}
      context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,size,size);
      const step=innerWidth<700?10:13,scale=size*.8/360,offset=size*.1,alphabet='.:+=#@';
      context.font=`${step}px monospace`;context.textAlign='center';context.textBaseline='middle';
      for(let y=40,row=0;y<320;y+=step/scale,row++)for(let x=67,column=0;x<326;x+=step/scale,column++){
        if(!inside(x,y))continue;
        const order=y/360*.65+(Math.sin(column*5.7+row*2.9)+1)*.13;
        if(progress<order)continue;
        const resolved=progress>.78,shift=resolved?5:Math.floor((now-startedAt)/85+column*.7+row*.3)%alphabet.length;
        context.fillStyle=resolved?'#cfdfc4':((row+column)%4===0?'#e6efdf':'#8faf83');
        context.globalAlpha=Math.min(1,(progress-order)*5)*.8;
        context.fillText(alphabet[shift],offset+x*scale,offset+y*scale);
      }
      context.globalAlpha=1;
      frame=requestAnimationFrame(paint);
    }
    function end(immediate=false){
      if(state.phase==='ready'&&!root.classList.contains('intro-active'))return;
      clearTimeout(revealTimer);clearTimeout(cleanupTimer);cancelAnimationFrame(frame);
      state.phase='revealing';state.revealAt=performance.now();
      root.classList.add('entrance-reveal');
      if(immediate){root.classList.remove('intro-active','entrance-leaving');state.phase='ready';}
      else{root.classList.add('entrance-leaving');cleanupTimer=setTimeout(()=>{root.classList.remove('intro-active','entrance-leaving');state.phase='ready';},820);}
      try{sessionStorage.setItem(key,'seen');}catch{/* Storage is optional. */}
    }
    function play(){
      if(motion.matches)return;
      clearTimeout(revealTimer);clearTimeout(cleanupTimer);clearTimeout(failSafe);cancelAnimationFrame(frame);
      root.classList.remove('entrance-leaving','entrance-reveal');
      root.classList.add('intro-active');
      state.phase='forming';state.revealAt=Infinity;startedAt=performance.now();
      // Re-create CSS animations on replay without forcing layout.
      overlay.getAnimations({subtree:true}).forEach(animation=>{animation.cancel();animation.play();});
      if(context)frame=requestAnimationFrame(paint);
      revealTimer=setTimeout(()=>end(),1550);
      cleanupTimer=setTimeout(()=>end(true),3400);
    }
    state.play=play;
    replay.addEventListener('click',play);
    overlay.querySelector('button').addEventListener('click',()=>end(true));
    document.addEventListener('keydown',()=>{if(state.phase==='forming'||state.phase==='revealing')end(true);});
    document.addEventListener('focusin',()=>{if(state.phase==='forming'||state.phase==='revealing')end(true);});
    window.addEventListener('wheel',()=>end(true),{passive:true});
    window.addEventListener('touchstart',()=>end(true),{passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)end(true);});
    motion.addEventListener('change',()=>{if(motion.matches)end(true);});
    window.addEventListener('pageshow',event=>{if(event.persisted)end(true);});
    if(root.classList.contains('intro-active'))play();
  },{once:true});
})();
