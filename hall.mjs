// Which island everybody is on, today's best, and invite links.
import {Arena,CROWD} from './public/arena.mjs';
import {Sea} from './sea.mjs';

// Names come from people.
export function plainName(name){
  const words=String(name??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 .:+!',_?-]/g,' ').replace(/\s+/g,' ').trim();
  return words.slice(0,12).trim().toUpperCase()||'GUEST';
}
export class Hall{
  // report(s,top,kings) is called whenever somebody gets further. busy() says whether another island is too much.
  constructor({report=()=>{},random=Math.random,most=12,busy=()=>false,warm=45*30,sea=new Sea()}={}){
    Object.assign(this,{report,random,most,busy,warm,sea,arenas:new Set(),hosts:new Map(),today:new Map(),day:0,list:[]});
  }
  add(){
    const arena=new Arena({random:this.random,report:this.report,warm:this.warm,sea:this.sea,best:()=>this.list,onend:(s,end)=>this.remember(s,end.top)});
    this.arenas.add(arena);
    return arena;
  }
  remember(s,top){
    if(!s.id||top<=(this.today.get(s.id)?.top||0))return;
    this.today.set(s.id,{name:s.name,top});
    this.rank();
  }
  rank(){
    const all=[...this.today].sort((a,b)=>b[1].top-a[1].top);
    for(const [id] of all.splice(200))this.today.delete(id);
    this.list=all.slice(0,5).map(([,b])=>[b.name,b.top]);
  }
  // The liveliest island with room. Always the same one on a quiet day, so people meet.
  find(join){
    const host=this.hosts.get(join)?.arena;
    if(host&&host.people.length<CROWD)return host;
    let best;
    for(const a of this.arenas)if(a.people.length<CROWD&&(!best||a.people.length>best.people.length))best=a;
    if(!best&&(!this.arenas.size||this.arenas.size<this.most&&!this.busy()))best=this.add();
    return best;
  }
  watch(s){
    if(s.arena)return;
    let arena=[...this.arenas].sort((a,b)=>b.people.length-a.people.length)[0];
    (arena||this.add()).watch(s);
  }
  play(s,join,hat){
    if(s.blob)return;
    const arena=this.find(join);
    if(!arena)return s.send({t:'full'});
    if(s.arena&&s.arena!==arena)s.arena.leave(s);
    if(!arena.join(s,hat))s.send({t:'full'});
  }
  rest(s){s.arena?.leave(s);}
  // Everything about messages in bottles.
  post(s,m){
    if(m.t==='mail')s.send({t:'mail',news:this.sea.mail(s,m.mine,m.read)});
    else if(m.t==='stamp')this.sea.stamp(s,m.id,m.kind);
    else if(m.t==='throw'&&s.pen){
      const b=this.sea.toss(s,m.w,s.pen.c,s.pen.d);
      if(b)s.pen=null;
      s.send({t:'thrown',id:b?.id||''});
    }
  }
  // An invite link carries its owner's code, for as long as the owner is around.
  host(s,code){if(!this.hosts.has(code)){this.hosts.set(code,s);s.code=code;}}
  drop(s){
    this.rest(s);
    if(this.hosts.get(s.code)===s)this.hosts.delete(s.code);
  }
  rename(id,name){
    const best=this.today.get(id);
    if(best){best.name=name;this.rank();}
    for(const a of this.arenas){
      for(const f of a.world.firsts.values())if(f.guestId===id)f.name=name;
      for(const s of a.guests)if(s.id===id){
        s.name=name;
        if(s.blob){s.blob.name=name;a.news.push(['name',s.blob.id,name]);}
      }
    }
  }
  get players(){let n=0;for(const a of this.arenas)n+=a.people.length;return n;}
  tick(now){
    const day=Math.floor(Date.now()/864e5);
    if(day!==this.day){this.day=day;this.today.clear();this.list=[];}
    for(const a of this.arenas){
      // Nobody there: the island waits for the next visitor.
      if(a.guests.size)a.run(now);
      else if(this.arenas.size>1)this.arenas.delete(a);
      if(a.broken){
        this.arenas.delete(a);
        for(const s of [...a.guests])s.close?.();
      }
    }
  }
}
