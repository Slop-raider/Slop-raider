import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUTATIONS, NIGHT_LENGTH, buildNightDeck, validDeck,
  hitMutation, getMutation, clockLabel, inRoom, houseNights,
} from '../public/room.mjs';

function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('all 24 mutations have valid unique ids, focus points inside boxes, and valid prerequisites', () => {
  assert.equal(MUTATIONS.length, 24);
  const ids = new Set();
  for (const m of MUTATIONS) {
    assert.ok(!ids.has(m.id), 'duplicate id ' + m.id);
    ids.add(m.id);
    assert.ok(m.caption.length > 8);
    assert.ok(m.boxes.length >= 1);
    const [fx, fy] = m.focus;
    assert.ok(inRoom(fx, fy), 'focus outside room for ' + m.id);
    assert.ok(hitMutation(m.id, fx, fy), 'focus point must hit its own hitbox: ' + m.id);
    assert.ok(!hitMutation(m.id, -50, -50));
    assert.ok(!hitMutation(m.id, NaN, 100));
  }
  for (const m of MUTATIONS) {
    for (const req of m.requires) assert.ok(ids.has(req), 'missing req ' + req);
  }
});

test('Night 1 deck delivers signature beats and photo-man journey in valid prerequisite order', () => {
  for (let s = 1; s <= 12; s++) {
    const deck = buildNightDeck(seeded(s), 1);
    assert.equal(deck.length, NIGHT_LENGTH);
    assert.ok(validDeck(deck), 'invalid Night 1 deck for seed ' + s);
    assert.equal(deck[0], 'two_doors');
    assert.ok(deck.includes('nose_handle'));
    assert.ok(deck.includes('sea_cart'));
    assert.ok(deck.includes('man_gone'));
    assert.ok(deck.includes('man_sill'));
    assert.ok(deck.includes('man_cart'));
    assert.ok(deck.indexOf('two_doors') < deck.indexOf('nose_handle'));
    assert.ok(deck.indexOf('man_gone') < deck.indexOf('man_sill'));
    assert.ok(deck.indexOf('man_sill') < deck.indexOf('man_cart'));
    assert.ok(deck.indexOf('sea_cart') < deck.indexOf('man_cart'));
  }
});

test('subsequent nights stay valid and cover all 24 mutations across runs', () => {
  const seen = new Set();
  for (let n = 2; n <= 40; n++) {
    const deck = buildNightDeck(seeded(n * 97), n);
    assert.ok(validDeck(deck));
    for (const id of deck) seen.add(id);
  }
  assert.equal(seen.size, MUTATIONS.length);
});

test('validDeck rejects duplicates, bad lengths, unknown ids, and unmet prerequisites', () => {
  const good = buildNightDeck(seeded(7), 1);
  assert.ok(validDeck(good));
  assert.ok(!validDeck(good.slice(0, 11)));
  assert.ok(!validDeck([...good.slice(0, 11), good[0]]));
  assert.ok(!validDeck([...good.slice(0, 11), 'ghost_chair']));
  // Put nose_handle before two_doors
  const badOrder = good.slice();
  const i0 = badOrder.indexOf('two_doors');
  const i1 = badOrder.indexOf('nose_handle');
  [badOrder[i0], badOrder[i1]] = [badOrder[i1], badOrder[i0]];
  assert.ok(!validDeck(badOrder));
});

test('clockLabel and houseNights produce clean values', () => {
  assert.equal(clockLabel(0), '12:00 AM');
  assert.equal(clockLabel(1), '12:30 AM');
  assert.equal(clockLabel(5), '2:30 AM');
  assert.equal(clockLabel(12), '6:00 AM');
  for (const h of houseNights()) {
    assert.ok(validDeck(h.deck));
    if (h.missed) assert.ok(getMutation(h.missed));
  }
});
