// The room, played without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, Game, drag, lead, run, seeded, tend, visit } from '../tools/bot.mjs';
import { CLAIMS, DESK, NIGHTS, RUMORS, WHOLE, contradictionLine, pivotChatter, rumorFits } from '../public/words.mjs';
import { headCovered } from '../public/wear.mjs';
import { Lobby } from '../public/lobby.mjs';

function night(n, seed = 5, log = []) {
  const g = new Game({ rnd: seeded(seed), event: (k, d) => log.push([k, d]) });
  g.night = n; if (n) g.room.bed.state = 2; g.begin(); while (g.phase === 'intro') g.update(DT); g.log = log; return g;
}
const item = (g, kind) => g.items.find((i) => i.kind === kind);
function dress(g) { for (const k of ['bedspread', 'cushion', 'lampshade']) { const i = item(g, k); drag(g, [i.x, i.y], k === 'lampshade' ? [g.m.head.x, g.m.head.y] : [g.m.c.x, g.m.c.y - 60], 0.5); } }
const until = (g, f, secs = 60) => { for (let i = 0; i < secs * 60; i++) { if (f()) return; g.update(DT); } assert.fail('waited in vain for ' + f); };

test('she breaks the bed before you have touched anything', () => {
  const g = night(0); assert.equal(g.phase, 'prep'); assert.equal(g.room.bed.state, 1); assert.ok(g.bill.some((b) => b.k === 'bed1')); assert.ok(g.clock > 35 && g.clock <= 42);
});

test('she can be led by the trunk, pushed from behind and followed a bun', () => {
  let g = night(1); let x = g.m.c.x; assert.equal(lead(g, x + 180, 6), 'trunk'); assert.ok(g.m.c.x > x + 100, 'led');
  g = night(1); run(g, 0.5); x = g.m.c.x; const from = [x - 90, g.m.c.y]; assert.equal(g.down(...from), 'press'); for (let i = 0; i < 90; i++) { g.move(Math.min(from[0] + 150, g.hand.x + 4), from[1]); g.update(DT); } g.up(); assert.ok(g.m.c.x > x + 50, 'pushed');
  g = night(1); run(g, 0.5); x = g.m.c.x; assert.equal(g.down(g.room.table.x + 29, 655), 'bun'); const ahead = () => g.move(g.m.c.x + 560, 560); ahead(); run(g, 2, ahead); assert.ok(g.m.c.x > x + 150, 'lured'); run(g, 3, () => g.move(g.hand.x, g.hand.y)); assert.equal(g.hand.mode, null, 'and she takes it out of your hand'); assert.equal(g.buns, 2); assert.equal(g.gas, 1);
});

test('each hiding place takes her and hides most of her', () => {
  for (const [place, x] of [['wardrobe', 1225], ['window', 985], ['bath', 205]]) {
    const g = night(1, 3); if (place === 'bath') { g.down(g.room.bath.x - 168, 552); g.up(); assert.ok(g.room.bath.run); } lead(g, x, 20); assert.equal(g.place, place);
    if (place === 'wardrobe') { g.down(1225, 560); assert.equal(g.hand.mode, 'panel', 'pressing her in the open wardrobe shuts it'); run(g, 2.5); g.up(); assert.ok(g.room.wardrobe.open < 0.05); }
    if (place === 'window') { g.down(985, 500); g.up(); run(g, 1); assert.ok(g.room.window.close > 0.9); }
    if (place === 'bath') { run(g, 4); assert.ok(g.room.bath.foam > 0.9); }
  }
});

test('the archway gets wider and goes on the bill', () => {
  const g = night(1); lead(g, 205, 20); assert.equal(g.room.arch, 1); assert.ok(g.bill.some((b) => b.k === 'arch')); assert.ok(g.log.some(([k]) => k === 'pop'));
});

test('an elephant in plain sight is noticed, billed, and the night goes on', () => {
  const g = night(0); g.ready(); visit(g, { skill: 1, rnd: seeded(1) }); assert.equal(g.caught, 1); assert.equal(g.phase, 'card'); assert.equal(g.night, 1); assert.ok(g.bill.some((b) => b.text === 'Elephant, 1'));
});

