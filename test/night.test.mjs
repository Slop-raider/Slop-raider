// The theatre's rules: one take, three strangers, one ovation, tomorrow's credits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOVED, Theatre } from '../night.mjs';
import { DAY, PREMIERE } from '../public/take.mjs';
import { FILMS } from '../public/films.mjs';
import { houseTake } from '../public/house.mjs';

const data = houseTake(FILMS[0], 1).data;
function open(saved) {
  const clock = { at: (PREMIERE + 3) * DAY + 5 * 36e5 }, told = [], house = new Theatre({ saved, now: () => clock.at, report: (kind, m) => told.push([kind, m.id, m.current]) });
  const come = (id) => { const c = { id: '', name: 'GUEST', got: [], send: (m) => c.got.push(structuredClone(m)), last: (t) => c.got.findLast((m) => m.t === t) }; house.join(c); if (id) house.identify(c, id, id.toUpperCase()); return c; };
  const play = (c, day = house.today) => house.hear(c, { t: 'take', day, data, look: 7 });
  const cheer = (c, id) => { clock.at += 60e3; house.hear(c, { t: 'ovation', id }); };
  return { clock, told, house, come, play, cheer };
}

test('one take a night', () => {
  const { house, come, play, told } = open(), a = come('ann');
  play(a); play(a);
  assert.equal(house.takes().length, 1);
  assert.equal(a.last('kept').ok, true);
  assert.equal(told.filter(([k]) => k === 'played').length, 1);
  const guest = come(); play(guest);
  assert.equal(guest.last('kept').ok, false, 'a guest is asked to send it again later');
  for (const bad of [{ data: 'zzz' }, { data: '' }, { look: -1 }, { look: 'x' }, { day: house.today - 5 }, { day: 1e9 }, { day: '__proto__' }]) { const b = come('b' + Math.random()); house.hear(b, { t: 'take', day: house.today, data, look: 1, ...bad }); }
  assert.equal(house.takes().length, 1);
  assert.equal(Object.keys(house.days).length, 1);
  assert.equal(come('ann').last('night').mine.data, data);
});

test('strangers, each heard once, never yourself', () => {
  const { house, come, play } = open(), a = come('ann');
  for (const n of ['b', 'c', 'd', 'e', 'ann']) play(n === 'ann' ? a : come(n));
  house.hear(a, { t: 'seats' }); const one = a.last('seats').takes;
  house.hear(a, { t: 'seats' }); const two = a.last('seats').takes;
  house.hear(a, { t: 'seats' });
  assert.deepEqual([one.length, two.length, a.last('seats').takes.length], [3, 1, 0]);
  assert.deepEqual([...one, ...two].map((k) => k.name).sort(), ['B', 'C', 'D', 'E']);
  assert.ok(!('who' in one[0]), 'player ids stay on the server');
});

test('ovations: only for somebody you sat through, and once', () => {
  const { house, come, play, cheer, told, clock } = open(), a = come('ann'), b = come('bob');
  play(a);
  const id = house.takes()[0].id;
  cheer(b, id);
  assert.equal(house.takes()[0].ov.length, 0, 'not without a seat');
  house.hear(b, { t: 'seats' });
  clock.at += 5000; house.hear(b, { t: 'ovation', id });
  assert.equal(house.takes()[0].ov.length, 0, 'not after five seconds');
  cheer(b, id); cheer(b, id);
  assert.equal(house.takes()[0].ov.length, 1);
  assert.deepEqual(a.last('ovation'), { t: 'ovation', name: 'BOB', total: 1 });
  assert.equal(told.filter(([k, who]) => k === 'stood' && who === 'bob').length, 1);
  house.leave(a);
  for (const n of ['c', 'd', 'e']) { const c = come(n); house.hear(c, { t: 'seats' }); cheer(c, id); }
  assert.deepEqual(told.filter(([k]) => k === 'loved'), [['loved', 'ann', undefined]]);
  assert.deepEqual(told.filter(([k, who]) => k === 'progress' && who === 'ann').map((r) => r[2]), [0, 1, 2, LOVED, LOVED]);
  const back = come('ann');
  assert.deepEqual(back.last('night').news, ['C', 'D', 'E']);
  assert.deepEqual(come('ann').last('night').news, []);
});

test('the best loved one plays over tomorrow’s credits, and survives a restart', () => {
  const { house, come, play, cheer, clock } = open(), a = come('ann'), b = come('bob'), c = come('cat');
  assert.equal(c.last('night').credits, null);
  play(a); play(b);
  house.hear(c, { t: 'seats' }); cheer(c, house.of('bob').id);
  clock.at += DAY; house.tick();
  const n = c.last('night');
  assert.equal(n.day, PREMIERE + 4);
  assert.deepEqual([n.credits.name, n.credits.score, n.credits.yours, n.mine], ['BOB', 1, false, null]);
  assert.equal(b.last('night').credits.yours, true);
  const d = come('dee'); house.hear(d, { t: 'seats' }); // nothing tonight yet, so last night's are shown
  assert.equal(d.last('seats').day, PREMIERE + 3); cheer(d, house.of('ann', PREMIERE + 3).id);
  assert.equal(house.credits().score, 1, 'late applause doesn’t change who won');
  assert.equal(house.credits().name, 'BOB');
  const again = open(JSON.parse(JSON.stringify(house.pack())));
  again.clock.at = clock.at + 2 * DAY; again.house.tick();
  assert.equal(again.house.credits().name, 'BOB', 'a quiet night keeps the last winner');
  again.clock.at += 9 * DAY; again.house.tick();
  assert.deepEqual([again.house.credits(), Object.keys(again.house.days).length, Object.keys(again.house.seen).length], [null, 0, 0]);
  assert.throws(() => new Theatre({ saved: { version: 9 } }));
});

test('a take that finishes just after midnight counts for the night it was played', () => {
  const { house, come, play, clock } = open(), a = come('ann'), night = house.today;
  clock.at = (night + 1) * DAY + 60e3; house.tick();
  play(a, night); assert.equal(house.takes(night).length, 1);
  clock.at += 3600e3; play(come('bob'), night); assert.equal(house.takes(night).length, 1);
});
