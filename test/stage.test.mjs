import test from 'node:test';
import assert from 'node:assert/strict';
import { TICKS, CAMP, TITLES, Fire, Player, Recorder, cast, ground, held, judge, titleOf, valid, validSpans } from '../public/stage.mjs';
import { PROPS, props } from '../public/props.mjs';
import { mood } from '../public/art.mjs';

const kit = ['fork', 'boot', 'colander'];
// A show from a function that says where the first prop is at each second.
function show(where, twigs = []) {
  const rec = new Recorder(kit);
  for (let t = 0; t < TICKS; t++) rec.step([{ x: 0, z: .1, y: 0, a: 0, ...where(t / 15) }, ground(), ground()], twigs.includes(t));
  return rec.show;
}
const creep = (s) => .1 + Math.min(12, s) * .035;

test('shadows swell towards the fire and slide faster there', () => {
  const sizes = [0, .25, .5, .75, 1].map((z) => cast({ x: .5, z, y: 0, a: 0 }));
  for (let i = 1; i < sizes.length; i++) { assert.ok(sizes[i].r > sizes[i - 1].r); assert.ok(sizes[i].x > sizes[i - 1].x); }
  assert.ok(sizes[4].r > sizes[0].r * 6);
  assert.equal(cast(ground()), null);
  assert.ok(cast({ x: 0, z: .5, y: 0, a: 0 }, 1).r > cast({ x: 0, z: .5, y: 0, a: 0 }).r);
});
test('the fire dies when neglected, flares with a twig and blinds with too many', () => {
  const f = new Fire();
  for (let i = 0; i < 300; i++) f.step(false);
  assert.ok(f.heat < .15 && f.dark < .5);
  f.step(true);
  assert.ok(f.leap > .8 && f.heat > .3);
  for (let i = 0; i < 4; i++) f.step(true);
  assert.ok(f.heat > 1.2 && f.dark < .5);
});
test('the animals', () => {
  const sudden = judge(show((s) => ({ z: s < 5 ? .1 : .97 })));
  assert.equal(sudden.gasp, 1); assert.equal(sudden.flinch, 0);
  assert.ok(judge(show((s) => ({ z: creep(s) }), [90])).huddle >= 1);
  assert.equal(judge(show((s) => ({ z: creep(s) }), [90])).gasp, 0);
  assert.ok(judge(show((s) => ({ z: .4, x: Math.sin(s * 14) * .3 }))).yawn >= 1);
  assert.ok(judge(show(() => ({ z: .4 }))).yawn >= 1, 'nothing happening is dull too');
  assert.equal(judge(show(() => ({ z: .4 }), [30, 34, 38, 42, 46])).squint, 1);
  const strike = (s) => ({ z: s < 12 ? creep(s) : .97 });
  assert.equal(judge(show(strike, [90, 179])).flinch, 1);
  assert.equal(judge(show(strike, [90])).flinch, 0, 'it wants the flare');
});
test('camp stories are playable and always turn out the same', () => {
  for (const c of CAMP) {
    assert.ok(valid(c)); assert.ok(judge(c).gasp >= 2); assert.deepEqual(judge(c), judge(JSON.parse(JSON.stringify(c))));
  }
});
test('a recording plays back exactly what the teller saw', () => {
  const rec = new Recorder(kit), seen = [];
  for (let t = 0; t < TICKS; t++) seen.push(rec.step([{ x: Math.sin(t / 20), z: t < 40 ? -1 : t / TICKS, y: .1, a: -t / 9 }, ground(), { x: .2, z: .5, y: 0, a: 1 }], t === 100));
  assert.ok(valid(rec.show));
  const p = new Player(rec.show);
  while (!p.done) { const t = p.tick; p.step(); assert.deepEqual(p.states, seen[t]); assert.equal(p.twig, t === 100); }
});
test('nonsense is refused', () => {
  const good = CAMP[0], bad = (o) => assert.equal(valid({ ...good, ...o }), false);
  assert.equal(valid(null), false);
  bad({ props: ['fork', 'fork', 'boot'] }); bad({ props: ['fork', 'boot', 'axe'] }); bad({ moves: [0, 0, 1] }); bad({ moves: [0, 0, 999, 0, 0, 0] });
  bad({ moves: [5, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0] }); bad({ moves: [TICKS, 0, 0, 0, 0, 0] }); bad({ moves: [1.5, 0, 0, 0, 0, 0] }); bad({ twigs: [5, 6] }); bad({ twigs: ['5'] });
  assert.ok(validSpans([0, 10, 10, 20])); assert.equal(held([0, 10, 20, 25]), 15);
  for (const s of [[5], [5, 5], [5, 3], [0, TICKS + 1], ['0', 4], null]) assert.equal(validSpans(s), false);
});
test('props and titles', () => {
  assert.equal(PROPS.length, 10);
  for (const id of PROPS) { const b = props[id].box; assert.ok(b[0] >= -1.1 && b[1] >= -1.1 && b[2] <= 1.1 && b[3] <= 1.1, id + b); assert.ok(props[id].outline.flat(2).every(Number.isFinite)); }
  const month = Array.from({ length: 30 }, (_, i) => titleOf(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
  assert.equal(new Set(month).size, TITLES.length);
});
test('every feeling stays between 0 and 1, also between two ticks of a replay', () => {
  for (const c of [...CAMP, show(() => ({ z: .4 }), [30, 34, 38, 42, 46])]) {
    const p = new Player(c);
    while (!p.done) { p.step(); for (const part of [-1, -.5, 0]) for (const [k, v] of Object.entries(mood(p.audience, part))) assert.ok(v >= 0 && v <= 1, k + ' is ' + v); }
  }
});
