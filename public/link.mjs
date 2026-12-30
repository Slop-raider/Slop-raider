// What the browser knows about the island. It walks ahead with its own blob, without waiting for the server.
import {N,HZ,LAND,CANNON,stride,turnTo,at} from './world.mjs';

const LAG=4; // Ticks that others are shown late, so that they move smoothly.
export class Island{
  ver=0;
  constructor(tell,onevent=()=>{}){this.tell=tell;this.onevent=onevent;this.dirty=new Set();}
  load(m){
    this.ver++;
    Object.assign(this,{owner:new Uint8Array(N*N),land:new Array(33).fill(0),players:new Map(),items:new Map(),n:m.n,show:m.n-LAG,king:null,crab:null,raccoon:null,cannon:null,held:false,houses:new Map(),ties:new Map(),volcano:null,duck:null,mum:null,ghosts:new Map(),haunts:new Map(),night:null,flies:new Map(),bottles:new Map(),shapes:[],firsts:new Map(m.firsts||[]),you:m.you,best:m.best||[]});
    for(const s of m.shapes||[])this.addShape(...s);
    if(m.night)this.night={dusk:m.night[0],dark:m.night[1],dawn:m.night[2],end:m.night[3]};
    for(const [id,x,y,a] of m.flies||[])this.flies.set(id,{id,x,y,a,at:-99});
    for(const b of m.o||[])this.washUp(...b);
    this.artist=m.artist||null;
    this.signature=m.signature||null;
    this.ball=m.ball?{...m.ball,at:-99}:null;
    for(const [id,...list] of m.land)this.paint(id,list);
    for(const [id,name,bot,hat,x,y,dir,trip,flags,points] of m.p){
      const p=this.add(id,name,bot,hat);
      this.move(p,x/100,y/100,dir/100,trip,flags);
      p.points=[];
      for(let i=0;i<points.length;i+=2)p.points.push([points[i]/100,points[i+1]/100,0]);
    }
    for(const [id,kind,x,y] of m.items)this.items.set(id,{id,kind,x,y,fx:x,fy:y,at:-99});
    this.royal(m.k);
    this.hermit(m.c);
    this.bandit(m.r);
    for(const [id,kind,until] of m.houses||[])this.houses.set(id,{kind,until});
    this.crown=m.crown||0;this.kingAt=m.kingAt;
    for(const k of m.ties||[])this.tie(...k).at=-99;
    if(m.v)this.smoke(...m.v);
    if(m.d)this.lostDuck(...m.d);
    if(m.m)this.giantMum(...m.m);
    if(m.b){this.sleeper(...m.b);this.cannon.at=-99;}
    this.mine=0; // The number of my own ghost.
    for(const [id,x,y,seat,hat,name,until,mine] of m.g||[]){if(mine)this.mine=id;this.ghost(id,x,y,seat,hat,name,until,-99);}
    for(const [id,by,to,from,start,until,own,x,y,hat] of m.h||[])this.haunt({x,y,hat},id,by,to,from,start,until,own);
    this.dirty=new Set(Array.from({length:32},(_,i)=>i+1));
    if(m.t!=='sync'){this.seq=0;this.pending=[];this.unsent=[];this.run={c:0,k:0};}
    const p=this.players.get(m.you);
    this.me=p?{x:p.x,y:p.y,dir:p.dir}:null;
    this.held=!!p&&this.shooting(p.id);
    this.old=this.me&&{...this.me};this.path=[];this.off=[0,0];this.fast=0;
  }
  add(id,name,bot,hat){
    const p={id,name,bot:!!bot,hat,x:0,y:0,dir:0,trip:0,flags:0,past:[],points:[],born:this.n};
    this.players.set(id,p);
    return p;
  }
  move(p,x,y,dir,trip,flags){
    if(trip!==p.trip||!(flags&1))p.points=[];
    if(flags&1)p.points.push([x,y,this.n]);
    Object.assign(p,{x,y,dir,trip,flags});
    p.past.push([this.n,x,y,dir]);
    if(p.past.length>12)p.past.shift();
  }
  royal(k){
    if(!k){this.king=null;return;}
    this.king??={past:[]};
    const [x,y,dir]=k.slice(0,3).map(n=>n/100);
    Object.assign(this.king,{x,y,dir,dizzy:k[3]||0});
    this.king.past.push([this.n,x,y,dir]);
    if(this.king.past.length>12)this.king.past.shift();
  }
  hermit(c){
    if(!c){this.crab=null;return;}
    this.crab??={past:[]};
    const [x,y,dir]=c.slice(0,3).map(n=>n/100);
    Object.assign(this.crab,{x,y,dir,kind:c[3],peek:!!c[4],until:c[5],sx:this.crab.sx??x,sy:this.crab.sy??y,sd:this.crab.sd??dir});
    this.crab.past.push([this.n,x,y,dir]);
    if(this.crab.past.length>12)this.crab.past.shift();
  }
  bandit(r){
    if(!r){this.raccoon=null;return;}
    this.raccoon??={past:[]};
    const [x,y,dir]=r.slice(0,3).map(n=>n/100);
    Object.assign(this.raccoon,{x,y,dir,state:r[3],by:r[4],to:r[5],bandit:!!r[6],glance:!!r[7],until:r[8],
      sx:this.raccoon.sx??x,sy:this.raccoon.sy??y,sd:this.raccoon.sd??dir});
    this.raccoon.past.push([this.n,x,y,dir]);
    if(this.raccoon.past.length>12)this.raccoon.past.shift();
  }
  // Two tails tied together at x,y. The rest: where their owners stood, with the ribbon between them.
  tie(a,b,x,y,ax,ay,bx,by){
    const k={a,b,x,y,ax,ay,bx,by,at:this.n};
    this.ties.set(a,k);this.ties.set(b,k);
    return k;
  }
  mate(id){const k=this.ties.get(id);return k?this.players.get(k.a===id?k.b:k.a):undefined;}
  smoke(x,y,up,until){this.volcano={x,y,up,until};}
  lostDuck(x,y,until){this.duck={x,y,until};}
  giantMum(id,x0,y0,ex,ey,dir,go,atBeach,until,dx,dy){
    this.duck=null;
    this.mum={id,x0,y0,ex,ey,dir:dir/100,go,atBeach,until,dx,dy};
  }
  // A cannon in the sand. With an id: who it has swallowed, and everything about the shot.
  sleeper(x,y,until,id,...shot){
    this.cannon={x,y,until,at:this.n,shot:null};
    if(id)this.gulp(id,...shot);
  }
  gulp(id,x0,y0,from,aimAt,fireAt,tx,ty,landAt=0){
    // Seen from here, whoever is swallowed may be a few steps further on. Hop in from there.
    const p=this.players.get(id);
    if(p?.sx!==undefined&&!landAt){x0=p.sx;y0=p.sy;}
    if(this.cannon)this.cannon.shot={id,x0,y0,from,aimAt,fireAt,tx,ty,ax:tx,ay:ty,landAt};
  }
  // Is this blob in the cannon, or on its way through the air?
  shooting(id){const s=this.cannon?.shot;return !!s&&s.id===id&&!(s.landAt&&this.n>=s.landAt);}
  // Where it is at tick `now`, or null: with both feet on the ground.
  aloft(id,now){
    const {cannon:c}=this,s=c?.shot;
    if(!s||s.id!==id)return null;
    if(now<s.aimAt){
      const u=Math.min(1,Math.max(0,(now-s.from)/(s.aimAt-s.from)*1.35));
      return {x:s.x0+(c.x-s.x0)*u,y:s.y0+(c.y-s.y0)*u,u,phase:u<1?'gulp':'in'};
    }
    if(!s.landAt||now<s.fireAt)return {x:c.x,y:c.y,u:Math.min(1,(now-s.aimAt)/(s.fireAt-s.aimAt)),phase:'in'};
    if(now>=s.landAt)return null;
    const u=(now-s.fireAt)/(s.landAt-s.fireAt);
    return {x:c.x+(s.tx-c.x)*u,y:c.y+(s.ty-c.y)*u,u,phase:'air'};
  }
  // Where the beach ball is at tick `now`. u: how far it is on its way to the next bounce, z: how high, 0 to about 1.
  bouncing(now){
    const b=this.ball;
    if(!b)return null;
    if(!b.to)return {x:b.x,y:b.y,z:0,u:0,flying:false};
    const u=Math.min(1,Math.max(0,(now-b.from)/(b.to-b.from)));
    return {x:b.x0+(b.x1-b.x0)*u,y:b.y0+(b.y1-b.y0)*u,z:b.z*(1-u)+4*u*(1-u),u,flying:true};
  }
  washUp(id,x,y,at,until){this.bottles.set(id,{id,x,y,at,until});}
  ghost(id,x,y,seat,hat,name,until,at=this.n){this.ghosts.set(id,{id,x,y,seat,hat,name,until,at});}
  addShape(id,idx,cx,cy,r,ang,mirror,score,runner,first,firstName,born,until){
    const s={id,idx,cx,cy,r,ang,mirror:!!mirror,score,runner,first:!!first,firstName:firstName||'',born,until};
    this.shapes.push(s);
    if(this.shapes.length>14)this.shapes.shift();
    if(s.firstName)this.firsts.set(idx,s.firstName);
    return s;
  }
  haunt({x,y,hat},id,by,to,from,start,until,own){this.haunts.set(id,{id,x,y,hat,by,to,from,start,until,own:!!own});}
  // The ghost that stays behind blob `id` the longest.
  haunter(id){
    let last=null;
    for(const h of this.haunts.values())if(h.to===id&&!(last?.until>h.until))last=h;
    return last;
  }
  paint(id,list){
    this.ver++;
    for(let i=0;i<list.length;i+=2)for(let c=list[i],end=c+list[i+1];c<end;c++){
      const o=this.owner[c];
      if(o){this.land[o]--;this.dirty.add(o);}
      this.owner[c]=id;
      if(id)this.land[id]++;
    }
    if(id)this.dirty.add(id);
  }
  percent(id){return this.land[id]/LAND*100;}
  ranking(){return [...this.players.values()].sort((a,b)=>this.land[b.id]-this.land[a.id]||a.id-b.id);}
  apply(m){
    if(m.a!==undefined)return this.own(m);
    this.n=m.n;
    for(const e of m.e)this.hear(e);
    for(let i=0;i<m.p.length;i+=6){
      const p=this.players.get(m.p[i]);
      if(p)this.move(p,m.p[i+1]/100,m.p[i+2]/100,m.p[i+3]/100,m.p[i+4],m.p[i+5]);
    }
    this.royal(m.k);
    if(m.c!==undefined)this.hermit(m.c);
    if(m.r!==undefined)this.bandit(m.r);
    const sig=this.signature;
    if(sig&&(this.n>=sig.until||this.owner[at(sig.x,sig.y)]!==sig.by))this.signature=null;
    if(this.mum&&this.n>this.mum.until+12)this.mum=null;
    const shot=this.cannon?.shot;
    if(shot&&m.b&&!shot.landAt)[shot.tx,shot.ty]=m.b;
    if(shot&&this.n>shot.fireAt+CANNON.after+6)this.cannon=null;
    if(this.night&&this.n>=this.night.end)this.night=null;
    if(this.shapes.length)this.shapes=this.shapes.filter(s=>s.until+15>this.n);
    if(Math.abs(this.n-LAG-this.show)>10)this.show=this.n-LAG;
  }
  hear([type,...a]){
    const [id,b,c,d]=a;
    let what=null;
    switch(type){
      case 'in':this.add(id,b,c,d);break;
      case 'name':{const p=this.players.get(id);if(p)p.name=b;break;}
      case 'land':this.paint(id,a.slice(2));break;
      case 'splat':{
        what=this.players.get(id);
        if(!what)return;
        this.ver++;
        for(let i=0;i<N*N;i++)if(this.owner[i]===id)this.owner[i]=0;
        what.lost=this.land[id];
        this.land[id]=0;this.dirty.add(id);
        this.players.delete(id);
        if(this.signature?.by===id)this.signature=null;
        if(this.shapes.length)this.shapes=this.shapes.filter(s=>s.id!==id);
        this.houses.delete(id);
        // Somebody else may get that seat soon.
        if(this.cannon?.shot?.id===id)this.cannon.shot.id=0;
        if(this.ball?.by===id)this.ball.by=0;
        break;
      }
      case 'knot':this.tie(...a);break;
      case 'untie':case 'unite':what=this.ties.get(id);this.ties.delete(id);this.ties.delete(b);break;
      case 'item':this.items.set(id,{id,kind:b,x:c,y:d,fx:c,fy:d,at:this.n});break;
      case 'hop':{const i=this.items.get(id);if(i)Object.assign(i,{fx:i.x,fy:i.y,x:b,y:c,at:this.n});break;}
      case 'loot':what=this.items.get(id);this.items.delete(id);break;
      case 'artist':this.artist={x:id,y:b,until:c,by:0,thief:0};break;
      case 'paint':
        if(this.artist)Object.assign(this.artist,{by:id,canvas:{x:b,y:c},until:d,line:a.slice(4)});
        break;
      case 'stroke':this.artist?.line?.push(id,b);return;
      case 'stealart':if(this.artist)this.artist.thief=id;break;
      case 'signed':this.signature=a[0];this.artist=null;break;
      case 'artistbye':what=this.artist;this.artist=null;break;
      case 'ball':this.ball={x:id,y:b,until:c,by:0,rally:0,to:0,at:this.n};break;
      case 'ballhit':if(this.ball)Object.assign(this.ball,{by:id,until:a[4],rally:a[5]});break;
      case 'ballhop':if(this.ball)[,this.ball.x0,this.ball.y0,this.ball.x1,this.ball.y1,this.ball.from,this.ball.to,this.ball.z]=a;break;
      case 'ballbye':case 'ballpop':this.ball=null;break;
      case 'smoke':this.smoke(...a);break;
      case 'erupt':case 'burp':this.volcano=null;break;
      case 'duck':this.lostDuck(...a);break;
      case 'duckbye':this.duck=null;break;
      case 'mum':this.giantMum(...a);break;
      case 'crab':this.hermit([a[0]*100,a[1]*100,a[2],a[3],0,a[4]]);break;
      case 'crabbye':this.crab=null;break;
      case 'crabpop':this.crab=null;this.houses.set(a[0],{kind:a[1],until:a[6]});break;
      case 'shatter':this.houses.delete(a[0]);break;
      case 'reclaim':this.houses.delete(a[0]);break;
      case 'raccoon':this.bandit([a[0]*100,a[1]*100,a[2],0,0,0,0,0,a[3]]);break;
      case 'raccoonbye':this.raccoon=null;break;
      case 'raccoongo':if(this.raccoon)Object.assign(this.raccoon,{state:1,by:a[0],to:a[1],bandit:!!a[2],phaseUntil:a[5]});break;
      case 'raccoonbite':if(this.raccoon)Object.assign(this.raccoon,{state:3,stolen:a[2]});break;
      case 'raccoondump':case 'raccooncatch':case 'raccoonflee':what=this.raccoon&&{...this.raccoon};this.raccoon=null;break;
      case 'cannon':this.sleeper(...a);break;
      case 'cannonbye':this.cannon=null;break;
      case 'gulp':this.gulp(...a);break;
      case 'boom':if(this.cannon?.shot)Object.assign(this.cannon.shot,{tx:b,ty:c,landAt:d});break;
      case 'kingdizzy':if(this.king)this.king.dizzy=a[2];break;
      case 'ghost':this.ghost(...a);break;
      case 'pop':what=this.ghosts.get(id);this.ghosts.delete(id);break;
      case 'haunt':what=this.ghosts.get(id);this.ghosts.delete(id);if(what)this.haunt(what,...a);break;
      case 'burst':this.ghosts.delete(id);this.haunts.delete(id);break;
      case 'unhaunt':what=this.haunts.get(id);this.haunts.delete(id);break;
      case 'king':what=this.king&&{...this.king};break;
      case 'crown':
        this.crown=id;
        if(a[4])this.kingAt=a[4];
        break;
      case 'sunset':this.night={dusk:a[0],dark:a[1],dawn:a[2],end:a[3]};break;
      case 'night':if(this.night){this.night.dark=this.n;this.night.dawn=a[0];}break;
      case 'dawn':this.flies.clear();if(this.night){this.night.dawn=this.n;this.night.end=a[0];}break;
      case 'flies':for(let i=0;i<a.length;i+=4)this.flies.set(a[i],{id:a[i],x:a[i+1],y:a[i+2],a:a[i+3],at:this.n});break;
      case 'flydrop':{
        const [fx,fy]=a;
        for(let i=2;i<a.length;i+=4)this.flies.set(a[i],{id:a[i],x:a[i+1],y:a[i+2],a:a[i+3],fx,fy,at:this.n});
        break;
      }
      case 'flygot':what=this.flies.get(id);this.flies.delete(id);break;
      case 'firework':break;
      case 'bottle':this.washUp(id,b,c,this.n,d);break;
      case 'bottlegot':case 'bottlebye':what=this.bottles.get(id);this.bottles.delete(id);break;
      case 'shape':what=this.addShape(...a);break;
    }
    this.onevent(type,a,what);
  }
  // The server says where I was after step `a`. Walk the steps it hasn't seen again from there.
  own(m){
    this.run={c:m.c,k:m.k};
    if(!this.me)return;
    while(this.pending.length&&this.pending[0][0]<=m.a)this.pending.shift();
    const was=this.me;
    this.fast=m.f;this.held=!!m.s;
    this.me={x:m.x,y:m.y,dir:m.d};
    this.path=[[m.x,m.y]];
    // In the cannon and in the air no step counts.
    if(!this.held)for(const [,want] of this.pending){stride(this.me,want??this.me.dir,this.fast);this.path.push([this.me.x,this.me.y]);}
    const dx=was.x-this.me.x,dy=was.y-this.me.y;
    this.old.x-=dx;this.old.y-=dy;
    // Glide over small differences. Big ones are a jump.
    if(Math.hypot(dx,dy)<5){this.off[0]+=dx;this.off[1]+=dy;}else this.off=[0,0];
  }
  // One tick of my own walk. null: hands off.
  step(want){
    if(!this.me)return;
    const n=want===null?null:Math.round(turnTo(0,want)*100);
    this.old={...this.me};
    if(!this.held)stride(this.me,n===null?this.me.dir:n/100,this.fast);
    this.path.push([this.me.x,this.me.y]);
    this.pending.push([++this.seq,n===null?null:n/100]);
    if(this.pending.length>300)this.pending.shift();
    if(!this.unsent.length)this.unsent=[this.seq];
    this.unsent.push(n);
    if(this.unsent.length>2){this.tell(this.unsent);this.unsent=[];}
    this.off[0]*=.86;this.off[1]*=.86;
  }
  // Moves everything on by dt seconds. part: how far we are into my next step.
  frame(dt,part=1){
    this.show+=dt*HZ;
    this.show+=(this.n-LAG+1-this.show)*Math.min(1,dt*1.5);
    const shot=this.cannon?.shot;
    if(shot){const s=Math.min(1,dt*14);shot.ax+=(shot.tx-shot.ax)*s;shot.ay+=(shot.ty-shot.ay)*s;}
    for(const p of [...this.players.values(),...(this.king?[this.king]:[]),...(this.crab?[this.crab]:[]),...(this.raccoon?[this.raccoon]:[])]){
      const up=p.id&&this.aloft(p.id,this.show+3);
      if(up){
        const {shot}=this.cannon;
        Object.assign(p,{sx:up.x,sy:up.y,sd:Math.atan2(shot.ay-this.cannon.y,shot.ax-this.cannon.x),aloft:up});
        continue;
      }
      if(p.aloft){
        p.aloft=null;
        // Down again. I have walked on already: catch up with myself.
        if(p.id===this.you&&this.me&&Math.hypot(p.sx-this.me.x,p.sy-this.me.y)<5)this.off=[p.sx-this.me.x,p.sy-this.me.y];
      }
      if(p.id===this.you&&this.me){
        p.sx=this.old.x+(this.me.x-this.old.x)*part+this.off[0];
        p.sy=this.old.y+(this.me.y-this.old.y)*part+this.off[1];
        p.sd=this.me.dir;
        continue;
      }
      const {past}=p;
      let i=past.length-1;
      while(i>0&&past[i][0]>this.show)i--;
      const a=past[i],b=past[Math.min(i+1,past.length-1)];
      const u=b===a?0:Math.max(0,Math.min(1,(this.show-a[0])/(b[0]-a[0])));
      p.sx=a[1]+(b[1]-a[1])*u;p.sy=a[2]+(b[2]-a[2])*u;p.sd=a[3]+turnTo(a[3],b[3])*u;
    }
  }
  // The tail of a blob as it looks right now, up to its feet.
  tail(p){
    if(!(p.flags&1))return null;
    const list=[];
    if(p.id===this.you&&this.me){
      for(const q of p.points)list.push(q);
      for(let i=1;i<this.path.length-1;i++)list.push(this.path[i]);
    }else for(const q of p.points){if(q[2]>this.show)break;list.push(q);}
    list.push([p.sx,p.sy]);
    return list;
  }
}
