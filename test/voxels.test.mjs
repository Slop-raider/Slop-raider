import test from 'node:test';
import assert from 'node:assert/strict';
import {Art,color} from '../public/pixels.mjs';
import {Voxels,stamp} from '../public/voxels.mjs';
import {miniature} from '../public/island.mjs';
import {Renderer} from '../public/render.mjs';
import {create} from '../public/world.mjs';
import {BUILDINGS} from '../public/map.mjs';

test('Voxel models use independent 32x32x1 planes and air reveals deeper cells',()=>{
  const v=new Voxels().box(30,31,0,2,1,3,'fede87')
    .box(31,31,0,1,1,1,0).box(31,31,1,1,1,1,'2bbbee');
  assert.equal(v.layers.length,3);
  assert.ok(v.layers.every(layer=>layer instanceof Uint32Array&&layer.length===1024));
  assert.deepEqual(v.layers.map(layer=>layer[1023]),[0,color('2bbbee'),color('fede87')]);
  const {a}=v.project(1,{dx:0,dy:0});
  assert.equal(a.data[1022],color('fede87'));
  assert.equal(a.data[1023],color('2bbbee'));
  assert.equal(a.data[0],0);
  assert.throws(()=>v.box(31,31,0,2,1,1,'ffffff'),RangeError);
});

test('Depth adds shaded side and top faces, without gaps or shifting the front anchor',()=>{
  const v=new Voxels().box(0,0,0,8,7,10,'888888');
  for(const s of [1,1.5,2,2.5,3,3.5,4,5]){
    const view=v.project(s);
    const dst=new Art(144,80);
    stamp(dst,view,72,30);
    const at=(x,y)=>dst.data[y*dst.w+x];
    assert.equal(at(72,30),color('888888'));
    assert.ok(at(74,29)>at(72,30));
    assert.ok(at(71,32)&&at(71,32)<at(72,30));
    for(let y=0;y<dst.h;y++){
      const row=dst.data.subarray(y*dst.w,(y+1)*dst.w);
      if(row.some(Boolean))assert.ok(row.subarray(row.findIndex(Boolean),row.findLastIndex(Boolean)+1).every(Boolean));
    }
    const mirrored=new Art(dst.w,dst.h);
    stamp(mirrored,view,72,30,-1);
    assert.ok(dst.data.every((c,i)=>mirrored.data[i+dst.w-1-2*(i%dst.w)]===c));
  }
});

test('Each building assembles from back to front and its finished preview stays intact',()=>{
  for(const {key} of BUILDINGS){
    function render(phase){
      const a=new Art(32,32);
      miniature(a,key,0,0,32,32,0,phase);
      return a.data;
    }
    const complete=render();
    const counts=[1,2,3,4].map(phase=>render(phase).filter(Boolean).length);
    assert.ok(counts[0]>0&&counts[3]>counts[0],key);
    assert.deepEqual(render(4),complete);
  }
});

test('Voxel board preserves all tile and build targets on short and tall screens',()=>{
  for(const [w,h] of [[320,288],[320,448],[320,450],[320,680],[480,288],[512,288]]){
    const r=new Renderer(w,h),g=create(),before=structuredClone(g);
    r.draw({t:32,g,mode:'play',full:true});
    assert.deepEqual(g,before);
    const tiles=r.buttons.filter(b=>b.id.startsWith('tile'));
    assert.equal(tiles.length,48);
    const builds=r.buttons.filter(b=>b.id.startsWith('build'));
    assert.equal(builds.length,4);
    for(const {area:[x,y,bw,bh]} of [...tiles,...builds]){
      assert.ok(x>=0&&y>=0&&x+bw<=w&&y+bh<=h&&bh>=22);
    }
    const [,lastY,,lastH]=tiles.at(-1).area;
    assert.ok(builds.every(b=>b.area[1]>=lastY+lastH||b.area[0]>=tiles.at(-1).area[0]+tiles.at(-1).area[2]));
  }
});
