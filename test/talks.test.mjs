// Unit tests for conversations, memory callbacks, fridge art, quiet/reopen arc,
// four grown-up paths, Age 22 returning question, and Her Chair chat privacy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUESTIONS,
  GROWN_UPS,
  GROWN_UP_IDS,
  createMemory,
  pickMatchTalks,
  buildAge22Talk,
  recordReply,
  recordNeverMind,
  resolveGrownUp,
  doorTalkLineForAge,
} from '../public/talks.mjs';
import { makeDoorMark } from '../public/matches.mjs';
import { TIN } from '../public/tin.mjs';
import { cleanMatch, replay } from '../public/replay.mjs';
import { Chair } from '../public/chair.mjs';
import { herLayout } from '../public/herside.mjs';
import { Sound } from '../public/sound.mjs';

const quietSound = Object.fromEntries(Object.getOwnPropertyNames(Sound.prototype).map((k) => [k, () => {}]));

test('question bank has at least 40 base questions across all four childhood ages, each with 3 replies', () => {
  const base = QUESTIONS.filter((q) => !q.requiresAnyTag);
  const callbacks = QUESTIONS.filter((q) => q.requiresAnyTag);
  assert.ok(base.length >= 40, `expected >= 40 base questions, got ${base.length}`);
  assert.ok(callbacks.length >= 6, `expected >= 6 callbacks, got ${callbacks.length}`);

  for (const age of [6, 9, 13, 17]) {
    const forAge = base.filter((q) => q.age === age);
    assert.ok(forAge.length >= 10, `expected >= 10 base questions for age ${age}`);
  }

  for (const q of QUESTIONS) {
    assert.equal(q.replies.length, 3, q.id + ' has 3 replies');
    const tones = new Set(q.replies.map((r) => r.tone));
    assert.deepEqual([...tones].sort(), ['dodge', 'honest', 'silly'], q.id + ' has silly, honest, dodge');
    for (const rp of q.replies) {
      assert.ok(rp.label.length > 0 && rp.label.length <= 44, `${q.id} reply label concise: ${rp.label}`);
      assert.ok(rp.doorLine.length > 0, `${q.id} has doorLine`);
      assert.ok(GROWN_UP_IDS.includes(rp.path), `${q.id} has valid grown-up path`);
      assert.ok(rp.echo22Back.length > 0, `${q.id} has Age 22 echo back line`);
    }
  }
});

test('different childhoods draw fresh questions when recent IDs are supplied', () => {
  const mem1 = createMemory(101);
  const draw1 = pickMatchTalks(mem1, 6, []).queue;
  assert.equal(draw1.length, 2);

  const mem2 = createMemory(202);
  const draw2 = pickMatchTalks(mem2, 6, draw1.map((q) => q.id)).queue;
  assert.equal(draw2.length, 2);
  assert.ok(draw2.every((q) => !draw1.some((a) => a.id === q.id)), 'avoids recently asked questions');
});

test('answers pin fridge drawings, unlock callbacks in later years, and return in your own words at 22', () => {
  const mem = createMemory(42);
  const wormQ = QUESTIONS.find((q) => q.id === 'a6_worms');
  const res6 = recordReply(mem, 6, wormQ, 0, 'Grandpa');
  assert.equal(res6.face, 'snort');
  assert.equal(res6.doorLine, 'Worms have VERY long grandmas.');
  assert.deepEqual(res6.pinnedArt, { art: 'worm_bonnet', atAge: 6 });
  assert.equal(mem.fridgeArts[0].art, 'worm_bonnet');

  // Age 9 draws the worm poster callback!
  const draw9 = pickMatchTalks(mem, 9, []).queue;
  assert.equal(draw9[0].id, 'cb9_worms');

  // Age 9 Maya question -> honest reply unlocks Age 13 "I called Maya. Like you said."
  const mayaQ = QUESTIONS.find((q) => q.id === 'a9_maya');
  recordReply(mem, 9, mayaQ, 0, 'Grandpa');
  const draw13 = pickMatchTalks(mem, 13, []).queue;
  assert.equal(draw13[0].id, 'cb13_maya');
  assert.match(draw13[0].ask, /I called Maya/);

  // Age 22 returning question echoes back what you told her at 6!
  const talk22 = buildAge22Talk(mem, 'Grandpa');
  assert.equal(talk22.age, 22);
  assert.equal(talk22.replies.length, 3);
  assert.match(talk22.replies[0].react, /Very long ones, in little bonnets/);
  assert.equal(doorTalkLineForAge(mem, 6), 'Worms have VERY long grandmas.');
});

