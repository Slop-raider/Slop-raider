// The films, the way a performance is written down, and the instruments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { recorder } from '../tools/recorder.mjs';
import { openPage } from '../tools/fakedom.mjs';
import { DAY, DOWN, FILMS as COUNT, LENGTH, MOVE, PREMIERE, Recorder, UP, bestBit, filmOf, pack, unpack } from '../public/take.mjs';
import { FILMS } from '../public/films.mjs';
import { houseTake } from '../public/house.mjs';
import { CREDITS, drawCredits, drawFilm, project } from '../public/reel.mjs';
import { Motion } from '../public/props.mjs';
import { CAT } from '../public/artist.mjs';
import { cellAt, layout } from '../public/theatre.mjs';

test('a take survives being written down', () => {
  const r = new Recorder();
  r.note(5, 0, DOWN, 0.2, 0.3); r.note(90, 0, UP, 0.2, 0.3);
  r.note(9000, 3, DOWN, 0.5, 0.5); // a long gap, then a held note
  for (let t = 9000; t < 9500; t += 10) r.note(t, 3, MOVE, (t % 100) / 100, 0.5);
  r.note(9600, 3, DOWN, 0.9, 0.9); // a second finger lets the first one go
  r.note(29000, 5, DOWN, -3, 7);
  const events = r.finish(), text = pack(events);
  assert.deepEqual(unpack(text), events);
  assert.deepEqual(events.slice(-2).map((e) => [e.t, e.k]), [[30000, UP], [30000, UP]]);
  assert.ok(events.filter((e) => e.k === MOVE).length < 16, 'moves are thinned out');
  assert.equal(events.filter((e) => e.k === DOWN).length, events.filter((e) => e.k === UP).length);
  assert.ok(events.every((e) => e.x >= 0 && e.x < 64 && e.y >= 0 && e.y < 64));
  const wild = new Recorder();
  for (let t = 0; t < 30000; t += 3) { wild.note(t, t % 6, DOWN, 0.1, 0.1); wild.note(t, t % 6, MOVE, Math.random(), 0.4); }
  assert.ok(unpack(pack(wild.finish())), 'even a frantic take can be kept');
  for (const bad of [null, 7, 'AAAA', '!!!!!', 'CAAAA', 'BAAAA', 'AAAAAAAAAA', '_AAAA', 'A__AA'.repeat(9), 'AAAAA'.repeat(5000)]) assert.equal(unpack(bad), null, String(bad).slice(0, 20));
});

test('one film a day, in turn', () => {
  assert.equal(COUNT, FILMS.length);
  assert.equal(new Date(PREMIERE * DAY).toISOString().slice(0, 10), '2026-12-31');
  assert.deepEqual([0, 1, 6, 7, -1].map((n) => filmOf(PREMIERE + n)), [0, 1, 6, 0, 6]);
  assert.equal(new Set(FILMS.map((f) => f.key)).size, FILMS.length);
});

for (const f of FILMS) test(`${f.name} runs from end to end`, () => {
  assert.equal(f.shots[0][0], 0);
  assert.deepEqual(f.shots.map((s) => s[0]), f.shots.map((s) => s[0]).sort((a, b) => a - b));
  assert.ok(f.cues.length > 15 && f.cues.every(([t], i) => t > 0 && t < 27.6 && (!i || t >= f.cues[i - 1][0])), 'cues in order, before the iris');
  assert.ok(new Set(f.cues.map((c) => c[1])).size >= 6, 'plenty of different things to listen for');
  for (let t = 0; t < LENGTH; t += 0.13) {
    const c = recorder(); // throws on anything that isn't a number
    project(c, 0, 0, 640, f.tint, t, (p) => drawFilm(p, f, t));
    assert.equal(c.depth(), 0);
    assert.ok(c.ops.length > 15);
    const colours = c.ops.filter(([k, v]) => /Style$/.test(k) && typeof v === 'string');
    assert.ok(colours.every(([, v]) => /^#[0-9a-f]{6}$|^rgba\(/.test(v)), 'colours at ' + t);
  }
  const c = recorder(), motion = new Motion();
  for (let t = 0; t < CREDITS; t += 0.4) project(c, 0, 0, 640, f.tint, t, (p) => drawCredits(p, f, t, { look: CAT, motion, name: 'X' }));
});

test('house players only do things a person could', () => {
  for (const f of FILMS) for (let n = 0; n < 5; n++) { const k = houseTake(f, n, 3), e = unpack(k.data); assert.ok(e?.length > 20, k.name); const from = bestBit(e, 8); assert.ok(from >= 0 && from <= 22); }
});

test('every prop can be found on every screen', () => {
  for (const [w, h] of [[1100, 720], [390, 760], [320, 480], [780, 380], [1920, 1080], [800, 800], [600, 500]]) {
    const l = layout(w, h, 0);
    l.cells.forEach((k, i) => { assert.equal(cellAt(l, k.x + k.w / 2, k.y + k.h / 2), i); assert.ok(k.w > 60 && k.h > 60 && k.size > 45 && k.x >= 0 && k.x + k.w <= w + 1 && k.y + k.h <= h + 1, `${w}x${h}`); });
    assert.ok(l.screen.w > 200 && l.screen.x >= 0 && l.screen.x + l.screen.w <= w);
    if (!l.side) assert.ok(l.cells[0].y > l.screen.y + l.screen.h);
    const up = layout(w, h, 1); assert.ok(up.screen.w >= l.screen.w * 0.99 && up.screen.y + up.screen.h <= h);
  }
});

test('the instruments', async () => {
  const page = openPage(), { Kit, Sound, samples } = await import('../public/kit.mjs');
  for (const [k, d] of Object.entries(samples(8000))) assert.ok(d.every(Number.isFinite) && Math.abs(Math.max(...d.map(Math.abs)) - 1) < 0.02, k);
  const sound = new Sound(true);
  assert.doesNotThrow(() => new Kit(sound).feed({ t: 0, p: 0, k: DOWN, x: 3, y: 3 }), 'silence before the first touch');
  sound.wake();
  for (const f of FILMS) for (let n = 0; n < 5; n++) { const kit = new Kit(sound, 'theatre'); for (const e of unpack(houseTake(f, n).data)) kit.feed(e, 5 + e.t / 1000); kit.hush(); }
  assert.equal(page.audio.voices.size, 0, 'nothing is left droning');
  // The same hold makes a splat or a kiss depending on how long it was.
  const starts = (held) => { const kit = new Kit(sound), names = []; kit.shot = (n) => names.push(n); kit.feed({ t: 0, p: 3, k: DOWN, x: 30, y: 30 }, 9); kit.feed({ t: held, p: 3, k: UP, x: 30, y: 30 }, 9 + held / 1000); return names; };
  assert.deepEqual(starts(100), ['splat']); assert.deepEqual(starts(900), []);
});
