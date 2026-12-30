import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/page.mjs';
import {dice} from '../public/track.mjs';
import {SAMPLES} from '../public/doodles.mjs';
// The pretend browser throws when a frame fails or something odd is drawn.
const W=390,H=844,paper=(u,v)=>[16+u*3.58,170+v*3.58],pad=(u,v)=>[W/2+u*66,H-12-H*.17-v*66];
const ring=(f,r)=>Array.from({length:30},(_,i)=>f(Math.cos(i/29*6.3)*r,Math.sin(i/29*6.3)*r));
test('the real app: draw, race, redraw, leave, come back, lose the line and get it again',async()=>{
  const page=await open({width:W,height:H,random:dice(4)}),{buttons,sent,store}=page;
  const saved=()=>JSON.parse(store.get('doodle_derby_v1'));
  await page.run(5);
  assert.ok(buttons.get('go').disabled);page.click('go');assert.ok(!sent.some(m=>m.t==='go'));
  page.click('crayon1');
  await page.stroke(ring((x,y)=>paper(50+x,45+y),20));await page.run(3);
  assert.equal(saved().d.s.length,1);assert.equal(saved().d.s[0][0],1);
  assert.match(page.status.textContent,/alive/);assert.ok(!buttons.get('go').disabled);
  page.click('undo');await page.run(2);assert.equal(saved().d,null);assert.ok(buttons.get('go').disabled);
  page.click('idea');await page.run(2);assert.ok(saved().d.s.length>1);
  page.click('go');await page.run(60);
  assert.ok(sent.some(m=>m.t==='go'));assert.ok(!buttons.has('go')&&buttons.has('home'));
  const me=()=>page.room()?.people[0];
  assert.ok(me());
  // A tap is no line. A ring is a wheel.
  page.pointer('pointerdown',...pad(1,0));page.pointer('pointerup',...pad(1,0));
  assert.ok(!sent.some(m=>m.t==='legs'));
  await page.stroke(ring(pad,1.7));await page.run(3);
  assert.ok(me().line?.length>20);
  // Drawings are painted once, not in every frame.
  await page.run(120);const made=page.made();await page.run(300);assert.ok(page.made()-made<4,'sheets: '+(page.made()-made));
  await page.run(80);assert.ok(me().runner.x>8);
  // Drawing goes on outside the pad, up to where legs can reach.
  await page.stroke([pad(0,0),pad(1,1),pad(2,6)]);await page.run(2);
  assert.ok(Math.hypot(me().line.at(-1),me().line.at(-2))<=96);
  page.hide(true);await page.run(30);page.hide(false);
  // Tap a rival, scribble it out.
  const rivals=page.room().racers.filter(r=>r.bot);
  for(const r of rivals)Object.assign(r.runner,{x:me().runner.x+4,y:me().runner.y});
  await page.run(12);page.pointer('pointerdown',W*.25+4*30,H-24-H*.34-30*3.7);page.pointer('pointerup',1,1);await page.run(1);
  assert.ok(buttons.has('hide'));page.click('hide');await page.run(2);assert.ok(sent.some(m=>m.t==='hide'));
  page.click('sound');await page.run(2);assert.equal(saved().sound,false);
  page.click('home');await page.run(2);assert.ok(buttons.has('go'));assert.equal(page.hall.players,0);
  page.click('go');await page.run(30);assert.equal(page.hall.players,1);
  // No line: the race goes on right here, and with everybody again once it is back.
  page.net.online=false;page.sockets.at(-1).close();await page.run(5);assert.equal(page.hall.players,0);
  for(let i=0;i<300&&!/NO CONNECTION/.test(page.status.textContent);i++)await page.run(1);
  assert.match(page.status.textContent,/NO CONNECTION/);assert.ok(buttons.has('home'));
  await page.stroke(ring(pad,1.7));await page.run(200);
  page.net.online=true;
  for(let i=0;i<14000&&!page.hall.players;i+=100)await page.run(100);
  assert.equal(page.hall.players,1);
  // Another tab takes over.
  page.sockets.at(-1).close(4001);await page.run(3);
  assert.ok(buttons.has('go'));await page.run(400);assert.equal(page.hall.players,0);
  page.click('go');await page.run(30);assert.equal(page.hall.players,1);
  assert.equal(JSON.parse(store.get('slopraider_auth_v1')).player_id,'1');assert.ok(page.synced.length);
  page.close();
});
test('broken things in the storage do no harm, on any screen',async()=>{
  for(const [width,height,d] of [[320,480,{s:'x'}],[844,390,SAMPLES[2].d],[2560,1300,SAMPLES[3].d]]){
    const page=await open({width,height,random:dice(2),storage:{doodle_derby_v1:{d,met:7,races:'x'},slopraider_auth_v1:[1]}});
    if(page.buttons.get('go').disabled)page.click('idea');
    await page.run(2);page.click('go');await page.run(400);
    assert.ok(page.hall.players);page.close();
  }
});