test('dressed as a sofa, she is sat on', () => {
  let sat = false; for (let s = 1; s < 8 && !sat; s++) { const g = night(0, s); run(g, 1); dress(g); assert.ok(headCovered(g.worn)); assert.ok(CLAIMS.sofa.fits(g)); g.ready(); visit(g, { skill: 1, rnd: seeded(s), each: () => { if (g.q) { const i = g.q.options.findIndex((o) => o.id === 'sofa'); if (i >= 0) g.choose(i); } if (g.test?.act === 'sit' && g.v.sit > 0.9) sat = true; } }); }
  assert.ok(sat);
});

test('a claim that suits what he can see is believed, and one that does not is held against you', () => {
  for (const [id, good] of [['duck', true], ['sofa', false]]) {
    const g = night(1, 2); g.place = 'bath'; g.ready(); until(g, () => g.phase === 'knock'); g.open(); g.sus = 40; g.ask('body'); g.q.options[0] = { id, text: CLAIMS[id].say }; g.choose(0);
    assert.equal(g.claim === id, good); assert.ok(good ? g.sus < 40 : g.sus > 40); assert.ok(g.lies.length === 1);
    if (good) { until(g, () => g.test?.stage === 'prompt', 12); g.press(); assert.ok(g.log.some(([k, d]) => k === 'win' && d === 'duck')); }
  }
});

test('every question has three answers', () => {
  for (const about of ['body', 'ear', 'tail', 'trunk', 'noise', 'buns']) { const g = night(2); g.ready(); until(g, () => g.phase === 'knock'); g.open(); g.ask(about); assert.equal(g.q.options.length, 3, about); }
});

test('whoever comes stops at the thing she is in, and minds more the second time', () => {
  const sus = []; for (const used of [0, 2]) { const g = night(0, 4); g.used.window = used; lead(g, 985); g.down(985, 500); g.up(); run(g, 1); g.ready(); let asked = 0; visit(g, { skill: 1, rnd: seeded(4), each: () => { if (g.q?.about === 'body') asked ||= g.sus; } }); assert.ok(asked, 'asked'); sus.push(asked); } assert.ok(sus[1] > sus[0] + 10, sus.join());
});

test('a rumble can be coughed over, and four coughs earn a lozenge', () => {
  for (const cough of [true, false]) { const g = night(1); g.place = 'bath'; g.ready(); until(g, () => g.phase === 'knock'); g.open(); run(g, 1); g.nextSlip = 99; g.sus = 10; g.slipOut('rumble'); run(g, 1); if (cough) g.coughNow(); run(g, 1.2); assert.equal(g.log.some(([k]) => k === 'rumble'), !cough); }
  const g = night(1); g.ready(); until(g, () => g.phase === 'knock'); g.open(); for (let i = 0; i < 4; i++) { g.cough = 0; g.coughNow(); } assert.ok(g.bill.some((b) => b.k === 'lozenge'));
});

test('an ear is tucked in by holding it', () => {
  const g = night(1); lead(g, 985); g.room.window.want = 1; run(g, 1); g.ready(); until(g, () => g.phase === 'knock'); g.open(); g.nextSlip = 99; const s = g.slipOut('ear'); run(g, 1); assert.equal(g.down(s.at.x, s.at.y), 'fix'); run(g, 0.9); assert.ok(!g.slips.includes(s)); assert.ok(g.log.some(([k, d]) => k === 'tuck' && d === 'ear'));
});

test('she holds her breath when you do, and you cannot do it for ever', () => {
  const g = night(1); g.hold(true); run(g, 1); assert.equal(g.m.holding, 1); run(g, 5); assert.equal(g.holding, false); assert.ok(g.breath < 0.4);
});

