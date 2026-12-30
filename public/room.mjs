// One race after the other, for up to eight. Runs on the server, and in the browser when there is no line.
import {Track,plan,HILL,HILL_WIDE} from './track.mjs';
import {Runner,STEP,HUB} from './runner.mjs';
import {legs,cleanLine,LINES} from './legs.mjs';
import {cleanDoodle,measure,SAMPLES} from './doodles.mjs';
import {Bot,BOTS} from './bot.mjs';

export const SEATS=8,FIELD=6,READY=4,REST=16,LAST=25,LONG=170;
const TICK=6,FLIGHT=1.7;

// A drawn hill, made so that some pair of legs gets over it.
export function cleanHill(raw){
  if(!Array.isArray(raw)||raw.length!==HILL||!raw.every(v=>Number.isInteger(v)&&v>=0&&v<=100))return null;
  let h=raw.slice();
  if(Math.max(...h)<8)return null;
  for(let i=0;i<HILL;i++)h[i]=Math.min(h[i],(i?h[i-1]:0)+26);
  for(let i=HILL-1;i>=0;i--)h[i]=Math.min(h[i],(i<HILL-1?h[i+1]:0)+26);
  for(let go=0;go<6&&!passable(h);go++)h=h.map(v=>Math.round(v*.8));
  return h;
}
export function passable(h){
  const track=new Track({kinds:['hill'],hills:[{h}]});
  return [LINES.spikes(),LINES.wheel()].some(line=>{
    const r=new Runner(5,1);
    r.wear(legs(line));
    for(let i=0;i<9/STEP;i++){r.step(track);if(r.x>8+HILL_WIDE)return true;}
    return false;
  });
}

