import {readFile} from 'node:fs/promises';
const markets=JSON.parse(await readFile(new URL('../data/markets.json',import.meta.url),'utf8')).data.filter(m=>['BTC','ETH','SOL','HYPE'].includes(m.symbol));
const n=(type,props={},...children)=>({type,props,children:children.flat()});
const tape=()=>markets.map(m=>n('span',{className:'ax-market'},n('strong',{},m.symbol),n('span',{},m.mark.toLocaleString('en-US',{maximumFractionDigits:2})),n('span',{className:m.change24h>=0?'ax-positive':'ax-negative'},`${m.change24h>=0?'+':''}${(m.change24h*100).toFixed(2)}%`)));
export const heroTree=n('section',{id:'hero',className:'ax-hero','aria-labelledby':'hero-title'},
 n('iframe',{src:'/brand/flow.html',title:'AXIORA emerald market currents','aria-hidden':'true',tabIndex:-1,className:'ax-hero-atmosphere'}),
 n('div',{className:'ax-hero-copy'},n('p',{className:'ax-hero-eyebrow'},'Perp-powered options'),n('h1',{id:'hero-title'},'Trade',n('span',{},'the move.')),n('p',{className:'ax-hero-summary'},'Define your risk. Keep the upside.'),n('div',{className:'ax-hero-actions'},n('a',{href:'/terminal',className:'ax-trade-button'},'Launch app'),n('a',{href:'/docs',className:'ax-docs-link'},'How it works'))),
 n('div',{className:'ax-market-strip'},n('span',{className:'ax-market-label'},'Market snapshot'),n('div',{className:'ax-market-window'},n('div',{className:'ax-market-track'},n('div',{className:'ax-market-group'},...tape()),n('div',{className:'ax-market-group','aria-hidden':'true'},...tape()),n('div',{className:'ax-market-group','aria-hidden':'true'},...tape())))));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderTree(node){if(typeof node==='string')return esc(node);const attrs=Object.entries(node.props).map(([k,v])=>` ${k==='className'?'class':k==='tabIndex'?'tabindex':k}="${esc(v)}"`).join('');return `<${node.type}${attrs}>${node.children.map(renderTree).join('')}</${node.type}>`;}
export function reactTree(node){if(typeof node==='string')return JSON.stringify(node);const props={...node.props};const children=node.children.map(reactTree);return `(0,t.${children.length>1?'jsxs':'jsx'})(${JSON.stringify(node.type)},{...${JSON.stringify(props)}${children.length?',children:'+(children.length>1?'['+children.join(',')+']':children[0]):''}})`;}
export const loaderHtml='<img class="ax-intro-mark" src="/brand/axiora-mark.svg" alt="" aria-hidden="true">';
export function updateLanding(source,file){
 if(file.endsWith('2vjoxk3rze4b4.js')){
  const start='"YutoriHero",0,({content:e})=>{',end='}],87652)}]);';
  const a=source.indexOf(start),b=source.indexOf(end,a);
  if(a<0||b<0)throw Error('Landing hero export boundary changed');
  source=source.slice(0,a)+start+'return '+reactTree(heroTree)+source.slice(b);
  const pre='(0,t.jsx)(i.animated.pre,{"aria-hidden":"true",className:"absolute top-1/2 left-1/2 -translate-1/2';
  const p=source.indexOf(pre),q=source.indexOf('}),(0,t.jsxs)(i.animated.div',p);
  if(p<0||q<0)throw Error('Loader mark boundary changed');
  source=source.slice(0,p)+'(0,t.jsx)("img",{className:"ax-intro-mark",src:"/brand/axiora-mark.svg",alt:"","aria-hidden":"true"'+source.slice(q);
  source=source.replace('N(2400)','N(450)').replace('duration:1300','duration:600');
 }
 if(/[\\/]dist[\\/]index\.html$/.test(file)){
  const a=source.indexOf('<section id="hero"'),b=source.indexOf('</section>',a);
  if(a<0||b<0)throw Error('Landing HTML boundary changed');
  source=source.slice(0,a)+renderTree(heroTree)+source.slice(b+10);
  source=source.replace(/<pre\b[^>]*text-ascii[\s\S]*?<\/pre>/,loaderHtml);
 }
 return source.replaceAll('Making room','Loading AXIORA').replaceAll('Making Room','Loading AXIORA').replaceAll('MAKING ROOM','LOADING AXIORA');
}
