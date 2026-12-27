// Play whole rounds without a screen, one worker per core. The player under test meets
// seven computer blobs, as on a quiet day:
//   node tools/balance.mjs [seeds] [first seed]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import {create,tick,size,ranking,HOUSE} from '../public/world.mjs';
import {pilot,computers,temper} from '../public/pilot.mjs';

const players={
  Beginner:{pace:34,fear:.55,sight:5.5,wobble:14,aim:.25},
  Casual:{pace:20,fear:.8,sight:6.5,wobble:7,aim:.55},
  Good:{pace:10,fear:1,sight:9,wobble:3,aim:.85},
  Perfect:{pace:4,fear:1.1,sight:12}
};
function play(name,seed){
  let dice=seed,most=0,king=0,bites=0,bitten=0,relics=0,splats=0,splatted=0,shots=0;
  const random=()=>(dice=(Math.imul(dice,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<5;i++)random();
  const g=create(Math.imul(seed,0x9e3779b9),[{name:'ME'},...computers(7,random)].map((c,seat)=>({...c,seat}))),tiers=[];
  for(const p of g.blobs)if(p!==g.p)p.brain=temper(random);
  const steer=pilot({...players[name],random}),started=performance.now();
  while(!g.over){
    tick(g,steer(g),(type,x,p)=>{
      if(type==='bite'){if(p===g.p)bitten++;else if(x===g.p)bites++;}
      if(type==='splat'){if(p===g.p)splatted++;else if(x===g.p)splats++;}
      if(p!==g.p)return;
      if(type==='shoot')shots++;
      if(type==='tier')tiers[x]=g.time;
      if(type==='feast')king=g.time;
      if(type==='relic')relics++;
    });
    most=Math.max(most,g.things.length);
  }
  return {name,king,tiers,most,bites,bitten,relics,hits:g.p.hits-bitten-splatted,splats,splatted,shots,rank:1+ranking(g).indexOf(g.p),time:g.time,top:size(g.p.top),
    rivals:g.blobs.slice(1).map(p=>size(p.top)),ms:(performance.now()-started)/g.time};
}
if(!isMainThread)parentPort.postMessage(workerData.map(([name,seed])=>play(name,seed)));
else{
  const count=Number(process.argv[2]||4),first=Number(process.argv[3]||1);
  const jobs=Object.keys(players).flatMap(name=>Array.from({length:count},(_,i)=>[name,first+i]));
  const cores=availableParallelism();
  const runs=(await Promise.all(Array.from({length:cores},(_,i)=>new Promise((done,fail)=>
    new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,j)=>j%cores===i)}).on('message',done).on('error',fail)
  )))).flat();
  const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:NaN;
  const middle=list=>list.sort((a,b)=>a-b)[list.length>>1].toFixed(1)+' m';
  const seconds=list=>list.length?Math.round(mean(list)/60)+' s':'-';
  console.log('| Player | House size | Bit the King | Ate the moon | Mean rank | Hits | Bitten | Bites | Splatted | Splats | Relics | Median size | House at | King at | Round |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for(const name of Object.keys(players)){
    const mine=runs.filter(r=>r.name===name),pct=f=>Math.round(100*mine.filter(f).length/count)+'%',avg=f=>mean(mine.map(f)).toFixed(1);
    console.log('| '+[name,pct(r=>r.tiers[HOUSE]),pct(r=>r.king),pct(r=>r.rank===1),avg(r=>r.rank),avg(r=>r.hits),avg(r=>r.bitten),avg(r=>r.bites),avg(r=>r.splatted),avg(r=>r.splats),avg(r=>r.relics),
      middle(mine.map(r=>r.top)),seconds(mine.flatMap(r=>r.tiers[HOUSE]||[])),
      seconds(mine.flatMap(r=>r.king||[])),seconds(mine.map(r=>r.time))].join(' | ')+' |');
  }
  console.log('\nMean second each step of the ladder was reached');
  for(const name of Object.keys(players))console.log(name.padEnd(9),[1,2,3,4,5,6,7,8].map(k=>seconds(runs.filter(r=>r.name===name).flatMap(r=>r.tiers[k]||[]))).join('  '));
  console.log('Median computer blob',middle(runs.flatMap(r=>r.rivals)),' Most things at once',Math.max(...runs.map(r=>r.most)),' ms per tick',mean(runs.map(r=>r.ms)).toFixed(3));
}
