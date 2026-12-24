import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { create, tick, validInput } from './public/world.mjs';

const host=process.env.HOST||'127.0.0.1', port=Number(process.env.PORT||8092);
const url=process.env.SLOP_PLATFORM_URL||'http://127.0.0.1:8091';
const tokenFile=process.env.SLOP_INTERNAL_TOKEN_FILE||'/etc/slop-game/internal.token';
const goal='Seal Lair 1 → Vote · Defeat the Slop King → Idea';
const sessions=new Map();
const assets=new Map();
for(const file of ['index.html','app.mjs','world.mjs','map.mjs','overworld.mjs','art.mjs','pixels.mjs','voxels.mjs','island.mjs','render.mjs','night.mjs','battle.mjs','chest.mjs','relics.mjs','relic-art.mjs','ui.mjs','details.mjs']){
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
async function report(s) {
  const player_id=s.id, current=s.game.cleared;
  let progress,reward;
  try {
    ({progress}=await platform('game/goal-progress',{player_id,label:'Lairs sealed',current,target:3}));
  } catch(err){ console.warn('Ballot progress unavailable',err.message); }
  if(current===1||current===3){
    const vote=current===1;
    const result=await platform('game/grant-'+(vote?'vote':'proposal'),{player_id,reason:vote?'stage_clear':'boss_kill'});
    progress=result.progress||progress;
    if(result.granted) reward=vote?'Vote':'Idea';
  }
  if(!progress){
    try {
      ({progress}=await platform('player/progress?player_id='+encodeURIComponent(player_id)));
    } catch(err){ console.warn('Unable to read progress',err.message); }
  }
  s.progress=progress||s.progress;
  return reward;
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
    await report(s);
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
    const rewards=[],cleared=s.game.cleared;
    for(const k of inputs){
      const before=s.game.cleared;
      tick(s.game,k);
      s.frame++;
      if(before!==s.game.cleared){
        const reward=await report(s);
        if(reward) rewards.push(reward);
      }
    }
    send(res,200,{frame:s.frame,progress:cleared===s.game.cleared?undefined:s.progress,rewards});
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
