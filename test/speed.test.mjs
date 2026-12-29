import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/page.mjs';
import {N} from '../public/world.mjs';
import {outline} from '../public/look.mjs';
import {stamps} from '../public/stamp.mjs';
import {Pace,PIXELS} from '../public/pace.mjs';
import {tailPath} from '../public/view.mjs';

const dice=seed=>()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
test('a phone paints little in each frame, and its pictures stay few',async t=>{
  const p=await open({width:390,height:844,ratio:3,touch:true,random:dice(7),storage:{slopraider_loops_v1:true}});
  t.after(()=>p.close());
  await p.join();
  assert.equal(p.ui.r,1.5);
  assert.ok(p.canvas.width*p.canvas.height<=750000);
  const [arena]=p.hall.arenas,ways=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
  let paints=0,pieces=0,frames=0,ground=p.view.ground.paints,made=p.made();
  for(let i=0;i<10;i++){
    const way=ways[i%4];
    arena.people[0].blob.spared=1e9;
    p.key(way);
    await p.run(60,()=>{
      frames++;
      assert.equal(p.ctx.ops.some(([name])=>name==='fillRect'),false,'sea is already in the ground');
      for(const [name,path] of p.ctx.ops)if(/^(fill|stroke|clip|fillRect|fillText|strokeText|drawImage)$/.test(name)){paints++;if(Array.isArray(path))pieces+=path.length;}
    });
    p.key(way,'keyup');
  }
  assert.equal(p.ui.mode,'play');
  assert.ok(paints/frames<130,'paints: '+paints/frames);
  assert.ok(pieces/frames<180,'pieces of path: '+pieces/frames);
  ground=p.view.ground.paints-ground;
  assert.ok(ground>3&&ground<frames/8,'the ground was painted '+ground+' times in '+frames+' frames');
  assert.ok(p.made()-made<frames/3,'new pictures: '+(p.made()-made));
  assert.ok(stamps().area<8e6&&stamps().count<450);
});
test('phone rotation and quality changes keep controls and camera in CSS pixels',async t=>{
  const p=await open({width:390,height:844,ratio:3,touch:true,random:dice(12)});
  t.after(()=>p.close());
  await p.join();
  p.pointer('pointerdown',100,200,'touch',7);
  for(const [w,h,level] of [[844,390,1],[390,844,3],[390,844,0]]){
    p.ui.pace.level=level;
    globalThis.innerWidth=w;globalThis.innerHeight=h;
    p.win.dispatchEvent(new Event('resize'));
    p.pointer('pointermove',140,200,'touch',7);
    await p.run(1);
    assert.equal(p.canvas.width,Math.round(w*1.5*PIXELS[level]));
    assert.equal(p.canvas.height,Math.round(h*1.5*PIXELS[level]));
    assert.deepEqual(p.view.put(p.view.x,p.view.y),[w/2,h/2]);
    assert.equal(p.ui.stick.dx,40);
    assert.equal(p.ui.want,0);
    assert.ok(p.view.ground.canvas.ctx.ops.some(([op,color])=>op==='fillStyle'&&color==='#2fb5cf'));
  }
});
test('long tails keep bends, reversals and crossings without drawing the hidden stretch',t=>{
  const original=globalThis.Path2D;
  t.after(()=>{globalThis.Path2D=original;});
  globalThis.Path2D=class{
    ops=[];
    moveTo(x,y){this.ops.push(['move',x,y]);}
    lineTo(x,y){this.ops.push(['line',x,y]);}
  };
  const run=Array.from({length:101},(_,i)=>[i,4]);
  assert.deepEqual(tailPath(run,10,0,90,10).ops,[['move',9,4],['line',91,4]]);
  assert.equal(tailPath(run,0,5,50,10),null);
  const turns=[[0,4],[100,4],[102,7],[50,7],[50,8],[50,6]];
  assert.deepEqual(tailPath(turns,10,0,90,10).ops,[
    ['move',0,4],['line',100,4],['move',102,7],['line',50,7],['line',50,8],['line',50,6]]);
});
test('the ground picture covers the whole screen and is where the camera says, also when it shakes',async t=>{
  const p=await open({width:390,height:844,ratio:3,touch:true,random:dice(11),storage:{slopraider_loops_v1:true}});
  t.after(()=>p.close());
  await p.join();
  const {canvas,view}=p;
  p.key('ArrowRight');
  let seen=0;
  await p.run(240,i=>{
    if(i%50===0)view.shake=1;
    if(i%90===0&&p.hall.players)[...p.hall.arenas][0].people[0].blob.spared=1e9;
    const op=p.ctx.ops.find(o=>o[0]==='drawImage'&&o[1]===view.ground.canvas),[,img,x,y,w=img.width,h=img.height]=op;
    assert.ok(x<=0&&y<=0&&x+w>=canvas.width&&y+h>=canvas.height,'a gap at '+[x,y,w,h]);
    if(!view.shake){
      // The middle of the screen is the place the camera looks at.
      const {px,x0}=view.ground;
      assert.ok(Math.abs((canvas.width/2-x)*img.width/w/px+x0-view.x)<.05);
      seen++;
    }
  });
  assert.ok(seen>50);
});
test('land that changes hands in sight is painted at once',async t=>{
  const p=await open({width:390,height:844,touch:true,random:dice(3),storage:{slopraider_loops_v1:true}});
  t.after(()=>p.close());
  await p.join();await p.run(90);
  const {view}=p,{island}=p.ui,{paints}=view.ground,c=Math.floor(view.y)*N+Math.floor(view.x)+4;
  island.paint(island.you,[c,3]);
  await p.run(1);
  assert.equal(view.ground.paints,paints+1);
});
test('outlines are closed, hug their cells and leave no scraps behind',()=>{
  const real=globalThis.Path2D;
  // Adds up the area inside, curves included.
  globalThis.Path2D=class{
    area=0;parts=0;
    moveTo(x,y){this.from=this.at=[x,y];this.parts++;}
    lineTo(x,y){const [a,b]=this.at;this.area+=(a*y-x*b)/2;this.at=[x,y];}
    quadraticCurveTo(cx,cy,x,y){const [a,b]=this.at;for(let i=1;i<=8;i++){const u=i/8,v=1-u;this.lineTo(v*v*a+2*u*v*cx+u*u*x,v*v*b+2*u*v*cy+u*u*y);}}
    closePath(){assert.ok(Math.hypot(this.at[0]-this.from[0],this.at[1]-this.from[1])<1e-9);}
  };
  try{
    const grid=new Uint8Array(N*N),fill=(l,t,w,h,id)=>{for(let y=t;y<t+h;y++)for(let x=l;x<l+w;x++)grid[y*N+x]=id;};
    fill(20,20,30,20,1);fill(30,25,6,6,0);fill(60,60,1,1,1);fill(61,61,1,1,1);
    for(let i=0;i<2;i++){
      const {path,dots}=outline(grid,1,[20,20,61,61]);
      assert.equal(path.parts,4,'the patch, its hole and two cells that touch at a corner');
      assert.ok(Math.abs(path.area-(600-36+2))<6,'area '+path.area);
      assert.ok(dots.length>5&&dots.every(([x,y])=>grid[Math.floor(y)*N+Math.floor(x)]===1));
    }
  }finally{globalThis.Path2D=real;}
});
test('slow frames cost pixels only as long as that helps',()=>{
  const go=(pace,secs,cost)=>{let changes=0;for(let s=0;s<secs;){const dt=cost(pace.level);s+=dt;if(pace.feed(dt))changes++;}return changes;};
  // Fast enough: nothing happens.
  const quick=new Pace();
  assert.equal(go(quick,60,()=>1/60),0);assert.equal(quick.level,0);
  // Busy with pixels: fewer of them, until it runs well.
  const busy=new Pace(),fill=l=>Math.max(1/60,.034*PIXELS[l]**2);
  go(busy,12,fill);
  assert.ok(busy.level>=1&&fill(busy.level)<.0205,'level '+busy.level);
  // A battery saver: tries, sees no difference, and keeps the sharp picture nearly all the time.
  const saver=new Pace();
  let sharp=0,all=0;
  go(saver,240,l=>{all++;if(!l)sharp++;return 1/30;});
  assert.ok(sharp/all>.8,'sharp '+sharp/all);
  // Some devices miss every other refresh until the very lowest setting.
  const heavy=new Pace();
  go(heavy,5,l=>l===3?1/60:1/30);
  assert.equal(heavy.level,3);
  // A suddenly busy scene overrides a previous battery-saver estimate.
  go(saver,4,l=>l?1/60:1/20);
  assert.equal(saver.level,1);
  // It was only busy for a moment.
  const moment=new Pace();
  go(moment,8,fill);assert.ok(moment.level);
  go(moment,150,()=>1/60);assert.equal(moment.level,0);
  // Coming back from another app says nothing.
  assert.equal(new Pace().feed(40),false);
});