test('stroking calms her and a shove makes her sulk', () => {
  const g = night(1); run(g, 0.5); const t = g.trust; g.down(g.m.c.x, g.m.c.y); for (let i = 0; i < 240; i++) { g.move(g.m.c.x + Math.sin(i / 14) * 12, g.m.c.y + Math.cos(i / 9) * 50); g.update(DT); } g.up(); assert.ok(g.trust > t); const u = g.trust; g.hurt(5); assert.ok(g.trust < u); assert.equal(g.m.sulk, 1);
});

test('the maid swaps the bath and the bed, and it stays swapped', () => {
  const g = night(1); g.ready(); const was = g.room.bath.x; visit(g, { skill: 1, rnd: seeded(6) }); const h = new Game({}); if (g.caught) return; assert.ok(g.room.bath.x !== was); assert.ok(h.unpack(g.pack())); assert.equal(h.room.bath.x, g.room.bath.x);
});
test('the swap happens when she is well hidden', () => {
  let moved = 0; for (let s = 1; s < 5; s++) { const g = night(1, s); g.ready(); lead(g, 985, 8); visit(g, { skill: 1, rnd: seeded(s) }); if (g.room.bath.x > 400) moved++; } assert.ok(moved > 0);
});

test('forty coats, then a photograph of whatever is left', () => {
  const g = night(3); g.ready(); visit(g, { skill: 1, rnd: seeded(3) }); assert.equal(g.bill.find((b) => b.k === 'coats').n, 40); assert.ok(g.items.some((i) => i.kind === 'tophat')); assert.equal(g.items.filter((i) => i.kind === 'coat').length, 6); assert.equal(g.night, 4);
});

test('a booking survives being put away, and nonsense does not get in', () => {
  const g = night(2); g.charge('rail'); g.used.bath = 2; g.lies.push('It is a sofa.'); g.caught = 1; const h = new Game({}); assert.ok(h.unpack(JSON.parse(JSON.stringify(g.pack())))); assert.deepEqual(h.pack(), g.pack());
  for (const bad of [null, {}, { v: 1, night: 9 }, { v: 2, night: 1 }, { v: 1, night: 'x' }]) assert.equal(new Game({}).unpack(bad), false);
  const k = new Game({}); assert.ok(k.unpack({ v: 1, night: 2, room: { bath: 'x' }, bill: [3, [1]], items: [['whale', 1], null], lies: [4], used: { bath: 'lots' } })); k.begin(); run(k, 1); assert.deepEqual(k.used, {});
});

test('a whole stay, badly and well played, always reaches Friday', () => {
  for (const [seed, skill] of [[1, 1], [2, 0.05]]) { const rnd = seeded(seed), g = new Game({ rnd }); g.begin(); for (let n = 0; n < 4; n++) { while (g.phase === 'intro') g.update(DT); if (n % 2) lead(g, 985); else dress(g); g.ready(); visit(g, { skill, rnd }); assert.equal(g.phase, 'card', NIGHTS[n].title); g.begin(); } assert.equal(g.phase, 'dress'); assert.ok(g.room.vase, 'the vase is untouched'); assert.ok(!g.bill.some((b) => /vase/i.test(b.text))); }
});

