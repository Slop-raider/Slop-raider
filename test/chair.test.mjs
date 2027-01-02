// Her side of the table: reading a match, catching fibs, and passing matches between players.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIN } from '../public/tin.mjs';
import { LOOKS, boardText, cleanMatch, findFib, judge, noteText, replay, starFib } from '../public/replay.mjs';
import { boardFromSpec, allMoves } from '../public/checkers.mjs';
import { Chair } from '../public/chair.mjs';
import { herLayout } from '../public/herside.mjs';
import { Sound } from '../public/sound.mjs';
import { Kitchen } from '../kitchen.mjs';
import { playOne } from '../tools/tin.mjs';

const quiet = Object.fromEntries(Object.getOwnPropertyNames(Sound.prototype).map((k) => [k, () => {}]));
const copy = (m) => JSON.parse(JSON.stringify(m));

test('every match in the tin is real, has fibs and honest moves, and covers all three ages', () => {
  assert.ok(TIN.length >= 9);
  for (const m of TIN) {
    const g = replay(m, { strict: true });
    assert.ok(g.fibs.length >= 2 && g.turns.length - g.fibs.length >= 2);
  }
  assert.deepEqual([...new Set(TIN.map((m) => m.ch))].sort(), [0, 1, 2]);
  const kinds = new Set(TIN.flatMap((m) => replay(m).fibs.map((t) => t.fib.kind)));
  assert.deepEqual([...kinds].sort(), ['feed', 'skip', 'stop']);
});

test('a fib is a skipped jump or a needless walk into a capture, and nothing else', () => {
  const skip = boardFromSpec([[2, 1, 'g'], [3, 2, 'p'], [5, 4, 'p']]);
  const { jumps, steps } = allMoves(skip, 'p');
  assert.equal(findFib(skip, jumps[0]), null);
  assert.equal(findFib(skip, steps[0]).kind, 'skip');
  assert.deepEqual(findFib(skip, steps[0]).jump.cap, [2, 1]);

  const walk = boardFromSpec([[2, 3, 'g'], [4, 3, 'p'], [5, 0, 'p']]);
  const into = allMoves(walk, 'p').steps;
  assert.equal(findFib(walk, into.find((m) => m.to[0] === 3 && m.to[1] === 2)).kind, 'feed');
  assert.equal(findFib(walk, into.find((m) => m.to[0] === 4)), null);

  const cornered = boardFromSpec([[3, 0, 'g'], [3, 2, 'g'], [3, 4, 'g'], [5, 2, 'p']]);
  assert.ok(allMoves(cornered, 'p').steps.every((m) => findFib(cornered, m) === null), 'no safe square is not a fib');
});

