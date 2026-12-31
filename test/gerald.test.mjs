// What he remembers, and what earns what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Gerald } from '../gerald.mjs';
import { keeper, load, storePath } from '../storage.mjs';
import { ATTENTION, KEYS, character, cleanTally, cleanWorn, freshScores, level, praise, tell } from '../public/habits.mjs';

function place(saved) {
  const p = { t: Date.UTC(2026, 11, 29, 12), paid: [] }; // a Tuesday
  p.dog = new Gerald({ saved, now: () => p.t, report: (kind, m) => p.paid.push([kind, m.id]) });
  p.come = (id, name = id.toUpperCase()) => { const c = { got: [], send: (m) => c.got.push(structuredClone(m)), last: (k) => c.got.findLast((m) => m.t === k) }; p.dog.join(c); if (id) p.dog.identify(c, id, name); return c; };
  p.walk = (c, { secs = 70, praise: said = [], keep = false, ...more } = {}) => {
    p.dog.hear(c, { t: 'start', from: c.last('dog').from?.id || '', look: 7 });
    const id = c.last('walk').id;
    if (keep) p.dog.hear(c, { t: 'keep', id });
    for (const h of said) p.dog.hear(c, { t: 'praise', id, h });
    p.t += secs * 1000;
    p.dog.hear(c, { t: 'arrived', id, delivered: true, left: 20, tally: {}, worn: {}, item: 'stick', ...more });
    p.t += 1000;
    return id;
  };
  p.count = (kind, id) => p.paid.filter(([k, i]) => k === kind && i === id).length;
  return p;
}

test('a walk is written down and the next person gets all of it', () => {
  const p = place(), a = p.come('ann');
  assert.equal(a.last('dog').from, null);
  const id = p.walk(a, { tally: { ateHat: 1, friends: 2 }, worn: { head: 'lampshade', back: 'nonsense' }, tow: 'chair', wet: true });
  p.dog.hear(a, { t: 'send', id, item: 'trumpet' });
  assert.equal(p.count('delivered', 'ann'), 1);
  const f = p.come('bob').last('dog').from;
  assert.deepEqual([f.name, f.item, f.worn, f.tow, f.own], ['ANN', 'trumpet', { head: 'lampshade' }, 'chair', false]);
  assert.equal(f.line, 'Ate a hat. Made two friends. Arrived wet.');
  p.dog.hear(a, { t: 'home' });
  assert.equal(a.last('dog').from.own, true, 'alone, you get him back from yourself');
  assert.equal(a.last('dog').you.walks, 1);
});

test('keeping a present pays its sender once, and never yourself', () => {
  const p = place(), a = p.come('ann'), b = p.come('bob'), c = p.come('cat');
  p.walk(a, { item: 'gnome' });
  for (const x of [b, c]) p.dog.greet(x);
  p.walk(b, { keep: true }); p.walk(c, { keep: true });
  assert.equal(p.count('kept', 'ann'), 1);
  assert.deepEqual(a.last('kept'), { t: 'kept', name: 'BOB', item: 'gnome' });
  p.dog.greet(b); assert.equal(b.last('dog').you.shelf[0].item, 'gnome');
  const q = place(), z = q.come('zed');
  q.walk(z, { item: 'duck' }); q.dog.greet(z); q.walk(z, { keep: true });
  assert.equal(q.count('kept', 'zed'), 0);
  const y = place(), s = y.come('sue'); y.walk(s, { item: 'clock' }); y.dog.leave(s);
  y.walk(y.come('tom'), { keep: true });
  assert.deepEqual(y.come('sue').last('dog').news, [{ name: 'TOM', item: 'clock' }], 'heard about later');
  const g = place(), u = g.come('una'); g.walk(u, { item: 'bone' }); g.walk(g.come(''), { keep: true });
  assert.equal(g.count('kept', 'una'), 0, 'guests cannot earn anybody votes');
});

test('people playing at once each get a walk and a different present', () => {
  const p = place(), [a, b, c, d] = ['a', 'b', 'c', 'd'].map((n) => p.come(n));
  p.walk(a, { item: 'duck' }); p.walk(b, { item: 'cone' });
  p.dog.greet(c); assert.equal(c.last('dog').from.item, 'cone');
  p.dog.hear(c, { t: 'start', from: c.last('dog').from.id });
  p.dog.greet(d); assert.equal(d.last('dog').from.item, 'duck');
  assert.equal(p.dog.walking, 1);
});

