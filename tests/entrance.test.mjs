import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile('src/entrance.js','utf8');
function boot({reduced=false,seen=false,hash='',storageFails=false}={}){
 const classes=new Set(),timers=new Map(),events={},windowEvents={},clicks={};let nextTimer=0;
 const root={classList:{add(...names){names.forEach(n=>classes.add(n));},remove(...names){names.forEach(n=>classes.delete(n));},contains:n=>classes.has(n)}};
 const motion={matches:reduced,addEventListener(name,fn){events.motion=fn;}};
 const overlay={getAnimations:()=>[],querySelector:()=>({addEventListener(name,fn){clicks.skip=fn;}})};
 const replay={addEventListener(name,fn){clicks.replay=fn;}};
 const document={documentElement:root,hidden:false,querySelector(selector){return selector==='#entrance'?overlay:selector==='#entrance-glyphs'?{getContext:()=>null}:replay;},addEventListener(name,fn){events[name]=fn;}};
 const window={addEventListener(name,fn){windowEvents[name]=fn;}};
 const storage={getItem(){if(storageFails)throw Error('Storage blocked');return seen?'seen':null;},setItem(){if(storageFails)throw Error('Storage blocked');seen=true;}};
 const context=vm.createContext({document,window,location:{hash},matchMedia:()=>motion,sessionStorage:storage,performance:{now:()=>1000},setTimeout(fn,delay){const id=++nextTimer;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),cancelAnimationFrame(){},requestAnimationFrame:()=>1});
 vm.runInContext(source,context);events.DOMContentLoaded();
 const run=delay=>{const entry=[...timers].find(([,timer])=>timer.delay===delay);assert(entry,`Missing ${delay}ms timer`);timers.delete(entry[0]);entry[1].fn();};
 return {classes,events,windowEvents,clicks,window,document,motion,run};
}
test('entrance resolves and releases the overlay without waiting for WebGL',()=>{
 const app=boot();assert(app.classes.has('intro-active'));assert.equal(app.window.KyrionEntrance.phase,'forming');
 app.run(1550);assert(app.classes.has('entrance-reveal'));assert(app.classes.has('entrance-leaving'));
 app.run(820);assert(!app.classes.has('intro-active'));assert.equal(app.window.KyrionEntrance.phase,'ready');
 app.clicks.replay();assert(app.classes.has('intro-active'));app.clicks.skip();assert(!app.classes.has('intro-active'));
});
test('reduced motion, repeat visits, and direct section links bypass the automatic entrance',()=>{
 for(const options of [{reduced:true},{seen:true},{hash:'#simulate'}]){const app=boot(options);assert(!app.classes.has('intro-active'));assert.equal(app.window.KyrionEntrance.phase,'ready');}
 const app=boot({reduced:true});app.clicks.replay();assert(!app.classes.has('intro-active'));
});
test('input, hidden tabs, motion preference changes, and unavailable storage cannot trap the page',()=>{
 for(const name of ['keydown','focusin']){const app=boot({storageFails:true});app.events[name]();assert(!app.classes.has('intro-active'));}
 for(const name of ['wheel','touchstart']){const app=boot();app.windowEvents[name]();assert(!app.classes.has('intro-active'));}
 const hidden=boot();hidden.document.hidden=true;hidden.events.visibilitychange();assert(!hidden.classes.has('intro-active'));
 const reduced=boot();reduced.motion.matches=true;reduced.events.motion();assert(!reduced.classes.has('intro-active'));
});