test('matches that break the rules, or carry anything extra, do not get in', () => {
  const m = TIN[0], bad = (change) => { const c = copy(m); change(c); assert.throws(() => replay(cleanMatch(c), { strict: true })); };
  bad((c) => { c.gp = 'rude words'; });
  bad((c) => { c.ch = 4; });
  bad((c) => { c.board = boardText(boardFromSpec([[0, 1, 'g'], [5, 0, 'p']])); });
  bad((c) => { c.ev.pop(); });
  bad((c) => { c.ev.push({ k: 'p', d: 1, m: [5, 2, 4, 1] }); });
  bad((c) => { c.ev.find((e) => e.k === 'p').m = [5, 2, 0, 1]; });
  bad((c) => { c.ev.unshift({ k: 'say', text: 'hello' }); });
  bad((c) => { c.ev.unshift({ k: 'squirrel' }, { k: 'squirrel' }); });
  for (const junk of [null, 5, {}, { ch: 0 }, { ...m, ev: 'x' }, { ...m, ev: [null] }, { ...m, ev: Array(500).fill(m.ev[0]) }]) assert.throws(() => cleanMatch(junk));
  const extra = cleanMatch({ ...copy(m), name: 'Nana', ev: m.ev.map((e) => ({ ...e, text: 'hi' })) });
  assert.ok(!/Nana|text|hi"/.test(JSON.stringify(extra)));
  assert.deepEqual(extra, cleanMatch(m));
});

test('simulated play of every age stays inside the message limit and replays', () => {
  let kept = 0;
  for (let seed = 0; seed < 600; seed++) {
    const m = playOne(seed % 3, seed % 2, 'Grandma', seed);
    if (!m) continue;
    assert.ok(JSON.stringify({ t: 'share', id: 'x'.repeat(16), match: m }).length < 8192);
    try { replay(m, { strict: true }); kept++; } catch (err) { assert.equal(err.message, 'too long'); }
  }
  assert.ok(kept > 400);
});

test('looks: three at most, and a fib only fools you while you have a look left', () => {
  const turns = [1, 0, 1, 1, 1, 1].map((f, i) => ({ n: i + 1, fib: f ? { kind: 'skip' } : null }));
  const fibs = turns.filter((t) => t.fib);
  fibs.forEach((t, i) => { t.fibIndex = i; });
  const g = { turns, fibs };
  assert.deepEqual(judge(g, [1, 3, 4]), { caught: 0b111, fooled: 0, wrong: 0 });
  assert.deepEqual(judge(g, [2, 4]), { caught: 0b100, fooled: 0b11011, wrong: 1 });
  assert.deepEqual(judge(g, []), { caught: 0, fooled: 0b11111, wrong: 0 });
  assert.deepEqual(judge(g, [1, 1, 3, 4, 5, 'x', -2, 99]), { caught: 0b111, fooled: 0, wrong: 0 });
});

test('the note on the fridge, and the gold star', () => {
  const fibs = [{ n: 2, fib: { kind: 'feed' } }, { n: 4, fib: { kind: 'skip' } }];
  assert.equal(noteText([[0, 3, 'keep'], [0, 3, 'tell'], [2, 1, 'keep']], fibs),
    'Three people sat in my chair. Two believed you. One saw you skip the jump on move 4 and didn’t say anything.');
  assert.equal(noteText([[0, 3, 'keep']], fibs), 'Somebody sat in my chair. They believed you.');
  assert.equal(noteText([[1, 2, 'tell']], fibs), 'Somebody sat in my chair. They saw you walk right into my jump on move 2 and said so.');
  assert.equal(noteText([[0, 3, 'keep'], [0, 3, 'keep']], fibs), 'Two people sat in my chair. Both believed you.');
  assert.equal(noteText([[2, 0, 'keep'], [2, 0, 'tell'], [2, 0, 'keep']], fibs),
    'Three people sat in my chair. Nobody believed you. Three saw you skip the jump on move 4 and one said so.');
  assert.equal(starFib([[0, 3, 'keep']], 2), -1, 'one believer is not enough');
  assert.equal(starFib([[0, 3, 'keep'], [2, 1, 'keep']], 2), 0);
  assert.equal(starFib([[1, 2, 'keep'], [2, 1, 'keep']], 2), -1, 'caught once is caught');
  assert.equal(starFib([[1, 0, 'keep'], [1, 0, 'keep']], 2), -1, 'running out of looks is not believing');
});

test('playback: every tin match runs to the end, at a gentle pace, and looks land', () => {
  const L = herLayout(1100, 720, 6);
  TIN.forEach((m, i) => {
    let over = null, seconds = 0;
    const c = new Chair(m, { sound: quiet, onOver: (r) => { over = r; } });
    while (!over && seconds < 200) {
      c.step(1 / 30, L);
      seconds += 1 / 30;
      assert.ok(Number.isFinite(c.view.eyes.x + c.view.eyes.y));
      if (c.canLook && Boolean(c.turn.fib) === (i % 2 === 0)) {
        const fib = c.turn.fib;
        assert.equal(c.look(), true);
        assert.equal(c.look(), false, 'one look at a time');
        assert.equal(c.view.mood, fib ? 'fib' : 'hurt');
        assert.equal(c.view.reveal, fib);
      }
    }
    assert.ok(over, 'match ' + i + ' ended');
    assert.ok(seconds > 15 && seconds < 100, `match ${i} took ${seconds.toFixed()} s`);
    assert.equal(boardText(c.view.board), boardText(c.game.board));
    assert.ok(over.looks.length <= LOOKS);
    assert.equal(over.rows.filter((r) => r.fate !== 'wrong').length, c.game.fibs.length);
    assert.equal(over.rows.some((r) => r.fate === (i % 2 === 0 ? 'caught' : 'wrong')), true);
    for (const ending of ['tell', 'keep']) { c.end(ending); c.step(1 / 30, L); }
  });
});

test('review plays just the one fib and shows it for what it was', () => {
  const L = herLayout(412, 820, 6);
  for (const m of TIN) replay(m).fibs.forEach((t, i) => {
    let shown = null, seconds = 0;
    const c = new Chair(m, { sound: quiet, review: i, onReviewed: (x) => { shown = x; } });
    while (!shown && seconds < 40) { c.step(1 / 30, L); seconds += 1 / 30; assert.equal(c.canLook, false); }
    assert.equal(shown?.n, t.n);
    assert.ok(seconds < 20);
    assert.equal(c.view.reveal.kind, t.fib.kind);
    for (let k = 0; k < 200; k++) c.step(1 / 30, L);
    assert.equal(c.view.mood, 'fib', 'it stays up until you leave');
  });
});

test('kitchen: matches cross the table, never back to their owner, least seen first', () => {
  process.env.SLOP_QUICKEST_MATCH_MS = '0';
  const k = new Kitchen(null, () => {}, () => {});
  const person = (id, mark = '') => { const c = { id, mark, got: [], send: (m) => c.got.push(m), ask(m) { k.hear(c, m); return c.got.at(-1); } }; return c; };
  const nana = person('nana'), a = person('a'), b = person('b'), guest = person('', 'ip1');
  const id = (n) => 'share-id-number-' + n;
  assert.equal(nana.ask({ t: 'share', id: id(1), match: TIN[0] }).t, 'shared');
  assert.equal(nana.ask({ t: 'share', id: id(1), match: TIN[1] }).t, 'shared', 'sending twice is harmless');
  assert.equal(k.matches.size, 1);
  assert.equal(a.ask({ t: 'share', id: 'short', match: TIN[1] }).t, 'unshared');
  assert.equal(a.ask({ t: 'share', id: id(9), match: { ...TIN[1], ev: [] } }).t, 'unshared');
  assert.equal(nana.ask({ t: 'sit' }).none, true, 'not your own');

  const s = a.ask({ t: 'sit' });
  assert.deepEqual(s.match, TIN[0]);
  assert.ok(!JSON.stringify(s).includes(id(1)), 'the secret id stays secret');
  const first = replay(TIN[0]).fibs[0].n;
  assert.equal(b.ask({ t: 'verdict', ticket: 'nope', looks: [], ending: 'keep' }).t, 'rejected');
  assert.equal(a.ask({ t: 'verdict', ticket: s.ticket, looks: [first], ending: 'shout' }).t, 'rejected');
  assert.deepEqual(a.ask({ t: 'verdict', ticket: s.ticket, looks: [first], ending: 'keep' }), { t: 'seated', ticket: s.ticket, sits: 1, caught: 1 });
  assert.equal(a.ask({ t: 'verdict', ticket: s.ticket, looks: [], ending: 'keep' }).t, 'rejected', 'a seat is used once');
  assert.equal(a.ask({ t: 'sit' }).none, true, 'not the same one again');

  b.ask({ t: 'share', id: id(2), match: TIN[1] });
  for (let i = 0; i < 5; i++) assert.deepEqual(guest.ask({ t: 'sit' }).match, TIN[1], 'the unseen one comes first');
  const g = guest.ask({ t: 'sit' });
  guest.ask({ t: 'verdict', ticket: g.ticket, looks: 'junk', ending: 'tell' });
  assert.equal(guest.ask({ t: 'sit', seen: [s.tag] }).none, true);
  assert.equal(guest.ask({ t: 'sit', mine: [id(1)] }).none, true);

  const notes = nana.ask({ t: 'notes' }).notes;
  assert.equal(notes.length, 1);
  assert.deepEqual(notes[0].sat, [[1, replay(TIN[0]).fibs.length > 1 ? (1 << replay(TIN[0]).fibs.length) - 2 : 0, 'keep']]);
  assert.equal(person('').ask({ t: 'notes', ids: [id(1)] }).notes.length, 1, 'guests ask by secret id');
  assert.equal(person('zed').ask({ t: 'notes', ids: {} }).notes.length, 0);

  const saved = copy(k.pack());
  assert.ok(!JSON.stringify(saved).includes('nana'), 'no identities on disk');
  saved.matches.push({ id: id(3), match: { ch: 0 } }, null, { id: 7 });
  const again = new Kitchen(saved);
  assert.equal(again.matches.size, 2);
  assert.deepEqual(copy(again.pack()).matches, copy(k.pack()).matches);
  assert.equal(new Kitchen({ completed: 3, callOut: 1 }).stats.completed, 3, 'an older file still opens');

  for (let i = 10; i < 30; i++) nana.ask({ t: 'share', id: id(i), match: TIN[i % TIN.length] });
  assert.equal([...k.matches.values()].filter((m) => m.by === k.matches.get(id(29)).by).length, 10);
});
