import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../public/brush.mjs';
import { Gallery, MAX_HIDERS, PATIENCE, REST, TAPS, WEEK } from '../public/gallery.mjs';

const PAINT = [{ k: 'fill', c: '#efe8d8' }];
function museum(saved) {
  const m = { now: 1_900_000_000_000, reports: [] };
  m.g = new Gallery({ now: () => m.now, random: rng(5), report: (kind, o) => m.reports.push([kind, o.id, o.current]), saved });
  m.visitor = (id, name = id.toUpperCase()) => {
    const s = { name: 'GUEST', got: [], send: (o) => s.got.push(structuredClone(o)), last: (t) => s.got.findLast((o) => o.t === t), all: (t) => s.got.filter((o) => o.t === t) };
    m.g.join(s);
    if (id) m.g.identify(s, id, name);
    return s;
  };
  m.hide = (s, x = 1000, y = 2800, more = {}) => m.g.hear(s, { t: 'hide', x, y, pose: 'curl', flip: false, paint: PAINT, as: 'a sheep', ...more });
  m.tap = (s, x, y) => m.g.hear(s, { t: 'tap', x, y });
  m.look = (s, x, y, w = 900, h = 700) => m.g.hear(s, { t: 'look', x, y, w, h });
  return m;
}
const real = (g) => g.current.hiders.filter((h) => !h.bot);

test('hide, be found by a real person, and the finder earns the vote', () => {
  const m = museum(), pip = m.visitor('pip'), ann = m.visitor('ann');
  m.hide(pip);
  assert.equal(pip.last('hidden').hider.as, 'a sheep');
  const shown = ann.last('new').hider;
  assert.deepEqual([shown.x, shown.y, shown.bot], [1000, 2800, false]);
  for (const secret of ['name', 'owner', 'as']) assert.ok(!(secret in shown), 'the browser must not be told ' + secret);
  m.now += 3 * 864e5;
  m.tap(ann, 1002, 2801);
  const f = ann.last('found');
  assert.deepEqual([f.name, f.as, f.lasted, f.by, f.you], ['PIP', 'a sheep', 3 * 864e5, 'ANN', true]);
  assert.equal(pip.last('found').you, false);
  assert.deepEqual(m.reports.filter((r) => r[0] === 'found'), [['found', 'ann', undefined]]);
  assert.equal(real(m.g).length, 0);
  assert.equal(pip.last('caught').letter.by, 'ANN');
  assert.equal(m.g.museum[0].name, 'PIP');
});

test('five taps a round, then a rest, and reloading does not refill them', () => {
  const m = museum(), ann = m.visitor('ann');
  m.g.current.hiders = [];
  for (let i = 0; i < TAPS + 2; i++) m.tap(ann, 50, 50);
  assert.equal(ann.all('tapped').filter((o) => o.spent).length, TAPS);
  assert.equal(ann.last('tapped').spent, false);
  m.g.leave(ann);
  assert.equal(m.visitor('ann').last('you').taps.left, 0);
  m.now += REST;
  assert.equal(m.visitor('ann').last('you').taps.left, TAPS);
});

test('you cannot find yourself, and one hiding place each', () => {
  const m = museum(), pip = m.visitor('pip');
  m.hide(pip);
  m.tap(pip, 1000, 2800);
  assert.ok(pip.last('tapped').self);
  assert.equal(pip.last('tapped').taps.left, TAPS);
  m.hide(pip, 2000, 2000);
  assert.equal(pip.last('no').why, 'already');
  m.g.hear(pip, { t: 'out', id: pip.last('hidden').hider.id });
  assert.equal(real(m.g).length, 0);
  m.hide(pip, 2000, 2000);
  assert.equal(real(m.g).length, 1);
});

test('ten different searchers earn the hider one idea, even while away', () => {
  const m = museum(), pip = m.visitor('pip');
  m.hide(pip);
  m.g.leave(pip);
  const ann = m.visitor('ann');
  for (let i = 0; i < 4; i++) m.tap(ann, 60, 60);
  for (let i = 1; i < PATIENCE - 1; i++) m.tap(m.visitor('p' + i), 60, 60);
  m.tap(m.visitor(''), 60, 60); // a guest nobody can vouch for doesn't count
  assert.equal(m.reports.filter((r) => r[0] === 'patient').length, 0);
  for (const id of ['last', 'extra']) m.tap(m.visitor(id), 60, 60);
  assert.deepEqual(m.reports.filter((r) => r[0] === 'patient'), [['patient', 'pip', undefined]]);
  assert.deepEqual(m.reports.filter((r) => r[0] === 'progress').at(-1), ['progress', 'pip', PATIENCE]);
});

test('the letter home: who scrolled past, who came close, who found you', () => {
  const m = museum(), pip = m.visitor('pip');
  m.hide(pip);
  const ann = m.visitor('ann'), bob = m.visitor('bob');
  m.look(ann, 1200, 2800); m.now += 3000; m.look(ann, 900, 2750); m.now += 1000; m.look(ann, 3000, 1000);
  assert.equal(pip.last('felt').how, 'pass');
  m.look(bob, 1000, 2800); m.now += 9500; m.look(bob, 1010, 2800);
  assert.equal(pip.last('felt').how, 'stare');
  m.tap(bob, 900, 2800);
  assert.equal(pip.last('felt').how, 'near');
  m.look(ann, 1000, 2800, 4000, 3000); // from that far off nobody sees anything
  m.g.leave(pip); m.g.leave(bob);
  const back = m.visitor('pip'), mine = back.last('you').mine[0];
  assert.deepEqual(mine.news.map((e) => [e.k, e.n]), [['pass', 'ANN'], ['near', 'BOB'], ['pass', 'BOB']]);
  assert.equal(mine.searchers, 1);
  m.g.hear(back, { t: 'read' }); m.now += 10; m.g.leave(back);
  m.tap(ann, 1000, 2800);
  const letter = m.visitor('pip').last('you').letter;
  assert.equal(letter.why, 'found');
  assert.deepEqual(letter.news.map((e) => e.k), ['found']);
  const again = m.visitor('pip');
  m.g.hear(again, { t: 'read' });
  assert.equal(m.visitor('pip').last('you').letter, null);
});

