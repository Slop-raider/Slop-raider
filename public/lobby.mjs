// Friday. Through the lobby, past everybody, in whatever she is wearing, and out of the revolving door.
import { FLOOR, FRONT, INK, box, drawVaseItself, layer, poly, rr, shadow } from './room.mjs';
import { drawItem } from './items.mjs';
import { drawMabel, drawSlip, parts } from './wear.mjs';
import { CAST, bowler, drawTrolley, person } from './people.mjs';
import { bubble, drawFx, drawGlove, drawRings } from './scene.mjs';
import { CAUGHT, DESK, LOBBY, RUMORS, contradictionLine, pivotChatter, rumorFits } from './words.mjs';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const LOBBY_W = 3700, DESK_X = 2700, DOOR_X = 3330;
const SIGHT = 310;

export class Lobby {
  constructor(g) {
    this.g = g; g.phase = 'lobby'; g.slips = []; g.sus = 0; g.calm = 60 + g.trust * 0.4; g.place = null; g.covers = new Set(); g.claim = null; g.q = null; g.test = null; g.v = null; g.nextSlip = 5; g.lure = null; g.floorBuns = []; g.goal = null; g.room.table.fruit = 0; g.hand.mode = null; g.m.reach = null; g.m.grabbed = false; g.m.duck = 0;
    const m = g.m; m.place(330, FLOOR); m.dir = m.face = 1; m.pose = 'stand'; m.want = 0; g.you.x = g.you.to = 640; g.you.say = null;
    this.t = 0; this.walk = false; this.stuck = 0; this.out = false; this.desk = 'before'; this.fright = 0; this.caughtT = -1; this.toasted = new Set();
    this.rumor = g.rumor && RUMORS[g.rumor] ? g.rumor : null; this.rl = this.rumor ? RUMORS[this.rumor].lobby : null;
    const P = (who, x, cycle, more = {}) => ({ who, x, dir: -1, t: cycle * 0.4, away: cycle, look: 1.6, state: 'away', walk: 0, phase: 0, say: null, brow: 0, ...more });
    this.people = [P('waiter', 980, 2.9), P('maid', 1430, 2.5), P('uncle', 1840, 3), P('bride', 1975, 3), P('granny', 2270, 3), P('child', 2350, 0, { state: 'look', free: true }), P('manager', DESK_X + 90, 0, { desk: true }), P('porter', 3060, 2.7)];
    g.trolley = { x: 1120, buns: 14 }; g.items = [];
  }
  get x() { return this.g.m.c.x; }
  say(p, text, t = 2.8) { p.say = { text, t, len: t }; this.g.sfx('mutter', { manager: 0.55, maid: 1.35, waiter: 0.9, bride: 1.5, uncle: 0.5, granny: 1.7, child: 2, porter: 0.7 }[p.who] || 1); }
  once(k, f) { if (!this.toasted.has(k)) { this.toasted.add(k); f(); } }

