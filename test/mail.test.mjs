import test from 'node:test';
import assert from 'node:assert/strict';
import { deal, audit, fullCase } from '../public/shift.mjs';
import { KINDS, SHELF } from '../public/kinds.mjs';
import { PEOPLE } from '../public/people.mjs';
import { comfort, letter, restore, snapshot } from '../public/mail.mjs';
import { picture, readCard } from '../public/cards.mjs';
import { layout } from '../public/booth.mjs';
import { Pen } from '../public/ink.mjs';
import { recorder } from '../tools/recorder.mjs';
import { openPage } from '../tools/fakedom.mjs';

const night = { seed: 1, who: Object.keys(PEOPLE), guests: [] };
const trips = deal(night);
const kept = (t, filter) => new Set(t.things.filter(filter).map(o => o.id));
const only = t => kept(t, o => o.heart);
const clean = t => kept(t, o => !o.ban);

test('the golden band ends at the actual limit', () => {
  assert.deepEqual([0, 6.4, 6.5, 6.9, 7, 7.1, 21].map(fullCase), [false, false, true, true, true, false, false]);
});

test('each safe extra earns its own line and drawing, light cases stay grateful', () => {
  const c = recorder(), p = new Pen(c);
  for (const t of trips) {
    const light = letter(t, only(t)), rich = letter(t, clean(t));
    assert.equal(light.how, 'good'); assert.ok(light.ps);
    assert.deepEqual(light.props, []); assert.equal(light.text, rich.text);
    const extras = t.things.filter(o => !o.ban && !o.heart);
    assert.equal(rich.props.length, extras.length);
    for (const o of extras) {
      const note = comfort(t.id, o);
      assert.ok(note && rich.ps.includes(note), o.name);
      const subset = letter(t, new Set([...only(t), o.id]));
      assert.equal(subset.ps, note);
      assert.equal(subset.props[0].hue, o.hue);
      const polite = letter(t, new Set([o.id]));
      assert.equal(polite.how, 'polite'); assert.equal(polite.ps, note);
      assert.deepEqual(polite.props, subset.props);
    }
    const damaged = letter(t, kept(t, () => true));
    assert.ok(!damaged.props.some(o => KINDS[o.kind].ban || o.kind === 'binder'));
    for (const card of [light, rich, damaged]) {
      for (const [w,h] of [[390,700], [844,390], [1280,720]]) {
        c.ops.length = 0;
        readCard(p, layout(w, h), card, 2, 1);
        assert.equal(c.depth(), 0);
        const written = c.ops.filter(o => o[0] === 'fillText').map(o => o[1]).join(' ');
        if (card.ps) assert.ok(written.includes('P.S. ' + card.ps));
      }
    }
  }
  const finch = trips[0], pieces = kept(finch, o => o.heart || o.kind === 'cardigan');
  const knit = letter(finch, pieces);
  c.ops.length = 0; picture(p, knit, 2);
  assert.equal(new Set(knit.props.map(o => o.hue)).size, 3);
  assert.match(knit.ps, /green.*mustard.*lilac/);
  for (const { hue } of knit.props) assert.ok(c.ops.some(o => o[0] === 'fillStyle' && o[1] === hue));
  assert.equal(letter(finch, new Set([...pieces, '0.ban'])).how, 'fire');
});

test('closed tin, stranger tags and fetched belongings match the stamp, without storing player writing', () => {
  for (const kind of SHELF) {
    const n = { seed: 1, who: ['finch'], guests: [{ slot: 0, kind, tag: 'privateTag', line: 'Private writing.' }], mine: { slot: 0, kind: 'boots' } };
    const [t] = deal(n), bag = kept(t, o => o.heart || o.stranger || o.kind === 'tin');
    assert.equal(letter(t, bag).props.length, 2);
    bag.add(t.mine.id);
    const card = letter(t, bag);
    assert.equal(card.kg, audit(n, [[...bag]])[0].kg);
    assert.equal(card.how, 'good');
    assert.equal(card.props.length, 3);
    assert.ok(card.props.some(o => o.kind === kind && o.stranger));
    assert.match(card.ps, /biscuit.*again/);
    assert.ok(comfort(t.id, t.things.find(o => o.stranger)));
    const json = JSON.stringify([snapshot(card)]);
    assert.doesNotMatch(json, /Private writing|privateTag|undefined/);
    assert.deepEqual(restore(JSON.parse(json)).map(snapshot), JSON.parse(json));
  }
  assert.deepEqual(restore([{}, null, { id: 'toString' }]), []);
});