test('a Monday sofa lie spreads through the whole hotel all week', () => {
  // Monday: convince the manager Mabel is a sofa
  const log = [];
  const g = night(0, 7, log); run(g, 2); dress(g); assert.ok(rumorFits(g, 'sofa')); g.ready(); until(g, () => g.phase === 'knock'); g.open();
  g.sus = 40; g.ask('body'); g.q.options[0] = { id: 'sofa', text: CLAIMS.sofa.say }; g.choose(0);
  until(g, () => g.test?.stage === 'still', 15);
  for (let i = 0; i < 600 && g.test; i++) { tend(g, 1, g.rnd); g.update(DT); }
  assert.equal(g.rumor, 'sofa'); assert.deepEqual(g.rumors, ['sofa']); assert.equal(g.rumorStreak, 1);

  // Save/load keeps rumor state, and old saves without rumor still unpack
  const h = new Game({}); assert.ok(h.unpack(JSON.parse(JSON.stringify(g.pack()))));
  assert.equal(h.rumor, 'sofa'); assert.deepEqual(h.rumors, ['sofa']); assert.equal(h.rumorStreak, 1);
  const old = g.pack(); delete old.rumor; delete old.rumors; delete old.streak;
  assert.ok(h.unpack(old)); assert.equal(h.rumor, null); assert.deepEqual(h.rumors, []);

  // Tuesday: maid arrives expecting a sofa and fluffs/vacuums her
  g.endNight(); g.begin(); run(g, 0.5); dress(g); g.ready();
  const maidLines = [];
  visit(g, { skill: 1, rnd: seeded(7), each: () => { if (g.v?.say?.text && !maidLines.includes(g.v.say.text)) maidLines.push(g.v.say.text); if (g.q) { const i = g.q.options.findIndex((o) => o.id === 'sofa'); g.choose(i >= 0 ? i : 0); } } });
  assert.ok(maidLines.some((l) => /sofa/i.test(l)), maidLines.join(' | '));
  assert.ok(log.some(([k, d]) => k === 'rumor_scene' && d === 'maid_fluff'), 'maid fluffed sofa');

  // Wednesday: waiter arrives expecting a sofa and sets a bun on it without looking
  g.begin(); run(g, 0.5); dress(g); g.ready();
  const waiterLines = [];
  visit(g, { skill: 1, rnd: seeded(8), each: () => { if (g.v?.say?.text && !waiterLines.includes(g.v.say.text)) waiterLines.push(g.v.say.text); if (g.q) { const i = g.q.options.findIndex((o) => o.id === 'sofa'); g.choose(i >= 0 ? i : 0); } } });
  assert.ok(waiterLines.some((l) => /sofa/i.test(l)), waiterLines.join(' | '));
  assert.ok(log.some(([k, d]) => k === 'rumor_scene' && d === 'waiter_tray'), 'waiter set bun on sofa');

  // Thursday: wedding party piles forty coats on the heirloom sofa
  g.begin(); run(g, 0.5); dress(g); g.ready();
  let brideAsk = '';
  visit(g, { skill: 1, rnd: seeded(9), each: () => { if (g.q?.about === 'cloak') { brideAsk = g.q.line; g.choose(0); } } });
  assert.match(brideAsk, /sofa/i);

  // Friday: lobby greets the sofa and manager bids a fond farewell to the gentleman's sofa
  g.begin(); dress(g);
  const L = new Lobby(g); const boss = L.people.find((p) => p.desk);
  const lobbyLines = [];
  g.m.place(2470, 794);
  for (let i = 0; i < 600 && !g.q; i++) { L.update(DT); for (const p of L.people) if (p.say?.text && !lobbyLines.includes(p.say.text)) lobbyLines.push(p.say.text); }
  assert.ok(lobbyLines.some((l) => /That sofa is an elephant/i.test(l)), lobbyLines.join(' | '));
  assert.ok(g.q && g.q.options.some((o) => o.id === 'sofa'), 'desk offers sofa option');
  L.choose(g.q.options.findIndex((o) => o.id === 'sofa'));
  for (let i = 0; i < 500; i++) { L.update(DT); if (boss.say?.text && !lobbyLines.includes(boss.say.text)) lobbyLines.push(boss.say.text); }
  assert.ok(lobbyLines.some((l) => /gentleman’s sofa/i.test(l)), lobbyLines.join(' | '));
});

