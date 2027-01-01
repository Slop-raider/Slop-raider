// The night itself: physics, schemes, suspicion, tapes, and what the human remembers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, packTape, readTape, replay, DECIDE, ALARM } from '../public/night.mjs';
import { freshMemory, layoutOf, readLayout, readMemory, remember, SLOTS, SPOTS, conditionOf } from '../public/room.mjs';
import { sincos } from '../public/phys.mjs';
import { playNight } from '../tools/bot.mjs';

const plain = layoutOf(freshMemory());
const drag = (t, x, y, X, Y, n = 30) => { const o = [[t, 'D', x, y]]; for (let i = 1; i <= n; i++) o.push([t + i, 'M', Math.round(x + (X - x) * i / n), Math.round(y + (Y - y) * i / n)]); o.push([t + n + 1, 'U']); return o; };
function live(acts, secs, layout = plain, each = () => {}) {
  const n = new Night(layout), heard = [];
  n.started = true;
  let i = 0;
  while (n.tick < secs * 60 && !n.over) {
    while (i < acts.length && acts[i][0] <= n.tick) { const [, k, x, y] = acts[i++]; n.act(k, x, y); }
    n.step(); heard.push(...n.events.splice(0).map((e) => ({ ...e, at: n.tick }))); each(n);
  }
  n.heard = (t) => heard.filter((e) => e.t === t);
  return n;
}
const thing = (n, item) => n.items.find((b) => b.item === item);

test('home-made sine and cosine are right', () => {
  for (let a = -9; a < 9; a += 0.37) { const [s, c] = sincos(a); assert.ok(Math.abs(s - Math.sin(a)) < 1e-6 && Math.abs(c - Math.cos(a)) < 1e-6, String(a)); }
});

test('an untouched room stays quiet until the alarm, in every condition', () => {
  for (const c of [0, 1, 2, 3]) for (const pick of [0, 1]) {
    const layout = Object.keys(SLOTS).map((k) => k + '=' + SLOTS[k].line[pick] + '.' + c).join(';') + (c ? ';tape=shelf;spray=' + ['', 'sill', 'nightstand', 'dresser'][c] : '');
    const n = live([], 130, layout);
    assert.equal(n.over, 'alarm', layout);
    assert.equal(n.tick, ALARM);
    assert.deepEqual([n.sleep, n.strikes, n.crimes.length, n.heard('noise').length], [3, 0, 0, 0], layout);
    for (const b of n.items) if (b.item !== 'marble') assert.ok(Math.abs(b.x - b.home.x) < 3 && Math.abs(b.y - b.home.y) < 3, b.item + ' wandered');
  }
});

test('a glass pushed off the shelf breaks, twitches the blanket for a second, and a loafing cat is innocent', () => {
  const n = live([...drag(1, 1003, 290, 1060, 290, 60), [62, 'T', 780, 870]], 7);
  const [smash] = n.heard('smash'), [twitch] = n.heard('twitch'), [lamp] = n.heard('lampon');
  assert.equal(smash.item, 'glass');
  assert.ok([601, 642, 820].includes(n.mess[0].y), 'shards lie on something: ' + n.mess[0].y);
  assert.equal(lamp.at - twitch.at, 60);
  assert.notEqual(n.heard('verdict')[0].who, 'cat');
  assert.deepEqual([n.sleep, n.strikes], [2, 0]);
  assert.match(n.crimes[0].did, /glass of water/);
});

test('a paw in the air or a late dash is a strike, and three strikes is the hallway', () => {
  const push = drag(1, 1003, 290, 1080, 290, 8).slice(0, -1);
  const paw = live(push, 6);
  assert.equal(paw.looks[0].who, 'cat');
  assert.deepEqual([paw.strikes, paw.sleep], [1, 3]);
  const dash = live([...push, [20, 'U'], [140, 'T', 780, 870]], 6);
  assert.equal(dash.strikes, 1);
  const n = new Night(plain); n.started = true;
  while (!n.over && n.tick < 7000) {
    if (n.human.state === 'asleep' && n.tick % 20 === 0) n.noise(80, n.cat.x, n.cat.y, null, 'made a racket');
    if (n.human.state === 'look' && n.look.t === 20) n.act('D', n.cat.x + 60, n.cat.y - 60);
    n.step();
  }
  assert.equal(n.over, 'hallway');
  assert.equal(n.strikes, 3);
});

