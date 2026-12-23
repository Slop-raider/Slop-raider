import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {Renderer} from '../public/render.mjs';
import {CHEST,CONTINUE,chestOf,tick,OW_SELECT_BASE,OW_DESCEND} from '../public/world.mjs';

test('Chest choices work from keys and buttons, survive the shop and ignore a carried-over mash',async t=>{
  const buttons=new Map(),errors=[],sent=[];
  let frame,ui;
  // Watch the live client state so the test can start beside the chest.
  const original=Renderer.prototype.draw;
  t.mock.method(Renderer.prototype,'draw',function(state){ui=state;return original.call(this,state);});
  class Element extends EventTarget {
    style={};dataset={};attrs={};
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    blur(){}
    matches(){return false;}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
    getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};}
  }
  const main=new Element(),canvas=new Element(),status=new Element();
  const win=new EventTarget(),doc=new EventTarget();
  win.focus=()=>{};
  doc.querySelector=name=>({main,canvas,'#status':status})[name];
  doc.createElement=()=>new Element();
  Object.assign(globalThis,{window:win,document:doc,innerWidth:1280,innerHeight:720,HTMLButtonElement:Element,
    localStorage:{getItem:()=>null,setItem(){}},
    requestAnimationFrame:cb=>frame=cb,matchMedia:()=>({matches:false})});
  t.mock.method(console,'error',(...args)=>errors.push(args));
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
    const data=JSON.parse(opts.body);
    sent.push(...data.inputs||[]);
    if(path==='./api/start')return Response.json({auth:{player_id:'1',name:'P',token:'t'},key:'k',seed:1});
    return Response.json({frame:data.frame+data.inputs.length,rewards:[]});
  });
  await import('../public/app.mjs');
  let now=performance.now();
  const draw=(n=1)=>{for(let i=0;i<n;i++)frame(now+=17);assert.deepEqual(errors,[]);};
  const key=code=>win.dispatchEvent(Object.assign(new Event('keydown'),{code}));
  draw();
  buttons.get('start').onclick();
  await setImmediate();
  function meet(){
    if(ui.g.view!=='raid'){tick(ui.g,OW_SELECT_BASE+11);tick(ui.g,OW_DESCEND);}
    const c=chestOf(ui.g);
    Object.assign(ui.g.p,{x:c.x-40,y:c.y,floor:c.floor});
    c.near=false;
    key('KeyD');
    for(let i=0;i<60&&!ui.g.wager;i++)draw();
    assert.ok(ui.g.wager);
  }
  meet();
  assert.match(status.textContent,/Take \d+ gold, or hit it and fight for \d+\. \d+ HP/);
  key('Space');key('Digit2');draw(2);
  assert.ok(ui.g.wager,'a mash right on contact is ignored');
  draw(20);
  assert.deepEqual([...buttons.keys()].sort(),['chest0','chest1','chest2','pause','shop']);
  key('KeyB');draw();
  assert.ok(buttons.has('back')&&!buttons.has('chest0'));
  key('Escape');draw();
  assert.match(status.textContent,/hit it/);
  key('KeyP');draw();
  assert.equal(status.textContent,'Paused');
  key('Enter');draw();
  key('Escape');draw(2);
  assert.equal(ui.g.wager,false);
  assert.equal(status.textContent,'Raiding');
  assert.equal(ui.mode,'play');

  // Hit it, lose, and carry on through the same level.
  meet();draw(20);
  key('ArrowRight');key('Enter');draw(2);
  assert.ok(ui.g.battle.chest);
  assert.match(status.textContent,/Chest turn 1/);
  const gold=ui.g.gold,hp=ui.g.battle.hp;
  ui.g.hp=1;
  key('Digit1');draw(70);
  assert.match(status.textContent,/ran off with its \d+ gold/);
  key('Enter');draw(2);
  assert.equal(ui.g.battle,null);
  assert.equal(ui.g.gold,gold);
  assert.equal(ui.g.hp,hp);
  assert.equal(chestOf(ui.g).state,'fled');

  // A fresh chest pays out from its button.
  Object.assign(chestOf(ui.g),{state:'shut'});
  meet();draw(20);
  buttons.get('chest0').onclick();draw(2);
  assert.equal(ui.g.gold,gold+chestOf(ui.g).gold);
  assert.match(status.textContent,/^\+\d+ GOLD$/);
  key('Escape');draw();
  await setImmediate();
  const choices=sent.filter(k=>CHEST.includes(k)||k===CONTINUE);
  assert.deepEqual(choices,[CHEST[2],CHEST[1],CONTINUE,CHEST[0]]);
});
