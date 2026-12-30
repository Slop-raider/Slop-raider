import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Sea,MOST,READERS,OWN,preserve,shelf} from '../sea.mjs';
import {Arena} from '../public/arena.mjs';
import {World,BOTTLE,HZ,MID,RADIUS} from '../public/world.mjs';
import {Island} from '../public/link.mjs';
import {STARTS,MIDDLES,ENDS,PEN,proper,handful,sentence,tidings} from '../public/words.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const W=[0,0,0],sleep=ms=>new Promise(done=>setTimeout(done,ms));
const guest=(name='G')=>{const s={name,got:[],send(m){s.got.push(JSON.parse(JSON.stringify(m)));},all(){}};s.of=t=>s.got.filter(m=>m.t===t);return s;};

test('every handful of tiles makes a sentence, and nothing else does',()=>{
  for(let a=0;a<STARTS.length;a++){
    const mid=handful([a]);
    assert.ok(mid.length>=6&&mid.length<=PEN);
    for(const b of mid){const end=handful([a,b]);assert.ok(end.length>=6);for(const c of end)assert.ok(proper([a,b,c])&&sentence([a,b,c]).endsWith('.'));}
  }
  assert.equal(sentence([0,0,0]),'Never trust a quiet teapot.');
  assert.equal(sentence([1,1,1]),'I was king for eleven seconds.');
  assert.equal(sentence([2,2,2]),'Dear stranger, please hug my ducks.');
  for(const bad of [null,'x',[],[0,0],[0,0,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,0,99],[.5,0,0],['0',0,0],[STARTS.length,0,0]])assert.equal(proper(bad),false,JSON.stringify(bad));
  assert.ok(OWN.every(proper));
  assert.ok([...STARTS,...MIDDLES,...ENDS].every(([kind,text])=>/^[ntv]$/.test(kind)&&text.length<=20));
  assert.deepEqual(tidings({found:7,stamps:[0,4,1]}),['Your bottle was found 7 times.','Four people laughed.','One cried a bit.']);
  assert.deepEqual(tidings({found:0,stamps:[0,0,0]}),[]);
});
test('nobody finds their own bottle or the same one twice, and after ten readers it is worn out',()=>{
  const sea=new Sea({random:dice(3)}),me=guest(),b=sea.toss(me,W,4,null);
  assert.equal(sea.choices(me).length,0);
  assert.match(sea.draw(me).id,/^duck/,'only the ducklings have something for me');
  for(let i=0;i<READERS;i++){
    const s=guest(),got=sea.draw(s);
    assert.equal(got,b);
    const other=guest();assert.match(sea.draw(other).id,/^duck/,'somebody is carrying it already');
    const letter=sea.open(s,got);
    assert.equal(letter.last,i===READERS-1);
    assert.equal(sea.stamp(s,b.id,7),false);assert.equal(sea.stamp(s,'nope',1),false);
    assert.equal(sea.stamp(s,b.id,i%3),true);
    assert.equal(sea.stamp(s,b.id,1),false,'one stamp each');
    assert.match(sea.draw(s).id,/^duck/,'not again');
  }
  assert.equal(sea.any(guest()),true);
  assert.match(sea.draw(guest()).id,/^duck/,'worn out');
  // A new visit: the browser says which one was mine.
  assert.deepEqual(sea.mail(guest(),[b.id,'nonsense',5],null),[[b.id,10,4,3,3]]);
  // The ducklings run out of things to say.
  const reader=guest();for(let i=0;i<OWN.length;i++)sea.open(reader,sea.draw(reader));
  assert.equal(sea.any(reader),false);assert.equal(sea.draw(reader),null);
});
test('the file keeps the latest 500, holds nothing about anybody, and survives nonsense',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'sea-')),file=join(dir,'deep','bottles.json');
  try{
    let now=1e12;
    const sea=new Sea({now:()=>now}),save=preserve(sea,file,20);
    for(let i=0;i<MOST+7;i++)sea.toss({id:'player-'+i,name:'SECRET',address:'10.1.2.3'},W,1+i%24,Array(64).fill(i%50));
    assert.equal(sea.bottles.size,MOST);
    await sleep(150);
    const text=readFileSync(file,'utf8');
    assert.doesNotMatch(text,/player|SECRET|10\.1/);
    assert.ok(text.length<2.5e5);
    assert.deepEqual(Object.keys(JSON.parse(text).bottles[0]).sort(),['c','d','id','n','s','w']);
    // The last one before a restart is written at once.
    const last=sea.toss({},[2,2,2],7,null);save();
    const next=new Sea();preserve(next,file);
    assert.equal(next.bottles.size,MOST);assert.deepEqual(next.bottles.get(last.id),last);
    // One person can't flood it.
    const pest={id:'pest'};let thrown=0;
    for(let i=0;i<50;i++)if(sea.toss(pest,W,1,null))thrown++;
    assert.equal(thrown,12);now+=37e5;assert.ok(sea.toss(pest,W,1,null));
    const good={id:'0123456789ab',w:W,c:3,d:null,n:2,s:[1,0,1]};
    writeFileSync(file,JSON.stringify({bottles:[good,null,{...good,id:'x'},{...good,id:'0123456789ac',w:[0,1,0]},{...good,id:'0123456789ad',c:99},{...good,id:'0123456789ae',d:['<b>']}]}));
    const picky=new Sea();preserve(picky,file);
    assert.deepEqual([...picky.bottles.values()],[good,{...good,id:'0123456789ae'}]);
    writeFileSync(file,'{oops');
    const warn=console.warn;console.warn=()=>{};
    const empty=new Sea();preserve(empty,file);console.warn=warn;
    assert.equal(empty.bottles.size,0);
    assert.ok(readdirSync(join(dir,'deep')).includes('bottles.json.broken'));
    assert.equal(shelf({SLOP_BOTTLES_FILE:'/some/where'}),'/some/where');
    assert.equal(shelf({STATE_DIRECTORY:join(dir,'state')}),join(dir,'state','bottles.json'));
  }finally{rmSync(dir,{recursive:true});}
});

