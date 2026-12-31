// The street, the leash and the dog, without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { recorder } from '../tools/recorder.mjs';
import { HABITS, INDOORS, ITEMS, KEYS, WORN, freshScores } from '../public/habits.mjs';
import { NODES, SLACK, World } from '../public/sim.mjs';
import { Bits, drawIcon, drawWorld, viewFor } from '../public/scene.mjs';
import { DRAWN } from '../public/things.mjs';
import { drawDog } from '../public/dog.mjs';
import { GOAL, RAIL, build } from '../public/street.mjs';

// A walk already under way, on an empty street unless you furnish it.
function begin(options = {}, empty = true) {
  const w = new World({ seed: 5, ...options });
  if (empty) { w.things = []; w.lures = []; w.flocks = []; w.zones = []; w.people = w.people.filter((p) => ['bride', 'groom', 'ladder', 'butcher'].includes(p.role)); }
  w.go();
  while (w.phase === 'arrive') w.step();
  w.start();
  return w;
}
const run = (w, secs, each) => { for (let i = 0; i < secs * 120 && w.phase === 'walk'; i++) { each?.(w); w.step(); } };
const level4 = (k) => ({ ...freshScores(), [k]: 20 });
const post = (x, y) => ({ id: 500, kind: 'post', x, y, vx: 0, vy: 0, r: 0.15, m: 0, turn: 0 });

test('every street has the same cast in a different order, all of it on the street', () => {
  const orders = new Set();
  for (let seed = 1; seed < 40; seed++) {
    const s = build(seed);
    for (const o of [...s.things, ...s.people]) assert.ok(o.y > 0 && o.y < RAIL && o.x > -5 && o.x < GOAL + 3, `${o.kind || o.role} at ${o.x},${o.y}`);
    for (const k of KEYS) if (!['heel', 'sit', 'loose'].includes(k)) assert.ok(s.lures.some((l) => l.habit === k), `${k} on street ${seed}`);
    orders.add(s.fronts.map((f) => f.kind).join());
  }
  assert.ok(orders.size > 10);
});

test('the leash goes round a lamppost and stays there', () => {
  const w = begin();
  Object.assign(w.dog, { x: 5.6, y: 4.2 }); Object.assign(w.me, { x: 3.6, y: 4.2 });
  w.things = [post(4.6, 5)];
  w.rope.forEach((p, i) => { const k = i / (NODES - 1); p.x = p.px = 5.6 - 2 * k; p.y = p.py = 4.2 + Math.sin(k * Math.PI) * 1.3; }); // under the post
  let wound = 0;
  run(w, 2, () => { w.input = { x: -1, y: -0.6 }; w.dog.quiet = 1e9; wound = Math.max(wound, w.wound); for (const p of w.rope) assert.ok(Math.hypot(p.x - 4.6, p.y - 5) > 0.1, 'through the post'); });
  assert.ok(wound > 1);
});

test('pull too hard and he sits; give him slack and he gets up; keep pulling and he is off', () => {
  const w = begin();
  run(w, 8, () => { w.input = { x: w.dog.state === 'sit' ? 0 : -1, y: 0 }; });
  assert.ok(w.tally.sat >= 1);
  w.input = { x: 0, y: 0 };
  run(w, 5);
  assert.notEqual(w.dog.state, 'sit');
  const v = begin();
  run(v, 14, () => { v.input = { x: v.loose ? 0 : -1, y: 0 }; });
  assert.ok(v.tally.loose >= 1, 'the leash slips');
  run(v, 25, () => { const e = v.rope.at(-1), dx = e.x - v.me.x, dy = e.y - v.me.y, L = Math.hypot(dx, dy) || 1; v.input = { x: dx / L, y: dy / L }; });
  assert.ok(!v.loose, 'and can be caught again');
  const u = begin();
  assert.equal(u.letGo(), true); assert.equal(u.loose, true); assert.equal(u.doing(), 'loose'); assert.equal(u.letGo(), false);
});