test('the aunt rumor brings an extra shawl on Tuesday and a bun on Wednesday', () => {
  const log = [];
  const g = night(1, 11, log); g.rumor = 'aunt'; g.rumors = ['aunt']; g.rumorStreak = 1;
  const hat = item(g, 'hat'), glasses = item(g, 'glasses');
  drag(g, [hat.x, hat.y], [g.m.head.x, g.m.head.y], 0.4);
  drag(g, [glasses.x, glasses.y], [g.m.head.x, g.m.head.y], 0.4);
  assert.ok(rumorFits(g, 'aunt'));
  g.ready();
  visit(g, { skill: 1, rnd: seeded(11), each: () => { if (g.q) { const i = g.q.options.findIndex((o) => o.id === 'aunt'); g.choose(i >= 0 ? i : 0); } } });
  assert.ok(g.bill.some((b) => b.k === 'shawl'), 'maid billed shawl');
  assert.ok(g.items.some((i) => i.kind === 'shawl'), 'shawl stays in room for later nights');
  assert.ok(log.some(([k, d]) => k === 'rumor_scene' && d === 'maid_shawl'));

  // Wednesday: waiter offers aunt a bun directly
  g.night = 2; g.begin();
  const shawl = item(g, 'shawl'); drag(g, [shawl.x, shawl.y], [g.m.c.x, g.m.c.y - 60], 0.4);
  g.ready();
  const bunsBefore = g.bill.find((b) => b.k === 'buns')?.n || 0;
  visit(g, { skill: 1, rnd: seeded(12), each: () => { if (g.q) { const i = g.q.options.findIndex((o) => o.id === 'aunt'); g.choose(i >= 0 ? i : 0); } } });
  assert.ok(log.some(([k, d]) => k === 'rumor_scene' && d === 'waiter_bun'));
  assert.ok((g.bill.find((b) => b.k === 'buns')?.n || 0) > bunsBefore);
});

test('doubling down lowers suspicion and pivoting sparks hilarious contradictions', () => {
  // Doubling down vs not matching lowers suspicion rate
  const make = (fit) => {
    const g = night(1, 3); run(g, 0.5); g.rumor = 'lamp'; g.rumors = ['lamp']; g.rumorStreak = 2;
    if (fit) { const ls = item(g, 'lampshade'); drag(g, [ls.x, ls.y], [g.m.head.x, g.m.head.y], 0.4); assert.ok(rumorFits(g, 'lamp')); }
    g.ready(); until(g, () => g.phase === 'knock'); g.open();
    g.v.look = { x: g.m.c.x, y: g.m.c.y }; g.v.on = true; g.sus = 10; g.nextAsk = 99;
    for (let i = 0; i < 60; i++) g.watch(DT);
    return g.sus;
  };
  assert.ok(make(true) < make(false), 'matching the rumor lowers suspicion');

  // Pivoting from aunt to lamp triggers the lampshade contradiction and updates rumor history
  const g = night(1, 4); run(g, 0.5); g.rumor = 'aunt'; g.rumors = ['aunt']; g.rumorStreak = 1;
  const ls = item(g, 'lampshade'); drag(g, [ls.x, ls.y], [g.m.head.x, g.m.head.y], 0.4);
  assert.ok(rumorFits(g, 'lamp'));
  g.ready(); until(g, () => g.phase === 'knock'); g.open();
  g.sus = 35; g.ask('body');
  assert.ok(g.q.options.some((o) => o.id === 'aunt'), 'running rumor offered');
  assert.ok(g.q.options.some((o) => o.id === 'lamp'), 'new fitting excuse offered');
  const lampIdx = g.q.options.findIndex((o) => o.id === 'lamp');
  g.choose(lampIdx);
  until(g, () => g.test?.stage === 'prompt', 12);
  assert.match(g.v.say?.text || '', /aunt.*lampshade/i);
  g.press();
  assert.equal(g.rumor, 'lamp');
  assert.deepEqual(g.rumors, ['aunt', 'lamp']);
  assert.match(pivotChatter(g.rumors), /your aunt.*a lamp/i);
});

test('every whole-body rumor is complete and every contradiction pair is grammatical', () => {
  const ids = WHOLE.filter((k) => k !== 'what');
  assert.equal(ids.length, 10);
  for (const id of ids) {
    const r = RUMORS[id]; assert.ok(r, id);
    assert.ok(r.maid?.hello && r.waiter?.hello && r.guest?.ask && r.lobby?.farewell, id);
    assert.ok(DESK.some((d) => d.id === r.deskId), id);
    for (const other of ids) if (other !== id) assert.ok(contradictionLine(id, other).length > 12, `${id}>${other}`);
  }
});
