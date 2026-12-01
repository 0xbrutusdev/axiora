const shell='theme-terminal relative z-10 flex min-h-svh flex-col bg-surface-scene font-body text-overlay-foreground';
const attributes={src:'/brand/flow.html?surface=app',title:'AXIORA flowing app atmosphere',className:'ax-app-atmosphere','aria-hidden':'true',tabIndex:-1};
export function updateAppBackgrounds(source,file){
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
