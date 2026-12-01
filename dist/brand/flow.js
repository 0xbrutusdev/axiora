(function(){
 'use strict';
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const lines=[...document.querySelectorAll('[data-line]')];
 const ribbons=[...document.querySelectorAll('[data-ribbon]')];
 const trails=[...document.querySelectorAll('[data-trail]')];
 let frame=0,last=0,elapsed=0,previous=0;
 function points(index,time){const result=[];for(let x=-160;x<=1600;x+=32){const unit=(x+160)/1760;const y=610-unit*210+Math.sin(unit*Math.PI*2.15+time*.42+index*1.7)*(100+index*17)+Math.sin(unit*Math.PI*3-time*.3+index)*32+index*35;result.push([x,y]);}return result;}
 function line(points){return points.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');}
 function draw(time){for(const path of lines){const index=Number(path.dataset.line),pts=points(index,time),d=line(pts);path.setAttribute('d',d);const ribbon=ribbons.find(r=>Number(r.dataset.ribbon)===index);if(ribbon){const lower=pts.map(([x,y],i)=>[x,y+65+Math.sin(i*.08+time*.3)*35]).reverse();ribbon.setAttribute('d',d+line(lower).replace(/^M/,'L')+'Z');}const trail=trails.find(r=>Number(r.dataset.trail)===index);if(trail)trail.setAttribute('d',d);}}
 function tick(now){frame=requestAnimationFrame(tick);if(!previous)previous=now;elapsed+=Math.min(now-previous,80);previous=now;if(now-last<33)return;last=now;draw(elapsed/1000);}
 function sync(){cancelAnimationFrame(frame);frame=0;previous=0;if(!motion.matches&&!document.hidden)frame=requestAnimationFrame(tick);else draw(0);}
 motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));window.addEventListener('pageshow',sync);draw(0);sync();
})();
