const shell='theme-terminal relative z-10 flex min-h-svh flex-col bg-surface-scene font-body text-overlay-foreground';
const attributes={src:'/brand/flow.html?surface=app',title:'AXIORA flowing app atmosphere',className:'ax-app-atmosphere','aria-hidden':'true',tabIndex:-1};
export function updateAppBackgrounds(source,file){
 const tick=String.fromCharCode(96);
 if(file.endsWith('3jxmbho4-byt8.js')){
  const badgeStart='children:[(0,t.jsx)("span",{className:"hidden font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-accent sm:inline",children:';
  const badgeEnd='}),a?e.ready?';const a=source.indexOf(badgeStart),b=source.indexOf(badgeEnd,a);
  if(a<0||b<0)throw Error('Engine badge boundary changed');source=source.slice(0,a)+'children:[null,a?e.ready?'+source.slice(b+badgeEnd.length);
  source=source.replaceAll('className:'+tick+'${i} border-rule text-muted'+tick+',children:c(a)','className:'+tick+'${i} border-rule text-muted'+tick+',title:a,"data-wallet-address":a,children:c(a)');
  source=source.replace('absolute left-5 top-full z-30 mt-1 grid w-[min(44rem,calc(100vw-2.5rem))]', 'ax-market-menu absolute left-5 top-full z-30 mt-1 grid w-[min(44rem,calc(100vw-2.5rem))]');
 }
 if(file.endsWith('01s4tcb3kmgfj.js')){
  const address='className:'+tick+'${u} text-muted'+tick+',children:';
  if(!source.includes(address))throw Error('Staking address boundary changed');
  source=source.replace(address,()=> 'className:'+tick+'${u} text-muted'+tick+',title:p.user,"data-wallet-address":p.user,children:');
 }
 if(/(?:01s4tcb3kmgfj|2mvn2vhop4xz9|3jxmbho4-byt8)\.js$/.test(file)){
  const target=`className:"${shell}",children:[`;
  if(!source.includes(target))throw Error('App background shell boundary changed: '+file);
  source=source.replace(target,`className:"${shell} ax-app-shell",children:[(0,t.jsx)("iframe",${JSON.stringify(attributes)}),`);
 }
 if(/[\\/](terminal|stake|stats)[\\/]index\.html$/.test(file)){
  const target=`<div class="${shell}">`;
  if(!source.includes(target))throw Error('App HTML shell boundary changed: '+file);
  source=source.replace(target,`<div class="${shell} ax-app-shell">`+'<iframe src="/brand/flow.html?surface=app" title="AXIORA flowing app atmosphere" class="ax-app-atmosphere" aria-hidden="true" tabindex="-1"></iframe>');
  source=source.replace('</head>','<link rel="stylesheet" href="/fork/app.css?v=axr-ui-2"></head>');
 }
 return source;
}
