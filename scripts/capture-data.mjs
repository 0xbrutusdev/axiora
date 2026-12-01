import {mkdir, writeFile} from 'node:fs/promises';
const origin='https://yutori.trade';
const directory='data';
await mkdir(directory,{recursive:true});
async function get(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw new Error(`${url}: ${response.status}`);
 return response.json();
}
const markets=await get(origin+'/api/markets');
await writeFile(`${directory}/markets.json`,JSON.stringify(markets));
const tasks=markets.data.flatMap(m=>[
 ...['15m','1h','4h','1d'].map(interval=>({file:`candles-${encodeURIComponent(m.symbol)}-${interval}.json`,url:`${origin}/api/candles?symbol=${encodeURIComponent(m.symbol)}&interval=${interval}`})),
 {file:`vol-${encodeURIComponent(m.symbol)}.json`,url:`${origin}/api/vol?symbol=${encodeURIComponent(m.symbol)}`}
]);
const failures=[];
let done=0;
await Promise.all(Array.from({length:6},async()=>{
 while(tasks.length){
  const task=tasks.shift();
  try {const value=await get(task.url);await writeFile(`${directory}/${task.file}`,JSON.stringify(value));}
  catch(error){failures.push({file:task.file,error:String(error)});}
  done++;if(done%25===0)console.log(`${done} market snapshots captured`);
 }
}));
for(const name of ['health','treasury','stats']){
 const value=await get(`https://engine-production-d9a23d08.up.railway.app/${name}`);
 await writeFile(`${directory}/${name}.json`,JSON.stringify(value));
}
await writeFile(`${directory}/capture.json`,JSON.stringify({capturedAt:new Date().toISOString(),origin,markets:markets.data.length,failures},null,2));
console.log(JSON.stringify({markets:markets.data.length,failures}));
