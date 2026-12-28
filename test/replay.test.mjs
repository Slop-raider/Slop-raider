import test from 'node:test';
import assert from 'node:assert/strict';
import {HEALTH} from '../public/world.mjs';
import {Crowd,dice} from '../tools/crowd.mjs';

test('Earlier runs of real players fill empty spots, follow their trail and react',()=>{
  const c=new Crowd({random:dice(21)}),all=['p0','p1','p2'].map(id=>c.person(id,{lag:30}));
  for(const me of all)me.play();
  c.run(191000,()=>!all.every(me=>me.round?.g.over));
  const {seed}=all[0].round.g;
  // The runs of today fill the next round, with a label and in the same world.
  assert.ok(c.hall.replays.size===3);
  c.people.length=0;
  const quiet=c.person('quiet');
  quiet.play();c.run(100);
  const ghosts=quiet.round.g.blobs.filter(b=>b.kind==='replay');
  assert.ok(ghosts.length===3);
  assert.ok(ghosts.every(b=>/^P\d$/.test(b.name)));
  assert.equal(quiet.round.g.seed,seed);
  const [next]=c.hall.rooms,ghost=next.g.blobs.find(b=>b.kind==='replay'),run=c.hall.replays.get(ghost.name.toLowerCase());
  let near=0,n=0;
  c.run(25000,()=>{
    if(next.g.time%60)return;
    n++;
    // Somewhere along its old way, a bit early or late.
    if(run.track.slice(0,next.g.time/12+40).some(([x,y])=>Math.hypot(x-ghost.x,y-ghost.y)<8*ghost.r))near++;
  });
  assert.ok(near/n>.6,near+' of '+n+' seconds near its trail');
  // It takes notice of a player who comes close, and shoots. Nothing else is around to tempt it.
  const human=quiet.session.blob;
  Object.assign(ghost,{r:6,m:36,spared:0});
  Object.assign(human,{x:ghost.x+14,y:ghost.y,r:4,m:16,safe:0,spared:0,hp:HEALTH});
  next.g.things=[];next.g.plans={size:0,get:()=>[]};
  for(const b of next.g.blobs)if(b!==ghost&&b!==human)Object.assign(b,{x:9000+b.i*900,y:0,near:null});
  quiet.round=null;
  let least=HEALTH;
  const {emit}=next,by=new Set();
  next.emit=(type,x,p,s)=>{if(type==='sting'&&p===human)by.add(x);emit(type,x,p,s);};
  c.run(6000,()=>{least=Math.min(least,human.hp);return !by.has(ghost);});
  assert.ok(by.has(ghost)&&least<HEALTH,'it reacts');
});
