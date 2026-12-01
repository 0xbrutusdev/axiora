import {readFile,writeFile} from 'node:fs/promises';
const capture=JSON.parse(await readFile('data/capture.json','utf8')),failures=[];
for(const failure of capture.failures){
 const match=/^candles-(.+)-(15m|1h|4h|1d)\.json$/.exec(failure.file);
 try{
  if(!match)throw Error('Unknown snapshot');
  const res=await fetch(`https://yutori.trade/api/candles?symbol=${match[1]}&interval=${match[2]}`,{signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error(String(res.status));
  await writeFile(`data/${failure.file}`,JSON.stringify(await res.json()));
  console.log(`Recovered ${failure.file}`);
 }catch(error){failures.push({...failure,error:String(error)});}
}
capture.failures=failures;await writeFile('data/capture.json',JSON.stringify(capture,null,2));
console.log({failures});