  down(x, y) {
    const g = this.g, h = g.hand; Object.assign(h, { x, y, sx: x, sy: y, t: 0, moved: 0, mode: null }); if (this.stuck) { this.push(); return 'push'; }
    const s = g.hitSlip(x, y); if (s) { h.mode = 'fix'; h.slip = s; return 'fix'; }
    const it = g.items.find((i) => Math.hypot(i.x - x, i.y - 30 - y) < 70); if (it && Math.abs(it.x - g.m.c.x) < 330) { g.items.splice(g.items.indexOf(it), 1); g.wear(it, g.m.back.x, g.m.back.y); return null; } // put it back on her
    h.mode = 'walk'; return 'walk';
  }
  move(x, y) { const h = this.g.hand; h.x = x; h.y = y; }
  up() { const h = this.g.hand; h.mode = null; h.slip = null; }
  push() {
    if (!this.stuck || this.out) return; const g = this.g, m = g.m; this.stuck += 0.105; g.sfx('squeak'); m.nudge(m.c.x - 120, m.c.y, 260, 0, 160); m.blush = 1; g.you.jolt = 1; g.shake = 0.2;
    if (this.stuck >= 2) { this.out = true; this.outT = 0; g.sfx('bigpop'); g.shake = 1; m.c.vx = 700; g.charge('lobby'); for (let i = 0; i < 20; i++) g.spark('dust', DOOR_X + (g.rnd() - 0.5) * 200, 600 + g.rnd() * 160); g.event('out'); }
  }
  choose(i) {
    const g = this.g, q = g.q; if (!q || !q.options[i]) return; const o = q.options[i], d = DESK.find((e) => e.id === o.id), themes = g.themes();
    const good = d.theme === '' ? g.seen.grey < 1.2 : d.rumor ? rumorFits(g, d.rumor) : themes.includes(d.theme);
    const doubleDown = this.rumor && d.rumor === this.rumor, pivot = this.rumor && d.rumor && d.rumor !== this.rumor;
    const boss = this.people.find((p) => p.desk); g.q = null; boss.say = null;
    g.youSay(d.say, 2.4); const text = d.say.replace(/’/g, "'"); if (!g.lies.includes(text)) g.lies.push(text); g.best = d.say;
    this.wait = {
      t: 2,
      then: () => {
        if (good) {
          const reply = pivot ? `${contradictionLine(this.rumor, d.rumor, (a) => g.pick(a))} ${d.win}` : d.win;
          this.say(boss, reply, 3.6);
          if (d.rumor) { g.spreadRumor(d.rumor); this.rumor = g.rumor; this.rl = RUMORS[this.rumor]?.lobby || null; }
          g.sus = Math.max(0, g.sus - (doubleDown ? 50 : 40)); g.sfx('win'); g.event('win', 'desk');
        } else {
          this.say(boss, doubleDown ? `That is not ${RUMORS[this.rumor].a}. I see. I see.` : 'I see. I see. I see.', 3.4);
          g.sus = Math.min(99, g.sus + 30); g.sfx('lose');
        }
        const farewell = good && this.rl?.farewell ? this.rl.farewell : LOBBY.after;
        this.wait = { t: 3.6, then: () => { this.say(boss, farewell, 3.6); this.desk = 'after'; } };
      },
    };
  }
  update(dt) {
    dt = Math.min(dt, 0.05); const g = this.g, m = g.m, h = g.hand; this.t += dt; g.t += dt;
    for (const k of ['cough', 'gasp', 'mutter', 'sore']) g[k] = Math.max(0, (g[k] || 0) - dt); g.shake = Math.max(0, g.shake - dt * 2.6); g.hand.t += dt;
    for (const p of [g.you, ...this.people]) if (p.say && (p.say.t -= dt) <= 0) p.say = null; if (g.toast && (g.toast.t -= dt) <= 0) g.toast = null;
    if (this.wait && (this.wait.t -= dt) <= 0) { const f = this.wait.then; this.wait = null; f(); }
    if (this.caughtT >= 0) this.caughtTick(dt);
    let want = 0; const held = h.mode === 'walk' && this.caughtT < 0 && !g.q && !this.wait && !g.holding;
    if (held && h.x > m.c.x - 40) want = clamp((h.x - m.c.x) * 0.9, 70, 172); else if (held && h.x < m.c.x - 190) want = -70;
    if (this.desk === 'before' && m.c.x > DESK_X - 250) { want = 0; if (!g.q && !this.wait) this.ask(); }
    if (!this.out && m.c.x > DOOR_X - 46) { if (!this.stuck) { this.stuck = 1; g.sfx('squish'); g.tell(LOBBY.door, 5); g.event('stuck'); h.mode = null; } want = 0; m.c.x = lerp(m.c.x, DOOR_X - 20, ease(3, dt)); this.stuck = Math.max(1, this.stuck - dt * 0.05); }
    if (this.out) { this.outT += dt; want = 260; if (this.outT > 1.7) g.phase = 'street'; }
    if (want) m.dir = Math.sign(want); m.want = want; m.sulk = Math.max(0, m.sulk - dt * 0.1); m.holding = g.holding ? 1 : 0; m.shut = this.caughtT >= 0 || g.holding ? 1 : 0;
    // You go ahead, leading her by the trunk.
    const y = g.you; if (!this.stuck) y.to = clamp(m.c.x + 318, 300, DOOR_X + 340); else if (!this.out) y.to = m.c.x - 250; else y.to = m.c.x - 330; m.reach = !this.stuck && Math.abs(y.x - m.c.x) < 380 && !g.slips.some((s) => s.kind === 'trunk') ? { x: y.x - 20, y: FRONT - 126 } : null; m.grabbed = false; m.lookAt = this.people.find((p) => Math.abs(p.x - m.c.x) < 420 && p.state === 'look') ? { x: y.x, y: 600 } : { x: m.c.x + 400, y: 560 };
    const env = { ground: FLOOR }; if (this.stuck && !this.out) env.box = [DOOR_X - 112, DOOR_X + 112, null]; m.weight = Math.min(0.7, g.worn.filter((i) => i.kind === 'coat').length / 20); m.update(dt, env);
    this.watch(dt, Math.abs(m.c.vx));
    // Things work loose as she walks.
    if (this.caughtT < 0 && !g.q && !this.stuck) { g.calm = Math.max(0, g.calm - dt * (want ? 0.7 : 0.3)); if (want) g.nextSlip -= dt; else g.nextSlip -= dt * 0.25; if (g.nextSlip <= 0 && g.slips.length < 2) { const list = g.couldSlip().filter((k) => k !== 'gap' && k !== 'trunk'); if (Math.abs(g.trolley.x - m.c.x) < 430 && g.trolley.buns > 0) list.push('trunk', 'trunk'); if (list.length) g.slipOut(g.pick(list)); g.nextSlip = lerp(1.9, 4.6, g.calm / 100) * (0.8 + g.rnd() * 0.5); } }
    g.slipTick(g.q ? dt * 0.1 : dt, false); if (g.holding) { g.breath = Math.max(0, g.breath - dt / 4.6); if (g.breath <= 0) g.exhale(); } else g.breath = Math.min(1, g.breath + dt / 5.5);
    g.peopleTick(dt); g.loose(dt); y.sweat = lerp(y.sweat, this.caughtT >= 0 ? 1 : clamp(g.sus / 70, 0, 1), ease(3, dt)); if (!y.walk || y.walk < 0.1) y.dir = this.stuck ? 1 : -1;
  }
  ask() {
    const g = this.g, boss = this.people.find((p) => p.desk), themes = g.themes();
    const desk0 = this.rl ? this.rl.desk[0] : LOBBY.desk[0];
    const desk1 = this.rumor && g.rumors?.length > 1
      ? `The staff say ${RUMORS[g.rumors[g.rumors.length - 2]].a}, and ${RUMORS[this.rumor].a}. Which is it?`
      : this.rl ? this.rl.desk[1] : LOBBY.desk[1];
    this.once('desk', () => this.say(boss, desk0, 1.9)); if (this.deskT == null) this.deskT = 0; this.deskT += 1 / 60; if (this.deskT < 2) return;
    const fits = (d) => d.theme && (d.rumor ? rumorFits(g, d.rumor) : themes.includes(d.theme));
    const fit = DESK.filter(fits), rest = DESK.filter((d) => d.theme && !fits(d));
    const opts = [];
    if (this.rumor) { const main = DESK.find((d) => d.id === RUMORS[this.rumor].deskId); if (main) opts.push(main); }
    if (!opts.length) opts.push(fit.length ? g.pick(fit) : g.pick(rest));
    const altFit = fit.filter((d) => !opts.includes(d)), altRest = rest.filter((d) => !opts.includes(d));
    opts.push(altFit.length ? g.pick(altFit) : g.pick(altRest), DESK.find((d) => d.id === 'who'));
    for (let i = 2; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    g.q = { about: 'desk', line: desk1, t: 99, options: opts.map((d) => ({ id: d.id, text: d.say })) }; this.say(boss, desk1, 99); g.sfx('ask'); g.hand.mode = null; g.event('ask', 'desk');
  }
  watch(dt, speed) {
    const g = this.g, m = g.m; let worry = 0, seen = false;
    const rumorMatch = this.rumor && rumorFits(g, this.rumor);
    for (const p of this.people) {
      const near = Math.abs(p.x - m.c.x) < SIGHT; p.brow = lerp(p.brow, p.state === 'look' && near ? clamp(0.25 + g.sus / 90, 0, 1) : 0, ease(5, dt)); if (this.caughtT >= 0) { p.dir = m.c.x < p.x ? -1 : 1; continue; }
      if (p.free) { p.dir = m.c.x < p.x ? -1 : 1; if (near) { this.once('child', () => { this.say(p, this.rl?.child || LOBBY.child, 2.6); const gr = this.people.find((q) => q.who === 'granny'); this.wait ||= { t: 2.8, then: () => { this.say(gr, this.rl?.granny || LOBBY.granny, 2.2); this.wait = { t: 2.3, then: () => this.say(p, this.rl?.child2 || LOBBY.child2, 2.2) }; } }; }); } continue; }
      if (p.desk) { p.state = near ? 'look' : 'away'; if (near && this.desk === 'after') { p.state = 'away'; p.dir = 1; } continue; } // once answered, he finds he has a great deal of writing to do
      {
        p.t += dt; if (p.state === 'away' && p.t > p.away) { p.state = 'turn'; p.t = 0; if (near) g.sfx('hm'); } else if (p.state === 'turn' && p.t > 0.75) { p.state = 'look'; p.t = 0; const line = p.who === 'porter' && g.rumors?.length > 1 ? pivotChatter(g.rumors) : (this.rl?.[p.who] || LOBBY[p.who]); if (near && line) this.once(p.who, () => this.say(p, line)); } else if (p.state === 'look' && p.t > p.look) { p.state = 'away'; p.t = 0; p.away = 2.1 + g.rnd() * 1.9; }
      }
      const toward = m.c.x < p.x ? -1 : 1; p.dir = p.state === 'away' ? -toward : toward; if (p.state !== 'look' || !near) continue; seen = true;
      let grey = 0; for (const q of parts(m, g.worn, null, g.room)) if (!q.worn && q.part !== 'feet') grey += q.w * (q.part === 'body' ? 0.3 : q.part === 'trunk' ? 0.5 : 0.8); for (const s of g.slips) if (s.out > 0.3 && s.kind !== 'rumble') grey += s.kind === 'item' ? 0.8 : 1.5; g.seen.grey = grey;
      worry += (Math.min(9, grey * (1.15 - 0.16 * Math.min(4, g.themes().length + g.worn.length * 0.3))) * (rumorMatch ? 0.58 : 1) + (speed > 30 ? 24 : 0)) * (g.holding ? 0.35 : 1);
    }
    if (this.caughtT < 0 && !g.q && !this.out) { if (worry > 1.5) g.sus = Math.min(100, g.sus + worry * dt); else g.sus = Math.max(0, g.sus - dt * (seen ? 1 : 7)); if (g.sus >= 100) this.catch(); }
  }
  catch() { const g = this.g; this.caughtT = 0; this.stage = 0; g.caught++; g.hand.mode = null; g.slips = []; for (const p of this.people) p.say = null; g.sfx('silence'); this.boss = { who: 'manager', x: clamp(g.m.c.x + 420, 700, LOBBY_W), dir: -1, walk: 0, phase: 0, brow: 1, say: null }; this.people.find((p) => p.desk).gone = true; g.event('caught', g.caught); }
  caughtTick(dt) {
    const g = this.g, b = this.boss; this.caughtT += dt; if (this.stage === 0 && this.caughtT > 2.4) { this.stage = 1; b.hatOff = true; b.holdHat = true; g.sfx('cloth'); }
    if (this.stage === 1 && this.caughtT > 3.6) { this.stage = 2; const line = CAUGHT[Math.min(g.caught, CAUGHT.length) - 1]; b.say = { text: line, t: 2.8 }; b.writing = true; g.charge('elephant' + g.caught, 1, line.replace(/\.$/, '')); g.sfx('pencil'); }
    if (b.say && (b.say.t -= dt) <= 0) b.say = null; if (this.caughtT > 6.6) { this.caughtT = -1; this.boss = null; g.sus = 15; this.people.find((p) => p.desk).gone = false; for (const p of this.people) { p.state = p.free ? 'look' : 'away'; p.t = 0; } }
  }

  draw(ctx, view) {
    const g = this.g, m = g.m, t = this.t; ctx.save(); if (g.shake > 0.01) ctx.translate(Math.sin(t * 73) * 9 * g.shake, Math.cos(t * 61) * 7 * g.shake);
    drawHall(ctx, view, t);
    for (const p of this.people) if (p.desk) { drawRack(ctx, DESK_X + 90); if (!p.gone) this.one(ctx, p, t, 736); } drawDesk(ctx, DESK_X + 90); ctx.save(); ctx.translate(DESK_X + 240, 606); drawVaseItself(ctx); ctx.restore();
    for (const p of this.people) if (!p.desk) this.one(ctx, p, t, 764); drawTrolley(ctx, g.trolley.x, 780, g.trolley.buns, t); revolving(ctx, DOOR_X, t, this.stuck && !this.out, false);
    if (this.boss) this.one(ctx, this.boss, t, 768);
    shadow(ctx, m.c.x, FLOOR + 2, 150, 13, 0.25); drawMabel(ctx, m, g.worn, { t, slips: g.slips }); for (const s of g.slips) drawSlip(ctx, s, m, t); revolving(ctx, DOOR_X, t, this.stuck && !this.out, true);
    for (const it of g.items) if (!it.home) { ctx.save(); ctx.translate(it.x, it.y); drawItem(ctx, it); ctx.restore(); }
    const y = g.you, pushing = this.stuck && !this.out; person(ctx, 'you', y.x, FRONT, { dir: y.dir, walk: y.walk, phase: y.phase, t, sweat: y.sweat, talk: y.say ? 1 : 0, arm: pushing ? { x: 78, y: 20 } : this.stuck ? null : { x: -26, y: 60 }, lean: pushing ? 0.3 + (y.jolt || 0) * 0.15 : 0, look: { x: y.dir, y: 0 }, shut: g.holding });
    for (const p of this.people) if (p.state !== 'away' && !p.free && !p.gone && Math.abs(p.x - m.c.x) < SIGHT && this.caughtT < 0 && (!p.desk || this.desk === 'after')) eyes(ctx, p, m, g.sus); drawFx(ctx, g.fx); drawRings(ctx, g, t); ctx.restore();
    for (const p of [...this.people, this.boss]) if (p?.say) bubble(ctx, p.say.text, p.x, (p.desk ? 736 : 764) - CAST[p.who].h - 26, view); if (y.say) bubble(ctx, y.say.text, y.x, FRONT - 300, view, { fill: '#e7f3f1' });
    if (g.breath < 0.995) { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(61,44,69,.8)'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(y.x - 42, FRONT - 302); ctx.lineTo(y.x + 42, FRONT - 302); ctx.stroke(); ctx.strokeStyle = '#9fdcf0'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(y.x - 42, FRONT - 302); ctx.lineTo(y.x - 42 + 84 * g.breath, FRONT - 302); ctx.stroke(); } drawGlove(ctx, g, view);
  }
  one(ctx, p, t, y) {
    const o = { dir: p.dir, t, brow: p.brow, talk: p.say ? 1 : 0, walk: p.walk, phase: p.phase, look: { x: p.dir, y: 0.1 }, hatOff: p.hatOff, mood: this.caughtT >= 0 ? 'oh' : 'smile' }; if (p.holdHat && !p.writing) { o.hold = bowler; o.arm = { x: 20 * p.dir, y: 50 }; } if (p.writing) { o.arm = { x: 24 * p.dir, y: 40 }; o.look = { x: 0, y: 1 }; o.hold = (c) => box(c, -18, -22, 36, 46, 3, '#fffdf6', 3); }
    person(ctx, p.who, p.x, y, o);
  }
}
function eyes(ctx, p, m, sus) { // where they can see
  const look = p.state === 'look', y = 764 - CAST[p.who].h - 34, c = look ? (sus > 60 ? '#f0503f' : '#fff3c4') : '#ffd25a';
  if (look) { const d = m.c.x < p.x ? -1 : 1, g = ctx.createLinearGradient(p.x, 0, p.x + d * SIGHT, 0); g.addColorStop(0, 'rgba(255,240,180,.34)'); g.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(p.x, y + 74); ctx.lineTo(p.x + d * SIGHT, 420); ctx.lineTo(p.x + d * SIGHT, 830); ctx.closePath(); ctx.fill(); }
  if (p.say) return; ctx.beginPath(); ctx.arc(p.x, y - 10, 24, 0, TAU); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#33223c'; if (look) { ctx.beginPath(); ctx.ellipse(p.x, y - 10, 15, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, y - 10, 4.5, 0, TAU); ctx.fill(); } else { ctx.font = '900 30px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('!', p.x, y); ctx.textAlign = 'left'; }
}
// ---------- The lobby itself: one bay, repeated ----------
const BAY = 520;
function bay(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, '#2f6a63'); g.addColorStop(1, '#4b8c80'); ctx.fillStyle = g; ctx.fillRect(0, 0, BAY, 704);
  ctx.fillStyle = 'rgba(255,240,200,.09)'; for (let y = 110; y < 540; y += 62) for (let x = ((y / 62) | 0) % 2 ? 20 : 52; x < BAY; x += 64) { ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.quadraticCurveTo(x + 22, y, x, y + 20); ctx.quadraticCurveTo(x - 22, y, x, y - 20); ctx.fill(); }
  // A tall arched mirror
  ctx.beginPath(); ctx.moveTo(150, 540); ctx.lineTo(150, 250); ctx.arc(260, 250, 110, Math.PI, 0); ctx.lineTo(370, 540); ctx.closePath(); ctx.fillStyle = '#d9a95a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(166, 526); ctx.lineTo(166, 252); ctx.arc(260, 252, 94, Math.PI, 0); ctx.lineTo(354, 526); ctx.closePath(); const q = ctx.createLinearGradient(166, 160, 354, 526); q.addColorStop(0, '#f6e6c4'); q.addColorStop(0.5, '#e3b98d'); q.addColorStop(0.52, '#efcfa2'); q.addColorStop(1, '#c98c6e'); ctx.fillStyle = q; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f2dfc4'; ctx.fillRect(0, 560, BAY, 144); box(ctx, -6, 550, BAY + 12, 14, 2, '#e3b767', 3); box(ctx, -6, 690, BAY + 12, 16, 2, '#c9a587', 3); ctx.strokeStyle = 'rgba(120,80,80,.4)'; ctx.lineWidth = 3; for (let x = 70; x < BAY; x += 130) { rr(ctx, x, 584, 108, 86, 6); ctx.stroke(); }
  // A column
  const c = ctx.createLinearGradient(-36, 0, 36, 0); c.addColorStop(0, '#d8b79a'); c.addColorStop(0.35, '#fff3df'); c.addColorStop(1, '#b98d7c'); for (const x of [0, BAY]) { ctx.save(); ctx.translate(x, 0); ctx.fillStyle = c; ctx.fillRect(-36, 80, 72, 626); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(-36, 80, 72, 626); box(ctx, -50, 78, 100, 26, 6, '#e3b767', 4); box(ctx, -50, 684, 100, 24, 6, '#e3b767', 4); ctx.strokeStyle = 'rgba(140,90,90,.3)'; ctx.lineWidth = 3; for (const k of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(k, 112); ctx.lineTo(k, 680); ctx.stroke(); } ctx.restore(); }
  ctx.fillStyle = '#f4e3c8'; ctx.fillRect(0, 0, BAY, 52); ctx.fillStyle = '#d2ab7d'; ctx.fillRect(0, 52, BAY, 28); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(BAY, 52); ctx.moveTo(0, 80); ctx.lineTo(BAY, 80); ctx.stroke();
  // Floor with a runner
  for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) { ctx.fillStyle = (r + i) % 2 ? '#f0e4d0' : '#d8c0a8'; ctx.fillRect(i * 65, 704 + r * 40, 65, 40); } ctx.fillStyle = '#a8433f'; ctx.fillRect(0, 760, BAY, 102); ctx.fillStyle = '#e3b767'; ctx.fillRect(0, 768, BAY, 6); ctx.fillRect(0, 848, BAY, 6); ctx.fillStyle = 'rgba(70,24,40,.25)'; ctx.fillRect(0, 704, BAY, 8);
}
function palm(ctx, x) { shadow(ctx, x, 744, 46, 8); ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.06 + i * 0.11), ex = x + Math.cos(a) * 118, ey = 640 + Math.sin(a) * 180; ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(x, 664); ctx.quadraticCurveTo(x + Math.cos(a) * 50, 560 + Math.sin(a) * 120, ex, ey + 44); ctx.stroke(); ctx.strokeStyle = i % 2 ? '#4f8a5c' : '#3d7350'; ctx.lineWidth = 10; ctx.stroke(); } poly(ctx, [[x - 38, 662], [x + 38, 662], [x + 27, 744], [x - 27, 744]], '#b87148'); box(ctx, x - 43, 654, 86, 15, 4, '#a65f41'); }
function drawHall(ctx, view, t) {
  const L = layer('bay', BAY, 900, bay); for (let i = Math.floor(view.x / BAY); i <= Math.floor((view.x + view.w) / BAY) && i * BAY < LOBBY_W; i++) if (i >= 0) ctx.drawImage(L, i * BAY, 0, BAY + 1, 900);
  for (let x = 260; x < LOBBY_W; x += BAY * 2) { const g = ctx.createRadialGradient(x, 190, 10, x, 190, 300); g.addColorStop(0, 'rgba(255,232,170,.45)'); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.fillRect(x - 300, 0, 600, 500); }
  // The stairs they have just come down
  for (let i = 0; i < 8; i++) { const w = 300 - i * 34, y = 704 - i * 46; box(ctx, -40, y - 46, w, 48, 2, i % 2 ? '#e9d3b4' : '#f4e3c8', 4); ctx.fillStyle = '#a8433f'; ctx.fillRect(-40, y - 46, w - 30, 9); } ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(266, 640); ctx.lineTo(0, 268); ctx.stroke(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 6; ctx.stroke();
  for (const x of [780, 1690, 2520, 3180]) palm(ctx, x); void t;
}
function drawRack(ctx, x) {
  ctx.save(); ctx.translate(0, -76); box(ctx, x - 190, 246, 380, 200, 6, '#8a4a35'); for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { ctx.fillStyle = '#5a2c2a'; ctx.fillRect(x - 176 + i * 45, 260 + r * 60, 36, 48); if ((i + r * 3) % 4) { ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x - 158 + i * 45, 278 + r * 60, 6, 0, TAU); ctx.moveTo(x - 158 + i * 45, 284 + r * 60); ctx.lineTo(x - 158 + i * 45, 300 + r * 60); ctx.stroke(); } }
  ctx.fillStyle = '#f2cf85'; ctx.font = '700 25px Georgia, serif'; ctx.textAlign = 'center'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeText('RECEPTION', x, 236); ctx.fillText('RECEPTION', x, 236); ctx.textAlign = 'left'; ctx.restore();
}
function drawDesk(ctx, x) {
  shadow(ctx, x, 758, 240, 12); box(ctx, x - 220, 612, 440, 142, 6, '#a65f41'); for (let i = 0; i < 4; i++) { ctx.strokeStyle = 'rgba(70,24,26,.5)'; ctx.lineWidth = 3.5; rr(ctx, x - 204 + i * 104, 636, 94, 96, 8); ctx.stroke(); } box(ctx, x - 236, 600, 472, 18, 5, '#f4e6cc'); ctx.beginPath(); ctx.arc(x - 150, 598, 17, Math.PI, 0); ctx.fillStyle = '#e3b767'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(x - 150, 578, 4, 0, TAU); ctx.fill(); ctx.stroke(); box(ctx, x + 20, 588, 84, 13, 2, '#fffdf6', 3.5);
}
function revolving(ctx, x, t, stuck, front) {
  if (!front) { box(ctx, x - 190, 262, 380, 482, 10, '#c9954a'); const g = ctx.createLinearGradient(0, 290, 0, 740); g.addColorStop(0, '#2a3566'); g.addColorStop(1, '#8d86b8'); ctx.fillStyle = g; ctx.fillRect(x - 168, 300, 336, 442); ctx.fillStyle = '#eef0fb'; ctx.fillRect(x - 168, 700, 336, 42); ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc(x - 160 + ((i * 47) % 320), 300 + ((i * 61 + t * 34) % 400), 2.6, 0, TAU); ctx.fill(); } box(ctx, x - 206, 236, 412, 46, 8, '#8c2f42'); ctx.fillStyle = '#f2cf85'; ctx.font = '700 24px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('WAY OUT', x, 268); ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(210,235,245,.3)'; ctx.fillRect(x - 168, 300, 168, 442); return; }
  const j = stuck ? Math.sin(t * 40) * 2 : 0, a = Math.cos(t * (stuck ? 0 : 1.2) + 0.9); ctx.fillStyle = 'rgba(200,230,244,.26)'; for (const k of [a, -a]) { ctx.fillRect(Math.min(x, x + k * 166) + j, 300, Math.abs(k) * 166, 444); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.strokeRect(Math.min(x, x + k * 166) + j, 300, Math.abs(k) * 166, 444); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 4; ctx.strokeRect(Math.min(x, x + k * 166) + j, 300, Math.abs(k) * 166, 444); }
  box(ctx, x - 7 + j, 290, 14, 456, 3, '#e3b767'); box(ctx, x - 192, 286, 18, 460, 4, '#c9954a'); box(ctx, x + 174, 286, 18, 460, 4, '#c9954a');
}

