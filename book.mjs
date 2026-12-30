// The scrapbook: the latest doodles and hills of visitors. They come back in the races of others.
import {readFileSync,writeFileSync,renameSync,mkdirSync,accessSync,constants} from 'node:fs';
import {writeFile,rename} from 'node:fs/promises';
import {delimiter,dirname,join} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {CRAYONS,cleanDoodle} from './public/doodles.mjs';
import {HILL} from './public/track.mjs';

const DOODLES=120,HILLS=120,EACH=3;
const text=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n;
export class Book{
  doodles=[];hills=[];blame=new Map();onchange=()=>{};
  doodle(random,here=[]){const all=this.doodles.filter(o=>!here.includes(o.id));return all[Math.floor(random()*all.length)];}
  hill(random){return this.hills[Math.floor(random()*this.hills.length)];}
  // Only the newest drawing of everybody, and only of people the site knows.
  keepDoodle({d,n,id}){
    if(!id||n==='GUEST')return;
    this.doodles=this.doodles.filter(o=>o.id!==id);
    this.doodles.push({d,n,id});
    if(this.doodles.length>DOODLES)this.doodles.shift();
    this.onchange();
  }
  keepHill({h,n,c,id}){
    if(!id||n==='GUEST')return;
    const mine=this.hills.filter(o=>o.id===id);
    if(mine.length>=EACH)this.hills.splice(this.hills.indexOf(mine[0]),1);
    this.hills.push({h,n,c,id});
    if(this.hills.length>HILLS)this.hills.shift();
    this.onchange();
  }
  // Two different people who don't want to see a drawing are enough.
  report(id,by){
    if(!id||!by||id===by)return;
    const all=this.blame.get(id)||new Set();
    all.add(by);this.blame.set(id,all);
    if(this.blame.size>2000)this.blame.delete(this.blame.keys().next().value);
    if(all.size<2)return;
    this.blame.delete(id);
    this.doodles=this.doodles.filter(o=>o.id!==id);
    this.onchange();
  }
  rename(id,n){
    let any=false;
    for(const o of [...this.doodles,...this.hills])if(o.id===id&&o.n!==n){o.n=n;any=true;}
    if(any)this.onchange();
  }
  pack(){return JSON.stringify({doodles:this.doodles,hills:this.hills});}
  unpack(words){
    const {doodles,hills}=JSON.parse(words);
    if(!Array.isArray(doodles)||!Array.isArray(hills))throw Error('No drawings in there');
    this.doodles=doodles.filter(o=>o&&text(o.n,12)&&text(o.id,512)&&cleanDoodle(o.d)).slice(-DOODLES);
    this.hills=hills.filter(o=>o&&text(o.n,12)&&text(o.id,512)&&CRAYONS[o.c]&&Array.isArray(o.h)&&o.h.length===HILL&&o.h.every(v=>Number.isInteger(v)&&v>=0&&v<=100)).slice(-HILLS);
  }
}

// A new version of the game is a new folder, so the file lives somewhere else: the first place where we may write.
export function shelf(env=process.env){
  if(env.SLOP_DOODLES_FILE)return env.SLOP_DOODLES_FILE;
  let home='';
  try{home=env.HOME||homedir();}catch{}
  const places=[env.STATE_DIRECTORY?.split(delimiter)[0],env.XDG_STATE_HOME&&join(env.XDG_STATE_HOME,'slop-raider'),home&&join(home,'.local','state','slop-raider'),
    join(tmpdir(),'slop-raider-'+(process.getuid?.()??''))];
  for(const place of places)if(place)try{
    mkdirSync(place,{recursive:true,mode:0o700});accessSync(place,constants.W_OK);
    return join(place,'doodles.json');
  }catch{}
  return null;
}
// Reads the file and keeps it up to date. Returns save(), for when there is no time to lose.
export function preserve(book,file,wait=2000){
  if(!file)return ()=>{};
  const spare=file+'.new';
  let timer=null,busy=null,dirty=false;
  mkdirSync(dirname(file),{recursive:true});
  try{book.unpack(readFileSync(file,'utf8'));}catch(err){
    // Whatever that was, it isn't thrown away.
    if(err.code!=='ENOENT'){console.warn('Doodles unreadable, starting with an empty book:',err.message);try{renameSync(file,file+'.broken');}catch{}}
  }
  const later=()=>{timer??=setTimeout(write,wait).unref();};
  async function write(){
    timer=null;
    if(busy)return later();
    dirty=false;
    busy=writeFile(spare,book.pack()).then(()=>rename(spare,file)).catch(err=>{dirty=true;console.warn('Doodles not saved:',err.message);}).finally(()=>{busy=null;});
  }
  book.onchange=()=>{dirty=true;later();};
  return ()=>{
    if(!dirty&&!busy)return;
    clearTimeout(timer);
    try{writeFileSync(file+'.last',book.pack());renameSync(file+'.last',file);dirty=false;}catch(err){console.warn('Doodles not saved:',err.message);}
  };
}