test('too many "...never mind." moments make her quieter at 17, and one good answer opens her up again', () => {
  const mem = createMemory(7);
  const q6 = QUESTIONS.find((q) => q.id === 'a6_old');
  const q9 = QUESTIONS.find((q) => q.id === 'a9_maya');

  recordNeverMind(mem, 6, q6);
  assert.equal(mem.isQuiet, false);
  recordNeverMind(mem, 9, q9);
  assert.equal(mem.isQuiet, true);
  assert.equal(doorTalkLineForAge(mem, 6), '…never mind.');

  // At 17, she starts with only 1 conversation + 1 reserve!
  const draw17 = pickMatchTalks(mem, 17, []);
  assert.equal(draw17.queue.length, 1);
  assert.ok(draw17.reserve, 'second talk held in reserve while quiet');

  // One good answer opens her right back up!
  const ans = recordReply(mem, 17, draw17.queue[0], 0, 'Grandma');
  assert.equal(ans.justReopened, true);
  assert.equal(mem.isQuiet, false);
});

test('all four grown-ups are distinct and reachable from conversation answers', () => {
  const coats = new Set();
  const photos = new Set();
  for (const id of GROWN_UP_IDS) {
    const mem = createMemory(5);
    const matching = QUESTIONS.filter((q) => !q.requiresAnyTag && q.replies.some((r) => r.path === id)).slice(0, 3);
    assert.ok(matching.length >= 3, 'enough questions lean toward ' + id);
    for (const q of matching) {
      const idx = q.replies.findIndex((r) => r.path === id);
      recordReply(mem, q.age, q, idx, 'Grandma');
    }
    const grown = resolveGrownUp(mem);
    assert.equal(grown.id, id);
    coats.add(grown.coatColor);
    photos.add(grown.gradPhoto);

    const mark22 = makeDoorMark({
      chapterIndex: 4,
      gp: 'Grandma',
      outcome: 'call_out',
      talkLine: 'Worms have VERY long grandmas.',
      grownUp: grown,
    });
    assert.equal(mark22.grownUp, id);
    assert.equal(mark22.talkLine, 'Worms have VERY long grandmas.');
    assert.ok(mark22.doodles.includes(grown.doodle));
  }
  assert.equal(coats.size, 4, 'all 4 grown-ups wear distinct coats');
  assert.equal(photos.size, 4, 'all 4 grown-ups have distinct graduation photos');
});

test('Age 22 still has a warm fallback talk if player stayed quiet all childhood', () => {
  const mem = createMemory(99);
  recordNeverMind(mem, 6, QUESTIONS[0]);
  recordNeverMind(mem, 9, QUESTIONS[10]);
  recordNeverMind(mem, 13, QUESTIONS[20]);
  const talk22 = buildAge22Talk(mem, 'Grandpa');
  assert.equal(talk22.age, 22);
  assert.equal(talk22.replies.length, 3);
  assert.match(talk22.replies[0].react, /Grandpa/);
});

test('Her Chair chat event carries no text and only shows that you two were chatting', () => {
  const raw = JSON.parse(JSON.stringify(TIN[0]));
  raw.ev.unshift({ k: 'chat', d: 6, text: 'Do worms have grandmas?', secret: 'Grandpa' });
  const cleaned = cleanMatch(raw);
  assert.deepEqual(cleaned.ev[0], { k: 'chat', d: 6 });
  assert.ok(!/worms|secret/.test(JSON.stringify(cleaned)), 'no conversation text survives cleanMatch');

  const g = replay(cleaned, { strict: true });
  assert.equal(g.beats[0].k, 'chat');

  const L = herLayout(1100, 720, 6);
  const c = new Chair(cleaned, { sound: quietSound });
  let sawChat = false;
  for (let i = 0; i < 600; i++) {
    c.step(1 / 30, L);
    if (c.view.caption === 'You two were chatting.') {
      sawChat = true;
      assert.equal(c.view.speech, '“…”');
      assert.equal(c.view.mine, '“…”');
      break;
    }
  }
  assert.equal(sawChat, true, 'chair playback shows anonymous chatting pause');
});