test('the marble does it: pat it, lie down, and the glass falls while you sleep', () => {
  const n = live([[1, 'T', 600, 210], [60, 'T', 670, 308], [110, 'T', 780, 870]], 12);
  assert.equal(n.heard('smash')[0].item, 'glass');
  assert.ok(n.heard('smash')[0].at > 110 + 90, 'there is time to lie down');
  assert.equal(n.alibis, 1);
  assert.equal(n.strikes, 0);
  const trail = n.trails.get(thing(n, 'marble'));
  assert.ok(trail.length > 20 && trail.at(-1)[1] > 1000, 'its path is kept for the ceiling view');
});

test('the curtain finishes what the paw started, and the wind takes the blame', () => {
  const n = live([[1, 'T', 120, 400], ...drag(70, 144, 480, 240, 480, 70), [230, 'T', 225, 770]], 17);
  assert.ok(n.heard('gust')[0].at < n.heard('twitch')[0].at);
  assert.equal(n.looks[0].who, 'wind');
  assert.equal(n.alibis, 1);
});

test('the dog comes to what falls, chews pillows, and looks worse for it', () => {
  const n = live([[1, 'T', 700, 700], ...drag(70, 660, 640, 560, 640, 50), [150, 'T', 780, 870]], 12);
  assert.ok(Math.abs(n.dog.x - 560) < 80, 'he trotted over');
  assert.equal(n.dog.feathers, true);
  n.incident = { x: 700, y: 800, loud: 70, total: 70, did: ['broke it'], item: 'vase', from: '', tick: n.tick };
  const v = n.judge();
  assert.equal(v.who, 'dog');
  assert.ok(v.dogWhy.includes('feathers in mouth'));
  const bark = live([[1, 'T', 1300, 200], ...drag(70, 1372, 240, 1440, 240, 20), [95, 'T', 780, 870]], 8);
  assert.equal(bark.heard('bark').length, 1);
  assert.equal(bark.looks[0].who, 'dog');
});

test('suspicion follows what they can see', () => {
  const at = (spot, more = {}) => {
    const n = new Night(plain), s = SPOTS[spot];
    Object.assign(n.cat, { spot, x: s.x0, y: s.y }, more);
    n.incident = { x: 1000, y: 800, loud: 70, total: 70, did: ['x'], item: 'glass', from: 'shelf', tick: 1 };
    n.tick = 30;
    return n;
  };
  const score = (...a) => at(...a).judge().sum.cat;
  assert.ok(score('corner') < score('rug'), 'further is better');
  assert.ok(score('rug') < score('rug', { feathers: 1 }));
  assert.ok(score('shelf') > score('dresser') - 60 && at('shelf').judge().who === 'cat', 'sitting where it stood');
  const again = at('rug'); again.used.rug = 2;
  assert.ok(again.judge().sum.cat > score('rug'), 'the same rug wears thin');
  const house = at('corner'); house.used.house = 3;
  assert.notEqual(house.judge().who, 'house', 'a house can only take so much blame');
  const proof = at('shelf'); proof.incident.proof = true;
  assert.notEqual(proof.judge().who, 'cat');
});

test('breaking the alarm clock buys half an hour', () => {
  const n = new Night(plain);
  n.smash(thing(n, 'clock'), 1200, 800, false);
  assert.equal(n.alarm, ALARM + 30 * 60);
});

