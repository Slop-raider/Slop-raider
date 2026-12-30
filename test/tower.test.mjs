import test from 'node:test';
import assert from 'node:assert/strict';
import { TowerRoom, HOLD_SECONDS } from '../public/tower.mjs';

function makeGuest(id, name) {
  const got = [];
  const sock = {
    id,
    name,
    got,
    send: (m) => got.push(m),
    all: (m) => got.push(m),
  };
  return sock;
}

function advance(room, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) room.step(1 / 60);
}

test('solo visitor sees leaning starter tower, gets immediate turn, drops and places item safely', () => {
  let placedInfo = null;
  const room = new TowerRoom({
    id: 'tower-1',
    random: () => 0.42,
    onPlaced: (info) => { placedInfo = info; },
  });

  // Starter tower is already standing!
  assert.equal(room.bodies.length, 4);
  assert.ok(room.heightMetres > 3.5);

  const ann = makeGuest('ann', 'ANN');
  room.join(ann);

  // Solo human is paired with clearly marked BOT builders and gets first turn!
  assert.equal(room.queue.length, 3);
  assert.equal(room.queue[0].name, 'ANN');
  assert.ok(room.queue.slice(1).every((b) => b.isBot && b.name.includes('BOT')));
  assert.equal(room.phase, 'aim');

  // Aim dead center above tower top, tap rotate, then drop!
  room.hear(ann, { t: 'aim', x: room.topX });
  advance(room, 0.8);
  room.hear(ann, { t: 'drop', x: room.topX });
  assert.equal(room.phase, 'drop');

  // Simulate fall + 3-second hold!
  advance(room, 5.2);
  assert.ok(placedInfo, 'expected item placement to succeed after 3s hold');
  assert.equal(placedInfo.builder.name, 'ANN');
  assert.equal(room.bodies.length, 5);
  assert.equal(room.bodies[4].ownerName, 'ANN');
});

test('waiting player can toss 1 gift (glue/plank/gust) per turn', () => {
  const room = new TowerRoom({ id: 'tower-1', random: () => 0.3 });
  const ann = makeGuest('ann', 'ANN');
  const bob = makeGuest('bob', 'BOB');
  room.join(ann);
  room.join(bob);

  assert.equal(room.turn.builder.name, 'ANN');
  // Bob tosses glue while waiting
  room.hear(bob, { t: 'gift', kind: 'glue' });
  assert.equal(room.turn.glued, true);
  assert.ok(ann.got.some((m) => m.t === 'gift' && m.kind === 'glue' && m.fromName === 'BOB'));

  // Second gift in the same turn is ignored!
  room.hear(bob, { t: 'gift', kind: 'plank' });
  assert.equal(room.turn.planked, false);
});

test('anti-spoiler miss: dropping way off to the side bounces harmlessly without toppling the tower', () => {
  let collapsed = false;
  const room = new TowerRoom({
    id: 'tower-1',
    random: () => 0.25,
    onCollapse: () => { collapsed = true; },
  });
  const ann = makeGuest('ann', 'ANN');
  room.join(ann);
  const beforeCount = room.bodies.length;

  // Swing way out to the far edge so it misses completely
  room.hear(ann, { t: 'aim', x: room.topX + 4.8 });
  advance(room, 1.0);
  room.hear(ann, { t: 'drop', x: room.topX + 4.8 });
  advance(room, 2.5);

  assert.equal(collapsed, false, 'a clean miss must never topple the tower');
  assert.equal(room.bodies.length, beforeCount);
  assert.ok(ann.got.some((m) => m.t === 'outcome' && m.kind === 'miss'));
});

test('toppling a tower enters slow-mo collapse, mints a brass plaque, and gives breaker the First Stone', () => {
  let plaque = null;
  const room = new TowerRoom({
    id: 'tower-1',
    random: () => 0.5,
    onCollapse: (info) => { plaque = info.plaque; },
  });
  const ann = makeGuest('ann', 'ANN');
  room.join(ann);

  // Force a dramatic overload collapse on Ann's turn with a canoe
  room.turn.itemType = 'canoe';
  room.hear(ann, { t: 'drop', x: room.topX + 0.1 });
  advance(room, 0.6);
  // Trigger collapse directly via structural imbalance (or falling upper block)
  room.triggerCollapse('structural', 1, 1);

  assert.equal(room.phase, 'collapse');
  assert.ok(plaque);
  assert.equal(plaque.count, 4);
  assert.equal(plaque.breakerName, 'ANN');
  assert.equal(plaque.breakerItem, 'canoe');
  assert.ok(plaque.height > 3);

  // Finish slow-motion collapse (4.6s) -> plaque reveal (3.2s) -> fresh tower with Ann holding the First Stone!
  advance(room, 5.0);
  assert.equal(room.phase, 'plaque');
  advance(room, 3.6);
  assert.equal(room.phase, 'aim');
  assert.equal(room.bodies.length, 0);
  assert.equal(room.turn.builder.name, 'ANN');
  assert.equal(room.turn.itemType, 'stone');
  assert.equal(room.turn.isFirstStone, true);
});
