// A crowd on the real server: node tools/crowd.mjs [players] [watchers] [seconds]
// Everybody connects within a few seconds, and starts again when splatted.
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {Island} from '../public/link.mjs';
const [people=120,fans=60,secs=40]=process.argv.slice(2).map(Number),port=18092,sleep=ms=>new Promise(done=>setTimeout(done,ms));
const server=spawn(process.execPath,[new URL('../server.mjs',import.meta.url).pathname],{env:{...process.env,PORT:port,HOST:'127.0.0.1',SLOP_PLATFORM_URL:'http://127.0.0.1:9',SLOP_INTERNAL_TOKEN_FILE:'/nope',SLOP_BOTTLES_FILE:`${tmpdir()}/crowd-${process.pid}/bottles.json`},stdio:['ignore','ignore','pipe']});
let noise='';server.stderr.on('data',d=>noise+=d);
for(let i=0;i<50;i++){try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)break;}catch{}await sleep(100);}
const all=[],waits=[],gaps=[],offs=[];
let bytes=0,closed=0,ends=0;
const join=play=>{
  const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),me={ws,ready:false,heard:0},say=m=>{if(ws.readyState===1)ws.send(JSON.stringify(m));};
  me.island=new Island(say);
  let asked=0;
  const go=()=>{asked=performance.now();say({t:'play'});};
  ws.onopen=()=>{say({t:'hello',auth:{name:'P'+all.length}});if(play)go();else say({t:'watch'});};
  ws.onclose=()=>closed++;
  ws.onmessage=e=>{
    bytes+=e.data.length;
    const m=JSON.parse(e.data),now=performance.now();
    if(m.t==='start'){waits.push(now-asked);me.island.load(m);}
    else if(m.t==='watch'||m.t==='sync')me.island.load(m);
    else if(m.t==='end'){ends++;me.island.me=null;setTimeout(go,1500);}
    else if(!m.t&&me.island.owner){
      me.island.apply(m);
      if(m.a!==undefined&&me.island.me)offs.push(Math.hypot(...me.island.off));
      if(m.a===undefined){if(me.heard)gaps.push(now-me.heard);me.heard=now;}
    }
  };
  me.walk=()=>{me.turn=(me.turn??Math.random()*6)+(Math.random()-.42)*.25;me.island.step(me.turn);};
  all.push(me);
};
for(let i=0;i<people+fans;i++){join(i<people);await sleep(8000/(people+fans));}
const from=bytes,t0=performance.now(),clock=setInterval(()=>all.forEach(me=>me.island.me&&me.walk()),1000/30);
gaps.length=0;offs.length=0;
await sleep(secs*1000);
clearInterval(clock);
const time=(performance.now()-t0)/1000,at=(list,q)=>+(list.sort((a,b)=>a-b)[Math.floor((list.length-1)*q)]||0).toFixed(1);
const cpu=(await import('node:fs')).readFileSync(`/proc/${server.pid}/stat`,'utf8').split(' ').slice(13,15).reduce((a,b)=>a+Number(b),0)/100;
console.log({people,fans,health:await(await fetch(`http://127.0.0.1:${port}/health`)).json(),closed,ends,joinMs:[at(waits,.5),at(waits,1)],newsGapMs:[at(gaps,.5),at(gaps,.99),at(gaps,1)],corrected:[at(offs,.5),at(offs,.99)],
  kbPerPerson:+((bytes-from)/time/all.length/1000).toFixed(1),serverCpuSeconds:cpu,of:+(time+9).toFixed(0)});
const bad=noise.split('\n').filter(l=>l&&!/platform|Ballot|token|ENOENT/i.test(l));
if(bad.length)console.log('Server said:',bad.slice(0,5));
server.kill();process.exit(0);
