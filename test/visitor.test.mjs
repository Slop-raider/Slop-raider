// The other cat: its routine, its manners, and who gets the blame.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, packTape, readTape, replay } from '../public/night.mjs';
import { HOUSE, packRoutine, readRoutine, routineOf, splitGuest, withGuest } from '../public/visitor.mjs';
import { freshMemory, layoutOf } from '../public/room.mjs';
import { playNight } from '../tools/bot.mjs';

const plain = layoutOf(freshMemory());
const hop = (at, spot, x) => ({ at, kind: 'hop', spot, x }), pat = (at, key) => ({ at, kind: 'pat', key }), pull = (at, key, dx, long = 60) => ({ at, kind: 'pull', key, long, dx, dy: 0 });
const host = (steps, late) => withGuest(plain, { vid: 'm', routine: packRoutine(steps) }, late);
function live(layout, acts = [], secs = 60, each = () => {}) {
  const n = new Night(layout), heard = [];
  n.started = true;
  let i = 0;
  while (n.tick < secs * 60 && !n.over) {
    while (i < acts.length && acts[i][0] <= n.tick) { const [, k, x, y] = acts[i++]; n.act(k, x, y); }
    n.step(); heard.push(...n.events.splice(0).map((e) => ({ ...e, at: n.tick, clock: n.guest?.clock }))); each(n);
  }
  n.heard = (t) => heard.filter((e) => e.t === t);
  return n;
}
const VASE = [hop(60, 'dresser', 1380), pull(230, 'dresser', -110)], BASKET = [[1, 'T', 225, 770]];

test('a routine survives packing, and nonsense is refused', () => {
  const steps = [...VASE, hop(400, 'rug', 780), pat(500, 'marble')];
  assert.deepEqual(readRoutine(packRoutine(steps)), steps);
  for (const bad of ['*', 'zz', 'A999', 'BBBBBBBB_']) assert.throws(() => readRoutine(bad), undefined, bad);
  assert.throws(() => packRoutine([pat(1, 'yarn')]), undefined, 'the red yarn is yours');
  assert.deepEqual(splitGuest(plain), [plain, null]);
  assert.equal(splitGuest(host(VASE, true))[1].late, true);
});

test('a night becomes a routine: the same hops and the same crimes, in somebody else’s room', () => {
  const { night } = playNight(plain, { react: 15, seed: 4 }), routine = routineOf(night);
  assert.ok(routine.length < 500, 'short: ' + routine.length);
  const n = live(withGuest(plain, { vid: 'a', routine }), BASKET, 40);
  const did = night.steps.filter((s) => s.kind === 'hop').map((s) => s.spot), landed = n.heard('aim').map((e) => e.spot);
  assert.equal(landed[0], 'shelf');
  assert.ok(did.slice(0, 3).every((s) => landed.includes(s)), did + ' / ' + landed);
  assert.ok(n.heard('smash').some((e) => night.mess.some((m) => m.item === e.item)), 'it breaks what its player broke');
  assert.equal(routineOf(live(plain, [], 20)), null, 'a cat that never got up has nothing to show');
});

test('a night with company replays to exactly the same night', () => {
  for (const [i, h] of HOUSE.entries()) {
    const layout = withGuest(plain, h, i === 1), { night: n, tape } = playNight(layout, { react: 30, seed: 7 + i, careful: 0.4 });
    const again = replay(layout, readTape(packTape(tape)));
    assert.deepEqual(again.result(), n.result());
    assert.deepEqual([again.guest.x, again.guest.y, again.guest.trail], [n.guest.x, n.guest.y, n.guest.trail]);
  }
});

test('it looks and wiggles before it hops, then pulls with real weight', () => {
  const n = live(host(VASE), BASKET, 9), aim = n.heard('aim')[0], jump = n.heard('jump').find((e) => e.guest);
  assert.ok(jump.at - aim.at >= 55 && jump.at - aim.at <= 62, 'about a second: ' + (jump.at - aim.at));
  assert.equal(n.heard('smash')[0].item, 'vase');
  assert.equal(n.heard('twitch')[0].who, 'guest');
  assert.deepEqual(n.smashed, [], 'the room only remembers what its own cat broke');
});

test('a waking by the visitor counts for a resting cat, but it is no alibi', () => {
  const n = live(host(VASE), BASKET, 14);
  assert.notEqual(n.looks[0].who, 'cat');
  assert.deepEqual([n.sleep < 3, n.strikes, n.mine, n.alibis], [true, 0, 0, 0]);
});

