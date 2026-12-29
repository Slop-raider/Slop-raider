import test from 'node:test';
import assert from 'node:assert/strict';
import {N,MID,at,isle} from '../public/world.mjs';
import {Preview,nearestHome,lineCells} from '../public/preview.mjs';
import {open} from '../tools/page.mjs';

class FakePath{
  ops=[];
  moveTo(...a){this.ops.push(['moveTo',...a]);}
  lineTo(...a){this.ops.push(['lineTo',...a]);}
  quadraticCurveTo(...a){this.ops.push(['quadraticCurveTo',...a]);}
  closePath(){this.ops.push(['closePath']);}
}

function makeIsland(id,cells,extraPlayers=[]){
  const owner=new Uint8Array(N*N),land=new Array(33).fill(0),players=new Map();
  for(const c of cells){owner[c]=id;land[id]++;}
  const me={id,trip:1,flags:1,points:[],sx:MID,sy:MID,x:MID,y:MID};
  players.set(id,me);
  for(const p of extraPlayers){
    players.set(p.id,p);
    for(const c of p.owned||[]){owner[c]=p.id;land[p.id]++;}
  }
  return {owner,land,players,ver:1,me};
}

test('nearestHome finds exact Euclidean closest owned cell and smooth border point',()=>{
  const owner=new Uint8Array(N*N);
  assert.equal(nearestHome(owner,1,75.5,75.5),null);
  // Corner at Chebyshev ring 4: (79,79) -> border (79,79), dist from (75.5,75.5) = hypot(3.5,3.5) = 4.95.
  // Cardinal at Chebyshev ring 5: (80,75) -> border (80,75.5), dist from (75.5,75.5) = 4.5 (closer!).
  owner[79*N+79]=1;
  owner[75*N+80]=1;
  const hit=nearestHome(owner,1,75.5,75.5);
  assert.equal(hit.gx,80);assert.equal(hit.gy,75);
  assert.equal(hit.x,80);assert.equal(hit.y,75.5);
  assert.ok(Math.abs(hit.dist-4.5)<1e-6);

  // Moving along a flat edge smoothly glides the target coordinate.
  owner[79*N+79]=0;
  owner[76*N+80]=1;
  const hit2=nearestHome(owner,1,75.5,76.3);
  assert.equal(hit2.x,80);assert.ok(Math.abs(hit2.y-76.3)<1e-6);
});

test('lineCells produces a 4-connected path from start to end with no diagonal leaks',()=>{
  const seen=[];
  lineCells(10.2,10.3,18.7,14.8,c=>seen.push(c));
  assert.equal(seen[0],10*N+10);
  assert.equal(seen.at(-1),14*N+18);
  for(let i=1;i<seen.length;i++){
    const a=seen[i-1],b=seen[i];
    const step=Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N));
    assert.equal(step,1,'every step is 4-connected');
  }
});

test('bounding the home search skips empty water and preserves the nearest point and ties',()=>{
  const owner=new Uint8Array(N*N),box=[14,68,21,79];
  for(let y=68;y<=79;y++)for(let x=14;x<=21;x++)if((x+y)%3)owner[y*N+x]=1;
  for(const [x,y] of [[120.5,75],[15.5,70.5],[14,68],[75,125],[3.1,74.9],[40,11],[14.5,3]]){
    let reads=0;
    const bounded=new Proxy(owner,{get:(a,k)=>{reads++;return a[k];}});
    assert.deepEqual(nearestHome(bounded,1,x,y,box),nearestHome(owner,1,x,y));
    assert.ok(reads<=8*12,'visited '+reads+' cells');
  }
});

test('unchanged walls reuse the preview until a cell changes hands',t=>{
  const original=globalThis.Path2D;
  t.after(()=>{globalThis.Path2D=original;});
  globalThis.Path2D=FakePath;
  const island=makeIsland(1,[at(70,75)]),preview=new Preview();
  const {me}=island;
  me.sx=75.5;me.sy=75.5;
  const trail=[[71.5,75.5],[me.sx,me.sy]];
  preview.update(island,me,trail);
  const path=preview.path,cell=at(73,75);
  for(const x of [72,73,74]){
    trail.splice(-1,0,[x,75.5]);
    preview.update(island,me,trail);
    assert.equal(preview.path,path);
    assert.ok(preview.has(cell)&&preview.catches(73,75));
  }
  island.owner[cell]=1;island.land[1]++;island.ver++;
  preview.update(island,me,trail);
  assert.notEqual(preview.path,path);
  assert.equal(preview.has(cell),false);
});