test('one optional pin per dawn, gallery pages persist through reload and pause the booth', async () => {
  globalThis.WebSocket = class { constructor() { this.readyState = 0; } };
  const existing = trips.slice(1, 6).map(t => snapshot(letter(t, only(t))));
  const key = 'sevenkilos_pins_guest';
  const page = openPage({ storage: { [key]: JSON.stringify(existing), sevenkilos_shifts: '3' } });
  const { probe } = await import('../public/app.mjs?pin');
  const { S } = probe;
  const click = id => page.el(id).click();
  await page.pump(2); click('go'); await page.pump(145);
  const clock = S.clock;
  click('board-button'); await page.pump(10); assert.equal(S.clock, clock);
  click('next'); assert.equal(S.mode, 'arrive');
  const cast = trips.slice(0, 5);
  Object.assign(S, { mode: 'gate', clock: 10, i: 4, trips: cast, trip: cast[4], bags: cast.map(t => [...clean(t)]) });
  await page.pump(20);
  for (let i = 0; i < 4; i++) { click('next'); await page.pump(20); }
  click('next'); await page.pump(2);
  page.el('photos').children[1].click(); click('back');
  assert.equal(S.pins.length, 5);
  page.el('photos').children[0].click(); await page.pump(35);
  assert.ok(page.el('status').textContent.includes(S.verdicts[0].ps));
  click('pin'); await page.pump(3);
  assert.equal(S.pins.length, 6);
  page.el('photos').children[2].click(); assert.equal(page.el('pin').hidden, true);
  click('back'); click('next'); assert.equal(S.mode, 'over');
  click('again'); await page.pump(145); assert.equal(S.pinned, null);
  click('board-button'); assert.equal(S.pageCards[0].id, 'finch');
  assert.equal(probe.error, undefined);
  const loaded = openPage({ storage: Object.fromEntries(page.store), width: 390, height: 700 });
  const { probe: copy } = await import('../public/app.mjs?reload');
  await loaded.pump(3); loaded.el('board-button').click(); await loaded.pump(2);
  assert.equal(copy.S.pins.length, 6);
  assert.deepEqual(JSON.parse(JSON.stringify(copy.S.pins.map(snapshot))), JSON.parse(page.store.get(key)));
  loaded.el('older').click(); assert.equal(copy.S.pageCards.length, 1);
  loaded.el('back').click(); loaded.el('photos').children[0].click();
  await loaded.pump(30);
  assert.equal(copy.S.preview.ps, S.pins[0].ps);
  assert.equal(loaded.el('pin').hidden, true);
  loaded.el('back').click(); loaded.el('next').click();
  assert.equal(loaded.el('title').hidden, false); assert.equal(copy.error, undefined);
});

test('on the desk a lift changes the forecast, and only the real near-seven case glows and zips heavily', async () => {
  globalThis.WebSocket = class { constructor() { this.readyState = 0; } };
  const page = openPage({ width: 1280, height: 720 });
  const { probe } = await import('../public/app.mjs?zip');
  const { S, L, sound } = probe, px = (x, y) => [L.ox + x * L.scale, L.oy + y * L.scale];
  page.el('go').click(); await page.pump(190);
  page.tap(...px(L.cx, L.rim + 50)); await page.pump(45);
  const bench = S.bench;
  assert.equal(S.mode, 'work');
  const grab = kind => {
    const b = bench.world.bodies.find(o => o.thing.kind === kind);
    bench.world.bodies.sort((a, other) => Number(a === b) - Number(other === b));
    page.finger('down', ...px(b.x, b.y));
    assert.equal(bench.held, b);
    return [b.x, b.y];
  };
  const leave = async kind => {
    const [x,y] = grab(kind), target = (L.tl + L.tr) / 2;
    for (let i = 1; i <= 20; i++) {
      page.finger('move', ...px(x + (target - x) * i / 20, y + (L.rim - y) * i / 20));
      await page.pump(1);
    }
    await page.pump(20);
    assert.equal(S.warmth, 0);
    page.finger('up', ...px(target, L.rim));
    await page.pump(50);
  };
  page.tap(...px(...L.dial)); page.tap(...px(...L.dial)); await page.pump(35);
  assert.equal(S.lean, 1); assert.equal(S.warmth, 0);
  page.tap(...px(...L.dial));
  await leave('trophy'); await leave('clock');
  assert.equal(bench.weight, 6.7);
  assert.equal(S.warmth, 1, 'warmth does not give away a hidden grudge');
  assert.ok(bench.kept().has('0.ban'));
  grab('cardigan'); await page.pump(20);
  assert.match(S.tip, /With this, 6.7 kg/); assert.equal(S.warmth, 0);
  page.finger('up', 0, 0);
  await page.pump(40); assert.equal(S.warmth, 1);
  let heavy;
  const close = sound.closeCase.bind(sound);
  sound.closeCase = full => { heavy = full; close(full); };
  page.tap(...px(...L.stamp)); await page.pump(68);
  assert.equal(heavy, true); assert.equal(probe.error, undefined);
  const before = page.audio.starts;
  close(false);
  const light = page.audio.starts - before;
  close(true);
  assert.ok(page.audio.starts - before > light * 2);
});