test('a tug talks him out of things', () => {
  const chase = (input) => { const w = begin({ scores: { ...freshScores(), pigeon: 3 } }, false); w.people = w.people.filter((p) => ['bride', 'groom', 'ladder', 'butcher'].includes(p.role)); w.things = []; let gave = false; run(w, 6, () => { w.input = w.dog.state === 'want' ? input : { x: 0, y: 0 }; if (w.events.splice(0).some((e) => e.type === 'fine')) gave = true; }); return gave; };
  assert.equal(chase({ x: -0.8, y: 0 }), true);
  assert.equal(chase({ x: 0, y: 0 }), false);
});

test('the tablecloth, the waiter, the furniture and the happy couple', () => {
  const cross = (thing, y0 = 4, y1 = 6.4) => { // dog and walker either side of it, both pulling on
    const w = begin();
    if (thing.role) w.people.push(thing); else w.things = [thing];
    Object.assign(w.dog, { x: 5.4, y: y0, quiet: 1e9 }); Object.assign(w.me, { x: 5.4, y: y1 });
    w.rope.forEach((p, i) => { p.x = p.px = 5.4; p.y = p.py = y0 + ((y1 - y0) * i) / (NODES - 1); });
    run(w, 4, () => { w.input = { x: 1, y: 0.7 }; w.dog.want && (w.dog.y = Math.min(w.dog.y, 4)); });
    return w;
  };
  const body = { id: 700, x: 6.6, y: 5.2, vx: 0, vy: 0, turn: 0 };
  let w = cross({ ...body, kind: 'table', r: 0.42, m: 16, cloth: true, food: true });
  assert.equal(w.dog.worn.back, 'cloth'); assert.ok(w.tally.cloth || w.tally.trick);
  w = cross({ ...body, kind: 'chair', r: 0.22, m: 5 });
  assert.equal(w.caught[0]?.kind, 'chair'); assert.equal(w.tally.dragged, 1);
  w = cross({ ...body, role: 'waiter', r: 0.23, m: 30, face: 1, walk: 0, state: 'ok', t: 0, homeX: 6.6, homeY: 5.2, look: 3 });
  assert.equal(w.tally.waiter, 1);
  const t = begin(), bride = t.people.find((p) => p.spouse);
  t.touched = [bride]; t.crowd(0.008); assert.ok(!t.tally.tied);
  t.touched = [bride.spouse]; t.crowd(0.008); assert.equal(t.tally.tied, 1);
});

test('each habit does more damage as he learns to love it', () => {
  const at = (habit, scores) => { // walk him straight up to one thing and let him have it
    const w = begin({ scores }, false), l = w.lures.find((q) => q.habit === habit);
    w.lures = [l]; w.things = w.things.filter((o) => o === l.at || o === l.at.stall || o === l.at.table);
    Object.assign(w.dog, { x: l.at.x - 1, y: Math.max(1, l.at.y), quiet: 0, vx: 0, vy: 0 }); Object.assign(w.me, { x: l.at.x - 2, y: Math.max(1, l.at.y) + 0.6 });
    w.rope.forEach((p, i) => { p.x = p.px = w.dog.x - i / NODES; p.y = p.py = w.dog.y; });
    run(w, 8, () => { if (w.dog.state === 'trot' && w.t > 6) w.phase = 'stop'; });
    return w;
  };
  assert.equal(at('sausage', { ...freshScores(), sausage: 3 }).tally.sausages, 1);
  assert.ok(at('sausage', level4('sausage')).tally.sausages >= 8);
  assert.equal(at('door', { ...freshScores(), door: 2 }).tally.scratched, 1);
  const inside = at('door', level4('door'));
  assert.equal(inside.tally.visit, 1); assert.ok(INDOORS.includes(inside.dog.mouth)); assert.equal(inside.dog.hidden, false);
  assert.ok(at('wedding', level4('wedding')).tally.cake >= 1);
  assert.ok(at('lady', level4('lady')).tally.friends >= 1);
  assert.ok(at('puddle', level4('puddle')).dog.wet > 0.4);
  assert.ok(at('ladder', level4('ladder')).tally.ladder >= 1);
  assert.ok(at('flower', level4('flower')).tally.dug >= 1);
  assert.ok(at('sing', level4('sing')).tally.sang >= 1);
  const hats = at('hat', level4('hat')).tally; assert.ok(hats.tookHat || hats.ateHat);
  assert.ok(at('umbrella', level4('umbrella')).tally.hid >= 1);
});