test('nobody watching the spot sees you pop into place', () => {
  const m = museum(), ann = m.visitor('ann'), pip = m.visitor('pip');
  m.look(ann, 1000, 2800);
  m.hide(pip);
  assert.ok(!ann.all('new').some((o) => !o.hider.bot));
  m.look(ann, 4000, 500);
  assert.ok(ann.all('new').some((o) => o.hider.x === 1000));
});

test('bots fill an empty picture, say so, hide badly and never count', () => {
  const m = museum(), ann = m.visitor('ann'), bots = m.g.current.hiders;
  assert.equal(bots.length, 5);
  assert.ok(bots.every((h) => h.bot && /^MUSEUM BOT/.test(h.name) && h.paint.length > 1));
  const w = ann.got.find((o) => o.t === 'world').pictures[0];
  assert.deepEqual([w.people, w.bots], [0, 5]);
  m.tap(ann, bots[0].x + 1, bots[0].y);
  assert.equal(ann.last('found')?.hider.bot, true);
  assert.equal(m.reports.length, 0);
  assert.equal(m.g.museum.length, 0);
  assert.equal(m.g.current.hiders.length, 4);
  m.now += 30_000; m.g.tick();
  assert.equal(m.g.current.hiders.length, 5);
  for (let i = 0; i < 6; i++) m.hide(m.visitor('h' + i), 300 + i * 400, 2900);
  for (let i = 0; i < 6; i++) m.g.tick();
  assert.equal(m.g.current.hiders.filter((h) => h.bot).length, 0, 'bots make way for people');
});

test('a fresh painting every week; last week’s can still be searched; then survivors are framed', () => {
  const m = museum(), pip = m.visitor('pip'), ann = m.visitor('ann'), first = m.g.current;
  m.hide(pip);
  m.now += WEEK; m.g.tick();
  assert.notEqual(m.g.current.theme, first.theme);
  assert.equal(ann.last('world').fresh, true);
  assert.equal(ann.last('world').pictures.length, 2);
  m.g.hear(ann, { t: 'visit', picture: first.id });
  assert.equal(ann.last('world').hiders.length, 1);
  m.hide(ann, 500, 500);
  assert.equal(ann.last('no').why, 'old');
  m.hide(pip, 2000, 2000);
  assert.equal(m.visitor('pip').last('you').mine.length, 2, 'hidden in both');
  m.now += WEEK; m.g.tick();
  assert.equal(m.g.pictures.length, 2);
  const letter = m.visitor('pip').last('you').letter;
  assert.equal(letter.why, 'survived');
  m.g.hear(ann, { t: 'museum' });
  const frame = ann.last('museum').frames[0];
  assert.deepEqual([frame.name, frame.why, frame.ended - frame.born, frame.paint], ['PIP', 'survived', 2 * WEEK, PAINT]);
  assert.ok(!('owner' in frame));
});

test('everything survives a restart; nonsense does not get in', () => {
  const m = museum(), pip = m.visitor('pip'), odd = m.visitor('odd');
  m.hide(pip);
  for (const bad of [{ x: NaN }, { x: '5' }, { pose: 'constructor' }, { paint: 'x' }, { pose: null }]) { m.hide(odd, 1, 1, bad); assert.equal(odd.last('no').why, 'bad'); }
  for (const junk of [{ t: 'tap' }, { t: 'tap', x: 1e9, y: 0 }, { t: 'look', x: 'a', y: 1, w: 1, h: 1 }, { t: 'visit', picture: 99 }, { t: 'out' }, { t: '??' }]) m.g.hear(odd, junk);
  m.hide(odd, -900, 1e7, { as: '<b>rude</b>' });
  const h = m.g.current.hiders.find((o) => o.owner === 'odd');
  assert.ok(h.x >= 0 && h.y <= 3200 && m.g.sceneOf(m.g.current).names.has(h.as));
  const saved = JSON.parse(JSON.stringify(m.g.pack())), n = museum(saved);
  assert.deepEqual(real(n.g).map((o) => [o.owner, o.x, o.paint]), real(m.g).map((o) => [o.owner, o.x, o.paint]));
  assert.equal(n.g.current.seed, m.g.current.seed);
  assert.throws(() => new Gallery({ saved: { version: 9 } }));
  m.g.rename('pip', 'POP');
  m.tap(odd, 1000, 2800);
  assert.equal(odd.last('found').name, 'POP');
});

test('a guest who hides keeps the spot once the ballot desk knows them', () => {
  const m = museum(), s = m.visitor('');
  m.hide(s);
  assert.equal(m.g.pack().pictures[0].hiders.length, 0);
  m.g.identify(s, 'pip', 'PIP');
  assert.equal(m.g.pack().pictures[0].hiders[0].name, 'PIP');
  assert.equal(s.last('you').mine.length, 1);
});

test('the painting can be full', () => {
  const m = museum();
  for (let i = 0; i < MAX_HIDERS; i++) m.hide(m.visitor('v' + i), 100 + i * 40, 2900);
  const late = m.visitor('late');
  m.hide(late);
  assert.equal(late.last('no').why, 'full');
});
