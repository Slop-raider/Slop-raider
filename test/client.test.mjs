import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/browser.mjs';

test('Mouse, arrows and thumb steer, and pausing, sound and offline play work',async t=>{
  const identity={player_id:'123',name:'Player',token:'old'};
  let offline=false;
  const page=await open({storage:{slopraider_auth_v1:JSON.stringify(identity)},
    respond:()=>offline?new Response('',{status:503}):undefined});
  t.after(page.close);
  const {ui,buttons,sent,synced,store}=page;
  assert.deepEqual([...buttons.keys()].sort(),['sound','start']);
  page.key('Space');
  await page.settle();page.draw();
  assert.equal(ui.mode,'play');
  assert.deepEqual(sent[0],{path:'./api/start',data:identity});
  assert.equal(JSON.parse(store.get('slopraider_auth_v1')).token,'new');
  assert.deepEqual(synced,[{player_id:'1',token:'new',name:'P'},{count:0}]);
  assert.ok(ui.hint);
  const speed=()=>[ui.g.p.vx,ui.g.p.vy].map(v=>Math.sign(Math.round(v*50))||0);

  page.key('ArrowRight');page.draw(20);
  assert.deepEqual(speed(),[1,0]);
  page.key('ArrowUp');page.key('ArrowRight','keyup');page.draw(30);
  assert.deepEqual(speed(),[0,-1]);
  page.key('ArrowUp','keyup');page.draw(40);
  assert.deepEqual(speed(),[0,0]);
  page.pointer('pointermove',100,390,'mouse');page.draw(30);
  assert.equal(speed()[0],-1);
  page.pointer('pointermove',640,389,'mouse');page.draw(40);
  assert.deepEqual(speed(),[0,0],'rest under the mouse');

  page.key('Escape');page.draw();
  const {time}=ui.g;
  assert.equal(ui.mode,'paused');
  assert.deepEqual([...buttons.keys()].sort(),['leave','pause','resume','sound']);
  page.draw(20);
  assert.equal(ui.g.time,time);
  page.click('sound');
  assert.equal(store.get('slopraider_muted'),'true');
  page.key('Enter');page.draw(5);
  assert.ok(ui.g.time>time);

  // One thumb, anywhere. A second one changes nothing.
  page.pointer('pointerdown',300,500);page.pointer('pointermove',300,560);page.draw(30);
  assert.deepEqual(speed(),[0,1]);
  page.pointer('pointerdown',900,100,'touch',2);page.pointer('pointermove',800,100,'touch',2);page.draw(5);
  assert.deepEqual(speed(),[0,1]);
  page.pointer('pointerup',300,560);page.draw(40);
  assert.deepEqual(speed(),[0,0]);

  page.win.dispatchEvent(new Event('blur'));page.draw();
  assert.equal(ui.mode,'paused');
  await page.settle();
  const inputs=sent.filter(s=>s.path==='./api/input');
  assert.equal(inputs.reduce((n,s)=>n+s.data.inputs.length,0),ui.g.time,'every tick reaches the server');
  offline=true;
  page.click('leave');page.draw(3);
  assert.equal(ui.mode,'title');
  page.click('start');await page.settle();page.draw(3);
  assert.equal(ui.mode,'play');
  assert.match(ui.toast,/OFFLINE/);
});