test('praise lands on what he is doing, counts three times, and works at once', () => {
  const w = begin({}, false);
  run(w, 3, () => {});
  const before = w.scores[w.doing()], h = w.doing();
  assert.deepEqual(w.praise(), { habit: h, counted: true });
  assert.equal(w.scores[h], before + 1);
  assert.equal(w.praise(), null, 'not twice in one breath');
  const v = begin(); let counted = 0;
  run(v, 12, () => { if (v.praise()?.counted) counted++; });
  assert.equal(counted, 3); assert.equal(v.counts.heel, 3);
});

test('he runs to people he knows', () => {
  const secs = (familiar) => { const w = new World({ familiar }); w.go(); while (w.phase === 'arrive') w.step(); return w.t; };
  assert.ok(secs(0) > secs(2) && secs(2) > secs(6));
  const w = new World({ familiar: 4 }); w.go(); while (w.phase === 'arrive') w.step();
  assert.equal(w.me.state, 'down', 'and knocks them over');
});

test('time runs out, somebody fetches him, and he leaves with what he was given', () => {
  const w = begin({ worn: { head: 'hat' } });
  w.left = 0.01;
  for (let i = 0; i < 120 * 12 && w.phase !== 'over'; i++) w.step();
  assert.equal(w.phase, 'over'); assert.equal(w.result.delivered, false); assert.equal(w.holder, w.next);
  const x = w.dog.x;
  w.leave('gnome');
  for (let i = 0; i < 360; i++) w.step();
  assert.ok(w.dog.x > x + 3); assert.equal(w.dog.mouth, 'gnome'); assert.equal(w.dog.worn.head, 'hat');
  const slack = w.rope.reduce((n, p, i) => (i ? n + Math.hypot(p.x - w.rope[i - 1].x, p.y - w.rope[i - 1].y) : 0), 0);
  assert.ok(slack < SLACK + 2);
});

test('everything can be drawn, from every side, without upsetting the canvas', () => {
  assert.deepEqual(new Set(DRAWN), new Set(Object.keys(ITEMS)));
  const g = recorder({ keep: false });
  for (const k of Object.keys(HABITS)) drawIcon(g, k);
  const poses = [null, 'sit', 'stare', 'sleep', 'sniff', 'greet', 'leg', 'jump', 'howl', 'dig', 'bow', 'cower', 'scratch', 'stomp', 'tug', 'bark', 'roll'];
  const outfits = [{}, ...Object.entries(WORN).flatMap(([slot, all]) => Object.keys(all).map((k) => ({ [slot]: k })))];
  poses.forEach((pose, i) => { for (let h = 0; h < 7; h++) drawDog(g, { vx: h % 3, vy: 0, h, stride: h, pose, state: 'do', st: 0.2, act: { dur: 1 }, shake: h % 2, happy: 0, wet: h / 7, mud: h / 7, wag: 1, strain: 0.6, worn: outfits[(i + h) % outfits.length], mouth: DRAWN[(i * 7 + h) % DRAWN.length] }, h); });
  for (const seed of [3, 8]) { const w = new World({ seed, tow: 'bin', mouth: 'duck' }), bits = new Bits(); for (let x = -8; x < GOAL + 9; x += 6) drawWorld(g, w, viewFor(x % 2 ? 390 : 1100, 720, x), bits); }
  assert.equal(g.depth(), 0);
});
