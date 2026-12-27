// The real server in its own process, on real sockets: people press Play within a minute, and
// this tells how fast they are in, how steady their messages come and how busy the server is.
//   node tools/load.mjs [people] [seconds to arrive] [seconds after that]
import http from 'node:http';
import {spawn} from 'node:child_process';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {order,DIRS,LEVEL} from '../public/world.mjs';

const [people=120,arrive=60,after=15]=process.argv.slice(2).map(Number),port=18092;
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
const folder=mkdtempSync(join(tmpdir(),'load-')),token=join(folder,'token');
writeFileSync(token,'x');
const platform=http.createServer(async(req,res)=>{
  let raw='';
  for await(const chunk of req)raw+=chunk;
  const {player_id,name}=raw?JSON.parse(raw):{};
  res.end(JSON.stringify({auth:{player_id,name,token:'t'},progress:{},granted:true}));
}).listen(18091,'127.0.0.1');
const server=spawn(process.execPath,[new URL('../server.mjs',import.meta.url).pathname],{stdio:'inherit',
  env:{...process.env,HOST:'127.0.0.1',PORT:String(port),SLOP_PLATFORM_URL:'http://127.0.0.1:18091',SLOP_INTERNAL_TOKEN_FILE:token}});
const cpu=()=>{const f=readFileSync('/proc/'+server.pid+'/stat','utf8').split(') ')[1].split(' ');return (Number(f[11])+Number(f[12]))/100;};
const health=async()=>{const t=performance.now(),r=await(await fetch('http://127.0.0.1:'+port+'/health')).json();return {ms:performance.now()-t,online:r.online_players};};
const joined=[],gaps=[],pings=[];
let closed=0,offline=0,watched=0,bytes=0;
async function person(i){
  await sleep(Math.random()*arrive*1000);
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws');
  let asked,last=0,seq=0,way=1,playing=false;
  ws.onopen=()=>{
    asked=performance.now();
    ws.send(JSON.stringify({t:'hello',auth:{player_id:'p'+i,token:'t',name:'P'+i}}));
    ws.send('{"t":"play"}');
  };
  ws.onmessage=e=>{
    bytes+=e.data.length;
    const m=JSON.parse(e.data),now=performance.now();
    if(m.t==='start'){joined.push(now-asked);playing=true;last=0;seq=0;}
    if(m.t==='watch')watched++;
    if(m.t==='guest')offline++;
    if(m.p){if(last)gaps.push(now-last);last=now;if(m.e?.some(e=>e[0]==='over'))playing=false;}
  };
  ws.onclose=()=>{closed++;playing=false;};
  setInterval(()=>{
    if(!playing||ws.readyState!==1)return;
    if(Math.random()<.04)way=order(1+Math.floor(Math.random()*DIRS),Math.floor(Math.random()*DIRS),LEVEL-8,1,0);
    ws.send(JSON.stringify([seq+1,way,way,way]));seq+=3;
  },50);
}
for(let i=0;i<50;i++){try{await health();break;}catch{await sleep(100);}}
for(let i=0;i<people;i++)person(i);
await sleep(arrive*1000);
const at=(list,q)=>list.sort((a,b)=>a-b)[Math.floor((list.length-1)*q)]?.toFixed(1);
const c0=cpu(),t0=performance.now();bytes=0;gaps.length=0;
let online=0;
while(performance.now()-t0<after*1000){const h=await health();pings.push(h.ms);online=h.online;await sleep(250);}
const passed=(performance.now()-t0)/1000;
console.log(people+' people within '+arrive+' s. In a round: '+joined.length+', watching first: '+watched+', offline: '+offline+', hung up: '+closed+', online: '+online);
console.log('From Play to playing: median '+at(joined,.5)+' ms, worst '+at(joined,1)+' ms');
console.log('With everyone in: server '+Math.round(100*(cpu()-c0)/passed)+'% of a core, '+Math.round(bytes/1024/passed/people)+' KB/s each');
console.log('Between messages (66.7 ms is perfect): median '+at(gaps,.5)+', 99% '+at(gaps,.99)+', worst '+at(gaps,1)+' ms');
console.log('Health answers in '+at(pings,.5)+' ms, worst '+at(pings,1)+' ms');
server.kill();platform.close();rmSync(folder,{recursive:true});
process.exit(joined.length===people&&!offline&&!closed?0:1);
