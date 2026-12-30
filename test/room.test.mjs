import test from 'node:test';
import assert from 'node:assert/strict';
import {Room,SEATS,FIELD,READY,REST,LAST} from '../public/room.mjs';
import {dice,NEED} from '../public/track.mjs';
import {LINES} from '../public/legs.mjs';
import {SAMPLES,cleanDoodle,measure,STROKES} from '../public/doodles.mjs';
import {Book} from '../book.mjs';
import {Hall,plainName} from '../hall.mjs';

const person=(name='ANN',id=name)=>{const s={name,id,got:[],send(m){s.got.push(m);},all(m){s.got.push(m);},last:t=>s.got.findLast(m=>m.t===t)};return s;};
const pass=(room,seconds)=>{for(let i=0;i<seconds*120;i++)room.step();};
// Somebody who draws what is needed.
function drive(room,s,until=()=>false){
  let have='';
  for(let i=0;i<120*150&&room.phase!=='rest'&&!s.racer.done&&!until();i++){
    room.step();
    const x=s.racer.runner.x,need=room.track.section(x-.8).kind==='tunnel'?'small':NEED[room.track.section(x+3).kind]||'wheel';
    if(need!==have&&!s.racer.fly){have=need;room.hear(s,{t:'legs',p:LINES[need]()});}
  }
}
const doodle=SAMPLES[1].d;
test('alone: the race is there at once, with computer racers, and starts at the start',()=>{
  const room=new Room({random:dice(1)}),s=person();
  assert.ok(room.join(s,doodle));
  assert.equal(room.racers.length,FIELD+1);
  const m=s.last('race');
  assert.equal(m.phase,'ready');assert.equal(m.you,s.racer.id);assert.equal(m.racers.length,FIELD+1);
  assert.ok(m.racers.filter(r=>r.bot).every(r=>/BOT/.test(r.name)));
  assert.ok(!JSON.stringify(m).includes('"guest"'));
});
test('finishing, winning, rewards, the crown and the hill in the next race',()=>{
  const told=[],wins=[],room=new Room({random:dice(2),report:(g,what,v)=>told.push([what,v]),win:g=>wins.push(g.name)}),s=person();
  room.join(s,doodle);
  room.hear(s,{t:'hill',p:Array(25).fill(20)});assert.equal(s.racer.hill,null,'not while racing');
  drive(room,s);
  assert.equal(s.racer.place,1,'who draws well beats the computer');
  assert.deepEqual(told,[['way',25],['way',50],['way',75],['home',1]]);assert.deepEqual(wins,['ANN']);
  pass(room,.1);assert.equal(room.phase,'rest');assert.equal(room.crown,s.racer.id);
  assert.equal(s.last('phase').order.length,room.racers.length);
  room.hear(s,{t:'hill',p:Array(25).fill(20)});
  assert.ok(s.last('hill'));
  pass(room,4.2);
  assert.equal(room.phase,'ready','everybody ready: no need to wait');
  const {plan}=s.last('race');
  assert.equal(plan.hills[0].n,'ANN');assert.ok(plan.kinds.includes('hill'));assert.equal(plan.hills[0].id,undefined,'no ids on the wire');
});
test('a slow one gets time after the first, and then it is over',()=>{
  const room=new Room({random:dice(3)}),a=person('ANN'),b=person('BEN');
  room.join(a,doodle);room.join(b,doodle);
  drive(room,a);
  assert.ok(a.racer.done);assert.equal(room.phase,'race');assert.ok(b.last('phase').hurry);
  pass(room,LAST+.1);
  assert.equal(room.phase,'rest');assert.ok(!b.racer.done&&b.racer.place>1);
});
test('late: a paper plane drops you at the back of the field, not at the finish',()=>{
  const room=new Room({random:dice(4)}),a=person('ANN'),b=person('BEN');
  room.join(a,doodle);room.join(person('CAT'),doodle);
  pass(room,READY+30);
  assert.ok(room.join(b,doodle));
  const others=room.racers.filter(r=>r!==b.racer&&!r.done).map(r=>r.runner.x);
  assert.ok(!b.racer.fly||b.racer.fly.x1<=Math.min(...others)+25);
  assert.equal(b.last('race').phase,'race');
});
test('stuck but trying: the plane helps. Not trying: it does not',()=>{
  const room=new Room({random:dice(5)}),s=person();
  room.join(s,doodle);
  room.hear(s,{t:'legs',p:LINES.small()});
  let at=0;
  for(let i=0;i<120*90&&!s.racer.fly;i++){room.step();if(!at&&room.time-s.racer.moved>5){at=s.racer.runner.x;}}
  assert.equal(s.racer.fly,null,'one pair of legs is not trying');
  room.hear(s,{t:'legs',p:LINES.small()});
  pass(room,.2);assert.ok(s.racer.fly);
  pass(room,2);assert.ok(s.racer.runner.x>at+5);
});
test('at most eight people; computer racers make room and come back',()=>{
  const room=new Room({random:dice(6)}),all=Array.from({length:SEATS},(_,i)=>person('P'+i));
  for(const s of all)assert.ok(room.join(s,doodle));
  assert.equal(room.racers.length,SEATS);assert.ok(room.racers.every(r=>!r.bot));
  assert.equal(room.join(person('NO'),doodle),false);
  for(const s of all.slice(1))room.leave(s);
  assert.equal(room.racers.length,FIELD);
});
test('whoever never draws is sent off after a while',()=>{
  const room=new Room({random:dice(7)}),s=person();
  room.join(s,doodle);
  for(let i=0;i<120*800&&s.room;i++)room.step();
  assert.ok(s.last('idle'));assert.equal(room.people.length,0);
});
test('nonsense does nothing',()=>{
  const room=new Room({random:dice(8)}),s=person();
  for(const d of [null,{},{s:[]},{s:[[0,1]]},{s:[[99,1,1]]},{s:[[0,1,101]]},{s:[[0,1,'x']]},{s:Array(STROKES+1).fill([0,1,1])},{s:[[0,...Array(1300).fill(5)]]}]){assert.equal(cleanDoodle(d),null);assert.equal(room.join(s,d),false);}
  room.join(s,doodle);
  for(const m of [{t:'legs'},{t:'legs',p:'x'},{t:'legs',p:[1e9,1]},{t:'hill',p:{}},{t:'hide',id:s.racer.id},{t:'hide'},{t:'what'}])room.hear(s,m);
  assert.equal(s.racer.line,null);
  for(const {d} of SAMPLES){assert.ok(cleanDoodle(d));const b=measure(d);assert.ok(b.ex>=0&&b.ex<=100&&b.main>=0);}
});
test('two people who scribble over a drawing make it go away for everybody',()=>{
  const book=new Book(),room=new Room({random:dice(9),book}),[a,b,c]=['A','B','C'].map(n=>person(n));
  for(const s of [a,b,c])room.join(s,doodle);
  book.keepDoodle({d:doodle,n:'A',id:'A'});
  room.hear(b,{t:'hide',id:a.racer.id});room.hear(b,{t:'hide',id:a.racer.id});
  assert.ok(!a.racer.blank);assert.equal(book.doodles.length,1);
  room.hear(c,{t:'hide',id:a.racer.id});
  assert.ok(a.racer.blank&&c.last('blank'));assert.equal(book.doodles.length,0);
});
test('the book: one doodle each, three hills each, known people only, and back from its file',()=>{
  const book=new Book(),h=Array(25).fill(30);
  book.keepDoodle({d:doodle,n:'GUEST',id:'x'});book.keepDoodle({d:doodle,n:'ANN'});
  assert.equal(book.doodles.length,0);
  for(let i=0;i<5;i++){book.keepDoodle({d:SAMPLES[i].d,n:'ANN',id:'a'});book.keepHill({h,n:'ANN',c:i,id:'a'});}
  assert.equal(book.doodles.length,1);assert.deepEqual(book.hills.map(o=>o.c),[2,3,4]);
  book.rename('a','ANNA');
  const back=new Book();back.unpack(book.pack());
  assert.deepEqual([back.doodles,back.hills],[book.doodles,book.hills]);assert.equal(back.doodles[0].n,'ANNA');
  assert.equal(back.doodle(()=>0,['a']),undefined,'nobody meets their own doodle');
  back.unpack('{"doodles":[null,{"n":"x"}],"hills":[{"n":"A","id":"b","c":99,"h":[]}]}');
  assert.equal(back.doodles.length+back.hills.length,0);
  assert.throws(()=>back.unpack('[]'));
});
test('the hall fills one race before it opens another, and forgets empty ones',()=>{
  const hall=new Hall({random:dice(1)}),all=Array.from({length:SEATS+1},(_,i)=>person('P'+i));
  for(const s of all)hall.join(s,doodle);
  assert.equal(hall.rooms.size,2);assert.equal(hall.players,SEATS+1);
  hall.rename('P0','NEW');assert.equal(all[0].racer.name,'NEW');assert.ok(all[1].last('name'));
  for(const s of all)hall.leave(s);
  assert.equal(hall.rooms.size,0);assert.equal(hall.players,0);
  hall.join(all[0],{s:'bad'});assert.ok(all[0].last('full'));assert.equal(hall.rooms.size,0);
  assert.equal(plainName(' <b>Zoë☃ the very long'),'B ZOE THE VE');assert.equal(plainName('☃'),'GUEST');
});
