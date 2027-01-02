// Putting forbidden baggage right at the counter, 40-gram letters, audit, and dawn readers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PEOPLE, REGULARS } from '../public/people.mjs';
import { KINDS } from '../public/kinds.mjs';
import { audit, deal, fmtKg, fmtMass, plan, verdict } from '../public/shift.mjs';
import { letter, restore, snapshot } from '../public/mail.mjs';
import { readCard } from '../public/cards.mjs';
import { layout } from '../public/booth.mjs';
import { Pen, dice } from '../public/ink.mjs';
import { recorder } from '../tools/recorder.mjs';
import { openPage } from '../tools/fakedom.mjs';

const solo = (id, seed = 5) => deal({ seed, who: [id], guests: [], mine: null })[0];
const ids = (trip, test) => new Set(trip.things.filter(test).map((o) => o.id));

test('every regular with forbidden baggage has a mendable arc whose unlocking memory varies across shifts', () => {
  assert.equal(KINDS.letter.kg, 0.04);
  assert.equal(fmtKg(6.7), '6.7');
  assert.equal(fmtKg(6.74), '6.74');
  assert.equal(fmtMass(0.04), '40 g');
  assert.equal(fmtMass(0.1), '0.1 kg');

  for (const id of REGULARS) {
    const p = PEOPLE[id];
    if (p.dog) { assert.equal(p.mend, undefined); continue; }
    assert.ok(p.mend, id + ' should have a mendable arc');
    assert.ok(p.mend.quiet && p.mend.ps && p.mend.reader, id + ' metadata');
    const multi = p.things.length > 2;
    assert.ok(p.mend.keys.length >= (multi ? 3 : 1), id + ' candidate count');
    const seenKeys = new Set();
    for (let seed = 1; seed <= 60; seed++) {
      const t = solo(id, seed);
      const target = t.things.find((o) => o.mend);
      if (target) {
        assert.equal(target.ban, p.mend.ban, id);
        assert.equal(target.letterId, target.id + '.letter', id);
        const keyThing = t.things.find((o) => o.id === target.mend.keyId);
        assert.ok(keyThing && !keyThing.ban && !keyThing.within, id + ' valid key item');
        seenKeys.add(keyThing.name);
      }
    }
    assert.ok(seenKeys.size >= (multi ? 3 : 1), `${id} should vary unlocking memory across shifts (saw ${seenKeys.size})`);
  }
});

test('server audit and dawn postcards handle 40g mended letters and reject tampering', () => {
  const night = plan({ met: [], roll: dice(4) });
  const trips = deal(night);
  const finch = trips[0];
  const ban = finch.things.find((o) => o.mend);
  assert.ok(ban);
  const bags = trips.map((t, i) => {
    const heart = [...ids(t, (o) => o.heart)];
    return i === 0 ? [...heart, ban.letterId] : heart;
  });
  const res = audit(night, bags);
  assert.equal(res[0].how, 'good');
  assert.equal(res[0].mended, true);
  assert.equal(res[0].kg, 0.14);
  assert.ok(!res[0].left.includes(ban.kind), 'mended ban does not go onto the mountain');
  assert.equal(verdict(finch, new Set(bags[0])).mended, true);

  // Cannot keep both the forbidden object and its unfolded letter
  const both = bags.map((b, i) => (i === 0 ? [...b, ban.id] : b));
  assert.throws(() => audit(night, both), /already put right/);
  // Cannot fabricate a letter for a traveller without a mendable ban (dog at slot 1)
  const fake = bags.map((b, i) => (i === 1 ? [...b, '1.ban.letter'] : b));
  assert.throws(() => audit(night, fake), /never in there/);

  // Dawn postcard rendering & pin persistence for every mendable regular
  const c = recorder(), p = new Pen(c);
  for (const id of REGULARS) {
    if (PEOPLE[id].dog) continue;
    const t = Array.from({ length: 40 }, (_, k) => solo(id, k + 1)).find((tr) => tr.things.some((o) => o.mend));
    assert.ok(t, id + ' dealt mendable');
    const b = t.things.find((o) => o.mend);
    const keepGood = new Set([...ids(t, (o) => o.heart), b.letterId]);
    const keepPolite = new Set([b.letterId]);
    const cardGood = letter(t, keepGood);
    const cardPolite = letter(t, keepPolite);
    assert.equal(cardGood.how, 'good');
    assert.equal(cardGood.mended, true);
    assert.ok(cardGood.ps.includes(b.mend.ps), id);
    assert.equal(cardGood.kg, Math.round((t.things.find((o) => o.heart).kg + 0.04) * 100) / 100);
    assert.equal(cardPolite.how, 'polite');
    assert.equal(cardPolite.mended, true);
    assert.equal(cardPolite.kg, 0.04);

    // Pin roundtrip preserves mended flag
    const snap = snapshot(cardGood);
    assert.equal(snap.mended, true);
    const [restored] = restore(JSON.parse(JSON.stringify([snap])));
    assert.equal(restored.mended, true);
    assert.equal(restored.kg, cardGood.kg);

    for (const card of [cardGood, cardPolite]) {
      for (const [w, h] of [[390, 700], [844, 390], [1280, 720]]) {
        c.ops.length = 0;
        readCard(p, layout(w, h), card, 2, 1);
        assert.equal(c.depth(), 0);
        const written = c.ops.filter((o) => o[0] === 'fillText').map((o) => o[1]).join(' ');
        assert.ok(written.includes(fmtKg(card.kg)), `${id} postmark kg`);
        assert.ok(written.includes('P.S. ' + card.ps), `${id} P.S.`);
      }
    }
  }
});

