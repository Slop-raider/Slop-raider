// Play whole runs without a screen, one worker per core:
//   node tools/balance.mjs [seeds] [first seed]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {create,tick,size,HOUSE} from '../public/world.mjs';
import {pilot} from '../public/pilot.mjs';

const players={
  Beginner:{pace:34,fear:.55,sight:5.5,wobble:14},
  Casual:{pace:20,fear:.8,sight:6.5,wobble:7},
  Good:{pace:10,fear:1,sight:9,wobble:3},
  Perfect:{pace:4,fear:1.1,sight:12}
};
function play(name,seed){
  let dice=seed,most=0,king=0;
  const g=create(Math.imul(seed,0x9e3779b9)),tiers=[];
  const steer=pilot({...players[name],random:()=>(dice=(Math.imul(dice,1103515245)+12345)>>>0)/4294967296});
  const started=performance.now();
  while(!g.over){
    tick(g,steer(g),(type,x)=>{
      if(type==='tier')tiers[x]=g.time;
      if(type==='feast')king=g.time;
    });
    most=Math.max(most,g.things.length);
  }
  return {name,king,tiers,most,hits:g.hits,over:g.over,time:g.time,top:size(g.top),ms:(performance.now()-started)/g.time};
}
if(!isMainThread)parentPort.postMessage(workerData.map(([name,seed])=>play(name,seed)));
else{
  const count=Number(process.argv[2]||16),first=Number(process.argv[3]||1);
  const jobs=Object.keys(players).flatMap(name=>Array.from({length:count},(_,i)=>[name,first+i]));
  const cores=availableParallelism();
  const runs=(await Promise.all(Array.from({length:cores},(_,i)=>new Promise((done,fail)=>
    new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,j)=>j%cores===i)}).on('message',done).on('error',fail)
  )))).flat();
  const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:NaN;
  const seconds=list=>list.length?Math.round(mean(list)/60)+' s':'-';
  console.log('| Player | House size | Ate the King | Ate the moon | Hits | Median size | House at | King at | Run |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for(const name of Object.keys(players)){
    const mine=runs.filter(r=>r.name===name),pct=f=>Math.round(100*mine.filter(f).length/count)+'%';
    console.log('| '+[name,pct(r=>r.tiers[HOUSE]),pct(r=>r.king),pct(r=>r.over==='moon'),mean(mine.map(r=>r.hits)).toFixed(1),
      mine.map(r=>r.top).sort((a,b)=>a-b)[count>>1].toFixed(1)+' m',seconds(mine.flatMap(r=>r.tiers[HOUSE]||[])),
      seconds(mine.flatMap(r=>r.king||[])),seconds(mine.map(r=>r.time))].join(' | ')+' |');
  }
  console.log('\nMean second each step of the ladder was reached');
  for(const name of Object.keys(players))console.log(name.padEnd(9),[1,2,3,4,5,6,7,8].map(k=>seconds(runs.filter(r=>r.name===name).flatMap(r=>r.tiers[k]||[]))).join('  '));
  console.log('Most things at once',Math.max(...runs.map(r=>r.most)),' ms per tick',mean(runs.map(r=>r.ms)).toFixed(3));
}
