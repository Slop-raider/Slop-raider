// Whole walks, by different sorts of people. Slow, so it has a file (and a processor) to itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { walk } from '../tools/bots.mjs';
import { KEYS, TALE_KEYS } from '../public/habits.mjs';

test('somebody sensible gets him home; somebody asleep or in a hurry usually does not', () => {
  const home = (bot, n) => { let k = 0; for (let i = 1; i <= n; i++) if (walk(bot, { seed: i * 977 }).result.delivered) k++; return k; };
  assert.ok(home('sensible', 6) >= 4);
  assert.ok(home('asleep', 4) <= 2);
  assert.ok(home('hauler', 4) <= 1, 'pulling flat out all the way must not be the answer');
});

test('nothing ever goes missing or infinite', () => {
  const w = walk('sensible', { seed: 31, scores: Object.fromEntries(KEYS.map((k) => [k, 12])), worn: { head: 'hat' }, tow: 'chair', mouth: 'trumpet' }, 2);
  for (const o of [w.dog, w.me, ...w.people, ...w.things, ...w.rope]) assert.ok(Number.isFinite(o.x + o.y), JSON.stringify(o).slice(0, 80));
  for (const k of Object.keys(w.result.tally)) assert.ok(TALE_KEYS.includes(k), k);
  assert.ok(w.log.some((e) => e.type === 'moment' && e.caption));
});
