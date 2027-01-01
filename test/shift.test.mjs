// Dealing, judging, weighing and rummaging, without a page or a server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PEOPLE, FIRST, HOUSE, LASTS } from '../public/people.mjs';
import { KINDS, SHELF } from '../public/kinds.mjs';
import { audit, cast, deal, LIMIT, plan, verdict, weigh } from '../public/shift.mjs';
import { Bench } from '../public/bench.mjs';
import { layout } from '../public/booth.mjs';
import { dice } from '../public/ink.mjs';
import { Border } from '../border.mjs';
import { LONGEST, readLine } from '../words.mjs';

const solo = (id, seed = 5) => deal({ seed, who: [id], guests: [], mine: null })[0];
const ids = (trip, test) => new Set(trip.things.filter(test).map((o) => o.id));
const wide = layout(1280, 720);

test('everybody has one thing that matters, and it can always go through', () => {
  for (const [id, p] of Object.entries(PEOPLE)) {
    const hearts = p.things.filter((t) => t[5]?.heart); assert.equal(hearts.length, 1, id);
    for (const t of p.things) assert.ok(KINDS[t[0]] && t[3].length > 10, id + ' ' + t[0]);
    for (const t of p.things) if (t[5]?.in) assert.ok(KINDS[t[5].in].opens, id);
    if (p.last) assert.ok(hearts[0][2] > LIMIT && p.things.length === 1, id + ' is nearly empty and too heavy'); else assert.ok(hearts[0][2] <= LIMIT, id);
    if (!p.last && !p.easy) assert.ok(p.things.reduce((n, t) => n + t[2], 0) > LIMIT + 2, id + ' has to leave something');
    for (const text of [p.good, p.sad, p.job, p.name]) assert.ok(text, id);
  }
  for (const [kind, line] of HOUSE) assert.ok(SHELF.includes(kind) && readLine(line).line === line, line);
});
test('nights differ, and nobody comes back too soon', () => {
  const roll = dice(9); let met = [];
  assert.deepEqual(cast([], roll), FIRST);
  for (let i = 0; i < 40; i++) {
    const n = plan({ met, roll, lost: ['mug'], left: [{ tag: 'x', kind: 'key', line: 'One.' }] });
    assert.equal(new Set(n.who).size, 5); assert.ok(LASTS.includes(n.who[4]));
    assert.ok(n.who.filter((id) => PEOPLE[id].easy).length <= 1);
    if (met.length) for (const id of n.who.slice(0, 4)) assert.ok(!met.slice(-5).includes(id), id);
    assert.ok(n.guests.some((g) => g.tag === 'x')); assert.ok(n.guests.every((g) => !PEOPLE[n.who[g.slot]].easy && g.slot < 4));
    assert.deepEqual(deal(n), deal(JSON.parse(JSON.stringify(n))), 'the server and the browser deal the same');
    met = [...met, ...n.who];
  }
});
test('postcards: in use, polite, burning, torn and blacked out', () => {
  const t = solo('finch'), heart = ids(t, (o) => o.heart || o.kind === 'tin'), ban = t.things.find((o) => o.ban);
  assert.equal(ban.ban, 'grudge'); assert.equal(t.things.find((o) => o.id === ban.within).kind, 'socks');
  assert.equal(verdict(t, heart).how, 'good'); assert.equal(verdict(t, new Set()).how, 'polite');
  assert.equal(verdict(t, new Set([...heart, ban.id])).how, 'fire'); assert.equal(verdict(solo('twins'), ids(solo('twins'), () => true)).how, 'row');
  const edie = Array.from({ length: 30 }, (_, i) => solo('edie', i + 1)).find((e) => e.things.some((o) => o.ban === 'secret')); assert.equal(verdict(edie, ids(edie, (o) => o.ban)).how, 'hush');
});
test('the office checks the sums', () => {
  const night = plan({ met: [], roll: dice(3) }), trips = deal(night), light = trips.map((t) => [...ids(t, (o) => o.heart)]);
  assert.deepEqual(audit(night, light).map((r) => r.how), ['good', 'good', 'good', 'good', 'good']);
  const all = (i) => trips[i].things.map((o) => o.id), once = light.map((b, i) => (i === 0 ? all(0) : b)), twice = light.map((b, i) => (i === 0 || i === 2 ? all(i) : b));
  assert.equal(audit(night, once)[0].over, true, 'once a night you may lean on the needle');
  assert.throws(() => audit(night, twice), /too heavy/); assert.throws(() => audit(night, light.slice(1)), /five/); assert.throws(() => audit(night, [['9.9'], [], [], [], []]), /never in there/); assert.throws(() => audit(night, [7, [], [], [], []]), /unreadable/);
});

