// Unit tests for catalog, passenger interactions, tug-of-war doors, weight/awkwardness
// drops, floor builder sanitization, replays, and ballot rewards.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAR_BY_ID, MAX_WEIGHT, evaluatePair, formatTiles, sanitizeBlueprint,
} from '../public/catalog.mjs';
import { Building, DELIVERIES_FOR_VOTE, FLOOR_FOR_IDEA } from '../public/building.mjs';

function makeClient(id, name) {
  const sent = [];
  return { id, name, sent, send(m) { sent.push(m); }, last(t) { return [...sent].reverse().find((x) => x.t === t); } };
}

test('sanitizeBlueprint enforces allowlists and safe word tiles only', () => {
  const bp = sanitizeBlueprint({
    room: 'evil_script',
    floorMat: 'carpet',
    light: 'strobe',
    objects: ['photocopier', 'bad_obj', 'photocopier', 'palm_tree', 'disco_ball', 'piano'],
    sound: 'frogs',
    char: 'walrus',
    item: 'tie',
    tiles: ['Going up?', '<script>alert(1)</script>', 'my walrus', 'is late.', 'extra1', 'extra2'],
  });
  assert.equal(bp.room, 'swamp'); // fell back to valid default
  assert.equal(bp.floorMat, 'carpet');
  assert.deepEqual(bp.objects, ['photocopier', 'palm_tree', 'disco_ball']); // deduped & capped at 3
  assert.deepEqual(bp.tiles, ['Going up?', 'my walrus', 'is late.']); // unsafe tile stripped
  assert.equal(formatTiles(bp.tiles), 'Going up? my walrus is late.');
});

test('passenger pair interactions match prompt comedy rules', () => {
  const goat = { uid: 1, slot: 1, char: 'goat', item: 'taxes', mood: 'neutral', itemRuined: false };
  const bride = { uid: 2, slot: 2, char: 'bride', item: 'bouquet', mood: 'neutral', itemRuined: false };
  const eat = evaluatePair(goat, bride);
  assert.equal(eat?.kind, 'bad');
  assert.match(eat.label, /Goat ate.*Bouquet/i);

  // Moving bride far away cancels the goat interaction
  assert.equal(evaluatePair(goat, { ...bride, slot: 5 }), null);

  // Tuba makes baby cry within 2 slots
  const tuba = { uid: 3, slot: 0, char: 'tuba', item: 'tuba_horn', mood: 'neutral' };
  const baby = { uid: 4, slot: 2, char: 'baby', item: 'cake', mood: 'neutral' };
  const cry1 = evaluatePair(tuba, baby);
  assert.equal(cry1?.effect, 'cry_target');

  // Crying baby makes walrus cry
  const cryingBaby = { ...baby, mood: 'crying' };
  const walrus = { uid: 5, slot: 3, char: 'walrus', item: 'tie', mood: 'neutral' };
  const cry2 = evaluatePair(cryingBaby, walrus);
  assert.equal(cry2?.effect, 'cry_target');
  assert.match(cry2.label, /Walrus cry/i);

  // BBQ melts Ice Sculpture
  const bbq = { uid: 6, slot: 1, char: 'bbq', item: 'grill_pan', mood: 'neutral' };
  const ice = { uid: 7, slot: 3, char: 'ice', item: 'goldfish', mood: 'neutral', melted: false };
  const melt = evaluatePair(bbq, ice);
  assert.equal(melt?.effect, 'melt_target');

  // Clown cheers up Baby (soothing combo!)
  const clown = { uid: 8, slot: 1, char: 'clown', item: 'sax', mood: 'neutral' };
  const cheer = evaluatePair(clown, cryingBaby);
  assert.equal(cheer?.kind, 'good');
  assert.equal(cheer?.effect, 'calm_target');
});