test('at the counter: quiet whisper, first attempt clue, wrong object story, and unfolding into a 40g letter', async () => {
  globalThis.WebSocket = class { constructor() { this.readyState = 0; } };
  const page = openPage({ width: 1280, height: 720 });
  const { probe } = await import('../public/app.mjs?mend');
  const { S } = probe;
  const px = (x, y) => [probe.L.ox + x * probe.L.scale, probe.L.oy + y * probe.L.scale];
  const dragTo = async (b, to, hold = 12) => {
    S.bench.world.bodies.sort((a, o) => Number(a === b) - Number(o === b));
    const from = [b.x, b.y];
    page.finger('down', ...px(...from));
    assert.equal(S.bench.held, b, 'grabbed ' + b.thing.name);
    for (let i = 1; i <= 16; i++) {
      page.finger('move', ...px(from[0] + (to[0] - from[0]) * i / 16, from[1] + (to[1] - from[1]) * i / 16));
      await page.pump(1);
    }
    await page.pump(hold);
    page.finger('up', ...px(...to));
    await page.pump(2);
  };

  page.el('go').click();
  await page.pump(190);
  page.tap(...px(probe.L.cx, probe.L.rim + 50));
  await page.pump(45);
  assert.equal(S.mode, 'work');
  assert.equal(S.trip.id, 'finch');

  // Uncover Opal's grudge from the socks
  const socks = [...S.bench.bodies.values()].find((b) => b.thing.kind === 'socks');
  S.bench.tap(socks);
  await page.pump(45);
  const ban = S.bench.things.find((o) => o.mend);
  assert.ok(ban);
  const banBody = () => S.bench.bodies.get(ban.id);
  assert.ok(banBody());

  // Start dragging it left toward the tray -> quiet line & open hands
  S.bench.world.bodies.sort((a, o) => Number(a === banBody()) - Number(o === banBody()));
  const b0 = banBody();
  page.finger('down', ...px(b0.x, b0.y));
  page.finger('move', ...px(probe.L.cx - 120, probe.L.rim - 10));
  await page.pump(28);
  assert.equal(S.counter.quieted, true);
  assert.equal(S.says[0].text, ban.mend.quiet);
  assert.ok(S.hand > 0.5, 'open hands rise at the counter');

  // Slide it up to Opal's open hands -> first attempt clue, then back it comes just as heavy
  for (let i = 1; i <= 12; i++) {
    page.finger('move', ...px(probe.L.cx - 120 + (probe.L.hands[0] - (probe.L.cx - 120)) * i / 12, probe.L.rim - 10 + (probe.L.hands[1] - (probe.L.rim - 10)) * i / 12));
    await page.pump(1);
  }
  assert.equal(S.handNear, true);
  page.finger('up', ...px(...probe.L.hands));
  await page.pump(35);
  assert.equal(S.counter.phase, 'trying');
  assert.equal(S.says[0].text, ban.mend.first);
  await page.pump(95);
  assert.equal(S.counter.phase, 'idle');
  assert.equal(S.counter.tried, true);
  assert.ok(banBody(), 'back it comes into the suitcase');

  // Slide the ban back into her hands -> she holds it waiting for a memory object
  await dragTo(banBody(), probe.L.hands, 10);
  await page.pump(10);
  assert.equal(S.counter.phase, 'holding');
  assert.ok(!S.bench.kept().has(ban.id));

  // Cannot stamp while she is still holding it — returns it to the case
  page.tap(...px(...probe.L.stamp));
  await page.pump(30);
  assert.equal(S.stamp, 0);
  assert.equal(S.counter.phase, 'idle');
  assert.ok(banBody());

  // Place back in holding, then hand a WRONG object -> draws out more of the story & keeps holding
  await dragTo(banBody(), probe.L.hands, 10);
  assert.equal(S.counter.phase, 'holding');
  const wrongBody = [...S.bench.bodies.values()].find((b) => !b.thing.ban && b.thing.id !== ban.mend.keyId && !b.thing.heart);
  assert.ok(wrongBody);
  await dragTo(wrongBody, probe.L.hands, 8);
  await page.pump(38);
  assert.equal(S.counter.phase, 'pairing');
  assert.ok(S.says[0].text.length > 5, 'wrong object draws out story');
  await page.pump(90);
  assert.equal(S.counter.phase, 'holding');
  assert.ok(S.bench.bodies.has(wrongBody.thing.id), 'wrong object returned');

  // Hand the UNLOCKING memory object -> resolution & unfolds into a 40g legal letter!
  const keyBody = S.bench.bodies.get(ban.mend.keyId);
  assert.ok(keyBody, 'unlocking memory is in the case');
  await dragTo(keyBody, probe.L.hands, 8);
  await page.pump(38);
  assert.equal(S.counter.phase, 'pairing');
  assert.equal(S.says[0].text, ban.mend.solve);
  await page.pump(95);
  assert.equal(S.counter.done, true);
  assert.equal(S.counter.phase, 'idle');
  assert.ok(S.spark > 0, 'unfolding sparkle');
  const letterObj = S.bench.things.find((o) => o.mended);
  assert.ok(letterObj, 'small letter created');
  assert.equal(letterObj.id, ban.letterId);
  assert.equal(letterObj.kg, 0.04);
  assert.equal(letterObj.ban, '');
  assert.ok(!S.bench.things.some((o) => o.id === ban.id), 'old ban replaced');
  await page.pump(60);
  assert.ok(S.bench.kept().has(letterObj.id), 'small letter settled into suitcase');

  // Listening to the unfolded letter is free even at 0 listens remaining
  S.ears = 0;
  const letterBody = S.bench.bodies.get(letterObj.id);
  await dragTo(letterBody, probe.L.ear, 30);
  assert.ok(S.story, 'letter can be read at the ear for free');
  assert.equal(S.story.text, ban.mend.note);
  assert.equal(S.ears, 0);
  assert.equal(probe.error, undefined);
});

