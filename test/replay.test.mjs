import test from 'node:test';
import assert from 'node:assert/strict';
import {Crowd,dice} from '../tools/crowd.mjs';
import {GATHER} from '../rooms.mjs';

test('Earlier runs of real players fill empty spots, follow their trail and react',()=>{
  const c=new Crowd({random:dice(21)}),all=['p0','p1','p2'].map(id=>c.person(id,{lag:30}));
  for(const me of all)me.play();
  c.run(GATHER+190000,()=>!all.every(me=>me.round?.g.over));
  const {seed}=all[0].round.g;
  // The runs of today fill the next round, with a label and in the same world.
  assert.ok(c.hall.replays.size===3);
  c.people.length=0;
  const quiet=c.person('quiet');
  quiet.play();c.run(GATHER+100);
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
  // It takes notice of a player who comes close: a small one is worth a detour.
  const human=quiet.session.blob;
  Object.assign(ghost,{r:6,m:36,spared:0});
  Object.assign(human,{x:ghost.x+14,y:ghost.y,r:4,m:16,safe:0,spared:0});
  next.g.things=next.g.things.filter(t=>t.kind>2);
  quiet.round=null;
  const gap=()=>Math.hypot(human.x-ghost.x,human.y-ghost.y),{hits}=human;
  c.run(4000,()=>human.hits===hits);
  assert.ok(human.hits>hits||gap()<14,'it reacts');
});
