import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,HZ} from '../public/world.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {SHAPES,SHAPE_MIN_CELLS,SHAPE_STAY,normalizeContour,matchNormalized,matchCells,classifyPotato,banter} from '../public/shapes.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;

function polyCells(pts,cx,cy,sc,ang=0,mir=1){
  const ca=Math.cos(ang),sa=Math.sin(ang);
  const p=pts.map(([x,y])=>[cx+mir*(x*ca-y*sa)*sc,cy+(x*sa+y*ca)*sc]);
  const cells=[],R=Math.ceil(sc*1.3);
  for(let gy=Math.floor(cy-R);gy<=Math.ceil(cy+R);gy++){
    for(let gx=Math.floor(cx-R);gx<=Math.ceil(cx+R);gx++){
      if(gx<2||gx>N-3||gy<2||gy>N-3)continue;
      const px=gx+.5,py=gy+.5;
      let ins=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const xi=p[i][0],yi=p[i][1],xj=p[j][0],yj=p[j][1];
        if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))ins=!ins;
      }
      if(ins)cells.push(gy*N+gx);
    }
  }
  return cells;
}

test('all 40 silhouettes match under rotation, mirroring, wobble, and grid rasterization while plain ovals stay potatoes',()=>{
  const rnd=dice(42);
  assert.equal(SHAPES.length,40);
  for(let i=0;i<SHAPES.length;i++){
    const s=SHAPES[i];
    assert.ok(s.hint&&!s.hint.toLowerCase().includes(s.name.toLowerCase()),'hint for '+s.id+' should not spoil name');
    assert.equal(matchNormalized(normalizeContour(s.pts,0))?.idx,i,'exact '+s.id);
    let wobbleOk=0;
    for(let k=0;k<5;k++){
      const ang=rnd()*Math.PI*2,mir=rnd()<.5?-1:1,sc=7+rnd()*8,ca=Math.cos(ang),sa=Math.sin(ang);
      const poly=s.pts.map(([x,y])=>{
        const wx=x+(rnd()-.5)*.13,wy=y+(rnd()-.5)*.13;
        return [75+mir*(wx*ca-wy*sa)*sc,75+(wx*sa+wy*ca)*sc];
      });
      if(matchNormalized(normalizeContour(poly,0))?.idx===i)wobbleOk++;
    }
    assert.ok(wobbleOk>=4,s.id+' wobbled match '+wobbleOk+'/5');
    const gridCells=polyCells(s.pts,75,75,13,rnd()*Math.PI*2,rnd()<.5?-1:1);
    assert.equal(matchCells(gridCells,N)?.idx,i,'grid '+s.id);
  }
  const circle=polyCells(Array.from({length:24},(_,i)=>[Math.cos(i/24*Math.PI*2),Math.sin(i/24*Math.PI*2)]),75,75,11);
  const oval=polyCells(Array.from({length:24},(_,i)=>[1.5*Math.cos(i/24*Math.PI*2),.7*Math.sin(i/24*Math.PI*2)]),75,75,11,.4,1);
  assert.equal(matchCells(circle,N),null);
  assert.equal(matchCells(oval,N),null);
  // Potato flavors react to geometry
  const longP=classifyPotato(normalizeContour(Array.from({length:20},(_,i)=>[2.2*Math.cos(i/20*Math.PI*2),.6*Math.sin(i/20*Math.PI*2)]),0),90,1);
  assert.equal(longP.kind,'long');
  const megaP=classifyPotato(normalizeContour(Array.from({length:20},(_,i)=>[Math.cos(i/20*Math.PI*2),Math.sin(i/20*Math.PI*2)]),0),300,2);
  assert.equal(megaP.kind,'mega');
  const line=banter(0,1,3);
  assert.equal(line.yell,'A FISH!');
  assert.ok(line.quip.length>2);
});

