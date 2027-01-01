// The Saturday itself: what is for sale, what may happen, and what it adds up to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUDGET, edition, editionOn, homes, keys, net, play, sums } from '../public/gazette.mjs';
import { scenes } from '../public/scenes.mjs';

test('every paper is fair, varied and the same for everyone', () => {
  assert.equal(editionOn(Date.UTC(2027, 0, 1, 23)), 1);
  assert.equal(editionOn(Date.UTC(2027, 0, 2)), 2);
  assert.deepEqual(Object.keys(scenes).sort(), [...keys].sort());
  let good = 0, cheap = 0;
  for (let n = -59; n <= 400; n++) {
    const { listings } = edition(n);
    assert.equal(new Set(listings.map((l) => l.k)).size, 6);
    let winners = 0;
    for (const l of listings) {
      const h = homes[l.k], real = l.worth + net(l.k) / 1000;
      assert.ok(h.titles.includes(l.title) && l.lines.every((s, i) => h.lines[i].includes(s)) && l.tell);
      assert.ok(Number.isInteger(l.reserve) && Number.isInteger(l.asking) && l.reserve > 10);
      assert.ok(l.reserve < l.asking && l.reserve <= BUDGET, 'every seller can be satisfied');
      if (l.reserve < real) winners++;
      if (l.asking < real) cheap++;
    }
    assert.ok(winners >= 2 && winners <= 4, `paper ${n} has ${winners} good houses`);
    assert.ok(listings.some((l) => l.asking <= BUDGET), 'somebody can be paid in full');
    good += winners;
    const three = [n, n + 1, n + 2].flatMap((e) => edition(e).listings.map((l) => l.k));
    if ((n - 1) % 3 === 0) assert.equal(new Set(three).size, 18, 'three papers share nothing');
  }
  assert.ok(cheap / good < .6, 'haggling matters');
  const first = edition(1).listings;
  assert.deepEqual(first.map((l) => l.k), ['fall', 'grave', 'tram', 'doll', 'plain', 'moon']);
  assert.equal(first[1].lines[0], 'The previous owners are still very much part of the community.');
});

test('three inspections, three offers, then the asking price', () => {
  const ed = edition(1), at = (i) => ed.listings[i], low = at(0).reserve;
  assert.deepEqual(play(ed, [['look', 0], ['look', 1], ['look', 2]]).looks, [0, 1, 2]);
  for (const bad of [null, 'x', [['look', 0], ['look', 0]], [['look', 0], ['look', 1], ['look', 2], ['look', 3]], [['look', 6]], [['look', 0, 1]], [['year']], [['offer', 0, 1.5]], [['offer', 0, 0]], [['offer', 0, at(0).asking + 1]], [['offer', 5, BUDGET + 1]], [['sell', 0]], [[]], [null]]) assert.equal(play(ed, bad), null, JSON.stringify(bad));
  const no = play(ed, [['offer', 0, low - 1], ['offer', 0, Math.ceil(low * .85)], ['offer', 0, Math.floor(low / 2)]]);
  assert.deepEqual(no.offers.map((o) => o.verdict), ['close', 'no', 'rude']);
  const out = [['offer', 0, 20], ['offer', 0, 20], ['offer', 0, 20]];
  assert.equal(play(ed, [...out, ['offer', 0, low]]), null, 'no fourth offer');
  assert.deepEqual(play(ed, [...out, ['offer', 0, at(0).asking]]).home, { i: 0, price: at(0).asking });
  const sold = [['offer', 0, low]];
  assert.equal(play(ed, sold).offers[0].verdict, 'yes');
  assert.equal(play(ed, [['offer', 0, at(0).asking]]).offers[0].verdict, 'glee');
  assert.equal(play(ed, [...sold, ['look', 1]]), null, 'one house is enough');
  assert.equal(play(ed, [...sold, ['year']]).done, true);
  assert.equal(play(ed, [...sold, ['year'], ['year']]), null);
  const r = sums(ed, play(ed, sold).home);
  assert.equal(r.line, r.worth + r.bills + r.perks - r.paid);
  assert.equal(r.perks + r.bills, net('fall'));
  assert.equal(r.spare, 0);
});
