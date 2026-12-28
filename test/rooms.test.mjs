import test from 'node:test';
import assert from 'node:assert/strict';
import {STAY,left,plainName,seedOf} from '../rooms.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {SEATS,HOUSE,KING,MOUNTAIN,GLOB,LIMIT,LEVEL,SPEED,trigger,order,fall} from '../public/world.mjs';

const of=(me,type)=>me.got.filter(m=>m.t===type);
const people=(c,...ids)=>ids.map(id=>c.person(id));
test('Play starts a round at once, and the next player jumps into it by taking over a blob',()=>{
  const c=new Crowd(),[a,b]=people(c,'ann','bob');
  a.play();c.run(50);
  assert.ok(a.round,'no waiting');
  assert.deepEqual(a.round.g.blobs.map(p=>p.kind).sort(),[...Array(7).fill('computer'),'player']);
  assert.equal(new Set(a.round.g.blobs.map(p=>p.x+','+p.y)).size,SEATS);
  assert.equal(new Set(a.round.g.blobs.map(p=>p.name)).size,SEATS);
  c.run(40000);
  const {room}=a.session,before=room.g.blobs.map(p=>({x:p.x,y:p.y,r:p.r,name:p.name}));
  b.play();
  const p=b.session.blob,was=before[p.i];
  assert.equal(b.session.room,room);
  assert.deepEqual([p.x,p.y,p.r],[was.x,was.y,was.r],'its size and its spot');
  // The biggest one that doesn't put a newcomer ahead.
  const fair=before.filter((q,i)=>i!==a.session.blob.i&&q.r<=a.session.blob.r);
  if(fair.length)assert.equal(p.r,Math.max(...fair.map(q=>q.r)));
  c.run(50);
  const mine=b.round.g;
  assert.equal(mine.p.name,'BOB');
  assert.ok(Math.abs(mine.time-room.g.time)<4&&Math.hypot(mine.p.x-p.x,mine.p.y-p.y)<p.r);
  mine.blobs.forEach((q,i)=>assert.ok(Math.abs(q.r-room.g.blobs[i].r)<.3));
  // The others hear who it is.
  const news=a.events.filter(e=>e[0]==='join');
  assert.deepEqual(news.map(e=>e[1].name),['BOB']);
  assert.equal(a.round.g.blobs[p.i].kind,'player');
  // Nothing that was eaten before is there to eat again.
  c.run(3000);
  for(const t of mine.things)assert.ok(!(t.key>0&&!t.dead&&room.g.gone.has(t.key)&&!b.round.guesses.has(t.key)&&t.still&&mine.gone.has(t.key)));
  assert.ok(Math.abs(mine.p.r/p.r-1)<.15);
  assert.notEqual(seedOf(1),seedOf(2));
});
test('A newcomer gets the liveliest round with a free spot and a minute left, and never a player\'s blob',()=>{
  const c=new Crowd(),{hall}=c,all=people(c,...Array.from({length:11},(_,i)=>'p'+i));
  for(const me of all.slice(0,9))me.play();
  c.run(100);
  assert.equal(new Set(all.slice(0,8).map(me=>me.session.room)).size,1);
  assert.equal(new Set(all.slice(0,8).map(me=>me.session.blob)).size,8);
  assert.notEqual(all[8].session.room,all[0].session.room,'only when the first is full');
  const [full,other]=hall.rooms;
  hall.leave(all[0].session);
  all[9].play();
  assert.equal(all[9].session.room,full);
  // Too late for the busy one, so the quiet one it is.
  hall.leave(all[1].session);
  full.g.time=(180-STAY)*60+1;
  assert.ok(left(full.g)<STAY);
  all[10].play();
  assert.equal(all[10].session.room,other);
  fall(other.g);
  assert.equal(left(other.g),15);
  const last=c.person('last');
  last.play();
  assert.equal(hall.rooms.size,3,'both end too soon');
  // A blob that has bitten the King can't earn anything, so nobody gets it.
  const {room}=last.session;
  for(const p of room.g.blobs)if(p.kind!=='player')p.bit=true;
  assert.equal(room.spots.length,0);
});
test('Votes and ideas are only for what a player ate after joining',()=>{
  const c=new Crowd(),[a,b]=people(c,'a','b'),levels=id=>c.reports.filter(r=>r[0]===id).map(r=>r[1]);
  a.play();c.run(100);
  const {room}=a.session,{g}=room;
  for(const p of g.blobs){Object.assign(p,{r:12,m:144,top:12,tier:HOUSE});}
  g.things=[];g.plans={size:0,get:()=>[]};
  b.play();
  const s=b.session,p=s.blob;
  c.run(500);
  assert.ok(p.r>9);
  assert.deepEqual(levels('b'),[0],'a big blob is no reward');
  assert.equal(b.round.share,0);
  // Its own lost pieces are not a new meal, a real one is.
  room.emit('eat',{kind:GLOB,key:-1,r:9,worth:200},p);
  room.climb(s);
  assert.equal(s.level,0);
  room.emit('eat',{kind:MOUNTAIN,key:-2,r:39},p);
  room.climb(s);c.run(200);
  const share=b.round.share;
  assert.ok(s.level<HOUSE&&share>30&&share<70);
  for(let i=0;i<2;i++)room.emit('eat',{kind:MOUNTAIN,key:-3,r:39},p);
  room.climb(s);c.run(200);
  assert.ok(s.level>=HOUSE&&s.level<KING);
  assert.equal(b.round.share,100);
  p.bit=true;room.climb(s);
  assert.equal(levels('b').at(-1),KING);
  // A shot that was already in the air when somebody took over the blob is not theirs either.
  const e=new Crowd(),[host,heir]=people(e,'host','heir');
  host.play();e.run(100);
  const world=host.session.room.g,bot=world.blobs.find(q=>q.kind!=='player');
  Object.assign(bot,{r:1.5,m:2.25,aim:0,tilt:LEVEL,cool:0,powers:{}});Object.assign(host.session.blob,{r:2,m:4});
  for(const q of world.blobs)if(q!==bot&&q.kind!=='player')q.bit=true;
  trigger(world,bot,order(0,0,LEVEL,true));
  assert.ok(world.shots.some(o=>o.by===bot));
  heir.play();
  assert.equal(heir.session.blob,bot);
  assert.ok(!world.shots.some(o=>o.by===bot));
  // Whoever was in from the start earns by growing, as ever.
  const d=new Crowd(),[x]=people(d,'x');
  x.play();d.run(100);
  const q=x.session.blob;
  Object.assign(q,{m:9.1**2,r:9.1,top:9.1});d.run(50);
  assert.ok(x.session.level===HOUSE);
});
test('When everything is full a player watches, hears how long, and is in by then',()=>{
  const c=new Crowd({most:1}),{hall}=c,all=people(c,...Array.from({length:10},(_,i)=>'p'+i)),[late,later]=all.slice(8);
  for(const me of all.slice(0,8))me.play();
  c.run(2000);
  late.play();later.play();
  c.run(4000);
  assert.ok(!late.round&&hall.line.size===2);
  assert.ok(of(late,'wait')[0].left>170&&of(late,'wait').length<4);
  assert.deepEqual([of(late,'wait')[0].ahead,of(later,'wait')[0].ahead],[0,1]);
  // What they watch is the real thing.
  const [room]=hall.rooms,{g}=late.view,seen=g.p;
  assert.ok(late.seen>40&&Math.abs(g.time-room.g.time)<8);
  g.blobs.forEach((p,i)=>assert.ok(Math.hypot(p.x-room.g.blobs[i].x,p.y-room.g.blobs[i].y)<3*p.r+1));
  assert.ok(seen.kind==='player');
  assert.equal(room.feeds.size,1);
  // First come, first served, as soon as somebody leaves.
  hall.leave(all[3].session);all[3].round=null;
  c.run(400);
  assert.ok(late.round&&!later.round);
  assert.equal(late.session.room,room);
  c.run(200);
  assert.equal(of(later,'wait').at(-1).ahead,0);
  const promise=c.now+left(room.g)*1000;
  room.g.time=170*60;
  const {view}=later;
  c.run(12000,()=>!later.round);
  assert.ok(later.round&&c.now<=promise);
  assert.ok(view.g.over,'saw the end');
  // Leaving the line is final, and an empty round stops the show.
  c.run(100);
  const d=new Crowd({most:1}),crew=people(d,...Array.from({length:10},(_,i)=>'q'+i));
  for(const me of crew)me.play();
  d.run(100);
  d.hall.leave(crew[9].session);
  assert.equal(d.hall.line.size,1);
  assert.ok(!crew[9].session.view);
  d.hall.drop(crew[8].session,d.now);
  for(const me of crew.slice(0,8)){d.hall.leave(me.session);me.round=null;}
  d.run(400);
  assert.equal(d.hall.rooms.size,0);
  // A busy machine opens no more rounds, except the first.
  const e=new Crowd({busy:()=>true}),some=people(e,...Array.from({length:9},(_,i)=>'r'+i));
  for(const me of some)me.play();
  e.run(100);
  assert.ok(some[7].round&&!some[8].round&&some[8].view);
});
test('Friends with a link end up in the same round as whoever sent it',()=>{
  const c=new Crowd(),{hall}=c,[host,f1,f2,other]=people(c,'host','f1','f2','other');
  hall.host(host.session,'hostcode');hall.host(f1.session,'f1code');
  // Nobody can take over a code that is in use.
  hall.host(other.session,'hostcode');
  assert.equal(hall.hosts.get('hostcode'),host.session);
  // The host is in a round: straight in, even though another round has more players.
  const crowd=people(c,...Array.from({length:7},(_,i)=>'x'+i));
  for(const me of crowd)me.play();
  hall.leave(crowd[0].session);
  c.run(50);
  const quiet=c.person('quiet');
  for(const me of [quiet,crowd[0]])me.play();
  host.play();c.run(20000);
  assert.notEqual(host.session.room,crowd[1].session.room);
  hall.leave(crowd[2].session);crowd[2].round=null;
  f1.play('hostcode');c.run(50);
  assert.equal(f1.session.room,host.session.room);
  // Too close to the end: watch the host, and go along to the next round. f2 waits for f1.
  host.session.room.g.time=130*60;
  hall.leave(f1.session);f1.round=null;
  f1.play('hostcode');f2.play('f1code');c.run(300);
  assert.ok(!f1.round&&!f2.round);
  assert.equal(of(f1,'wait')[0].name,'HOST');
  assert.ok(of(f1,'wait')[0].left>40);
  assert.equal(f1.view.g.p.name,'HOST');
  assert.equal(of(host,'knock')[0].name,'F1');
  hall.leave(host.session);host.round=null;
  host.play();c.run(100);
  assert.ok(host.round&&f1.round&&f2.round);
  assert.equal(new Set([host,f1,f2].map(p=>p.session.room)).size,1);
});
test('Friends wait for a host who is not playing yet, but not for one who is gone',()=>{
  const d=new Crowd(),[x,y,z]=people(d,'x','y','z');
  d.hall.host(x.session,'xcode');d.hall.host(y.session,'ycode');
  z.play('nobody');d.run(50);
  assert.ok(z.round);
  d.hall.leave(z.session);z.round=null;
  // Mutual links don't lock.
  x.play('ycode');d.run(50);
  assert.deepEqual([of(x,'wait')[0].name,of(x,'wait')[0].left],['Y',0]);
  y.play('xcode');d.run(50);
  assert.ok(x.round&&x.session.room===y.session.room);
  d.hall.leave(x.session);x.round=null;
  z.play('xcode');d.run(100);
  assert.equal(of(z,'wait').length,1);
  d.hall.drop(x.session,d.now);d.run(50);
  assert.ok(z.round);
  // Tired of waiting: play now.
  const e=new Crowd(),[m,n]=people(e,'m','n');
  e.hall.host(m.session,'mcode');
  n.play('mcode');e.run(100);
  assert.ok(!n.round);
  n.play();e.run(50);
  assert.ok(n.round);
  // A group stays together when only a new round has room for all of it.
  const f=new Crowd({most:1}),crew=people(f,...Array.from({length:7},(_,i)=>'c'+i)),[h,g]=people(f,'h','g');
  f.hall.host(h.session,'hcode');
  for(const me of crew)me.play();
  g.play('hcode');h.play();f.run(1000);
  assert.ok(!h.round&&!g.round&&h.view&&g.view);
  const [room]=f.hall.rooms;
  room.g.time=175*60;
  f.run(8000);
  assert.ok(h.round&&g.round&&h.session.room===g.session.room);
});
test('Leaving hands the blob to the computer, somebody else can have it, and an empty round ends',()=>{
  const c=new Crowd(),[a,b,d]=people(c,'a','b','d');
  a.play();b.play();c.run(2000);
  const {blob}=a.session;
  c.hall.leave(a.session);
  a.round=null;
  c.run(200);
  assert.equal(b.round.g.blobs[blob.i].kind,'computer');
  for(const p of b.session.room.g.blobs)if(p!==blob&&p.kind!=='player')p.bit=true;
  d.play();c.run(100);
  assert.equal(d.session.blob,blob);
  assert.equal(b.round.g.blobs[blob.i].name,'D');
  c.hall.drop(b.session,c.now);c.hall.leave(d.session);b.round=d.round=null;
  c.run(50);
  assert.equal(c.hall.rooms.size,0);
});
test('Bad, repeated and rushed inputs get nobody anywhere',()=>{
  const c=new Crowd(),[first,me]=people(c,'first','me');
  first.play();c.run(20000);
  me.play();c.run(30);
  const s=me.session;
  me.round=null;
  assert.equal(c.hall.input(s,[1,LIMIT]),false);
  assert.equal(c.hall.input(s,[1,'1']),false);
  assert.equal(c.hall.input(s,['x',1]),false);
  const {x}=s.blob,from=s.steps,next=s.heard+1;
  assert.equal(c.hall.input(s,[next,...Array(600).fill(1)]),true);
  assert.equal(c.hall.input(s,[next,...Array(600).fill(1)]),true);
  assert.ok(s.queue.length<=603,'the same inputs only count once');
  c.run(1000);
  // Joining late doesn't give anybody the steps they missed.
  assert.ok(s.steps-from<=60+32,'time is the same for everyone');
  assert.ok(s.blob.x-x<60*SPEED*s.blob.r*2);
});
test('Names are made to fit',()=>{
  assert.equal(plainName(' Zoë  the Great and Powerful'),'ZOE THE GREA');
  assert.equal(plainName('<b>x</b>'),'B X B');
  for(const n of [undefined,'','😀',null])assert.equal(plainName(n),'GUEST');
});