test('shortcut flow works on twins and Gerald Plinth (dragging memory directly after first attempt)', async () => {
  globalThis.WebSocket = class { constructor() { this.readyState = 0; } };
  const page = openPage({ width: 390, height: 700 });
  const { probe } = await import('../public/app.mjs?mend2');
  const { S } = probe;
  const px = (x, y) => [probe.L.ox + x * probe.L.scale, probe.L.oy + y * probe.L.scale];
  const dragTo = async (b, to, hold = 10) => {
    S.bench.world.bodies.sort((a, o) => Number(a === b) - Number(o === b));
    const from = [b.x, b.y];
    page.finger('down', ...px(...from));
    for (let i = 1; i <= 14; i++) {
      page.finger('move', ...px(from[0] + (to[0] - from[0]) * i / 14, from[1] + (to[1] - from[1]) * i / 14));
      await page.pump(1);
    }
    await page.pump(hold);
    page.finger('up', ...px(...to));
    await page.pump(2);
  };

  page.el('go').click();
  await page.pump(190);
  // Jump to Gerald Plinth (binder + parking ticket)
  const night = { seed: 11, who: ['plinth', 'twins', 'finch', 'dog', 'wren'], guests: [], mine: null };
  S.trips = deal(night);
  S.i = -1;
  // Trigger Plinth arrival via gate finish
  S.mode = 'gate'; S.clock = 99; S.trip = S.trips[0];
  await page.pump(10);
  assert.equal(S.trip.id, 'plinth');
  await page.pump(80);
  page.tap(...px(probe.L.cx, probe.L.rim + 50));
  await page.pump(45);
  assert.equal(S.mode, 'work');
  const binder = S.bench.things.find((o) => o.mend);
  assert.equal(binder.kind, 'binder');
  assert.equal(S.bench.weight, 7.5);
  // Offer binder -> first attempt -> back it comes
  await dragTo(S.bench.bodies.get(binder.id), probe.L.hands, 10);
  await page.pump(130);
  assert.equal(S.counter.tried, true);
  assert.equal(S.counter.phase, 'idle');
  // Now drag the parking ticket directly to Plinth's hands (shortcut!)
  const ticket = S.bench.bodies.get(binder.mend.keyId);
  await dragTo(ticket, probe.L.hands, 10);
  await page.pump(140);
  assert.equal(S.counter.done, true);
  await page.pump(60);
  // 7.4kg binder became 0.04kg letter -> total suitcase is now 0.14 kg!
  assert.equal(S.bench.weight, 0.14);
  // Stamp passes cleanly without leaning!
  page.tap(...px(...probe.L.stamp));
  await page.pump(10);
  assert.ok(S.stamp > 0);
  assert.equal(probe.error, undefined);
});