test('time your own crime and the other cat is the one they point at', () => {
  const acts = [[1, 'T', 920, 260], [400, 'D', 1003, 290]];
  for (let i = 1; i <= 40; i++) acts.push([400 + i, 'M', 1003 + Math.round(i * 1.5), 290]);
  acts.push([442, 'U'], [444, 'T', 225, 770]);
  const n = live(host([hop(60, 'nightstand', 1140)]), acts, 14);
  assert.deepEqual([n.looks[0].who, n.looks[0].by, n.strikes, n.guest.strikes], ['guest', 'me', 0, 1]);
  assert.equal(n.heard('verdict')[0].framed, true);
  assert.equal(n.mine, 1);
  assert.deepEqual(n.crimes[0].by, 'me');
});

test('a paw in the air counts against any cat', () => {
  const n = live(host([hop(60, 'dresser', 1380), pull(230, 'dresser', -20, 300)]), BASKET, 12, (n) => { if (n.guest.paw.on && n.guest.paw.held === 20) n.noise(60, 200, 800, null, 'sneezed', ''); });
  assert.equal(n.looks[0].who, 'guest');
});

test('nobody sleeps their way to breakfast: the last Z needs your own work', () => {
  const crash = (who) => (n) => { if (n.human.state === 'asleep' && n.tick % 300 === 0) n.noise(60, 1500, 800, null, 'did it', who); };
  const idle = live(host([hop(60, 'high', 1380)]), BASKET, 60, crash('guest'));
  assert.deepEqual([idle.over, idle.sleep, idle.mine], [null, 1, 0]);
  assert.ok(idle.heard('verdict').some((e) => e.held));
  const busy = live(host([hop(60, 'high', 1380)]), BASKET, 60, (n) => crash(n.looks.length === 1 ? 'me' : 'guest')(n));
  assert.equal(busy.over, 'breakfast');
});

test('land on its spot and it is offended, then shuffles over', () => {
  const n = live(host([hop(60, 'rug', 780)]), [[1, 'T', 225, 770], [400, 'T', 780, 870]], 10);
  assert.equal(n.heard('huff').length, 1);
  assert.deepEqual([n.cat.spot, n.cat.x], ['rug', 780]);
  assert.ok(Math.abs(n.guest.x - n.cat.x) >= 84 && n.guest.spot === 'rug', 'beside you: ' + n.guest.x);
  const taken = live(host([hop(60, 'basket', 225)]), BASKET, 6);
  assert.equal(taken.guest.spot, 'floor', 'one cat to a basket');
});

test('if the thing is gone it pats the empty air', () => {
  const n = live(host([hop(60, 'dresser', 1380), pull(230, 'dresser', -110), pat(700, 'dresser')]), BASKET, 22);
  assert.equal(n.heard('air').length, 1);
});

test('on a first night it comes in through the curtain after the first waking', () => {
  const n = live(host(VASE, true), BASKET, 20, (n) => { if (n.tick === 300) { assert.equal(n.guest.here, false); n.noise(60, 900, 800, null, 'sneezed', 'me'); } });
  assert.equal(n.heard('arrive').length, 1);
  assert.ok(n.heard('arrive')[0].at > n.looks[0].off);
  assert.equal(n.heard('aim')[0].spot, 'dresser');
});

test('three strikes and it is carried out, sings, and is nobody’s scapegoat any more', () => {
  const n = live(host([hop(60, 'nightstand', 1140)]), BASKET, 80, (n) => {
    if (n.guest.here && n.guest.strikes < 2) n.guest.strikes = 2;
    if (n.look && n.guest.here) n.look.guestRed = true;
    if (n.human.state === 'asleep' && (n.tick === 400 || n.tick === 1500)) n.noise(60, 1100, 800, null, 'sneezed', 'guest');
  });
  assert.equal(n.heard('carried').length, 1);
  assert.equal(n.guest.state, 'hall');
  assert.ok(n.heard('sing').length >= 3);
  assert.equal(n.looks.length, 2);
  assert.notEqual(n.looks[1].who, 'guest');
});

test('every house routine gets up to something', () => {
  for (const h of HOUSE) { const n = live(withGuest(plain, h), BASKET, 60); assert.ok(n.looks.some((l) => l.by === 'guest'), h.vid); assert.equal(n.over, null); }
});
