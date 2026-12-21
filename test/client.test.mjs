import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {RIGHT,ATTACK,DEFEND,NOVA,CONTINUE,BUY,OW_BUILD,OW_DESCEND,OW_END_TURN,OW_RETREAT,LAIR_DEFS} from '../public/world.mjs';
import {tileIndex} from '../public/map.mjs';
import {PICK} from '../public/relics.mjs';

test('Client boots into Overworld, builds, descends to platform/RPG battles, supports touch, retreat, and offline play',async t=>{
  const buttons=new Map(),storage=new Map(),errors=[],sent=[],progress=[],auth=[];
  let frame,draws=0,offline=false;
  class Element extends EventTarget {
    style={};
    dataset={};
    attrs={};
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    blur(){}
    matches(){return false;}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
    getContext(){return {
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:()=>draws++
    };}
  }
  const main=new Element(),canvas=new Element(),status=new Element();
  const identity={player_id:'123',name:'Player',token:'old'};
  storage.set('slopraider_auth_v1',JSON.stringify(identity));
  const win=new EventTarget();
  win.parent={SlopBallot:{syncAuth:a=>auth.push(a),syncProgress:p=>progress.push(p)}};
  win.focus=()=>{};
  const doc=new EventTarget();
  doc.querySelector=name=>({main,canvas,'#status':status})[name];
  doc.createElement=()=>new Element();
  doc.fullscreenEnabled=true;
  Object.assign(globalThis,{
    window:win,document:doc,innerWidth:1280,innerHeight:720,HTMLButtonElement:Element,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)},
    requestAnimationFrame:cb=>frame=cb,matchMedia:()=>({matches:false})
  });
  t.mock.method(console,'error',(...args)=>errors.push(args));
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
    const data=JSON.parse(opts.body);
    sent.push({path,data});
    if(offline)return new Response('offline',{status:503});
    if(path==='./api/start')return Response.json({auth:{...identity,token:'new'},progress:{count:0},key:'abc',seed:1});
    return Response.json({frame:data.frame+data.inputs.length,rewards:[]});
  });
  await import('../public/app.mjs');
  let now=performance.now();
  function draw(n=1){
    for(let i=0;i<n;i++) frame(now+=17);
    assert.deepEqual(errors,[]);
  }
  function key(code,up=false){
    win.dispatchEvent(Object.assign(new Event(up?'keyup':'keydown'),{code}));
  }
  draw();
  assert.ok(buttons.has('start'));
  buttons.get('guide').onclick();
  draw();
  assert.equal(status.textContent,'How to play');
  buttons.get('back').onclick();
  draw();
  buttons.get('start').onclick();
  await setImmediate();
  assert.deepEqual(sent[0],{path:'./api/start',data:identity});
  assert.equal(auth[0].token,'new');
  assert.equal(JSON.parse(storage.get('slopraider_auth_v1')).token,'new');
  assert.deepEqual(progress[0],{count:0});
  assert.equal(status.textContent,'Overworld');
  draw(2);
  // Overworld buttons present: tile grid, build buttons, shop, end turn
  assert.ok(buttons.has('ow_build0'));
  assert.ok(buttons.has('ow_end'));
  assert.ok(buttons.has('shop'));
  // Build Fertile Village at initial cursor (1,1) using button, then End Turn with 'E'
  buttons.get('ow_build0').onclick();
  key('KeyE');
  draw(3);
  // Click Lair 0 tile (3,1) and click Descend button
  const lair0Tile='tile'+tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y);
  assert.ok(buttons.has(lair0Tile));
  buttons.get(lair0Tile).onclick();
  draw(2);
  assert.ok(buttons.has('ow_descend'));
  buttons.get('ow_descend').onclick();
  draw(2);
  assert.equal(status.textContent,'Raiding');

  // Walk right in zoomed-in platforming until first battle encounter
  key('KeyD');
  draw(125);
  assert.equal(sent[1].path,'./api/input');
  assert.ok(sent[1].data.inputs.includes(OW_BUILD[0]));
  assert.ok(sent[1].data.inputs.includes(OW_END_TURN));
  assert.ok(sent[1].data.inputs.includes(OW_DESCEND));
  assert.ok(sent[1].data.inputs.includes(RIGHT));
  assert.match(buttons.get('command0').attrs['aria-label'],/Attack/);
  assert.ok(!buttons.has('shop'));
  await setImmediate();

  // Battle interaction: Defend, Pause, Resume, Abilities menu, Attack, Super Nova, Continue
  key('KeyB');
  key('ArrowDown');key('Enter');
  draw(5);
  assert.ok(!buttons.has('command1'));
  key('Escape');
  draw();
  assert.equal(status.textContent,'Paused');
  assert.ok(!buttons.has('shop'));
  buttons.get('retry').onclick();
  await setImmediate();
  draw(65);
  buttons.get('command2').onclick();
  draw();
  assert.match(buttons.get('command1').attrs['aria-label'],/Fireball/);
  assert.match(buttons.get('command2').attrs['aria-label'],/Super Nova/);
  key('Escape');
  draw();
  key('Digit1');
  draw(67);
  key('Digit3');key('Digit3');
  draw(36);
  buttons.get('continue').onclick();
  draw(2);
  assert.equal(status.textContent,'Raiding');

  // Open Gold Shop between battles and buy Power upgrade
  key('KeyB');draw();
  assert.equal(status.textContent,'Gold shop');
  await setImmediate();
  const inputs=sent.flatMap(x=>x.data.inputs||[]);
  for(const k of [ATTACK,DEFEND,NOVA,CONTINUE])assert.ok(inputs.includes(k));
  buttons.get('buy1').onclick();
  key('Escape');
  draw();
  assert.equal(status.textContent,'Raiding');
  key('Escape');
  draw();
  assert.ok(sent.at(-1).data.inputs.includes(BUY[1]));
  await setImmediate();

  function levelUp(){
    key('KeyD');draw(28);key('Space');draw(85);
    assert.match(status.textContent,/Violet Ooze/);
    for(let i=0;i<2;i++){
      key('Digit3');key('Digit2');draw(67);
    }
    if(!buttons.has('continue')){key('Digit1');draw(36);}
    buttons.get('continue').onclick();draw(2);
    assert.match(status.textContent,/Choose a relic/);
    assert.deepEqual([...buttons.keys()].sort(),['pick0','pick1','pick2','relics']);
  }
  key('Escape');draw();
  levelUp();
  assert.match(buttons.get('pick1').attrs['aria-label'],/Hot Sauce.*Enemy hits/);
  key('KeyB');draw();
  assert.ok(!buttons.has('buy0'));
  buttons.get('relics').onclick();draw();
  assert.ok(buttons.has('back')&&!buttons.has('pick1'));
  key('Escape');draw();
  key('ArrowRight');key('Enter');draw();
  assert.match(status.textContent,/Hot Sauce x1/);
  assert.ok(!buttons.has('pick1'));
  await setImmediate();
  assert.deepEqual(sent.flatMap(x=>x.data.inputs||[]).filter(k=>PICK.includes(k)),[PICK[1]]);
  key('Escape');draw();
  buttons.get('relics').onclick();draw();
  assert.match(status.textContent,/My relics.*Hot Sauce x1/);
  key('KeyI');draw();
  assert.equal(status.textContent,'Paused');

  // Retreat from raid pause menu back to Overworld!
  assert.ok(buttons.has('retreat'));
  buttons.get('retreat').onclick();
  draw(2);
  assert.equal(status.textContent,'Overworld');

  // Switch to mobile portrait touch viewport and descend again (lair0 is already selected, so clicking it descends directly!)
  globalThis.innerWidth=390;globalThis.innerHeight=844;
  win.dispatchEvent(new Event('resize'));
  win.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'touch'}));
  draw();
  buttons.get(lair0Tile).onclick();
  draw(2);
  assert.equal(status.textContent,'Raiding');
  for(const name of ['left','right','jump','shop'])assert.ok(buttons.has(name),name);
  buttons.get('jump').onpointerdown({pointerId:1,preventDefault(){}});
  buttons.get('right').onpointerdown({pointerId:2,preventDefault(){}});
  await setImmediate();
  draw(10);
  win.dispatchEvent(new Event('blur'));
  draw();
  assert.equal(sent.at(-1).data.inputs.at(-1),6);
  assert.ok(sent.flatMap(x=>x.data.inputs||[]).includes(OW_RETREAT));
  assert.equal(status.textContent,'Paused');
  buttons.get('menu').onclick();
  draw();

  // Offline local play fallback
  const warning=t.mock.method(console,'warn',()=>{});
  offline=true;
  buttons.get('start').onclick();
  await setImmediate();
  assert.equal(warning.mock.calls[0].arguments[0],'Local play');
  const count=sent.length;
  draw(2);
  buttons.get(lair0Tile).onclick();
  draw(2);
  buttons.get('ow_descend').onclick();
  draw(2);
  key('KeyD');
  draw(130);
  assert.equal(sent.length,count);
  assert.match(status.textContent,/Bud Slime/);
  key('Digit3');key('Digit3');draw(36);
  buttons.get('continue').onclick();draw(2);
  levelUp();
  const choice=buttons.get('pick2'),name=choice.attrs['aria-label'].split(',')[0].slice(3);
  choice.onclick();draw();
  assert.equal(status.textContent,name+' x1');
  assert.equal(sent.length,count);
  assert.ok(Number(storage.get('slopraider_best_v1'))>0);
  key('Escape');
  draw();
  assert.equal(status.textContent,'Paused');
  assert.ok(draws>=200);
});
