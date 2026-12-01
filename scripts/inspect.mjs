import fs from 'node:fs';
for(const route of ['terminal','stake','stats']){
 const s=fs.readFileSync(`dist/${route}/index.html`,'utf8');
 console.log(route,[...s.matchAll(/src="([^"]+\.js)"/g)].map(x=>x[1]).join('\n'));
}
for(const f of fs.readdirSync('dist/_next/static/chunks').filter(x=>x.endsWith('.js'))){
 const s=fs.readFileSync('dist/_next/static/chunks/'+f,'utf8');
 if(s.includes('useEngine')&&!s.includes('let nR=')){
  console.log('\nFILE',f);
  for(const word of ['.state','.account','.token','.open(','Positions','Stake']){
   let i=s.indexOf(word);if(i>=0)console.log(word,s.slice(Math.max(0,i-250),i+800));
  }
 }
}