test('no cat can lift, and a cactus bites back', () => {
  const n = live(drag(1, 1003, 290, 980, 150, 30), 1.5);
  assert.ok(thing(n, 'glass').y > 280, 'the glass stayed on the shelf');
  const c = live([[1, 'T', 130, 400], ...drag(60, 232, 450, 130, 450, 50)], 3);
  assert.equal(c.heard('ouch').length, 1);
  assert.ok(thing(c, 'cactus').x > 240, 'it went the other way');
});

test('a tape replays to exactly the same night, and torn ones are refused', () => {
  const { night: n, tape } = playNight(plain, { react: 30, seed: 5, careful: 0.4 });
  const text = packTape(tape);
  assert.deepEqual(readTape(text), tape);
  assert.ok(text.length < 9000, 'small enough to send: ' + text.length);
  const again = replay(plain, readTape(text));
  assert.deepEqual(again.result(), n.result());
  assert.deepEqual(again.items.map((b) => [b.x, b.y, b.a]), n.items.map((b) => [b.x, b.y, b.a]), 'to the last bit');
  for (const bad of ['*', 'A', 'zzzzzzzzzz', 'Dggggggg']) assert.throws(() => readTape(bad), undefined, bad);
  assert.ok(n.over);
});

test('the human remembers: glue, plastic, nothing, then something new', () => {
  const m = freshMemory(), night = { over: 'breakfast', smashed: ['edge'], perches: { shelf: 1, sill: 0.5 }, crimes: [{ did: 'broke the glass of water', blamed: 'dog', at: 9 }] };
  const seen = [];
  for (let i = 0; i < 12; i++) { seen.push(readLayout(layoutOf(m)).slots.edge.item + conditionOf(m.slots.edge)); remember(m, night, 'PIP', 'p'); }
  assert.deepEqual(seen, ['glass0', 'glass0', 'glass0', 'glass1', 'glass1', 'glass1', 'glass2', 'glass2', 'glass2', 'glass3', 'glass3', 'snowglobe0']);
  assert.equal(readLayout(layoutOf(m)).tape, 'shelf');
  assert.deepEqual([m.nights, m.breakfasts, m.framed, m.crimes[0].cat], [12, 12, 12, 'PIP']);
  assert.deepEqual(readMemory(JSON.parse(JSON.stringify(m))), m);
  for (const junk of [null, 5, [], { slots: 3, crimes: [1, null], perches: { shelf: 'x' } }, { rev: 3, beds: 'AAAA' }]) assert.equal(layoutOf(readMemory(junk)), plain);
  const held = new Night('edge=vase.2;tape=sofa').plan;
  assert.deepEqual([held.slots.edge.item, held.tape], ['glass', '']);
});

test('tape on a favourite spot slows the getaway and the spray bottle stands guard', () => {
  const sticky = live([[1, 'T', 780, 870]], 3, plain.replace('tape=', 'tape=shelf'));
  const free = live([[1, 'T', 780, 870]], 3);
  assert.equal(sticky.heard('sticky').length, 1);
  assert.equal(sticky.heard('land')[0].at - free.heard('land')[0].at, 16);
  const wet = live([[1, 'T', 1360, 400]], 3, plain.replace('spray=', 'spray=dresser'));
  assert.equal(wet.heard('spritz').length, 1);
  assert.equal(wet.cat.wet, 1);
});

test('red yarn: drag from ball to tie heavy book to curtain, draught shifts the book', () => {
  // Hop to sill, drag from red yarn ball (78,470) to heavy book (144,480), tap curtain (330,470), hide in basket.
  const n = live([
    [1, 'T', 140, 440],
    ...drag(60, 78, 470, 144, 480, 20),
    [100, 'T', 330, 470],
    [130, 'T', 225, 770],
  ], 16);
  assert.equal(n.string.state, 'linked');
  assert.equal(n.string.a.b.item, 'flatbook');
  assert.equal(n.string.b.kind, 'curtain');
  const book = thing(n, 'flatbook');
  assert.ok(book.x > book.home.x + 25, 'draught shifted the heavy book: ' + book.x);
});

