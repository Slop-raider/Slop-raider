import http from 'node:http';
import { readFile,readdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { create, tick, validInput, HOUSE, KING } from './public/world.mjs';

const host=process.env.HOST||'127.0.0.1', port=Number(process.env.PORT||8092);
const url=process.env.SLOP_PLATFORM_URL||'http://127.0.0.1:8091';
const tokenFile=process.env.SLOP_INTERNAL_TOKEN_FILE||'/etc/slop-game/internal.token';
const goal='Grow to house size → Vote · Eat the Slop King → Idea';
const sessions=new Map();
const assets=new Map();
for(const file of (await readdir(new URL('./public/',import.meta.url))).filter(f=>/^[\w-]+\.(mjs|html)$/.test(f))){
  assets.set('/'+file,await readFile(new URL('./public/'+file,import.meta.url)));
}
assets.set('/',assets.get('/index.html'));

async function platform(path,body) {
  const token=(await readFile(tokenFile,'utf8')).trim();
  if(!token) throw Error('Missing internal token');
  const res=await fetch(url+'/internal/'+path,{
    method:body?'POST':'GET', headers:{'X-Internal-Token':token,'Content-Type':'application/json'},
    body:JSON.stringify(body), signal:AbortSignal.timeout(3500)
  });
  if(!res.ok) throw Error(path+' returned '+res.status);
  const text=await res.text();
  return text?JSON.parse(text):{};
}
function send(res,code,body){
  res.writeHead(code,{'Content-Type':'application/json'});
  res.end(JSON.stringify(body));
}
// The biggest thing the slop can eat so far, with the King as the last step.
const level=g=>g.kingEaten?KING:Math.min(g.tier,KING-1);
async function report(s,before) {
  const player_id=s.id, current=level(s.game);
  let progress;
  try {
    ({progress}=await platform('game/goal-progress',{player_id,label:current<HOUSE?'Growing to house size':'Growing to eat the Slop King',current,target:current<HOUSE?HOUSE:KING}));
  } catch(err){ console.warn('Ballot progress unavailable',err.message); }
  const rewards=[];
  for(const vote of [true,false]){
    const goal=vote?HOUSE:KING;
    if(before>=goal||current<goal)continue;
    const result=await platform('game/grant-'+(vote?'vote':'proposal'),{player_id,reason:vote?'house_size':'boss_kill'});
    progress=result.progress||progress;
    if(result.granted) rewards.push(vote?'Vote':'Idea');
  }
  if(!progress){
    try {
      ({progress}=await platform('player/progress?player_id='+encodeURIComponent(player_id)));
    } catch(err){ console.warn('Unable to read progress',err.message); }
  }
  s.progress=progress||s.progress;
  return rewards;
}
function cleanup(){
  const now=Date.now();
  for(const [key,s] of sessions) if(now-s.seen>600000) sessions.delete(key);
}
setInterval(cleanup,60000).unref();
async function request(req,res){
  res.setHeader('Cache-Control','no-store');
  const path=req.url.split('?')[0];
  if(req.method==='GET'){
    if(path==='/health'){
      const players=new Set();
      for(const s of sessions.values()) if(Date.now()-s.seen<30000&&!s.game.over) players.add(s.id);
      return send(res,200,{status:'ok',online_players:players.size});
    }
    if(assets.has(path)){
      res.writeHead(200,{'Content-Type':path.endsWith('.mjs')?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});
      return res.end(assets.get(path));
    }
  }
  if(req.method!=='POST'||!['/api/start','/api/input'].includes(path)) return send(res,404,{error:'not found'});
  if(!req.headers['content-type']?.startsWith('application/json')) return send(res,415,{});
  let raw='';
  req.setEncoding('utf8');
  for await (const chunk of req){
    raw+=chunk;
    if(raw.length>24576) return send(res,413,{});
  }
  let body;
  try{body=JSON.parse(raw);}catch{return send(res,400,{});}
  if(!body||typeof body!=='object') return send(res,400,{});
  if(path==='/api/start'){
    if(sessions.size>=5000) return send(res,503,{});
    const {player_id='',token='',name=''}=body;
    if([player_id,token,name].some(v=>typeof v!=='string'||v.length>512)) return send(res,400,{});
    const {auth,progress}=await platform('auth/ensure',{player_id,token,name});
    if(!auth?.player_id||!auth.token) throw Error('Invalid platform session');
    const key=randomBytes(24).toString('hex');
    const seed=randomBytes(4).readUInt32LE();
    const s={game:create(seed),id:auth.player_id,progress,started:Date.now(),seen:Date.now(),frame:0};
    for(const [k,old] of sessions) if(old.id===s.id) sessions.delete(k);
    sessions.set(key,s);
    await report(s,0);
    return send(res,200,{key,seed,auth,progress:s.progress});
  }
  const {key,frame,inputs}=body;
  const s=sessions.get(key);
  if(!s) return send(res,401,{});
  if(!Array.isArray(inputs)||inputs.length>3600||inputs.some(k=>!validInput(k)))
    return send(res,400,{});
  if(s.busy||s.frame!==frame||frame+inputs.length>(Date.now()-s.started)*.061+240) return send(res,409,{frame:s.frame});
  s.busy=true;
  try {
    s.seen=Date.now();
    const rewards=[],first=level(s.game);
    for(const k of inputs){
      const before=level(s.game);
      tick(s.game,k);
      s.frame++;
      if(before!==level(s.game)) rewards.push(...await report(s,before));
    }
    send(res,200,{frame:s.frame,progress:first===level(s.game)?undefined:s.progress,rewards});
  } finally {s.busy=false;}
}
const server=http.createServer((req,res)=>{
  request(req,res).catch(err=>{
    console.error('Game request failed:',err.message);
    if(!res.headersSent) send(res,503,{error:'platform unavailable'});
    else res.end();
  });
});
server.listen(port,host,()=>{
  console.log('Slop Raider listening on',host,server.address().port);
  platform('game/goal',{goal}).catch(err=>console.warn('Ballot offline:',err.message));
});
