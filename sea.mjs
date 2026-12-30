// The sea remembers what people wrote. Everything in it was thrown by somebody real, and it knows nothing about them:
// a bottle is three tile numbers, a color, a little outline and its stamps. Who threw which one only their own browser knows.
import {randomBytes} from 'node:crypto';
import {accessSync,constants,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import {rename,writeFile} from 'node:fs/promises';
import {homedir,tmpdir} from 'node:os';
import {delimiter,dirname,join} from 'node:path';
import {COLORS} from './public/look.mjs';
import {proper} from './public/words.mjs';

export const MOST=500,READERS=10; // Bottles kept, and how often one is read before it is worn out.
const HOUR=36e5,PER_HOUR=12;
// What the ducklings have written themselves, for when there is nothing else to find.
export const OWN=[[2,2,2],[0,0,0],[1,1,1],[8,3,4],[13,9,3],[14,17,24],[12,11,14],[16,8,5]];

export const isId=id=>typeof id==='string'&&/^[0-9a-f]{12}$/.test(id);
const count=n=>Number.isInteger(n)&&n>=0&&n<=READERS;
// Only what could have come from here, because the file may be older than the game.
function clean(b){
  if(!b||!isId(b.id)||!proper(b.w)||!Number.isInteger(b.c)||!COLORS[b.c]||!count(b.n))return null;
  const s=Array.isArray(b.s)&&b.s.length===3&&b.s.every(count)?b.s.slice():[0,0,0];
  const d=Array.isArray(b.d)&&b.d.length===64&&b.d.every(n=>Number.isInteger(n)&&Math.abs(n)<=99)?b.d.slice():null;
  return {id:b.id,w:b.w.slice(),c:b.c,d,n:b.n,s};
}
export class Sea{
  bottles=new Map();thrown=new Map();held=new Set();
  constructor({random=Math.random,now=Date.now}={}){Object.assign(this,{random,now});}
  changed(){this.onchange?.();}
  // Somebody's own bottles, the ones they have read, and how those of their own are doing.
  mail(s,mine,read){
    const list=l=>Array.isArray(l)?l.slice(0,100):[];
    s.threw=new Set([...s.threw||[],...list(mine).filter(isId)]);
    s.read=new Set([...s.read||[],...list(read).filter(id=>isId(id)||/^duck\d$/.test(id))]);
    return [...s.threw].slice(0,100).map(id=>this.bottles.get(id)).filter(Boolean).map(b=>[b.id,b.n,...b.s]);
  }
  // Returns the new bottle, or nothing if the words are no sentence or this is getting out of hand.
  toss(s,w,c,d){
    if(!proper(w))return null;
    const now=this.now(),who=s.id||s.address||s,times=(this.thrown.get(who)||[]).filter(t=>now-t<HOUR);
    if(times.length>=PER_HOUR)return null;
    if(this.thrown.size>2000)for(const [key,list] of this.thrown)if(now-list.at(-1)>=HOUR)this.thrown.delete(key);
    this.thrown.set(who,[...times,now]);
    const b=clean({id:randomBytes(6).toString('hex'),w,c,d,n:0,s:[0,0,0]});
    if(!b)return null;
    this.bottles.set(b.id,b);
    (s.threw??=new Set()).add(b.id);
    for(const id of this.bottles.keys()){if(this.bottles.size<=MOST)break;this.bottles.delete(id);}
    this.changed();
    return b;
  }
  // What this person could find: not their own, nothing twice, and nothing that somebody else is carrying.
  choices(s){return [...this.bottles.values()].filter(b=>b.n<READERS&&!this.held.has(b.id)&&!s.threw?.has(b.id)&&!s.read?.has(b.id));}
  own(s){return OWN.flatMap((w,i)=>s.read?.has('duck'+i)?[]:[{id:'duck'+i,w,c:0,d:null,n:0,s:[0,0,0]}]);}
  any(s){return this.choices(s).length>0||this.own(s).length>0;}
  // Fishes one out. The least read come first.
  draw(s){
    const pick=list=>list[Math.floor(this.random()*list.length)],all=this.choices(s);
    if(!all.length)return pick(this.own(s))||null;
    const least=Math.min(...all.map(b=>b.n)),b=pick(all.filter(b=>b.n===least));
    this.held.add(b.id);
    return b;
  }
  // Back into the surf unread.
  release(b){this.held.delete(b.id);}
  // The cork pops. One more reader, and one stamp for them to give.
  open(s,b){
    this.held.delete(b.id);
    (s.read??=new Set()).add(b.id);
    s.stamp=b.id;
    if(this.bottles.has(b.id)){b.n++;this.changed();}
    return {t:'letter',id:b.id,w:b.w,c:b.c,d:b.d,n:b.n,s:b.s,last:b.n>=READERS};
  }
  stamp(s,id,kind){
    if(id!==s.stamp||!Number.isInteger(kind)||kind<0||kind>2)return false;
    s.stamp=null;
    const b=this.bottles.get(id);
    if(!b)return false;
    b.s[kind]++;
    this.changed();
    return true;
  }
  pack(){return JSON.stringify({bottles:[...this.bottles.values()]});}
  unpack(text){
    const {bottles}=JSON.parse(text);
    if(!Array.isArray(bottles))throw Error('No bottles in there');
    this.bottles=new Map(bottles.map(clean).filter(Boolean).slice(-MOST).map(b=>[b.id,b]));
  }
}

// A new version of the game is a new folder, so the file lives somewhere else: the first place where we may write.
export function shelf(env=process.env){
  if(env.SLOP_BOTTLES_FILE)return env.SLOP_BOTTLES_FILE;
  let home='';
  try{home=env.HOME||homedir();}catch{}
  const places=[env.STATE_DIRECTORY?.split(delimiter)[0],env.XDG_STATE_HOME&&join(env.XDG_STATE_HOME,'slop-raider'),home&&join(home,'.local','state','slop-raider'),
    join(tmpdir(),'slop-raider-'+(process.getuid?.()??''))];
  for(const place of places)if(place)try{
    mkdirSync(place,{recursive:true,mode:0o700});accessSync(place,constants.W_OK);
    return join(place,'bottles.json');
  }catch{}
  return null;
}
// Reads the file and keeps it up to date. Returns save(), for when there is no time to lose.
export function preserve(sea,file,wait=2000){
  if(!file)return ()=>{};
  const spare=file+'.new';
  let timer=null,busy=null,dirty=false;
  mkdirSync(dirname(file),{recursive:true});
  try{sea.unpack(readFileSync(file,'utf8'));}catch(err){
    // Whatever that was, it isn't thrown away.
    if(err.code!=='ENOENT'){console.warn('Bottles unreadable, starting with an empty sea:',err.message);try{renameSync(file,file+'.broken');}catch{}}
  }
  const later=()=>{timer??=setTimeout(write,wait).unref();};
  async function write(){
    timer=null;
    if(busy)return later();
    dirty=false;
    busy=writeFile(spare,sea.pack()).then(()=>rename(spare,file)).catch(err=>{dirty=true;console.warn('Bottles not saved:',err.message);}).finally(()=>{busy=null;});
  }
  sea.onchange=()=>{dirty=true;later();};
  return ()=>{
    if(!dirty&&!busy)return;
    clearTimeout(timer);
    try{writeFileSync(file+'.last',sea.pack());renameSync(file+'.last',file);dirty=false;}catch(err){console.warn('Bottles not saved:',err.message);}
  };
}