export class Room{
  time=0;phase='ready';ends=READY;racers=[];guests=new Set();hills=[];ids=0;crown=0;races=0;ticks=0;owed=0;clock=null;broken=0;
  // book: what visitors drew before. report(guest,what,value): for the ballot. best(): who won most today.
  constructor({random=Math.random,book={doodle(){},hill(){},keepDoodle(){},keepHill(){},report(){}},report=()=>{},win=()=>{},best=()=>[]}={}){
    Object.assign(this,{random,book,report,win,best});
    this.start();
  }
  get people(){return this.racers.filter(r=>r.guest);}
  all(m){for(const s of this.guests)s.all(m);}
  // --- Coming and going ---
  join(guest,doodle){
    doodle=cleanDoodle(doodle);
    if(!doodle||guest.room||this.people.length>=SEATS)return false;
    if(this.racers.length>=SEATS)this.remove(this.racers.findLast(r=>!r.guest));
    // Somebody alone always begins at the beginning.
    if(!this.guests.size&&(this.phase!=='ready'||this.races>1))this.start();
    const r=this.add({name:guest.name,doodle,guest});
    guest.room=this;guest.racer=r;guest.idle=0;
    const late=this.phase==='race'&&this.time-this.began>6;
    if(late){
      const others=this.racers.filter(o=>o!==r&&!o.done).map(o=>o.runner.x);
      const at=this.track.section(others.length?Math.min(...others):0).x0+1;
      if(at>4)this.fly(r,at,true);
    }
    this.all({t:'in',r:this.card(r)});
    this.guests.add(guest);
    guest.send(this.news(r.id));
    return true;
  }
  leave(guest){
    const r=guest.racer;
    this.guests.delete(guest);
    guest.room=guest.racer=null;
    if(!r)return;
    this.remove(r);
    this.fill();
  }
  remove(r){
    const i=this.racers.indexOf(r);
    if(i<0)return;
    this.racers.splice(i,1);
    this.all({t:'out',id:r.id});
  }
  add({name,doodle,guest=null,bot=null}){
    const r={id:++this.ids,name,doodle,guest,bot,line:null,runner:new Runner(this.spot(),HUB+.01),drew:0,best:0,since:0,done:0,place:0,fly:null,quarter:0,hill:null,ready:false};
    this.racers.push(r);
    return r;
  }
  spot(){return 1+this.racers.length%4*.35;}
  fill(){
    while(this.racers.length<FIELD){
      // Drawings of earlier visitors, but not of anybody who is here in person.
      const old=this.random()<.6&&this.book.doodle(this.random,this.people.map(r=>r.guest.id)),names=new Set(this.racers.map(r=>r.name));
      if(old&&!names.has(old.n+"'S BOT")){this.all({t:'in',r:this.card(Object.assign(this.add({name:old.n+"'S BOT",doodle:old.d,bot:new Bot(this.random)}),{old:old.id}))});continue;}
      const free=BOTS.filter(n=>!names.has('BOT '+n)),name='BOT '+(free[Math.floor(this.random()*free.length)]||'X');
      this.all({t:'in',r:this.card(this.add({name,doodle:SAMPLES[Math.floor(this.random()*SAMPLES.length)].d,bot:new Bot(this.random)}))});
    }
  }
  card(r){return {id:r.id,name:r.name,bot:!!r.bot,d:r.doodle,line:r.line,done:r.done,place:r.place};}
  news(you){return {t:'race',you,plan:this.plan,phase:this.phase,time:this.time,ends:this.ends,began:this.began||0,crown:this.crown,racers:this.racers.map(r=>this.card(r)),best:this.best(),last:this.last};}
  // --- What people do ---
  hear(guest,m){
    const r=guest.racer;
    if(!r)return;
    if(m.t==='legs'){
      const line=cleanLine(m.p);
      if(!line||r.done||this.phase==='rest')return;
      guest.idle=0;
      this.wear(r,line);
    }else if(m.t==='hill'){
      if(r.hill||!(r.done||this.phase==='rest'))return;
      const h=cleanHill(m.p);
      if(!h)return;
      r.hill={h,n:r.name,c:measure(r.doodle).main,id:guest.id};
      r.ready=true;guest.idle=0;
      this.book.keepHill(r.hill);
      guest.send({t:'hill',h});
    }else if(m.t==='ready')r.ready=true;
    else if(m.t==='hide'){
      const o=this.racers.find(o=>o.id===m.id&&o!==r);
      if(!o)return;
      (o.hidden??=new Set()).add(guest.id||guest);
      this.book.report(o.guest?.id||o.old,guest.id);
      if(o.hidden.size>1&&!o.blank){o.blank=true;o.doodle=SAMPLES[0].d;this.all({t:'blank',id:o.id,d:o.doodle});}
    }
  }
  wear(r,line){
    r.line=line;r.drew=this.time;r.lines=(r.lines||0)+1;
    r.runner.wear(legs(line));
    this.all({t:'legs',id:r.id,p:line});
  }
  // --- The race ---
  start(){
    const drawn=this.racers.filter(r=>r.hill).sort((a,b)=>(a.place||99)-(b.place||99)).map(r=>r.hill);
    const hills=drawn.slice(0,3);
    if(hills.length<2){const old=this.book.hill(this.random);if(old&&!hills.some(h=>h.n===old.n))hills.push(old);}
    // Whoever hasn't drawn a thing for a whole race has gone to make tea.
    if(this.races)for(const r of this.people)if(!r.lines&&++r.guest.idle>1){const s=r.guest;this.leave(s);s.send({t:'idle'});}
    this.races++;
    this.plan=plan(this.random,hills.map(({h,n,c})=>({h,n,c})),this.races===1);
    this.track=new Track(this.plan);
    this.phase='ready';this.time=0;this.ends=READY;this.began=0;this.first=0;this.last=null;
    // New company every time, so there is always another drawing to look at.
    this.racers=this.people;
    this.racers.forEach((r,i)=>{Object.assign(r,{line:null,runner:new Runner(1+i%4*.35,HUB+.01),drew:0,best:0,since:0,done:0,place:0,fly:null,quarter:0,hill:null,ready:false,lines:0});});
    const {guests}=this;
    this.guests=new Set();this.fill();this.guests=guests;
    for(const s of guests)s.send(this.news(s.racer.id));
  }
  fly(r,x,late=false){
    const {runner:a}=r,y=this.track.height(x)+2.2;
    r.fly={x0:late?x-7:a.x,y0:late?y+7:a.y,x1:x,y1:y,up:late?0:5,k:0};
    r.since=this.time+FLIGHT;
  }
  run(now){
    if(this.clock===null)this.clock=now;
    this.owed=Math.min(.25,this.owed+Math.max(0,now-this.clock)/1000);
    this.clock=now;
    while(this.owed>=STEP){
      this.owed-=STEP;
      try{this.step();}catch(err){
        console.error('Race failed:',err);
        if(++this.broken>5)throw err;
        this.start();
      }
    }
  }
  step(){
    this.time+=STEP;
    if(this.phase==='ready'){
      if(this.time>=this.ends){this.phase='race';this.began=this.time;this.ends=this.time+LONG;for(const r of this.racers)r.since=this.time;this.all({t:'phase',p:'race',time:this.time,ends:this.ends});}
    }else if(this.phase==='rest'){
      const people=this.people;
      if(people.length&&people.every(r=>r.ready)&&this.ends-this.time>4){this.ends=this.time+4;this.all({t:'phase',p:'rest',time:this.time,ends:this.ends});}
      if(this.time>=this.ends)return this.start();
    }
    for(const r of this.racers){
      if(r.bot&&!r.done&&this.phase!=='rest'){
        const line=r.bot.think(this.time,r,this.track);
        if(line)this.wear(r,line);
      }
      this.move(r);
    }
    if(this.phase==='race'){
      const people=this.people;
      if(people.length&&people.every(r=>r.done)||!people.length&&this.racers.every(r=>r.done)||this.time>=this.ends)this.finish();
    }
    if(++this.ticks%TICK===0&&this.guests.size)this.all(this.state());
  }
  state(){
    const m=[Math.round(this.time*1000)];
    for(const r of this.racers){const {x,y,a,wet}=r.runner;m.push(r.id,Math.round(x*100),Math.round(y*100),Math.round(a*100),(wet?1:0)|(r.fly?2:0)|(r.done?4:0));}
    return m;
  }
  move(r){
    const a=r.runner,{track}=this;
    if(r.done){
      // Off to the party behind the finish.
      const x=track.finish+1.6+r.place*1.7;
      a.x+=(x-a.x)*2.5*STEP;
      a.y+=(HUB+.25+Math.abs(Math.sin(this.time*5+r.id))*.5-a.y)*9*STEP;
      a.wet=false;
      return;
    }
    if(this.phase!=='race')return;
    if(r.fly){
      const f=r.fly;
      f.k=Math.min(1,f.k+STEP/FLIGHT);
      const k=f.k*f.k*(3-2*f.k);
      a.x=f.x0+(f.x1-f.x0)*k;a.y=f.y0+(f.y1-f.y0)*k+Math.sin(k*Math.PI)*f.up;a.w=0;
      if(f.k===1){r.fly=null;a.vx=2;a.vy=0;}
      return;
    }
    a.step(track);
    if(a.x>r.best+.4){r.best=a.x;if(!r.bot||this.time-r.since<2.7)r.since=this.time;r.moved=this.time;}
    // Tried a few times and still stuck: a paper plane helps out.
    if(this.time-Math.max(r.moved||0,this.began)>(r.bot?9:14)&&r.drew>(r.moved||0)){
      const s=track.section(a.x);
      if(s.kind!=='finish'){this.fly(r,s.x1+.8);r.moved=this.time+FLIGHT;}
    }
    if(r.guest){
      const q=Math.min(4,Math.floor(a.x/track.finish*4));
      if(q>r.quarter){r.quarter=q;if(q<4)this.report(r.guest,'way',q*25);}
    }
    if(a.x>=track.finish)this.home(r);
  }
  home(r){
    r.done=Math.max(.01,this.time-this.began);
    r.place=this.racers.filter(o=>o.done).length;
    this.all({t:'done',id:r.id,time:Math.round(r.done*10)/10,place:r.place});
    if(!r.guest)return;
    this.report(r.guest,'home',r.place);
    this.book.keepDoodle({d:r.doodle,n:r.name,id:r.guest.id});
    if(r.place===1)this.win(r.guest);
    if(!this.first){
      this.first=this.time;
      if(this.people.some(o=>!o.done)){this.ends=Math.min(this.ends,this.time+LAST);this.all({t:'phase',p:'race',time:this.time,ends:this.ends,hurry:true});}
    }
  }
  finish(){
    const order=[...this.racers].sort((a,b)=>(a.place||99)-(b.place||99)||b.runner.x-a.runner.x);
    order.forEach((r,i)=>{r.place=i+1;});
    this.crown=order[0]?.done?order[0].id:0;
    this.phase='rest';this.ends=this.time+REST;
    this.last=order.map(r=>[r.id,Math.round(r.done*10)/10]);
    this.all({t:'phase',p:'rest',time:this.time,ends:this.ends,order:this.last,crown:this.crown,best:this.best()});
  }
}