// One person in the middle of a quiet island.
function quiet(sea=new Sea({random:dice(5)})){
  const news=[],w=new World({random:dice(9),sea,emit:(...e)=>news.push(e)}),letters=[];
  w.kingAt=1e9;w.nightAt=1e9;for(const k of ['volcanoAt','duckAt','crabAt','cannonAt','raccoonAt','artistAt','ballAt'])w[k]=1e9;
  w.items.clear();w.onletter=(p,note)=>letters.push([p,sea.open(p.guest,note)]);
  const s=guest(),p=w.enter({name:'ME',guest:s});
  return {w,p,s,sea,news,letters,of:type=>news.filter(e=>e[0]===type)};
}
const lay=(w,x,y)=>{const b={id:++w.ids,x,y,at:w.time-99,until:w.time+900};w.bottles.set(b.id,b);return b;};
test('bottles roll onto the beach for people, two at most, and roll back when nobody comes',()=>{
  const {w,p,of}=quiet();
  Object.assign(p,{x:MID+50,y:MID});
  for(let i=0;i<160*HZ;i++){w.tick();assert.ok(w.bottles.size<=BOTTLE.most);}
  const came=of('bottle');
  assert.ok(came.length>=2&&came.length<=6,came.length+' came');
  for(const [,,x,y] of came){
    assert.ok(Math.hypot(x-MID,y-MID)>RADIUS-7&&Math.hypot(x-MID,y-MID)<RADIUS-2,'on the beach');
    assert.ok(Math.hypot(x-p.x,y-p.y)>=BOTTLE.near&&Math.hypot(x-p.x,y-p.y)<40,'near somebody\'s feet');
  }
  assert.ok(of('bottlebye').length);
  // Without people, or without a sea, there are none.
  const bots=new Arena({random:dice(2),sea:new Sea({random:()=>assert.fail('bots have no business with bottles')}),warm:90*HZ});
  assert.equal(bots.world.bottles.size,0);
  const offline=new World({random:dice(2)});offline.enter({name:'YOU',guest:guest()});
  for(let i=0;i<60*HZ;i++)offline.tick();
  assert.equal(offline.bottles.size,0);
});
test('none washes up while a rival is close to your tail',()=>{
  const {w,p,of}=quiet();
  Object.assign(p,{x:MID+50,y:MID,out:true,points:[[MID+40,MID],[MID+45,MID]]});
  const foe=w.enter({name:'FOE',bot:true});
  Object.assign(foe,{x:MID+40,y:MID+4});
  assert.equal(w.stalked(p),true);
  for(let i=0;i<60*HZ;i++)w.tide(w.time++);
  assert.equal(of('bottle').length,0);
  foe.y=MID+30;assert.equal(w.stalked(p),false);
  for(let i=0;i<3*HZ;i++)w.tide(w.time++);
  assert.equal(of('bottle').length,1);
  // Nor near somebody else who has to run.
  for(let i=0;i<50;i++){const place=w.strand(p,[{x:MID+68,y:MID}]);assert.ok(!place||Math.hypot(place[0]-MID-68,place[1]-MID)>=30);}
});
test('walk over it, bring it home, and only then the cork pops. It gives nothing else',()=>{
  const {w,p,s,sea,letters,of}=quiet(),b=sea.toss({},[2,2,2],5,null),start=[p.land,p.coins];
  const bot=w.enter({name:'BOT',bot:true});
  lay(w,bot.x,bot.y);w.tide();
  assert.equal(w.bottles.size,1,'bots walk past');w.bottles.clear();
  p.out=true;
  lay(w,p.x+1,p.y);w.tide();
  assert.equal(p.bottle,b);assert.equal(w.bottles.size,0);
  lay(w,p.x+1,p.y);for(let i=0;i<200;i++)w.tide();
  assert.equal(w.bottles.size,1,'one at a time');assert.equal(letters.length,0);
  p.out=false;for(let i=0;i<=BOTTLE.home;i++)w.tide();
  assert.equal(letters.length,1);assert.equal(letters[0][1].id,b.id);assert.equal(b.n,1);
  assert.equal(of('cork').length,1);assert.deepEqual([p.land,p.coins],start);
  assert.ok(s.read.has(b.id));
});
test('splatted on the way: it rolls back into the surf unread, for somebody else',()=>{
  const {w,p,sea,letters,of}=quiet(),b=sea.toss({},[2,2,2],5,null);
  p.out=true;lay(w,p.x,p.y);w.tide();
  assert.deepEqual(sea.choices(guest()),[]);
  w.splat(p,null,'king');
  assert.equal(of('bottlelost').length,1);assert.equal(letters.length,0);
  assert.equal(b.n,0);assert.deepEqual(sea.choices(guest()),[b]);
});
test('an outline comes from the server, one bottle for each life, and never from a bot',()=>{
  const sea=new Sea(),arena=new Arena({random:dice(4),sea}),{world:w}=arena,s=guest(),island=new Island(()=>{});
  arena.join(s);const p=s.blob;p.spared=1e9;
  w.claim(p,[...w.disc(p.x,p.y,9),...w.disc(p.x+(p.x>MID?-14:14),p.y,5)],true);
  const pen=()=>s.of('end').at(-1).pen;
  const {id}=p;w.splat(p,null,'king');
  assert.equal(pen().c,id);assert.equal(pen().d.length,64);
  assert.ok(pen().d.every(n=>Number.isInteger(n)&&Math.abs(n)<=99));
  lay(w,60,60);
  arena.watch(s);island.load(s.got.at(-1));
  assert.deepEqual([...island.bottles.values()][0],[...w.bottles.values()][0],'who comes later sees it, too');
  arena.join(s);assert.equal(s.pen,null,'the next life has started');
  arena.leave(s);assert.equal(pen(),undefined,'leaving is no reason to write');
});
test('on the page: write, throw, play on, and hear about it next time',async()=>{
  for(const [width,height,ratio] of [[390,844,3],[844,390,3],[320,568,2],[1280,720,1]]){
    const p=await open({width,height,ratio,touch:width<900,random:dice(23),storage:{slopraider_loops_v1:true}});
    const box=id=>['left','top','width','height'].map(k=>parseFloat(p.buttons.get(id).style[k]));
    const fits=()=>{const all=[...p.buttons.keys()].map(id=>[id,...box(id)]);for(const [id,x,y,w,h] of all){
      assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,id+' at '+[x,y,w,h]+' on '+width);
      for(const [o,X,Y,W,H] of all)if(o>id)assert.ok(x+w<=X||X+W<=x||y+h<=Y||Y+H<=y,id+' lies over '+o+' on '+width);
    }};
    await p.join();
    const [arena]=p.hall.arenas,die=async()=>{const s=arena.people[0];arena.world.splat(s.blob,null,'king');await p.run(45);};
    await die();
    fits();const again=box('again');
    p.click('bottle');await p.run(2);fits();assert.deepEqual(box('again'),again,'play again stays where it is');
    p.click('penmix');await p.run(2);
    p.click('tile1');await p.run(2);p.click('penback');await p.run(2);assert.equal(p.ui.pen.w.length,0);
    for(let i=0;i<3;i++){fits();p.click('tile'+i);await p.run(2);}
    fits();assert.deepEqual(box('again'),again);
    assert.ok(p.buttons.has('throw'));
    p.click('throw');await p.run(70);
    const [b]=[...p.hall.sea.bottles.values()];
    assert.ok(proper(b.w));assert.ok(!p.buttons.has('bottle'),'one for each life');assert.deepEqual(box('again'),again);
    assert.equal(JSON.parse(p.store.get('slopraider_bottles_v1')).mine[0].id,b.id);
    // Skipping it costs nothing: straight on from the middle of a sentence.
    p.click('again');await p.run(30);await die();
    p.click('bottle');await p.run(2);p.click('again');await p.run(30);
    assert.equal(p.ui.mode,'play');assert.equal(p.ui.pen,null);assert.equal(p.hall.sea.bottles.size,1);
    b.n=7;b.s=[0,4,1];
    p.key('Escape');await p.run(5);
    assert.deepEqual(p.ui.news.lines,['Your bottle was found 7 times.','Four people laughed.','One cried a bit.']);
    assert.ok(p.words().includes('NEWS FROM THE SEA!'));fits();
    await p.join();p.key('Escape');await p.run(5);
    assert.equal(p.ui.news,null,'told once');
    b.n=8;await p.join();p.key('Escape');await p.run(5);
    assert.deepEqual(p.ui.news.lines,['Your bottle was found once.']);
    p.close();
  }
});
test('on the page: clink, a bottle on the hat, a letter read aloud, and one stamp by thumb or key',async()=>{
  for(const how of ['click','key']){
    const p=await open({width:390,height:844,ratio:3,touch:true,random:dice(23),storage:{slopraider_loops_v1:true}}),{sea}=p.hall;
    const b=sea.toss({},[14,20,20],3,Array(64).fill(4));
    await p.join();
    const [arena]=p.hall.arenas,{world:w}=arena,me=arena.people[0].blob;
    me.spared=1e9;Object.assign(me,{x:75,y:75});w.claim(me,w.disc(75,75,24),false);w.king=null;w.kingAt=1e9;w.bottleAt=1e9;
    let turn=0;const walk=()=>{p.ui.want=turn+=.04;};
    await p.run(30,walk); // Whatever lay on that land has been announced.
    const spot={id:++w.ids,x:78,y:75,at:w.time,until:w.time+900};
    w.bottles.set(spot.id,spot);w.emit('bottle',spot.id,spot.x,spot.y,spot.until);
    const heard=new Set();
    await p.run(20,()=>{walk();heard.add(p.ui.toast);});assert.ok([...heard].some(t=>/CLINK/.test(t)));
    const land=w.owner.slice();w.owner.fill(0);spot.at=0;
    await p.run(60,()=>{walk();spot.x=me.x;spot.y=me.y;return !me.bottle;});
    await p.run(8,walk);
    assert.ok(p.ui.island.players.get(me.id).flags&4096);assert.ok(p.words().includes('BRING IT HOME!'));
    w.owner.set(land);
    await p.run(60,()=>{walk();return !p.ui.letter;});
    assert.match(p.status.textContent,/from a stranger: When in doubt, share your hat with everybody\./);
    await p.run(12,walk);assert.ok(!p.buttons.has('stamp0'),'first it is read');
    await p.run(180,walk);assert.equal(p.ui.letter.word,3);
    if(how==='click'){assert.ok(parseFloat(p.buttons.get('stamp1').style.height)>=40);p.click('stamp1');}else p.key('Digit2');
    p.key('Digit3');
    await p.run(5,walk);assert.deepEqual([b.n,b.s],[1,[0,1,0]]);
    await p.run(170,walk);assert.equal(p.ui.letter,null);
    assert.deepEqual(JSON.parse(p.store.get('slopraider_bottles_v1')).read,[b.id]);
    p.close();
  }
});
test('no server, no bottles: nobody writes to an empty sea',async()=>{
  const p=await open({online:false,random:dice(8),storage:{slopraider_loops_v1:true}});
  await p.join();
  await p.run(60*4);
  p.ui.island.onevent('nothing',[]);
  assert.equal(p.ui.island.bottles.size,0);assert.equal(p.ui.cask,null);
  p.close();
});