// ---------- Outside, in the snow ----------
export function paintStreet(ctx) { // 1200 x 900
  const g = ctx.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#26315f'); g.addColorStop(0.7, '#6d6a9e'); g.addColorStop(1, '#b59ab8'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1200, 900);
  ctx.fillStyle = '#c9707a'; ctx.fillRect(120, 90, 960, 640); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(120, 90, 960, 640); ctx.fillStyle = 'rgba(120,40,66,.16)'; for (let y = 110; y < 720; y += 26) for (let x = 130 + ((y / 26) % 2) * 24; x < 1060; x += 48) if ((x * 7 + y) % 5 < 2) ctx.fillRect(x, y, 40, 20);
  box(ctx, 96, 60, 1008, 40, 6, '#f4e6cc', 5); box(ctx, 110, 352, 980, 20, 4, '#f4e6cc', 4);
  for (const y of [132, 404]) for (let i = 0; i < 5; i++) { if (y > 300 && i === 2) continue; const x = 168 + i * 186; box(ctx, x, y, 120, 176, 8, '#f4e6cc', 4); ctx.fillStyle = (i + y) % 3 ? '#ffdf94' : '#4b4a80'; ctx.fillRect(x + 12, y + 12, 96, 152); ctx.fillStyle = '#f4e6cc'; ctx.fillRect(x + 56, y + 12, 8, 152); ctx.fillRect(x + 12, y + 78, 96, 8); ctx.fillStyle = '#7a4a8c'; ctx.beginPath(); ctx.moveTo(x + 12, y + 12); ctx.quadraticCurveTo(x + 46, y + 70, x + 14, y + 130); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 108, y + 12); ctx.quadraticCurveTo(x + 74, y + 70, x + 106, y + 130); ctx.fill(); box(ctx, x - 8, y + 172, 136, 12, 3, '#fff', 3); }
  box(ctx, 500, 430, 200, 300, 8, '#c9954a', 5); ctx.fillStyle = '#ffe3a0'; ctx.fillRect(516, 450, 168, 280); ctx.strokeStyle = '#c9954a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(600, 450); ctx.lineTo(600, 730); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(430, 432); ctx.lineTo(770, 432); ctx.lineTo(730, 372); ctx.lineTo(470, 372); ctx.closePath(); ctx.fillStyle = '#8c2f42'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#f2cf85'; ctx.font = '700 27px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('GRAND HOTEL', 600, 412); ctx.textAlign = 'left';
  ctx.beginPath(); ctx.moveTo(0, 716); ctx.quadraticCurveTo(300, 690, 600, 722); ctx.quadraticCurveTo(900, 696, 1200, 718); ctx.lineTo(1200, 900); ctx.lineTo(0, 900); ctx.closePath(); ctx.fillStyle = '#f0f1fb'; ctx.fill(); ctx.strokeStyle = 'rgba(120,120,180,.5)'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(150,150,210,.2)'; ctx.beginPath(); ctx.ellipse(600, 830, 520, 44, 0, 0, TAU); ctx.fill();
  for (const x of [60, 1140]) { ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(x, 750); ctx.lineTo(x, 430); ctx.stroke(); ctx.strokeStyle = '#3f5a5c'; ctx.lineWidth = 8; ctx.stroke(); const q = ctx.createRadialGradient(x, 400, 8, x, 400, 170); q.addColorStop(0, 'rgba(255,232,160,.9)'); q.addColorStop(1, 'rgba(255,226,150,0)'); ctx.fillStyle = q; ctx.fillRect(x - 170, 230, 340, 340); box(ctx, x - 22, 372, 44, 60, 10, '#fff0bd', 4); }
}
export function drawStreet(ctx, g, t) { // 1200 x 900, centred on them both
  ctx.drawImage(layer('street', 1200, 900, paintStreet), 0, 0, 1200, 900); const m = g.m; ctx.save(); ctx.translate(560 - m.c.x, 0);
  shadow(ctx, m.c.x, FLOOR + 2, 156, 13, 0.18); drawMabel(ctx, m, g.worn, { t }); const y = g.you; person(ctx, 'you', y.x, FRONT, { dir: y.dir, t, walk: y.walk, phase: y.phase, tilt: y.pat ? 0.12 : 0, shut: y.pat, look: { x: -1, y: -0.4 } }); drawFx(ctx, g.fx); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.92)'; for (let i = 0; i < 70; i++) { ctx.beginPath(); ctx.arc((i * 173 + Math.sin(t + i) * 22 + 1200) % 1200, (i * 97 + t * (40 + (i % 5) * 14)) % 900, 2.4 + (i % 4), 0, TAU); ctx.fill(); }
}
export class Street {
  constructor(g) { this.g = g; this.t = 0; this.flash = 0; const m = g.m; m.place(560, FLOOR); m.dir = m.face = 1; m.c.vx = 0; m.want = 0; m.blush = 0; m.shut = 0; m.sulk = 0; m.reach = null; g.you.x = g.you.to = 868; g.you.dir = -1; g.slips = []; g.sus = 0; g.fx = []; g.you.say = null; g.holding = false; g.patN = -1; for (const i of g.worn) i.slip = 0; }
  update(dt) {
    dt = Math.min(dt, 0.05); const g = this.g, m = g.m, y = g.you; this.t += dt; g.t += dt; g.shake = 0; if (y.say && (y.say.t -= dt) <= 0) y.say = null; const p = this.t - 1.2; m.holding = 0; m.want = 0; m.joy = p > 0 ? 1 : 0; y.dir = -1;
    if (p > 0 && p < 2.6) { const bob = Math.abs(Math.sin(p * 5)) * 42; m.reach = { x: y.x, y: FRONT - 292 - bob }; y.pat = bob < 9; const n = Math.floor(p / 0.628); if (n !== g.patN) { g.patN = n; g.sfx('pat'); g.heart(); } } else if (p >= 2.6) { y.pat = false; m.reach = { x: y.x - 46, y: FRONT - 150 }; }
    if (this.t > 5 && !this.flash) { this.flash = 1; g.sfx('flash'); } if (this.flash) this.flash = Math.max(0.001, this.flash - dt * 1.3); m.update(dt, { ground: FLOOR }); g.loose(dt); y.walk = 0; if (this.t > 6.3) { g.phase = 'bill'; g.event('checkout'); }
  }
}
