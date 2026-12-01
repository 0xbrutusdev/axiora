import {renderTree} from './landing.mjs';
const n=(type,props={},...children)=>({type,props,children:children.flat()});
const link=(text,href)=>n('a',{href},text);
const group=(title,...children)=>n('div',{},n('h3',{},title),...children);
const footerTree=contractAddress=>n('section',{id:'contact','aria-labelledby':'contact-title',className:'ax-static-footer'},
 n('img',{src:'/brand/footer-still.svg',alt:'','aria-hidden':'true',className:'ax-footer-art',width:1600,height:800}),
 n('div',{className:'ax-footer-copy'},n('h2',{id:'contact-title'},'Open the terminal.'),n('a',{href:'/terminal',className:'ax-trade-button'},'Launch app')),
 n('div',{className:'ax-footer-links'},group('Product',link('Terminal','/terminal'),link('How it works','/docs')),group('Data',link('Market snapshots','/docs#markets'),link('Pricing model','/docs#pricing')),group('Token',n('span',{},`AXR · CA: ${contractAddress?`${contractAddress.slice(0,6)}…${contractAddress.slice(-4)}`:'coming soon'}`),link('Read the mechanics','/docs#token')),group('AXIORA',n('span',{},'© 2026 AXIORA'),link('Back to top','#top'))));
function flightTree(node){if(typeof node==='string')return node;return ['$',node.type,null,{...node.props,...(node.children.length?{children:node.children.length===1?flightTree(node.children[0]):node.children.map(flightTree)}:{})}];}
// Keep the static HTML and the serialized server component tree identical.
export function updateFooter(source,file,contractAddress=''){
 if(!/[\\/]dist[\\/]index\.html$/.test(file))return source;
 const tree=footerTree(contractAddress);
 const start=source.indexOf('<section id="contact"'),end=source.indexOf('</section>',start);
 if(start<0||end<0)throw Error('Footer HTML boundary changed');
 source=source.slice(0,start)+renderTree(tree).replace(/(<img\b[^>]*>)<\/img>/g,'$1')+source.slice(end+10);
 let replaced=0;
 function walk(node){if(Array.isArray(node)&&node[0]==='$'&&node[1]==='section'&&node[3]?.id==='contact'){replaced++;return flightTree(tree);}if(Array.isArray(node))return node.map(walk);if(node&&typeof node==='object')return Object.fromEntries(Object.entries(node).map(([k,v])=>[k,walk(v)]));return node;}
 source=source.replace(/<script>self\.__next_f\.push\(([\s\S]*?)\)<\/script>/g,(script,json)=>{
  const payload=JSON.parse(json);if(payload[0]!==1||typeof payload[1]!=='string'||!payload[1].includes('"id":"contact"'))return script;
  payload[1]=payload[1].split('\n').map(line=>{const colon=line.indexOf(':');if(colon<0)return line;let record;try{record=JSON.parse(line.slice(colon+1));}catch{return line;}return line.slice(0,colon+1)+JSON.stringify(walk(record));}).join('\n');
  return '<script>self.__next_f.push('+JSON.stringify(payload).replaceAll('<','\\u003c')+')</script>';
 });
 if(replaced!==1)throw Error('Expected one serialized footer, got '+replaced);
 return source;
}