test('world emits 3-second living shapes with zero coins or extra land, skips tiny loops, and tracks first real player today',()=>{
  const events=[];
  const w=new World({random:dice(9),emit:(...e)=>events.push(e)});
  w.items.clear(); // No random coins/chests under test polygons.
  const bot=w.enter({name:'BOTTY',bot:true});
  const pim=w.enter({name:'PIM',bot:false,guest:{id:'p1'}});
  const bob=w.enter({name:'BOB',bot:false,guest:{id:'p2'}});
  // Clear newcomer grace so test patches placed cleanly on empty sand don't clip each other
  for(const p of [bot,pim,bob])p.spared=0;
  const fishIdx=SHAPES.findIndex(s=>s.id==='fish');
  const bootIdx=SHAPES.findIndex(s=>s.id==='boot');

  // Tiny loop (< 40 cells) is skipped completely
  w.claim(pim,polyCells(SHAPES[fishIdx].pts,28,75,3.2),true);
  assert.equal(events.filter(e=>e[0]==='shape').length,0);

  // Bot matches fish: emits living shape for nearby viewers, but does NOT claim "First fish today"
  const botCoins=bot.coins;
  const botCells=polyCells(SHAPES[fishIdx].pts,55,55,10);
  for(const c of botCells){if(w.owner[c]){const o=w.players.get(w.owner[c]);if(o)o.land--;w.owner[c]=0;}}
  const botLandBefore=bot.land;
  w.claim(bot,botCells,true);
  const botShape=events.filter(e=>e[0]==='shape').at(-1);
  assert.ok(botShape&&botShape[1]===bot.id&&botShape[2]===fishIdx);
  assert.equal(botShape[10],0,'bot does not take first today');
  assert.equal(botShape[11],'');
  assert.equal(bot.coins,botCoins,'no bonus coins');
  assert.equal(bot.land,botLandBefore+botCells.length,'no bonus land');
  assert.equal(w.firsts.has(fishIdx),false);

  // First human player Pim draws a fish -> claims "First fish today: PIM", zero extra coins
  const pimCoins=pim.coins;
  const pimCells=polyCells(SHAPES[fishIdx].pts,98,55,10,.3,-1);
  for(const c of pimCells){if(w.owner[c]){const o=w.players.get(w.owner[c]);if(o)o.land--;w.owner[c]=0;}}
  w.claim(pim,pimCells,true);
  const pimShape=events.filter(e=>e[0]==='shape').at(-1);
  assert.ok(pimShape&&pimShape[1]===pim.id&&pimShape[2]===fishIdx);
  assert.equal(pimShape[10],1,'first today');
  assert.equal(pimShape[11],'PIM');
  assert.equal(pim.coins,pimCoins,'zero coins for drawing');
  assert.equal(w.firsts.get(fishIdx).name,'PIM');

  // Second human Bob draws a fish -> still credits Pim as First fish today
  const bobCells=polyCells(SHAPES[fishIdx].pts,55,98,10);
  for(const c of bobCells){if(w.owner[c]){const o=w.players.get(w.owner[c]);if(o)o.land--;w.owner[c]=0;}}
  w.claim(bob,bobCells,true);
  const bobShape=events.filter(e=>e[0]==='shape').at(-1);
  assert.ok(bobShape&&bobShape[1]===bob.id&&bobShape[2]===fishIdx);
  assert.equal(bobShape[10],0);
  assert.equal(bobShape[11],'PIM');

  // Non-loop claim (e.g., rain/splash) never triggers shape matching
  const beforeCount=events.filter(e=>e[0]==='shape').length;
  w.claim(pim,polyCells(SHAPES[bootIdx].pts,95,95,10),false,true);
  assert.equal(events.filter(e=>e[0]==='shape').length,beforeCount);

  // Living shapes expire cleanly after 3 seconds (SHAPE_STAY ticks)
  assert.ok(w.shapes.length>=3);
  for(let i=0;i<=SHAPE_STAY+2;i++)w.tick();
  assert.equal(w.shapes.length,0);
});

test('late viewers and resyncs receive active living shapes and island firsts',()=>{
  const arena=new Arena({random:dice(11)});
  const viewer={name:'LATE',send:m=>viewer.last=m,all:()=>{}};
  const p=arena.world.enter({name:'PIM',bot:false,guest:{id:'p1'}});
  const whaleIdx=SHAPES.findIndex(s=>s.id==='whale');
  arena.world.claim(p,polyCells(SHAPES[whaleIdx].pts,85,85,11),true);
  arena.watch(viewer);
  const island=new Island(()=>{});
  island.load(viewer.last);
  assert.equal(island.shapes.length,1);
  assert.equal(island.shapes[0].idx,whaleIdx);
  assert.equal(island.shapes[0].firstName,'PIM');
  assert.equal(island.firsts.get(whaleIdx),'PIM');
});

