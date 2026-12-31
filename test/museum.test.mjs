// Unit tests for the Museum of Lost Things catalog and authoritative museum rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BARNABY_EXHIBITS,
  FOUND_LABEL,
  ROOMS,
  WING_THRESHOLD,
  formatLabel,
  validateStrokes,
  validateTiles,
} from '../public/catalog.mjs';
import { LOVED, Museum } from '../museum.mjs';

const sampleStrokes = [
  { c: 2, w: 0.09, pts: [[0.3, 0.3], [0.5, 0.5], [0.7, 0.3]] },
  { c: 3, w: 0.08, pts: [[0.5, 0.5], [0.5, 0.8]] },
];

function client(id, name = id.toUpperCase()) {
  const sent = [];
  return {
    id,
    name,
    sent,
    send: (m) => sent.push(m),
    last: (t) => sent.findLast((m) => m.t === t),
  };
}

test('catalog validates Barnaby collection, word tiles, and strokes', () => {
  assert.equal(ROOMS.length, 4);
  assert.ok(BARNABY_EXHIBITS.length >= 16);
  const hats = BARNABY_EXHIBITS.filter((e) => e.kind === 'hat');
  assert.ok(hats.length >= WING_THRESHOLD, 'Barnaby has lost a surprising number of hats');

  for (const ex of BARNABY_EXHIBITS) {
    assert.ok(validateTiles(ex.tiles), ex.id + ' tiles valid');
    assert.ok(validateStrokes(ex.strokes), ex.id + ' strokes valid');
    assert.ok(formatLabel(ex.tiles).length > 15, ex.id + ' label non-empty');
  }

  assert.equal(validateStrokes([]), null);
  assert.equal(validateStrokes([{ c: 99, w: 0.1, pts: [[0.5, 0.5]] }]), null);
  assert.equal(validateTiles({ where: -1, feel: 0, remark: 0 }), null);
  assert.ok(validateStrokes(sampleStrokes));
});

test('night round grants vote only after all 3 runaways are returned', () => {
  const events = [];
  const m = new Museum({ report: (kind, payload) => events.push({ kind, ...payload }) });
  const a = client('alice');
  m.join(a);
  m.identify(a, 'alice', 'ALICE');

  m.hear(a, { t: 'start_round' });
  const round = a.last('round');
  assert.equal(round.runaways.length, 3);

  m.hear(a, { t: 'return_runaway', id: round.runaways[0] });
  m.hear(a, { t: 'return_runaway', id: round.runaways[1] });
  assert.equal(events.filter((e) => e.kind === 'round').length, 0);

  m.hear(a, { t: 'return_runaway', id: round.runaways[2] });
  assert.equal(a.last('round_done')?.ok, true);
  assert.equal(events.filter((e) => e.kind === 'round').length, 1);

  // Duplicate return does not grant twice
  m.hear(a, { t: 'return_runaway', id: round.runaways[2] });
  assert.equal(events.filter((e) => e.kind === 'round').length, 1);
});

test('back room wave-through, offerings, me too wings, loved idea, and museum bell', () => {
  const events = [];
  const m = new Museum({ report: (kind, payload) => events.push({ kind, ...payload }), approvalsNeeded: 2 });
  const alice = client('alice');
  const bob = client('bob');
  const cara = client('cara');
  const dan = client('dan');
  for (const c of [alice, bob, cara, dan]) {
    m.join(c);
    m.identify(c, c.id, c.name);
  }

  // Alice submits a lost umbrella
  m.hear(alice, {
    t: 'submit_exhibit',
    room: 'unmissed',
    kind: 'umbrella',
    tiles: { where: 0, feel: 8, remark: 11 },
    strokes: sampleStrokes,
  });
  const sub = alice.last('submitted');
  assert.equal(sub.ok, true);
  assert.equal(sub.exhibit.status, 'pending');
  const exId = sub.exhibit.id;

  // Owner sees it immediately, strangers see it in the back room until 2 wave it through
  assert.ok(m.galleryFor('alice').unmissed.some((e) => e.id === exId));
  assert.ok(!m.galleryFor('bob').unmissed.some((e) => e.id === exId));
  assert.ok(m.backRoomFor('bob').some((e) => e.id === exId));

  // Alice cannot wave through her own drawing
  m.hear(alice, { t: 'review_exhibit', id: exId, approve: true });
  assert.equal(alice.last('reviewed').ok, false);

  // Bob and Cara wave it through
  m.hear(bob, { t: 'review_exhibit', id: exId, approve: true });
  assert.equal(bob.last('reviewed').approved, false);
  m.hear(cara, { t: 'review_exhibit', id: exId, approve: true });
  assert.equal(cara.last('reviewed').approved, true);
  assert.ok(m.galleryFor('dan').unmissed.some((e) => e.id === exId));
  assert.ok(alice.last('exhibit_approved'));

  // Bob leaves a candle, Cara presses "me too", Dan leaves a biscuit -> 3 unique guards = LOVED idea!
  m.hear(bob, { t: 'offer', id: exId, item: 'candle' });
  assert.equal(bob.last('offered').ok, true);
  assert.equal(bob.last('offered').offerings.candle, 1);

  m.hear(cara, { t: 'me_too', id: exId });
  assert.equal(cara.last('me_too_ack').ok, true);
  assert.ok(cara.last('me_too_ack').wings.umbrella >= WING_THRESHOLD, 'umbrella wing formed!');

  m.hear(dan, { t: 'offer', id: exId, item: 'biscuit' });
  assert.equal(dan.last('offered').ok, true);

  assert.ok(events.some((e) => e.kind === 'loved' && e.id === 'alice' && e.target === LOVED));

  // Only the owner can press "Found it!" and ring the whole museum's bell
  m.hear(bob, { t: 'found_it', id: exId });
  assert.equal(bob.last('found_ack').ok, false);

  m.hear(alice, { t: 'found_it', id: exId });
  assert.equal(alice.last('found_ack').ok, true);
  assert.equal(bob.last('museum_bell')?.id, exId);
  assert.equal(m.viewExhibit(m.findExhibit(exId)).label, FOUND_LABEL);

  // Persistence round-trip keeps exhibits, offerings, wings, and found status
  const restored = new Museum({ saved: m.pack() });
  const rEx = restored.findExhibit(exId);
  assert.ok(rEx);
  assert.equal(rEx.found, true);
  assert.equal(rEx.offerings.candle, 1);
  assert.equal(rEx.offerings.biscuit, 1);
  assert.equal(rEx.meTooBy.length, 1);
});
