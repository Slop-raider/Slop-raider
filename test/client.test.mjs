import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/page.mjs';
import {steer} from '../public/bot.mjs';
import {HATS} from '../public/look.mjs';

// Today's dare is done, so that its coins don't turn up in the middle of a test.
const dare={slopraider_dare_v1:{day:Math.floor(Date.now()/864e5),count:99}},wise={slopraider_loops_v1:true,...dare};
// The mouse goes where a careful bot would walk.
function hand(p){
  const s=[...p.hall.arenas][0].people[0],mind={wary:.9,greed:10,nasty:.1,shake:.03,plan:null,next:0,chase:null};
  s.blob.spared=1e9;
  return ()=>{
    const me=p.ui.island.players.get(p.ui.island.you);
    if(!me||!s.blob)return;
    const a=steer(s.arena.world,s.blob,mind),[X,Y]=p.view.put(me.sx,me.sy,.6);
    p.pointer('pointermove',X+Math.cos(a)*90,Y+Math.sin(a)*72);
  };
}
test('a first game: watch, press Play, learn to loop, earn coins, lose, buy a hat',async()=>{
  const p=await open({storage:dare});
  assert.equal(p.ui.mode,'title');assert.ok(p.ui.island.players.size>=8);
  assert.deepEqual([...p.buttons.keys()],['start','hats','book','invite','sound']);
  await p.join();
  assert.equal(p.ui.mode,'play');assert.match(p.ui.hint,/LEAVE YOUR PATCH/);
  assert.deepEqual(p.synced[0],{player_id:'1',token:'new',name:'P'});
  const hints=new Set(),move=hand(p);
  await p.run(60*45,()=>{move();hints.add(p.ui.hint);});
  assert.ok([...hints].some(h=>/GO BACK HOME/.test(h))&&[...hints].some(h=>/CUT A RIVAL/.test(h)));
  assert.equal(p.ui.hint,'');assert.equal(p.store.get('slopraider_loops_v1'),'true');
  assert.ok(p.ui.peak>2,'owned '+p.ui.peak);
  const [arena]=p.hall.arenas,s=arena.people[0],killer=arena.world.alive.find(b=>b.bot);
  s.blob.coins+=40;killer.spared=1e9; // Nobody else may get it first.
  const {coins}=s.blob,lostCrown=arena.world.crown===s.blob;
  arena.world.splat(s.blob,killer,'cut');
  await p.run(60);
  assert.equal(p.ui.mode,'over');assert.equal(p.ui.wallet,coins);assert.ok(p.ui.record);
  assert.equal(p.ui.cause,killer.name+' cut your tail'+(lostCrown?' and stole your crown!':''));
  assert.match(p.status.textContent,/You owned/);
  p.click('share');await p.run(5);
  assert.match(p.copied[0],/^I owned .*Slop Island.*https:\/\/slopraider.com\/#join=[a-z0-9]{8}$/);
  p.click('hats');await p.run(3);
  assert.equal(p.buttons.size,HATS.length+1);
  p.click('hat13');assert.equal(p.ui.hat,0);
  p.click('hat1');assert.equal(p.ui.hat,1);assert.equal(p.ui.wallet,coins-30);
  assert.deepEqual(JSON.parse(p.store.get('slopraider_hats_v1')),{coins:coins-30,owned:[1],hat:1});
  p.click('back');await p.run(30);
  p.click('again');await p.run(30);
  assert.equal(p.ui.mode,'play');assert.equal(p.ui.island.players.get(p.ui.island.you).hat,1);
  assert.equal(p.ui.nemesis,killer.id);
  // Revenge is sweet.
  const {blob}=arena.people[0],had=p.ui.wallet-blob.coins,earned=blob.coins,bounty=arena.world.crown===killer?25:0;
  arena.world.splat(killer,blob,'cut');
  await p.run(6);
  // Some of the coins that fall out of them may come down on my own land.
  assert.ok(blob.coins-earned>=10+bounty);
  assert.equal(p.ui.wallet,had+blob.coins+25);assert.match(p.ui.toast,/REVENGE/);
  p.key('Escape');await p.run(10);
  assert.equal(p.ui.mode,'title');assert.equal(p.hall.players,0);
  p.close();
});
test('keys and a thumb steer, too, on any screen',async()=>{
  for(const [width,height,ratio] of [[390,844,3],[844,390,3],[320,568,2],[2560,1440,1]]){
    const p=await open({width,height,ratio,touch:width<900,storage:wise});
    const fits=()=>{for(const b of p.buttons.values()){const [x,y,w,h]=['left','top','width','height'].map(k=>parseFloat(b.style[k]));assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,b.dataset.id+' at '+[x,y,w,h]+' on '+width);}};
    fits();
    await p.join();
    const me=()=>p.ui.island.me;
    p.key('ArrowUp');await p.run(40);assert.ok(Math.abs(me().dir+Math.PI/2)<.05);p.key('ArrowUp','keyup');
    p.pointer('pointerdown',100,300,'touch',7);p.pointer('pointermove',180,300,'touch',7);await p.run(40);
    assert.ok(Math.abs(me().dir)<.05);assert.ok(p.ui.stick);
    p.pointer('pointerup',180,300,'touch',7);await p.run(10);assert.equal(p.ui.stick,null);
    fits();
    const [arena]=p.hall.arenas;
    arena.world.splat(arena.people[0].blob,null,'king');await p.run(200);
    assert.equal(p.ui.cause,'The Slop King stepped on your tail');fits();
    p.click('hats');await p.run(3);fits();
    p.close();
  }
});
test('without a server there is a game anyway, and later the real island',async()=>{
  const p=await open({online:false,storage:wise});
  assert.equal(p.ui.mode,'title');assert.ok(p.ui.island.players.size>=8);
  await p.join();
  assert.equal(p.ui.mode,'play');assert.match(p.ui.toast,/OFFLINE/);
  p.key('ArrowDown');await p.run(60);p.key('ArrowDown','keyup');
  p.net.online=true;
  await p.run(60*8);
  p.key('Escape'); // From the game, or from the end of it.
  await p.run(60);
  assert.ok(p.hall.arenas.size);assert.equal([...p.hall.arenas][0].guests.size,1);
  await p.join();
  assert.equal(p.hall.players,1);assert.equal(p.ui.guest,false);
  // The line breaks in the middle of a game: play on.
  p.net.online=false;p.sockets.at(-1).close();
  await p.run(10);
  assert.equal(p.ui.mode,'play');assert.match(p.ui.toast,/CONNECTION LOST|OFFLINE/);
  p.close();
});
test('a server that says nothing keeps nobody waiting',async()=>{
  const p=await open({storage:wise});
  p.net.silent=true;
  p.click('start');await p.run(60*9);
  assert.equal(p.ui.mode,'play');
  p.close();
});
test('a hidden title screen costs the server nothing, and wakes up again',async()=>{
  const p=await open({storage:wise}),[arena]=p.hall.arenas;
  assert.equal(arena.guests.size,1);
  p.hide(true);assert.equal(arena.guests.size,0);
  p.hide(false);await p.run(10);assert.equal(arena.guests.size,1);
  p.close();
});
test('every hat can be worn, and an invite link brings friends together',async()=>{
  const p=await open({hash:'#join=abcdefgh',storage:{...wise,slopraider_hats_v1:{coins:5,owned:[1,99,'x'],hat:99}}});
  assert.deepEqual(p.ui.owned,[0,1]);assert.equal(p.ui.hat,0);
  p.click('invite');await p.run(3);assert.match(p.ui.toast,/LINK COPIED/);
  for(let hat=0;hat<HATS.length;hat++){p.ui.hat=hat;await p.run(2);}
  await p.join();
  assert.equal(p.sent.find(m=>m.t==='play').join,'abcdefgh');
  p.close();
});
