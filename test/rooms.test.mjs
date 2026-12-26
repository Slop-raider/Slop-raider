import test from 'node:test';
import assert from 'node:assert/strict';
import {Hall,GATHER,plainName,seedOf} from '../rooms.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {SEATS} from '../public/world.mjs';

const of=(me,type)=>me.got.filter(m=>m.t===type);
test('Whoever presses Play within a few seconds is in the same round, full of labelled others',()=>{
  const c=new Crowd(),[a,b,late]=['ann','bob','cat'].map(id=>c.person(id));
  a.play();c.run(1500);b.play();
  assert.ok(GATHER<4500);
  c.run(GATHER);
  assert.ok(a.round&&b.round);
  assert.equal(a.session.room,b.session.room);
  assert.deepEqual(of(a,'lobby').at(-1).names,['ANN','BOB']);
  const {blobs}=a.round.g;
  assert.equal(blobs.length,SEATS);
  assert.deepEqual(blobs.map(p=>p.kind),['player','player',...Array(6).fill('computer')]);
  assert.equal(new Set(blobs.map(p=>p.x+','+p.y)).size,SEATS);
  assert.equal(new Set(blobs.map(p=>p.name)).size,SEATS);
  late.play();c.run(GATHER+50);
  assert.ok(late.round&&late.session.room!==a.session.room);
  assert.equal(late.round.g.seed,a.round.g.seed,'the same world all day');
  assert.notEqual(seedOf(1),seedOf(2));
});
test('Eight players start at once, and the ninth gets the next round',()=>{
  const c=new Crowd(),all=Array.from({length:9},(_,i)=>c.person('p'+i));
  for(const me of all)me.play();
  c.run(100);
  assert.equal(new Set(all.slice(0,8).map(me=>me.session.room)).size,1);
  assert.ok(all[7].round&&!all[8].round);
  c.run(GATHER);
  assert.ok(all[8].round);
});
test('Friends with a link wait for the next round of whoever sent it',()=>{
  const c=new Crowd(),[host,f1,f2,other]=['host','f1','f2','other'].map(id=>c.person(id)),{hall}=c;
  hall.host(host.session,'hostcode');hall.host(f1.session,'f1code');
  // Nobody can take over a code that is in use.
  hall.host(other.session,'hostcode');
  assert.equal(hall.hosts.get('hostcode'),host.session);
  host.play();c.run(GATHER+100);
  f1.play('hostcode');c.run(GATHER+3000);
  assert.ok(!f1.round);
  assert.equal(of(f1,'wait')[0].name,'HOST');
  assert.ok(of(f1,'wait')[0].left>100);
  assert.equal(of(host,'knock')[0].name,'F1');
  // f2 waits for f1, who waits for the host. All three go together.
  f2.play('f1code');
  c.hall.leave(host.session,c.now);
  host.round=null;
  host.play();c.run(GATHER+100);
  assert.ok(host.round&&f1.round&&f2.round);
  assert.equal(new Set([host,f1,f2].map(p=>p.session.room)).size,1);
  // Without the host there is nothing to wait for. Neither is there when it is mutual.
  const d=new Crowd(),[x,y,z]=['x','y','z'].map(id=>d.person(id));
  d.hall.host(x.session,'xcode');d.hall.host(y.session,'ycode');
  z.play('nobody');d.run(50);
  assert.equal(of(z,'lobby').length,1);
  d.hall.leave(z.session,d.now);
  x.play('ycode');y.play('xcode');d.run(GATHER+100);
  assert.ok(x.round&&x.session.room===y.session.room);
  z.play('xcode');d.run(100);
  assert.equal(of(z,'wait').length,1);
  d.hall.drop(x.session,d.now);d.run(GATHER+100);
  assert.ok(z.round);
  // Tired of waiting: play now.
  const e=new Crowd(),[m,n]=['m','n'].map(id=>e.person(id));
  e.hall.host(m.session,'mcode');
  n.play('mcode');e.run(100);n.play();e.run(GATHER+100);
  assert.ok(n.round);
});
test('Leaving hands the blob to the computer, and an empty round ends',()=>{
  const c=new Crowd(),[a,b]=['a','b'].map(id=>c.person(id));
  a.play();b.play();c.run(GATHER+2000);
  c.hall.leave(a.session,c.now);
  a.round=null;
  c.run(200);
  assert.equal(b.round.g.blobs[0].kind,'computer');
  c.hall.drop(b.session,c.now);b.round=null;
  c.run(50);
  assert.equal(c.hall.rooms.size,0);
});
test('Bad, repeated and rushed inputs get nobody anywhere',()=>{
  const c=new Crowd(),me=c.person('me');
  me.play();c.run(GATHER+30);
  const s=me.session;
  me.round=null;
  assert.equal(c.hall.input(s,[1,65]),false);
  assert.equal(c.hall.input(s,[1,'1']),false);
  assert.equal(c.hall.input(s,['x',1]),false);
  const {x}=s.blob,from=s.steps;
  assert.equal(c.hall.input(s,[1,...Array(600).fill(1)]),true);
  assert.equal(c.hall.input(s,[1,...Array(600).fill(1)]),true);
  assert.equal(s.queue.length,600,'the same inputs only count once');
  c.run(1000);
  assert.ok(s.steps-from<=60+32,'time is the same for everyone');
  assert.ok(s.blob.x-x<60*.112*s.blob.r*2);
  assert.equal(new Hall({most:0}).play({send(m){this.got=m;}},0),undefined);
});
test('Names are made to fit',()=>{
  assert.equal(plainName(' Zoë  the Great and Powerful'),'ZOE THE GREA');
  assert.equal(plainName('<b>x</b>'),'B X B');
  for(const n of [undefined,'','😀',null])assert.equal(plainName(n),'GUEST');
});