test('red yarn: glass around furniture corner to Biscuit’s collar, rug alibi, Biscuit blamed', () => {
  // Grab yarn from sill, hop to shelf, snag glass, hop down past head bedpost/dresser to Biscuit, snag collar, loaf on rug.
  const n = live([
    [1, 'T', 78, 470],
    [70, 'T', 920, 260],
    [140, 'T', 1003, 290],
    [160, 'T', 1010, 840],
    [220, 'T', 1480, 840],
    [300, 'T', 1556, 790],
    [320, 'T', 780, 870],
  ], 24);
  assert.equal(n.string.state, 'linked');
  assert.equal(n.string.b.kind, 'dog');
  assert.ok(n.heard('wrap').length >= 1, 'yarn caught around furniture corners');
  assert.ok(n.heard('smash').some((e) => e.item === 'glass'), 'Biscuit yanked the glass off the shelf');
  assert.equal(n.looks[0].who, 'dog', 'human blamed Biscuit');
  assert.ok(n.alibis >= 1, 'cat was already loafing on the rug');
});

test('red yarn: link two shelves so the first crash yanks a second thing across the room', () => {
  // Grab yarn, snag glass on shelf, hop to high shelf, snag teapot, hop back to shelf, push glass off, hide on rug.
  const n = live([
    [1, 'T', 78, 470],
    [70, 'T', 920, 260],
    [140, 'T', 1003, 290],
    [160, 'T', 1350, 200],
    [220, 'T', 1292, 220],
    [240, 'T', 920, 260],
    ...drag(300, 1003, 290, 1060, 290, 40),
    [345, 'T', 780, 870],
  ], 12);
  const smashed = n.heard('smash').map((e) => e.item);
  assert.ok(smashed.includes('glass'), 'glass smashed: ' + smashed);
  assert.ok(smashed.includes('teapot'), 'teapot yanked off high shelf too: ' + smashed);
});

test('red yarn: falling lamp yanks greedy cat out of its innocent spot', () => {
  // Start the marble rolling, grab yarn, snag the bedside lamp, then loaf on the rug without letting go!
  const n = live([
    [1, 'T', 600, 210],
    [55, 'T', 670, 308],
    [65, 'T', 78, 470],
    [125, 'T', 1150, 580],
    [200, 'T', 1114, 600],
    [210, 'T', 780, 870],
  ], 10);
  assert.ok(n.heard('yank').length >= 1, 'falling lamp yanked the cat off the rug');
  assert.equal(n.cat.spot, 'floor');
});

test('red yarn: taut red thread to mouth means instant hallway, tap yourself to let go escapes', () => {
  // Grab yarn, snag glass, hop all the way to the corner (beyond SPOOL) to yank glass off shelf with teeth!
  const pullActs = [
    [1, 'T', 78, 470],
    [70, 'T', 920, 260],
    [140, 'T', 1003, 290],
    [155, 'T', 72, 846],
  ];
  // Without letting go: taut red thread straight from smashed glass to cat's mouth -> hallway!
  const caught = live(pullActs, 10);
  assert.ok(caught.heard('smash').some((e) => e.item === 'glass'), 'glass yanked off shelf');
  assert.ok(caught.heard('redthread').length === 1, 'human spotted the taut red thread');
  assert.equal(caught.over, 'hallway');
  assert.equal(caught.strikes, 3);

  // Now tap yourself during the twitch warning to drop the yarn!
  const twitchAt = caught.heard('twitch')[0].at;
  const escaped = live([...pullActs, [twitchAt + 10, 'T', 72, 810]], 10);
  assert.ok(escaped.heard('drop_yarn').length === 1, 'cat dropped the yarn');
  assert.equal(escaped.heard('redthread').length, 0, 'no red thread in mouth');
  assert.equal(escaped.strikes, 0, 'escaped blame');
  assert.equal(escaped.sleep, 2);

  // And verify tape replay determinism with red yarn!
  const packed = packTape(pullActs);
  const replayed = replay(plain, readTape(packed));
  assert.deepEqual(replayed.result(), caught.result());
});