test('solo ride: hold open boards passenger, swap separates trouble, get off banks tips and unlocks floor builder', () => {
  const reports = [];
  let t = 1000;
  const b = new Building({ report: (k, d) => reports.push({ k, ...d }), now: () => t });
  const c = makeClient('p1', 'MARTA');
  b.join(c);
  b.identify(c, 'p1', 'MARTA');

  // Cannot build floor before first ride
  b.hear(c, { t: 'save_floor', blueprint: { room: 'beach' } });
  assert.equal(b.floors.length, 0);

  // Start solo ride (departs immediately)
  b.hear(c, { t: 'board' });
  assert.equal(b.rides.size, 1);

  // Ascend to Floor 1 (Swamp + Walrus)
  for (let i = 0; i < 40; i++) b.tick(0.1);
  let snap = c.last('ride');
  assert.equal(snap.phase, 'doors_open');
  assert.equal(snap.floor, 1);
  assert.equal(snap.waiting.char, 'walrus');

  // Hold open to let Walrus board
  b.hear(c, { t: 'door', action: 'open', held: true, tap: true });
  for (let i = 0; i < 20; i++) b.tick(0.1);
  snap = c.last('ride');
  assert.equal(snap.passengers.length, 1);
  assert.equal(snap.passengers[0].char, 'walrus');
  assert.equal(snap.weight, CHAR_BY_ID.walrus.weight);

  // Swap Walrus from his slot to slot 0
  const fromSlot = snap.passengers[0].slot;
  b.hear(c, { t: 'swap', a: fromSlot, b: 0 });
  assert.equal(c.last('ride').passengers[0].slot, 0);

  // Get off at Floor 1 to finish first ride & unlock floor builder
  b.hear(c, { t: 'get_off' });
  const ended = c.last('ride_end');
  assert.equal(ended.outcome, 'banked');
  assert.equal(ended.unlockedFloor, true);

  // Now build permanent Floor 1!
  b.hear(c, {
    t: 'save_floor',
    blueprint: {
      room: 'beach', floorMat: 'carpet', light: 'sunset',
      objects: ['photocopier', 'palm_tree'], sound: 'copier',
      char: 'goat', item: 'bouquet', tiles: ['Hold the door!', 'this goat', 'is late.'],
    },
  });
  assert.equal(b.floors.length, 1);
  assert.equal(b.floors[0].floorNum, 1);
  assert.equal(b.floors[0].ownerName, 'MARTA');

  // Second player rides and slams the door on MARTA's goat -> records replay moment!
  const c2 = makeClient('p2', 'PIP');
  b.join(c2);
  b.identify(c2, 'p2', 'PIP');
  b.hear(c2, { t: 'board', solo: true });
  for (let i = 0; i < 40; i++) b.tick(0.1);
  assert.equal(c2.last('ride').floorData.ownerName, 'MARTA');
  // Hammer close to slam doors in the goat's face!
  for (let i = 0; i < 8; i++) b.hear(c2, { t: 'door', action: 'close', held: true, tap: true });
  b.tick(0.1);
  assert.equal(b.floors[0].moments.length, 1);
  assert.equal(b.floors[0].moments[0].action, 'slammed');
  assert.deepEqual(b.floors[0].moments[0].slammedBy, ['PIP']);

  // MARTA's lobby snapshot now includes the unseen replay moment!
  const lobbySnap = b.lobbySnapshot(c);
  assert.equal(lobbySnap.me.unseenMoments.length, 1);
});

test('multiplayer door tug-of-war, overweight screaming drop updates Lobby Record with exact culprit', () => {
  const b = new Building();
  const c1 = makeClient('p1', 'ALEX');
  const c2 = makeClient('p2', 'SAM');
  b.join(c1); b.identify(c1, 'p1', 'ALEX');
  b.join(c2); b.identify(c2, 'p2', 'SAM');

  // Both board the same cab
  b.hear(c1, { t: 'board' });
  b.hear(c2, { t: 'board' });
  b.hear(c1, { t: 'depart' });
  assert.equal(b.rides.size, 1);
  const ride = [...b.rides.values()][0];
  assert.equal(ride.riders.length, 2);

  // Reach Floor 1 & trigger tug-of-war (ALEX holds open, SAM slams close)
  for (let i = 0; i < 40; i++) b.tick(0.1);
  b.hear(c1, { t: 'door', action: 'open', held: true, tap: true });
  b.hear(c2, { t: 'door', action: 'close', held: true, tap: true });
  assert.equal(ride.openedBy.includes('ALEX'), true);
  assert.equal(ride.slammedBy.includes('SAM'), true);

  // Simulate Goat + Bride adjacent causing critical awkwardness drop
  ride.passengers = [
    { uid: 1, slot: 1, char: 'goat', item: 'taxes', weight: 45, dest: 9, tip: 25, fromFloor: 1, mood: 'neutral' },
    { uid: 2, slot: 2, char: 'bride', item: 'bouquet', weight: 60, dest: 9, tip: 30, fromFloor: 2, mood: 'neutral', itemRuined: false },
  ];
  ride.recalcWeight();
  ride.awkward = 90;
  for (let i = 0; i < 25; i++) b.tick(0.1);
  assert.equal(ride.phase, 'dropping');
  assert.match(b.record.endedBy, /Goat eating.*Bouquet/i);
  assert.equal(b.record.floor, 1);
  assert.equal(b.record.char, 'goat');

  // Finish the drop back to Lobby
  for (let i = 0; i < 36; i++) b.tick(0.1);
  assert.equal(b.rides.size, 0);
  assert.equal(c1.last('ride_end').outcome, 'dropped');
  assert.equal(c2.last('ride_end').outcome, 'dropped');
});

test('ballot rewards: 3 deliveries grant vote and reaching Floor 10 grants idea', () => {
  const reports = [];
  const b = new Building({ report: (k, d) => reports.push({ k, ...d }) });
  const c = makeClient('p9', 'NORA');
  b.join(c); b.identify(c, 'p9', 'NORA');

  for (let i = 0; i < DELIVERIES_FOR_VOTE; i++) b.onDelivery(c);
  assert.ok(reports.some((r) => r.k === 'vote' && r.id === 'p9'));

  b.onReachedFloor(c, FLOOR_FOR_IDEA);
  assert.ok(reports.some((r) => r.k === 'idea' && r.id === 'p9'));
  assert.equal(b.players.p9.owedIdea, true);
});