test('suitcases settle, and nothing falls out', () => {
  for (const L of [wide, layout(390, 700), layout(844, 390), layout(1000, 1000)]) for (const id of Object.keys(PEOPLE)) {
    const b = new Bench(solo(id), L); for (let i = 0; i < 90; i++) b.update(1 / 60);
    for (const o of b.world.bodies) { if (o.kind.lively) continue; assert.ok(o.l > L.cl - 6 && o.r < L.cr + 6 && o.b < L.floor + 8, `${id}: ${o.thing.kind} stays in`); }
    assert.equal(b.weight, weigh(b.things, new Set(b.things.map((o) => o.id))), id);
  }
});
const spin = (b, n) => { for (let i = 0; i < n; i++) b.update(1 / 60); };
function carry(b, kind, x, y, wait = 30) { const o = [...b.bodies.values()].find((q) => q.thing.kind === kind); const from = [o.x, o.y]; b.world.bodies.sort((m) => (m === o ? 1 : -1)); b.down(...from); assert.equal(b.held?.thing.kind, kind); for (let i = 1; i <= 20; i++) { b.drag(from[0] + (x - from[0]) * i / 20, from[1] + (y - from[1]) * i / 20); b.update(1 / 60); } spin(b, wait); b.drop(); spin(b, 50); return o; }
test('lifting, leaving, opening and shaking', () => {
  const heard = [], b = new Bench(solo('finch'), wide, (what, o) => heard.push(what + ' ' + (o?.kind || ''))), L = wide, before = b.weight;
  const socks = [...b.bodies.values()].find((o) => o.thing.kind === 'socks'); assert.equal(b.mass(socks.thing), 1.1, 'the socks weigh more than socks');
  carry(b, 'trophy', (L.tl + L.tr) / 2, L.rim); assert.ok(heard.includes('tray trophy')); assert.equal(b.weight, Math.round((before - 3.8) * 10) / 10);
  const tin = [...b.bodies.values()].find((o) => o.thing.kind === 'tin'); b.tap(tin); spin(b, 30); assert.ok(heard.includes('open tin') && b.bodies.has(b.things.find((o) => o.kind === 'spoon').id));
  b.tap(socks); spin(b, 30); const grudge = b.things.find((o) => o.ban); assert.ok(b.bodies.has(grudge.id));
  assert.ok(b.kept().has(grudge.id)); carry(b, 'grudge', (L.tl + L.tr) / 2, L.rim); assert.ok(!b.kept().has(grudge.id));
  carry(b, 'trophy', L.cx, L.rim - 40); assert.ok(heard.includes('case trophy'), 'and you may change your mind');
  const boots = [...b.bodies.values()].find((o) => o.thing.kind === 'boots'); b.tap(boots); assert.ok(!heard.includes('open boots')); b.tap(boots); assert.ok(heard.includes('open boots'));
});
test('a heavy thing follows the hand more slowly', () => {
  const lag = (kind, id) => { const b = new Bench(solo(id), wide), o = [...b.bodies.values()].find((q) => q.thing.kind === kind); b.down(o.x, o.y); b.press.t = -9; const x = o.x; for (let i = 0; i < 9; i++) { b.drag(x, o.y - 200); b.update(1 / 60); } return 200 - Math.abs(o.y - (wide.floor - 40)); };
  assert.ok(lag('cassette', 'wren') > lag('ball', 'dog') + 20);
});
test('the magician’s case is bigger inside, and the scale knows', () => {
  const b = new Bench(solo('aldous'), wide), L = wide; assert.ok(b.weight > 30); assert.ok(b.bodies.size < 7);
  for (let n = 0; n < 40 && b.things.some((o) => o.wave > b.depth || b.coming.length); n++) { const o = b.world.bodies.find((q) => b.side(q) === 'case'); if (o) { b.world.bodies.sort((m) => (m === o ? 1 : -1)); if (b.down(o.x, o.y)) { b.press.t = -9; b.drag((L.tl + L.tr) / 2, L.rim - 50); spin(b, 20); b.drop(); } } spin(b, 70); }
  assert.equal(b.depth, 2); spin(b, 120); assert.ok([...b.bodies.values()].some((o) => o.thing.kind === 'saw'), 'the saw comes up last'); assert.ok(!b.gone.has(b.things.find((o) => o.heart).id));
});
test('a swallowed grudge travels unless it comes up', () => {
  const b = new Bench(solo('bulstrode'), wide), g = b.things.find((o) => o.ban); assert.ok(b.kept().has(g.id)); b.toss(g, wide.cx, wide.headY); assert.equal(g.within, ''); spin(b, 90); assert.ok(b.bodies.has(g.id)); carry(b, 'grudge', (wide.tl + wide.tr) / 2, wide.rim); assert.ok(!b.kept().has(g.id));
});
test('the window changing shape moves the desk, not the contents', () => {
  const b = new Bench(solo('dobbs'), wide), tall = layout(390, 700); carry(b, 'typewriter', (wide.tl + wide.tr) / 2, wide.rim); const kept = [...b.kept()].sort(); b.move(tall); spin(b, 90); assert.deepEqual([...b.kept()].sort(), kept); for (const o of b.world.bodies) assert.ok(o.b < tall.floor + 10);
});