test('Preview fills the straight-home capture area, skips spared patches, and tracks growth',()=>{
  const prevPath=globalThis.Path2D;
  globalThis.Path2D=FakePath;
  try{
    const home=[];
    for(let y=70;y<=80;y++)for(let x=65;x<=70;x++)home.push(y*N+x);
    const sparedCells=[];
    for(let y=74;y<=76;y++)for(let x=74;x<=76;x++)sparedCells.push(y*N+x);
    const island=makeIsland(1,home,[{id:2,flags:8,owned:sparedCells}]);
    const preview=new Preview();

    // Walking straight out to the right: narrow strip only.
    island.me.sx=82.5;island.me.sy=71.5;
    preview.update(island,island.me,[[71.5,71.5],[82.5,71.5]]);
    assert.equal(preview.active,true);
    const narrow=preview.count;
    assert.ok(narrow>0&&narrow<25,'narrow strip: '+narrow);
    assert.ok(Math.abs(preview.home[0]-71)<1e-6);

    // Turning down opens a large area you would win by going straight home!
    island.me.sx=82.5;island.me.sy=79.5;
    preview.update(island,island.me,[[71.5,71.5],[82.5,71.5],[82.5,79.5]]);
    assert.ok(preview.count>narrow+60,'area grew from '+narrow+' to '+preview.count);
    assert.equal(preview.catches(78.5,75.5),true,'interior cell caught');
    assert.equal(preview.catches(75.5,75.5),false,'spared rival cell excluded');
    assert.equal(preview.catches(86.5,75.5),false,'outside cell not caught');
    assert.equal(preview.catches(68.5,75.5),false,'own land not in preview');

    // Once spared expires, those cells are included in the capture area.
    island.players.get(2).flags=0;
    preview.update(island,island.me,[[71.5,71.5],[82.5,71.5],[82.5,79.5]]);
    assert.equal(preview.catches(75.5,75.5),true,'unspared rival cell now caught');
  }finally{
    globalThis.Path2D=prevPath;
  }
});

test('in live play, only you see your tint, dotted line and capture rings, and closing shows +land',async t=>{
  let seed=2026;
  const page=await open({width:1280,height:720,storage:{slopraider_loops_v1:true},warm:120,
    random:()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296});
  t.after(()=>page.close());

  // While watching on the title screen, nobody's preview is shown.
  await page.run(20);
  assert.equal(page.ui.mode,'title');
  assert.equal(page.view.preview.active,false);

  await page.join();
  const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
  me.spared=1e9;
  // Clean central setup with a rival and the Slop King nearby.
  for(let i=0;i<w.owner.length;i++)if(w.owner[i]===me.id)w.owner[i]=0;
  me.land=0;me.box=[N,N,0,0];me.x=MID-12;me.y=MID;me.dir=0;
  w.claim(me,w.disc(me.x,me.y,4),false);

  const rival=w.alive.find(b=>b.bot);
  rival.spared=0;rival.x=MID-3;rival.y=MID+5;rival.out=false;rival.cells=[];rival.points=[];
  const origWalk=w.walk.bind(w);
  w.walk=(p,want)=>{if(p===rival)return;return origWalk(p,want);};
  w.king={x:MID+3,y:MID+6,dir:0,goal:[MID+3,MID+6],until:1e9};
  w.reign=()=>{};
  arena.flush();
  await page.run(8);

  // At home: no preview active.
  assert.equal(page.view.preview.active,false);

  // Walk out right, then down, then left to enclose rival and King.
  page.key('ArrowRight');await page.run(110);page.key('ArrowRight','keyup');
  const firstCount=page.view.preview.count;
  assert.equal(page.view.preview.active,true);
  assert.ok(page.view.preview.dist>3);

  page.key('ArrowDown');await page.run(85);page.key('ArrowDown','keyup');
  assert.ok(page.view.preview.count>firstCount,'preview grew as we walked');

  page.key('ArrowLeft');await page.run(110);page.key('ArrowLeft','keyup');
  assert.equal(page.view.preview.catches(rival.x,rival.y),true,'rival inside preview gets ring');
  assert.equal(page.view.preview.catches(w.king.x,w.king.y),true,'Slop King inside preview gets ring');
  assert.ok(page.view.preview.path,'preview path drawn');

  // Walk up to close the loop!
  let sawGain='';
  page.key('ArrowUp');
  for(let i=0;i<140&&!sawGain;i++){
    await page.run(1);
    const word=page.view.words.find(x=>/^\+\d+(\.\d+)?%$/.test(x.text));
    if(word)sawGain=word.text;
  }
  page.key('ArrowUp','keyup');
  assert.ok(sawGain&&sawGain!=='+0.0%','expected positive +land text, got '+sawGain);
  assert.equal(page.view.preview.active,false,'preview cleared on close');
  assert.ok(page.view.flashes.length>0,'closing triggers solidifying flash');
  assert.equal(w.king,null,'Slop King actually caught when loop closed');
  assert.equal(w.players.has(rival.id),false,'rival actually swallowed when loop closed');

  // Returning to title clears preview immediately.
  page.key('Escape');await page.run(5);
  assert.equal(page.view.preview.active,false);
});