test('praise changes everybody’s dog, three times a habit and twelve a walk', () => {
  const p = place(), a = p.come('ann'), b = p.come('bob');
  p.walk(a, { praise: [...Array(9).fill('sausage'), 'nonsense', '__proto__'] });
  assert.equal(p.dog.scores.sausage, freshScores().sausage + 3);
  p.dog.tick();
  assert.equal(b.last('mind').scores.sausage, p.dog.scores.sausage);
  assert.deepEqual([b.last('learned').habit, b.last('learned').yours, a.last('learned').yours], ['sausage', false, true]);
  const before = KEYS.reduce((n, k) => n + p.dog.scores[k], 0);
  p.walk(b, { praise: KEYS.flatMap((k) => [k, k]) });
  assert.equal(Math.round(KEYS.reduce((n, k) => n + p.dog.scores[k], 0) - before), 12);
  assert.equal(p.dog.week[2], 15);
  assert.ok(character(p.dog.scores, p.dog.week).some((l) => l.text === 'Loves Tuesdays'));
});

test('the good boy that makes him love something is worth an idea, once a day', () => {
  const p = place(), a = p.come('ann');
  p.dog.scores.door = 9;
  p.walk(a, { praise: ['door'] });
  assert.equal(p.count('taught', 'ann'), 1);
  p.dog.scores.door = 9; p.walk(a, { praise: ['door'] });
  assert.equal(p.count('taught', 'ann'), 1);
});

test('only real, finished, in-time walks earn a vote', () => {
  const p = place(), a = p.come('ann'), b = p.come('bob');
  p.walk(a, { secs: 5 }); p.walk(a, { delivered: false }); assert.equal(p.count('delivered', 'ann'), 0);
  const id = p.walk(a); p.dog.hear(a, { t: 'arrived', id, delivered: true }); assert.equal(p.count('delivered', 'ann'), 1);
  p.dog.hear(b, { t: 'start' }); p.t += 6e4;
  p.dog.hear(a, { t: 'arrived', id: b.last('walk').id, delivered: true }); assert.equal(p.count('delivered', 'ann'), 1, 'not on somebody else’s walk');
  for (const m of [{ t: 'arrived' }, { t: 'praise', id: 5 }, { t: 'way', id: 'x', m: 'y' }, { t: 'start', from: {}, look: 'z' }, { t: 'what' }]) p.dog.hear(a, m);
});

test('a hat stays on for three more walkers, then falls off', () => {
  const p = place(), seen = [];
  for (const n of ['a', 'b', 'c', 'd', 'e']) { const c = p.come(n), worn = c.last('dog').from?.worn; if (worn) seen.push(Boolean(worn.head)); p.walk(c, { worn: n === 'a' ? { head: 'hat' } : worn }); }
  assert.deepEqual(seen, [true, true, true, false]);
});

test('his head only holds so much', () => {
  const s = freshScores();
  for (let i = 0; i < 400; i++) praise(s, i % 5 ? 'sing' : 'heel');
  assert.ok(Math.abs(KEYS.reduce((n, k) => n + s[k], 0) - ATTENTION) < 0.1);
  assert.equal(level(s.sing), 4); assert.equal(level(s.pigeon), 0, 'he has forgotten about pigeons');
  assert.ok(character(s).every((l) => l.text) && character(freshScores()).length === 6);
});

test('reports are true, short and never empty', () => {
  assert.match(tell({ delivered: true, left: 20 }), /^Was extremely good\. Nobody believes it\. Arrived dry\.$/);
  assert.match(tell({ tally: { ateHat: 2, tookHat: 1, posts: 1 }, delivered: false }), /^Ate two hats\. Read a lamppost\. Had to be fetched\.$/);
  assert.deepEqual(cleanTally({ ateHat: 99, tied: -1, evil: 4, sang: '2' }), { ateHat: 30 });
  assert.deepEqual(cleanWorn({ head: 'constructor', neck: 'sausages', tail: 'hat' }), { neck: 'sausages' });
  assert.deepEqual(cleanWorn(null), {});
});

test('he is kept safe on disk, and a broken file is put aside', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gerald-')), file = storePath({ SLOP_GERALD_FILE: join(dir, 'g.json') });
  try {
    const p = place(); p.walk(p.come('ann'), { praise: ['hat'], item: 'wig' });
    const k = keeper(file, () => p.dog.pack(), 5); k.changed(); k.flush();
    const again = load(file, (saved) => new Gerald({ saved }));
    assert.deepEqual(again.pack(), JSON.parse(readFileSync(file, 'utf8')));
    assert.equal(again.diary[0].item, 'wig');
    writeFileSync(file, '{"version":7}');
    const warn = console.warn; console.warn = () => {};
    try { assert.equal(load(file, (saved) => new Gerald({ saved })).total, 0); } finally { console.warn = warn; }
    assert.ok(readdirSync(dir).includes('g.json.broken'));
  } finally { rmSync(dir, { recursive: true }); }
});
