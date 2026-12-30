// A crowd on the real server: node tools/crowd.mjs [players] [seconds]
import {spawn} from 'node:child_process';
import {LINES} from '../public/legs.mjs';
import {SAMPLES} from '../public/doodles.mjs';
const [players=100,seconds=20]=process.argv.slice(2).map(Number),port=8197;
const server=spawn('node',['server.mjs'],{env:{...process.env,PORT:port,HOST:'127.0.0.1',SLOP_DOODLES_FILE:(process.env.TMPDIR||'/tmp')+'/crowd.json'},stdio:['ignore','ignore','inherit']});
await new Promise(r=>setTimeout(r,1000));
const gaps=[],all=[];let dropped=0,bytes=0,full=0;
const cpu=async()=>{const {readFileSync}=await import('node:fs');const f=readFileSync('/proc/'+server.pid+'/stat','utf8').split(') ')[1].split(' ');return (Number(f[11])+Number(f[12]))/100;};
for(let i=0;i<players;i++){
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws');let last=0;
  ws.onopen=()=>{ws.send('{"t":"hello","auth":{}}');ws.send(JSON.stringify({t:'go',d:SAMPLES[i%SAMPLES.length].d}));};
  ws.onmessage=e=>{bytes+=e.data.length;if(e.data[0]!=='['){if(e.data.includes('"full"'))full++;return;}const now=performance.now();if(last)gaps.push(now-last);last=now;};
  ws.onclose=()=>dropped++;
  all.push(ws,setInterval(()=>ws.readyState===1&&ws.send(JSON.stringify({t:'legs',p:Object.values(LINES)[Math.floor(Math.random()*3)]()})),2000));
  if(i%10===0)await new Promise(r=>setTimeout(r,50));
}
const from=await cpu(),start=performance.now();
await new Promise(r=>setTimeout(r,seconds*1000));
const used=(await cpu()-from)/(performance.now()-start)*1e5;
gaps.sort((a,b)=>a-b);
console.log({players,dropped,full,medianGap:gaps[gaps.length>>1].toFixed(0),p99:gaps[gaps.length*.99|0].toFixed(0),core:used.toFixed(0)+'%',kbPerPlayerPerSecond:(bytes/players/seconds/1024).toFixed(1)});
server.kill();process.exit(0);
