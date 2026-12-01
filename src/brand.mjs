import {updateFooter} from './footer.mjs';
import {updateAppBackgrounds} from './app-background.mjs';
import {updateLanding} from './landing.mjs';
// Apply branding to HTML and hydrated chunks together so React retains identical markup.
export function brand(source, file, contractAddress='') {
 source=source.replace(/"GithubLink",0,\(\{className:e=""\}\)=>[\s\S]*?(?=,"NAV",0)/g,'"GithubLink",0,()=>null');
 source=source.replace(/<a\b[^>]*href="https:\/\/github\.com[^\"]*"[^>]*>[\s\S]*?<\/a>/g,'');
 source=source.replaceAll('/brand/yutori-mark-ink.png','/brand/axiora-mark.svg').replaceAll('/brand/cyanotype.html','/brand/flow.html');
 source=source.replaceAll('yutori_trade','axiorfi').replaceAll('https://yutori.trade','https://axiorafi.xyz').replaceAll('yutori.xyz','axiorafi.xyz');
 source=source.replace(/\byutori\b/g,'AXIORA').replace(/\bYUTORI\b/g,'AXIORA').replace(/\bYTR\b/g,'AXR');
 source=source.replaceAll('CA: soon','CA: coming soon').replaceAll('Indigo print background','AXIORA emerald fog and flowing ribbons');
 source=source.replaceAll('Room for your conviction','Trade the move');
 source=source.replaceAll('Buy $AXR','Launch updates');
 source=source.replace(/let U=w\.default\.env\.NEXT_PUBLIC_BUY_YTR_URL\?\?""/, 'let U="https://x.com/axiorfi"');
 const shortAddress=contractAddress?`${contractAddress.slice(0,6)}…${contractAddress.slice(-4)}`:'';
 const copyButton=contractAddress
  ?`onClick:()=>{navigator.clipboard.writeText("${contractAddress}"),r(!0),setTimeout(()=>r(!1),1500)},children:n?"Copied":"CA: ${shortAddress}"`
  :'disabled:!0,children:"CA: coming soon"';
 source=source.replace('onClick:()=>{navigator.clipboard.writeText(o.addresses.token),r(!0),setTimeout(()=>r(!1),1500)},children:n?"Copied":"Copy CA"',copyButton);
 if(contractAddress)source=source.replaceAll('CA: coming soon',`CA: ${shortAddress}`);
 // The original reference palette appears in CSS variables and canvas configuration.
 for(const [from,to] of [['#f4e6cf','#f4f3e9'],['#192e49','#103c2d'],['#193044','#103c2d'],['#a8432a','#237747'],['#0e1f33','#061d16']]) source=source.replaceAll(from,to);
 source=source.replace(/\/favicon\.ico(?:\?favicon\.[a-z0-9.]+\.ico)?/g,'/favicon.ico?v=axr-2');
 source=source.replace(/\/(favicon-(?:16x16|32x32)\.png|apple-icon-180x180\.png)(?!\?)/g,'/$1?v=axr-2');
 if(file.endsWith('.html')) {
  source=source.replace(/<link[^>]+rel="(?:shortcut icon|icon|apple-touch-icon)"[^>]*>/g,'');
  source=source.replace('<head>','<head><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=axr-2"><link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg?v=axr-2"><link rel="apple-touch-icon" sizes="180x180" href="/apple-icon-180x180.png?v=axr-2"><meta name="twitter:site" content="@axiorfi">');
 }
 return updateFooter(updateAppBackgrounds(updateLanding(source,file),file),file,contractAddress);
}