test('page shows living land, duckling chatter only when rivals are far, sketchbook hints, and signed splat card across screens',async t=>{
  const p=await open({width:1280,height:720,random:dice(17),storage:{slopraider_loops_v1:true}});
  t.after(()=>p.close());
  await p.join();
  const [arena]=p.hall.arenas,me=arena.people[0].blob;
  me.name='PIM';me.spared=1e9;
  const teapotIdx=SHAPES.findIndex(s=>s.id==='teapot');
  const fishIdx=SHAPES.findIndex(s=>s.id==='fish');

  // Rival close (< 14 cells): ducklings stay silent!
  const rival=arena.world.alive.find(b=>b!==me);
  rival.x=me.x+5;rival.y=me.y;
  await p.run(6);
  const tCells=polyCells(SHAPES[teapotIdx].pts,me.x+16,me.y,9);
  for(const c of tCells)arena.world.owner[c]=0;
  arena.world.claim(me,tCells,true);
  await p.run(6);
  assert.equal(p.view.quips.length,0,'silent when a rival is close');
  assert.ok(p.ui.book.teapot,'still quietly saved in browser sketchbook');
  assert.ok(p.ui.island.shapes.some(s=>s.id===me.id&&s.idx===teapotIdx),'living teapot still visible on land');

  // Move rivals far away: now ducklings shout out their guess beside the blob!
  for(const b of arena.world.alive)if(b!==me){b.x=20;b.y=20;}
  await p.run(8);
  me.shapedAt=0;
  const fCells=polyCells(SHAPES[fishIdx].pts,me.x-16,me.y-4,9);
  for(const c of fCells)arena.world.owner[c]=0;
  arena.world.claim(me,fCells,true);
  await p.run(26);
  assert.equal(p.view.quips.length,1,'ducklings shout when safe');
  assert.equal(p.view.quips[0].yell,'A FISH!');
  const playWords=p.words();
  assert.ok(playWords.some(w=>/A FISH!/.test(w)),'fish guess drawn beside blob');
  assert.ok(playWords.some(w=>/First fish today: PIM/.test(w)),'first today drawn on land');

  // LocalStorage sketchbook persisted
  const stored=JSON.parse(p.store.get('slopraider_sketchbook_v1'));
  assert.ok(stored.fish&&stored.teapot);

  // Splat -> Best Drawing card signed by your ducklings!
  arena.world.splat(me,rival,'cut');
  await p.run(45);
  assert.equal(p.ui.mode,'over');
  assert.ok(p.ui.bestDrawing);
  const overWords=p.words();
  assert.ok(overWords.some(w=>/signed by your ducklings/.test(w)));
  assert.ok(overWords.some(w=>/FIRST (FISH|TEAPOT) TODAY!/.test(w)));

  // Open Sketchbook: found pages show shape names, empty pages show ONLY vague hints (never shape names!)
  p.click('book');
  await p.run(4);
  assert.equal(p.ui.mode,'book');
  const bookWords=p.words();
  assert.ok(bookWords.includes('FISH')&&bookWords.includes('TEAPOT'));
  assert.ok(bookWords.some(w=>/monkeys love it/.test(w)),'empty page shows vague hint');
  assert.ok(!bookWords.includes('BANANA'),'empty page never shows undiscovered shape name');
  p.click('booknext');await p.run(3);
  assert.equal(p.ui.bookPage,1);
  p.click('bookprev');await p.run(3);
  assert.equal(p.ui.bookPage,0);
  p.click('back');await p.run(3);
  assert.equal(p.ui.mode,'over');
});

test('best drawing splat card and sketchbook buttons fit cleanly on phone, landscape, tiny and desktop screens',async()=>{
  for(const [width,height,ratio] of [[390,844,3],[844,390,3],[320,568,2],[1280,720,1]]){
    const p=await open({width,height,ratio,touch:width<900,random:dice(23),storage:{slopraider_loops_v1:true}});
    const fits=()=>{for(const b of p.buttons.values()){const [x,y,w,h]=['left','top','width','height'].map(k=>parseFloat(b.style[k]));assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,b.dataset.id+' at '+[x,y,w,h]+' on '+width+'x'+height);}};
    fits();
    p.click('book');await p.run(3);fits();
    p.click('back');await p.run(3);
    await p.join();
    const [arena]=p.hall.arenas,me=arena.people[0].blob;
    me.spared=1e9;
    // Draw a potato oval so bestDrawing is active on Splat screen
    const oval=polyCells(Array.from({length:24},(_,i)=>[1.6*Math.cos(i/24*Math.PI*2),.6*Math.sin(i/24*Math.PI*2)]),me.x+14,me.y,7.5,.2,1);
    arena.world.claim(me,oval,true);
    await p.run(12);
    arena.world.splat(me,arena.world.alive.find(b=>b!==me),'cut');
    await p.run(45);
    assert.equal(p.ui.mode,'over');
    assert.ok(p.ui.bestDrawing&&p.ui.bestDrawing.shapeIdx===-1,'potato drawing saved for splat card');
    fits();
    p.click('book');await p.run(3);fits();
    p.close();
  }
});
