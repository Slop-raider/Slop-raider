import http from 'node:http';
import {readFile,readdir} from 'node:fs/promises';
import {createHash,timingSafeEqual} from 'node:crypto';
import {VOTE} from './public/world.mjs';
import {Hall,plainName} from './hall.mjs';
import {Sea,preserve,shelf} from './sea.mjs';
import {accept,frame} from './socket.mjs';

const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||8092);
const url=process.env.SLOP_PLATFORM_URL||'http://127.0.0.1:8091';
const tokenFile=process.env.SLOP_INTERNAL_TOKEN_FILE||'/etc/slop-game/internal.token';
const goal=`Own ${VOTE}% of the island → Vote · Loop the Slop King → Idea`;
const LINES=400, PER_ADDRESS=32;
const assets=new Map();
for(const file of (await readdir(new URL('./public/',import.meta.url))).filter(f=>/^[\w-]+\.(mjs|html)$/.test(f))){
  const body=await readFile(new URL('./public/'+file,import.meta.url));
  assets.set('/'+file,{body,tag:'"'+createHash('sha1').update(body).digest('base64url')+'"'});
}
assets.set('/',assets.get('/index.html'));

const secret=async()=>{
  const token=(await readFile(tokenFile,'utf8')).trim();
  if(!token)throw Error('Missing internal token');
  return token;
};
async function platform(path,body){
  const res=await fetch(url+'/internal/'+path,{
    method:body?'POST':'GET',headers:{'X-Internal-Token':await secret(),'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(3500)
  });
  if(!res.ok)throw Error(path+' returned '+res.status);
  const text=await res.text();
  return text?JSON.parse(text):{};
}

// --- Rewards. Only what the server saw on its own islands counts. ---
async function reward(s,{id:player_id,paid},top,kings){
  let progress;
  const land=top<VOTE;
  try{
    ({progress}=await platform('game/goal-progress',{player_id,label:land?'Percent of the island you own':'Loop the Slop King',current:land?Math.floor(top):Math.min(1,kings),target:land?VOTE:1}));
  }catch(err){console.warn('Ballot progress unavailable',err.message);}
  const rewards=[];
  for(const [word,due,path,reason] of [['Vote',!land,'vote','land_owned'],['Idea',kings>0,'proposal','boss_loop']]){
    if(!due||paid.has(word))continue;
    paid.add(word);
    try{
      const result=await platform('game/grant-'+path,{player_id,reason});
      progress=result.progress||progress;
      if(result.granted)rewards.push(word);
    }catch(err){console.warn('Ballot grant failed',err.message);}
  }
  if(progress||rewards.length)s.send({t:'reward',rewards,progress});
}
// One after the other, and also for somebody who has just left or lost the line.
function report(s,top,kings){
  // A new life can earn again.
  if(!top&&!kings)s.paid=new Set();
  s.so=[top,kings];
  if(!s.id)return; // The platform is still thinking. It is told once it knows who this is.
  const run={id:s.id,paid:s.paid??=new Set()};
  s.chain=(s.chain||Promise.resolve()).then(()=>reward(s,run,top,kings)).catch(err=>console.warn('Reward failed',err.message));
}

// --- Players ---
// No new islands while the ones there are already keep this process busy.
const BUSY=.75;
let load=0,before=performance.eventLoopUtilization();
setInterval(()=>{
  const now=performance.eventLoopUtilization();
  load=performance.eventLoopUtilization(now,before).utilization;
  before=now;
},2000).unref();
const sea=new Sea();
export const hall=new Hall({sea,report,busy:()=>load>BUSY});
const people=new Set(),packed=new WeakMap();
async function identify(s){
  const {player_id='',token='',name=''}=s.claims;
  if([player_id,token,name].some(v=>typeof v!=='string'||v.length>512))return s.line.close(1008);
  try{
    const {auth,progress}=await platform('auth/ensure',{player_id,token,name});
    if(!auth?.player_id||!auth.token)throw Error('Invalid platform session');
    if(s.line.closed)return;
    // One blob for everybody: the newest tab wins.
    for(const o of people)if(o!==s&&o.id===auth.player_id)o.line.close(4001);
    s.id=auth.player_id;
    hall.rename(s.id,s.name=plainName(auth.name));
    if(s.code)hall.host(s,s.code);
    s.send({t:'auth',auth:{player_id:auth.player_id,token:auth.token,name:auth.name},progress});
    if(s.blob)report(s,...s.so);
  }catch(err){
    console.warn('No platform session:',err.message);
    s.send({t:'guest'});
  }
}
const code=c=>typeof c==='string'&&/^[a-z0-9]{6,16}$/.test(c)?c:undefined;
function hear(s,m){
  if(Array.isArray(m)){
    if(s.arena&&!s.arena.input(s,m))s.line.close(1008);
    return;
  }
  if(!m||typeof m!=='object')return s.line.close(1008);
  // Coming and going makes work, so nobody does it all the time.
  const now=performance.now();
  s.calm=Math.max(s.calm??-Infinity,now-6000)+500;
  if(s.calm>now)return s.line.close(1008);
  if(m.t==='hello'&&!s.greeted){
    s.greeted=true;
    if(code(m.code))hall.host(s,m.code);
    // Nobody waits for the platform. A new name shows up a moment later.
    if(typeof m.auth?.name==='string')s.name=plainName(m.auth.name);
    s.claims=m.auth&&typeof m.auth==='object'?m.auth:{};
    s.asking=identify(s).finally(()=>s.asking=null);
  }else if(!s.greeted)return;
  else if(m.t==='play'){
    hall.play(s,code(m.join),Number.isInteger(m.hat)&&m.hat>=0&&m.hat<14?m.hat:0);
    // The platform may be back by now.
    if(!s.id&&!s.asking)s.asking=identify(s).finally(()=>s.asking=null);
  }
  else if(m.t==='watch')hall.watch(s);
  else if(m.t==='mail'||m.t==='throw'||m.t==='stamp')hall.post(s,m);
  else if(m.t==='rest')hall.rest(s);
  else if(m.t==='leave'){hall.rest(s);hall.watch(s);}
}
const server=http.createServer((req,res)=>{
  request(req,res).catch(err=>{
    console.error('Request failed:',err.message);
    if(!res.headersSent)send(res,503,{error:'unavailable'});
    else res.end();
  });
});
server.on('upgrade',(req,stream,head)=>{
  stream.on('error',()=>{});
  const address=String(req.headers['x-real-ip']||'');
  let mine=0;
  if(address)for(const s of people)if(s.address===address)mine++;
  if(req.url.split('?')[0]!=='/ws'||people.size>=LINES||mine>=PER_ADDRESS)
    return stream.end('HTTP/1.1 '+(people.size>=LINES?'503 Service Unavailable':'404 Not Found')+'\r\nConnection: close\r\n\r\n');
  const s={name:'GUEST',address,send:m=>s.line.send(m),
    // The same news for everybody is packed only once.
    all:m=>s.line.push(packed.get(m)||(packed.set(m,frame(1,Buffer.from(JSON.stringify(m)))),packed.get(m))),backlog:()=>s.line.backlog(),close:()=>s.line.close()};
  const line=accept(req,stream,{
    onmessage:m=>hear(s,m),
    onclose(){people.delete(s);hall.drop(s);}
  });
  if(!line)return;
  s.line=line;
  if(head?.length)stream.unshift(head);
  people.add(s);
});
setInterval(()=>{
  const now=Date.now();
  for(const s of people)if(now-s.line.heard>15000)s.line.end();else s.line.ping();
},5000).unref();
setInterval(()=>{
  try{hall.tick(Date.now());}catch(err){console.error('Tick failed:',err);}
},8).unref();

function send(res,code,body){
  res.writeHead(code,{'Content-Type':'application/json'});
  res.end(JSON.stringify(body));
}
async function request(req,res){
  res.setHeader('Cache-Control','no-store');
  const path=req.url.split('?')[0];
  if(req.method==='GET'){
    if(path==='/health')return send(res,200,{status:'ok',online_players:hall.players});
    if(assets.has(path)){
      // Browsers keep the files, but ask every time whether they are still the right ones.
      const {body,tag}=assets.get(path);
      res.setHeader('Cache-Control','no-cache');res.setHeader('ETag',tag);
      if(String(req.headers['if-none-match']||'').split(/\s*,\s*/).some(t=>t.replace(/^W\//,'')===tag)){res.writeHead(304);return res.end();}
      res.writeHead(200,{'Content-Type':path.endsWith('.mjs')?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});
      return res.end(body);
    }
  }
  if(req.method!=='POST'||path!=='/internal/rename')return send(res,404,{error:'not found'});
  const want=Buffer.from(await secret()),got=Buffer.from(String(req.headers['x-internal-token']||''));
  if(want.length!==got.length||!timingSafeEqual(want,got))return send(res,403,{});
  let raw='';
  req.setEncoding('utf8');
  for await(const chunk of req){
    raw+=chunk;
    if(raw.length>4096)return send(res,413,{});
  }
  let body;
  try{body=JSON.parse(raw);}catch{return send(res,400,{});}
  if(typeof body?.player_id!=='string'||typeof body.name!=='string')return send(res,400,{});
  hall.rename(body.player_id,plainName(body.name));
  send(res,200,{ok:true});
}
server.listen(port,host,()=>{
  // Not before the port is ours: the version before this one has put its last bottles away by then.
  try{
    const file=shelf(),save=preserve(sea,file);
    console.log(file?'Bottles in '+file+': '+sea.bottles.size:'Nowhere to keep bottles: they last until the next start');
    for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{save();process.exit(0);});
  }catch(err){console.warn('Bottles are not kept:',err.message);}
  hall.add(); // So that the first visitor finds an island where things happen.
  console.log('Slop Raider listening on',host,server.address().port);
  platform('game/goal',{goal}).catch(err=>console.warn('Ballot offline:',err.message));
});
