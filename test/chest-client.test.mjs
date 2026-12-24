import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/browser.mjs';
import {CHEST,chestOf} from '../public/world.mjs';

test('Chest choices work from keys and buttons and ignore a carried-over mash',async t=>{
  const page=await open(t),{key,press,click,draw,buttons,status,ui}=page;
  click('start');
  await page.settle();
  function meet(){
    const c=chestOf(ui.g);
    Object.assign(ui.g.p,{x:c.x-40,y:c.y,floor:c.floor});
    c.near=false;
    key('KeyD');
    for(let i=0;i<60&&!ui.g.wager;i++)draw();
    key('KeyD','keyup');
    assert.ok(ui.g.wager);
  }
  meet();
  assert.match(status.textContent,/Take \d+ gold, or hit it and fight for \d+\. It bites for up to \d+\. \w+ fight/);
  press('Space','Space');
  assert.ok(ui.g.wager,'a mash right on contact is ignored');
  draw(20);
  assert.deepEqual([...buttons.keys()].sort(),['chest0','chest1','chest2','details','pause']);
  click('pause');
  assert.equal(status.textContent,'Paused');
  press('Enter');
  assert.match(status.textContent,/hit it/);
  draw(20);
  press('Escape');draw();
  assert.equal(ui.g.wager,false);
  assert.equal(status.textContent,'Raiding');
  assert.equal(ui.mode,'play');

  // Hit it, lose, and carry on through the same level.
  meet();draw(20);
  press('ArrowRight','Space');draw();
  assert.ok(ui.g.battle.chest);
  assert.match(status.textContent,/Chest turn 1/);
  const {gold}=ui.g,{hp}=ui.g.battle;
  ui.g.hp=1;
  press('Space');draw(55);
  assert.equal(ui.g.battle,null);
  assert.match(status.textContent,/ran off with its \d+ gold/);
  assert.match(ui.pops[0].text,/IT KEPT ITS \d+ GOLD/);
  assert.equal(ui.g.gold,gold);
  assert.equal(ui.g.hp,hp);
  assert.equal(chestOf(ui.g).state,'fled');

  // A fresh chest pays out from its button.
  Object.assign(chestOf(ui.g),{state:'shut'});
  meet();draw(20);
  click('chest0');draw();
  assert.equal(ui.g.gold,gold+chestOf(ui.g).gold);
  assert.match(status.textContent,/^\+\d+ gold$/);
  press('Escape');
  await page.settle();
  assert.deepEqual(page.inputs().filter(k=>CHEST.includes(k)),[CHEST[2],CHEST[1],CHEST[0]]);
});
