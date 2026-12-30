import test from 'node:test';
import assert from 'node:assert/strict';
import { recorder } from '../tools/recorder.mjs';
import { K } from '../public/props.mjs';
import { PH, PW, THEMES, makeScene, namesNear, thingAt } from '../public/scenes.mjs';
import { Easel, drawRegion } from '../public/easel.mjs';
import { MAX_NUMBERS, MAX_OPS, POSES, POSE_KEYS, STAMPS, blinkEvery, cleanPaint, distanceTo, drawBody, drawEyes, lasted, mood } from '../public/body.mjs';
import { highlights, whereabouts } from '../public/replay.mjs';

const DAY = 864e5;

test('every painting is busy, repeatable, fully painted and drawable', () => {
  for (const { key } of THEMES) {
    const a = makeScene(key, 7), b = makeScene(key, 7);
    assert.deepEqual(a.things, b.things, key + ' must come out the same everywhere');
    assert.notDeepEqual(a.things, makeScene(key, 8).things);
    assert.ok(a.things.length > 500, key + ' is busy');
    assert.ok(a.names.size > 25, key + ' has plenty to be');
    assert.ok(a.things.some((o) => K[o.k].f), key + ' has somebody to be disappointed');
    for (const o of a.things) assert.ok(o.box.every(Number.isFinite) && o.box[2] > o.box[0] && o.box[3] > o.box[1], o.k);
    for (let x = 5; x < PW; x += 173) for (let y = 5; y < PH; y += 151) assert.ok(thingAt(a, x, y) && namesNear(a, x, y).length, 'nothing painted at ' + x + ',' + y);
    const ctx = recorder({ keep: false });
    drawRegion(ctx, a, 0, 0, PW, PH); // throws on any NaN or unbalanced restore
    assert.equal(ctx.depth(), 0);
  }
});

test('the easel paints within its budget, keeps its tiles and stays under its limit', () => {
  const canvas = () => { const ctx = recorder({ keep: false }); return { getContext: () => ctx }; };
  const easel = new Easel(makeScene('market', 1), { canvas, most: 14 }), ctx = recorder({ keep: false });
  assert.equal(easel.ready, false);
  for (let i = 0; i < 60 && easel.draw(ctx, { x: 900, y: 900, z: 1 }, 800, 600, 1, 1); i++);
  assert.ok(easel.ready);
  assert.equal(easel.draw(ctx, { x: 900, y: 900, z: 1 }, 800, 600, 1), 0);
  for (let x = 400; x < 5000; x += 300) for (let i = 0; i < 12; i++) easel.draw(ctx, { x, y: 1500, z: 1 }, 800, 600, 1);
  assert.ok(easel.tiles.size <= 14, 'kept ' + easel.tiles.size);
});

test('fingers land on the body, in every pose and flipped', () => {
  for (const pose of POSE_KEYS) {
    const [ex, ey] = POSES[pose].eyes, [x0, y0, x1, y1] = POSES[pose].box;
    assert.equal(distanceTo({ pose, x: 1000, y: 900 }, 1000 + ex, 900 + ey), 0, pose);
    assert.equal(distanceTo({ pose, flip: true, x: 1000, y: 900 }, 1000 - ex, 900 + ey), 0, pose);
    assert.ok(distanceTo({ pose, x: 0, y: 0 }, x1 + 50, y1 + 50) > 40);
    assert.ok(x1 < 100 && y1 < 100 && x0 > -100 && y0 > -100, pose + ' fits its sprite');
    const ctx = recorder({ keep: false }), paint = [{ k: 'fill', c: '#aabbcc' }, { k: 'line', c: '#112233', s: 2, p: [0, 0] }, ...STAMPS.map((k) => ({ k, c: '#445566', s: 1, p: [3, 4], a: 1 }))];
    drawBody(ctx, { pose, flip: true, paint }, { edge: 0.5, blank: 0.5 });
    for (const o of [{}, { open: 1 }, { joy: true }]) drawEyes(ctx, { pose }, o);
    assert.equal(ctx.depth(), 0);
  }
});

test('strangers’ paint is checked, rounded and kept small', () => {
  assert.deepEqual(cleanPaint('paint'), []);
  assert.deepEqual(cleanPaint([null, 5, { k: 'fill', c: 'red' }, { k: 'fill', c: '#AABBCC' }, { k: 'evil', c: '#aabbcc', p: [0, 0] }, { k: 'line', c: '#aabbcc', p: [1] }, { k: 'line', c: '#aabbcc', p: 'no' }]), []);
  assert.deepEqual(cleanPaint([{ k: 'line', c: '#aabbcc', s: 9, p: [1.4, NaN, 1e9, '7', 3], junk: 'x' }]), [{ k: 'line', c: '#aabbcc', s: 1, p: [1, 0, 140, 7] }]);
  assert.deepEqual(cleanPaint([{ k: 'wool', c: '#aabbcc', s: 0, p: [1, 2, 3, 4], a: 99 }]), [{ k: 'wool', c: '#aabbcc', s: 0, p: [1, 2], a: 7 }]);
  const flood = cleanPaint(Array.from({ length: 999 }, () => ({ k: 'line', c: '#aabbcc', s: 1, p: Array(5000).fill(1) })));
  assert.ok(flood.length <= MAX_OPS && flood.reduce((n, o) => n + o.p.length, 0) <= MAX_NUMBERS);
});

test('hiders blink now and then, more as time goes by, and finally giggle', () => {
  const h = { seed: 4321, born: 1_800_000_000_000, bot: false };
  const watch = (from, secs, who = h) => { let blinks = 0, giggles = 0, was = 0, giggling = 0; for (let t = 0; t < secs * 1000; t += 40) { const m = mood(who, from + t); if (m.open > 0.5 && !was) blinks++; if (m.giggle && !giggling) giggles++; was = m.open > 0.5; giggling = m.giggle; } return { blinks, giggles }; };
  const fresh = watch(h.born, 600), old = watch(h.born + 6 * DAY, 600);
  assert.ok(fresh.blinks >= 12 && fresh.blinks <= 40, 'fresh ' + fresh.blinks);
  assert.equal(fresh.giggles, 0);
  assert.ok(old.blinks > fresh.blinks * 1.5, 'old ' + old.blinks);
  assert.ok(old.giggles > 5);
  for (let d = 0; d < 9; d++) assert.ok(blinkEvery(d * DAY) >= blinkEvery((d + 1) * DAY));
  assert.ok(watch(h.born, 300, { ...h, bot: true }).blinks > fresh.blinks / 2);
  assert.deepEqual(mood(h, h.born + 5000), mood({ ...h }, h.born + 5000), 'everybody sees the same blink');
});

test('words for time and distance', () => {
  assert.deepEqual([500, 45e3, 20 * 60e3, 5 * 3600e3, 3 * DAY].map(lasted), ['1 second', '45 seconds', '20 minutes', '5 hours', '3 days']);
  assert.equal(whereabouts({ dx: -60, dy: 5, d: 40 }), 'one centimetre to your left');
  assert.equal(whereabouts({ dx: 5, dy: -200, d: 150 }), '4 centimetres above you');
  const news = [...Array.from({ length: 30 }, (_, i) => ({ k: 'pass', at: i })), { k: 'near', at: 31, d: 9 }, { k: 'found', at: 40 }], best = highlights(news);
  assert.ok(best.length <= 9);
  assert.equal(best.at(-1).k, 'found');
  assert.ok(best.some((e) => e.k === 'near'));
});