test('labels are read before they are passed on', () => {
  for (const ok of ['I never gave it back, and she never asked.', 'Hij heeft er nooit iets over gezegd.', 'Scunthorpe, 1974; it rained.', 'Мы танцевали на кухне.']) assert.equal(readLine(ok).line, ok);
  for (const bad of ['', 'a', 7, 'x'.repeat(LONGEST + 1), 'see www.example.com', 'mail me@here.com', 'ring 06 1234 5678', 'aaaaaaaaaaaa', 'sh1t happens', 'f u c k off', '<<<>>>{}{}']) assert.ok(readLine(bad).why, String(bad));
});
test('luggage goes round, is counted once per officer, and can be taken out', () => {
  let now = Date.UTC(2027, 0, 6); const border = new Border(null, () => {}, () => {}, { quickest: 1000, now: () => now });
  const officer = (id) => { const c = { id, mark: 'm' + id, got: [], send: (m) => c.got.push(m), last: (k) => c.got.findLast((m) => m.t === k) }; return c; };
  const shift = (c, pass) => { border.hear(c, { t: 'start' }); const { key, night } = c.last('night'), bags = deal(night).map((t) => t.things.filter((o) => o.heart || (pass && o.stranger && o.kg < 2.3)).map((o) => o.id)); now += 2000; border.hear(c, { t: 'finish', key, bags }); return { key, night, bags }; };
  const ann = officer('ann'), one = shift(ann, false); assert.equal(ann.last('dawn').hows.length, 5);
  border.hear(ann, { t: 'pack', key: 'nope', kind: 'key', line: 'It opened a shed.' }); assert.equal(ann.last('packed').ok, false);
  border.hear(ann, { t: 'pack', key: one.key, kind: 'key', line: 'It opened a small green shed.' }); assert.equal(ann.last('packed').ok, true);
  border.hear(ann, { t: 'pack', key: one.key, kind: 'mug', line: 'And another thing.' }); assert.match(ann.last('packed').why, /One thing/);
  const before = border.heap.total; assert.ok(before > 10);
  for (const [who, pass] of [['bob', true], ['cat', false], ['dan', true]]) { const c = officer(who), s = shift(c, pass); assert.ok(s.night.guests.some((g) => g.line.includes('green shed')), who); assert.ok(!JSON.stringify(s.night).includes('ann'), 'nobody learns who packed it'); shift(c, pass); }
  const { note } = border.desk(ann); assert.deepEqual([note.seen, note.passed, note.fresh], [3, 2, 3]); border.hear(ann, { t: 'read' }); assert.equal(border.desk(ann).note.fresh, 0);
  const { tag } = border.luggage[0]; for (const w of ['bob', 'bob', 'ann', 'cat']) border.hear(officer(w), { t: 'report', tag }); assert.equal(border.luggage[0].bad.length, 2);
  const eve = officer('eve'); shift(eve, false); assert.ok(!eve.last('night').night.guests.some((g) => g.tag === tag));
  const again = new Border(JSON.parse(JSON.stringify(border.pack())), () => {}, () => {}, { now: () => now }); assert.deepEqual(again.pack(), border.pack());
  now += 7 * 864e5; assert.equal(border.desk(ann).heap.total, 0, 'the barge comes on Monday'); assert.ok(border.heap.ever > before);
});
