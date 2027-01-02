// The hotel room as a thing that happens: Mabel, the furniture, your one hand, and whoever is at the door.
// Nothing here draws or touches the page, so the tests can play it.
import { Mabel } from './mabel.mjs';
import { ARCH, BACK, FLOOR, FRONT, PLACES, bedTop, newRoom, packRoom, unpackRoom } from './room.mjs';
import { COATS, KINDS } from './items.mjs';
import { anchor, behind, drapeBox, draped, headCovered, parts, topAt, wearAt } from './wear.mjs';
import { AGAIN, BILL, CAUGHT, CLAIMS, DOUBT, LOZENGE, NIGHTS, QUESTIONS, RUMORS, RUMOR_DOUBT, SCRIPT, SILENCE, WHOLE, contradictionLine, pivotChatter, rumorFits } from './words.mjs';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const GAZE = { rx: 142, ry: 128 };
const BREATH = 4.6; // seconds you can both hold it
export const START_ITEMS = ['lampshade', 'bedspread', 'rug', 'cushion', 'cushion2', 'hat', 'towel', 'cap', 'glasses', 'frame', 'sign'];

export class Game {
  constructor({ sfx = () => {}, event = () => {}, rnd = Math.random } = {}) {
    Object.assign(this, { sfx, event, rnd });
    this.reset();
  }
  pick(list) { return list[Math.floor(this.rnd() * list.length) % list.length]; }

  // ---------- A booking, and keeping it ----------
  reset() {
    this.room = newRoom(); this.night = 0; this.bill = []; this.trust = 60; this.caught = 0; this.lies = []; this.coughs = 0; this.used = {};
    this.rumor = null; this.rumors = []; this.rumorStreak = 0;
    this.items = START_ITEMS.map((kind) => ({ kind, home: true, x: 0, y: 0, vy: 0, picture: kind === 'frame' }));
    this.worn = []; this.phase = 'title'; this.t = 0; this.clear();
    this.m = new Mabel(760, FLOOR); this.place = null; this.hook();
  }
  clear() {
    Object.assign(this, { slips: [], q: null, test: null, v: null, boss: null, crowd: [], flying: [], sus: 0, claim: null, expected: null, rumorDone: false, covers: new Set(), seen: { grey: 0, lump: 0, head: 0, part: '' }, calm: 80, gas: 0, breath: 1, holding: false, gasp: 0, cough: 0, coughLog: [], nextSlip: 3, nextAsk: 0, buns: 3, trolley: null, floorBuns: [], fx: [], shake: 0, hand: { x: 800, y: 400, mode: null }, lure: null, goal: null, toast: null, hint: '', after: 0, knock: 0, lines: [], lit: 0, casual: 0, slide: 0, clock: 0, mutter: 0, steps: 0, wedge: 0, side: 0, popped: false, asked: 0, habit: 0, walking: false, patting: false, patted: 0, pushing: false, wait: null, squeeze: 0, bedSat: 0 });
    this.you = this.you || { x: 930, to: 930, dir: 1, walk: 0, phase: 0, sweat: 0 }; this.you.say = null; this.you.pat = 0;
  }
  hook() { this.m.onstep = (x) => this.thump(x); }
  pack() {
    return { v: 1, night: this.night, room: packRoom(this.room), bill: this.bill.map((b) => [b.k, b.text, b.n, b.night]), trust: Math.round(this.trust), caught: this.caught, lies: this.lies.slice(), used: { ...this.used }, rumor: this.rumor || null, rumors: this.rumors.slice(), streak: this.rumorStreak || 0, items: [...this.items, ...this.worn].filter((i) => i.kind !== 'bun').slice(0, 40).map((i) => (i.color ? [i.kind, i.color, i.fur ? 1 : 0] : [i.kind, i.picture ? 1 : 0])) };
  }
  unpack(s) {
    if (!s || s.v !== 1 || !Number.isInteger(s.night) || s.night < 0 || s.night > 4) return false;
    this.reset(); this.night = s.night; this.room = unpackRoom(s.room);
    this.bill = (Array.isArray(s.bill) ? s.bill : []).filter((b) => Array.isArray(b) && typeof b[1] === 'string').slice(0, 80).map(([k, text, n, night]) => ({ k: String(k), text, n: Number(n) || 1, night: Number(night) || 0 }));
    this.trust = clamp(Number(s.trust) || 60, 0, 100); this.caught = Number(s.caught) || 0; this.lies = (Array.isArray(s.lies) ? s.lies : []).filter((x) => typeof x === 'string').slice(0, 60);
    for (const k in PLACES) { const n = clamp(Number(s.used?.[k]) || 0, 0, 5); if (n) this.used[k] = n; }
    const okR = (id) => typeof id === 'string' && Object.hasOwn(RUMORS, id);
    this.rumor = okR(s.rumor) ? s.rumor : null;
    this.rumors = (Array.isArray(s.rumors) ? s.rumors : []).filter(okR).slice(0, 12);
    this.rumorStreak = clamp(Number(s.streak) || 0, 0, 5);
    this.items = (Array.isArray(s.items) ? s.items : []).filter((i) => Array.isArray(i) && KINDS[i[0]]).map(([kind, a, fur]) => (kind === 'coat' ? { kind, color: COATS.includes(a) ? a : COATS[0], fur: !!fur, home: false, x: 0, y: 0, vy: 0 } : { kind, picture: kind === 'frame' && !!a, home: START_ITEMS.includes(kind), x: 0, y: 0, vy: 0 }));
    return true;
  }
  spreadRumor(id) {
    if (!id || id === 'what' || !Object.hasOwn(RUMORS, id)) return;
    if (this.rumor === id) { this.rumorStreak = Math.min(5, (this.rumorStreak || 0) + 1); this.event('rumor_kept', id); }
    else { const prev = this.rumor; this.rumor = id; if (this.rumors[this.rumors.length - 1] !== id) this.rumors.push(id); this.rumorStreak = 1; this.event(prev ? 'rumor_pivot' : 'rumor_set', prev ? { from: prev, to: id } : id); }
  }
  charge(k, n = 1, text = BILL[k]) {
    const had = this.bill.find((b) => b.k === k);
    if (had) had.n += n; else this.bill.push({ k, text, n, night: this.night });
    this.event('bill', { k, text });
  }

  // ---------- Nights ----------
  get info() { return NIGHTS[this.night]; }
  begin() {
    this.clear(); this.calm = 52 + this.trust * 0.48; this.worn = []; this.place = null; this.phase = 'prep'; this.clock = this.info.prep;
    const r = this.room; r.bath.run = false; r.bath.foam = 0; r.bath.water = 0; r.bath.flood = 0; r.door.open = 0; r.window.close = 0; r.wardrobe.open = 0.3;
    this.you.x = this.you.to = 960;
    let k = 0; for (const i of this.items) if (!i.home) { i.x = 540 + ((k * 137) % 800); i.y = 806 + (k % 3) * 9; k++; } else this.goHome(i);
    this.m = new Mabel(this.night ? 740 : 668, this.night ? FLOOR : 612); this.hook(); this.m.dir = this.m.face = 1;
    if (this.night === 0) { this.phase = 'intro'; r.bed.state = 0; this.place = 'bed'; this.m.pose = 'sit'; this.introT = 0; }
    if (this.night === 1 && r.bed.state < 2) { r.bed.state = 2; this.charge('bed2'); }
    if (this.night === 4) { this.phase = 'dress'; this.clock = 0; this.settleAll(); }
    this.event('night', this.night);
  }
  settleAll() { for (let i = 0; i < 60; i++) this.m.update(1 / 60, this.env(1 / 60)); }
  ready() { if (this.phase === 'prep') { this.clock = Math.min(this.clock, 0.01); } }
  open() { if (this.phase === 'knock') this.enter(); }
  enter() {
    this.phase = 'visit'; this.room.door.want = 1; this.sfx('door'); this.nextSlip = 5.5; this.nextAsk = 6; this.expected = this.rumor; this.rumorDone = false;
    if (this.place) { this.habit = this.used[this.place] || 0; this.used[this.place] = this.habit + 1; } const who = this.info.who; this.v = this.visitor(who === 'guest' ? 'bride' : who); this.script = this[who](); this.cmd = null;
    if (!this.covers.size) this.youSay(this.night ? this.pick(SCRIPT.you.open) : SCRIPT.you.open[0], 3);
    this.letGo();
  }
  visitor(who, x = 1478) { return { who, x, to: 1340, dir: -1, walk: 0, phase: 0, look: { x: 1200, y: 520 }, aim: () => this.youHead(), on: true, brow: 0, say: null, lean: 0, sit: 0, arm: null, att: null, lift: 0 }; }
  youHead() { return { x: this.you.x, y: FRONT - 232 }; }
  spot() { return { x: this.m.c.x, y: this.m.c.y - 20 }; }
  youSay(text, t = 2.4) { this.you.say = { text, t, len: t }; this.sfx('mutter', 1); }
  vSay(text, t = Math.max(2.2, text.length * 0.062)) { if (this.v) { this.v.say = { text, t, len: t }; this.sfx('mutter', { manager: 0.55, maid: 1.35, waiter: 0.9, bride: 1.5, uncle: 0.5, granny: 1.7, tall: 0.6, aunt: 1.25, twin: 1 }[this.v.who] || 0.8); } }
  tell(text, t = 3) { this.toast = { text, t }; }

  // ---------- What she is passing for ----------
  themes() { return [...new Set(this.worn.map((i) => KINDS[i.kind].theme))]; }
  env(dt) {
    const p = this.place && PLACES[this.place], r = this.room, e = { ground: FLOOR, walls: [{ x: 14, side: -1 }, { x: 1586, side: 1 }] };
    if (p) {
      const x = r[this.place].x; e.ground = this.place === 'bed' ? Math.min(728, bedTop(r) + 6) : p.ground; if (p.half && this.inT > 0.3) e.box = [x - p.half, x + p.half, p.top ?? null]; e.walls = null;
      if (this.place === 'bed' && r.bed.state === 1) e.slope = 0.04;
    } else if (Math.abs(this.m.c.x - ARCH.x) < 330) e.lintel = ARCH;
    if (this.pushing) e.hand = { x: this.hand.x, y: this.hand.y, r: 44 };
    void dt; return e;
  }
  put(place) { // into, behind, under or onto
    const r = this.room, P = PLACES[place]; this.place = place; this.inT = 0; this.m.pose = P.pose; this.m.c.vy = -420; this.slide = 0; this.m.reach = null; this.m.grabbed = false; this.goal = null; this.lure = null; this.squeeze = 0;
    this.sfx('squish'); this.puff(r[place].x, 730, 8);
    if (place === 'bed') {
      if (r.bed.state === 0) { r.bed.state = 1; this.charge('bed1'); this.crash(r.bed.x, 700); } else if (r.bed.state === 1 && (this.bedSat = (this.bedSat || 0) + 1) > 1) { r.bed.state = 2; this.charge('bed2'); this.crash(r.bed.x, 700); } else this.sfx('creak');
    }
    if (place === 'bath') { this.sfx('splash'); if (r.bath.water > 0.5) { r.bath.foam = Math.max(0, r.bath.foam - 0.06); this.wet(0.12); } for (let i = 0; i < 12; i++) this.spark('bubble', r.bath.x + (this.rnd() - 0.5) * 240, 590); }
    if (place === 'wardrobe') { r.wardrobe.want = null; r.wardrobe.open = Math.max(r.wardrobe.open, 0.75); }
    this.event('hide', place);
  }
  leave() {
    if (!this.place) return;
    const was = this.place, r = this.room; this.place = null; this.m.pose = 'stand'; this.m.c.vy = -260; this.slide = 0; this.sfx('squish');
    if (was === 'wardrobe') { if (r.wardrobe.open < 0.3 && !r.wardrobe.off) { r.wardrobe.off = 1; this.charge('wdoor'); this.crash(r.wardrobe.x + 120, 690); } r.wardrobe.open = 1; r.wardrobe.want = null; }
    if (was === 'window' && r.window.close > 0.6) { if (!r.window.rail) { r.window.rail = 1; this.charge('rail'); this.sfx('clatter'); this.puff(r.window.x + 90, 150, 8); } r.window.close = 0.3; r.window.want = null; }
    if (was === 'bath' && r.bath.water > 0.5) this.wet(0.18);
    this.slips = this.slips.filter((s) => s.kind === 'item');
  }
  wet(n) { const b = this.room.bath, was = b.flood; b.flood = Math.min(1, b.flood + n); if (was < 0.25 && b.flood >= 0.25) { this.charge('flood'); this.sfx('splash'); } }
  crash(x, y) { this.sfx('crash'); this.shake = 1; this.puff(x, y, 22); this.room.chandelier.v += 1.6; this.room.vase.v += 2.2; }
  puff(x, y, n) { for (let i = 0; i < n; i++) this.spark('dust', x + (this.rnd() - 0.5) * 120, y + (this.rnd() - 0.5) * 30); }
  spark(kind, x, y, more = {}) { if (this.fx.length > 110) this.fx.shift(); const a = this.rnd() * 6.28; this.fx.push({ kind, x, y, vx: Math.cos(a) * 60, vy: kind === 'dust' ? -20 - this.rnd() * 60 : -60 - this.rnd() * 60, t: 0, len: 0.9 + this.rnd() * 0.7, r: 6 + this.rnd() * 12, ...more }); }
  thump(x) {
    if (this.phase === 'title' || this.phase === 'bill') return;
    const quiet = Math.abs(this.m.c.vx) < 84; this.sfx('thump', quiet ? 0.35 : 1); this.room.chandelier.v += quiet ? 0.1 : 0.34; this.shake = Math.max(this.shake, quiet ? 0.06 : 0.2);
    if (Math.abs(x - this.room.vase.x) < 260) this.room.vase.v += (this.rnd() < 0.5 ? -1 : 1) * (quiet ? 0.5 : 1.6);
    if (!quiet && this.rnd() < 0.5) this.spark('dust', x + (this.rnd() - 0.5) * 200, 84, { vx: 0, vy: 30, r: 5 });
    this.steps++; if (this.steps % 46 === 0 && this.room.cracks < 6) { this.room.cracks++; this.charge('ceiling'); this.sfx('crack'); this.puff(x, 90, 8); }
    if (this.phase === 'visit' && !quiet && this.v?.on) { this.worry(1.6); this.notice(this.spot(), 1.1); }
  }

  // ---------- Your one hand ----------
  hitSlip(x, y) { let best = null, d = 78; for (const s of this.slips) { if (!s.at) continue; const q = s.kind === 'trunk' && s.tip ? s.tip : s.at, e = Math.min(Math.hypot(x - s.at.x, y - s.at.y), Math.hypot(x - q.x, y - q.y)); if (e < d) { d = e; best = s; } } return best; }
  overYou(x, y) { return Math.abs(x - this.you.x) < 50 && y > FRONT - 276 && y < FRONT + 20; }
  panel(x, y) {
    const r = this.room, w = r.wardrobe, c = r.window;
    if (Math.abs(x - w.x) < 128 && y > 262 && y < 748) return 'wardrobe';
    if (Math.abs(x - c.x) < 130 && y > 128 && y < 740) return 'window';
    return null;
  }
  itemAt(x, y) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], k = it.kind, r = k === 'frame' ? 92 : k === 'lampshade' ? 80 : 50;
      if (it.home && k === 'rug') { if (((x - it.x) / 210) ** 2 + ((y - it.y) / 30) ** 2 < 1) return it; } else if (Math.hypot(x - it.x, (y - it.y) * (k === 'coat' ? 0.6 : 1)) < r) return it;
    }
    return null;
  }
  wornAt(x, y) {
    for (let i = this.worn.length - 1; i >= 0; i--) {
      const it = this.worn[i]; if (KINDS[it.kind].slot === 'drape') continue;
      const w = wearAt(this.m, it, this.worn); if (Math.hypot(x - w.x, y - (w.y + (it.kind === 'coat' ? 46 : 0))) < (KINDS[it.kind].full ? 82 : it.kind === 'frame' ? 96 : 46)) { if (it.kind === 'frame' && Math.hypot(x - w.x, y - w.y) < 60) continue; return it; }
    }
    const d = draped(this.worn); if (d) { const b = drapeBox(this.m); if (x > b.x0 && x < b.x1 && y > b.hem - 46 && y < b.hem + 12) return d; }
    return null;
  }
  get busy() { return ['prep', 'visit', 'dress', 'knock', 'lobby'].includes(this.phase); }
  down(x, y) {
    const h = this.hand; Object.assign(h, { x, y, sx: x, sy: y, lx: x, ly: y, t: 0, path: 0, stroke: 0, mode: null, moved: 0, speed: 0 });
    if (!this.busy) return null;
    const visiting = this.phase === 'visit', m = this.m, r = this.room;
    const s = this.hitSlip(x, y); if (s) { h.mode = 'fix'; h.slip = s; return h.mode; }
    if (this.overYou(x, y)) { h.mode = 'you'; h.ox = this.you.x - x; return h.mode; }
    const tb = r.table.x;
    if (this.trolley && this.trolley.buns > 0 && Math.abs(x - this.trolley.x) < 110 && y > 530 && y < 690) { h.mode = 'bun'; h.from = 'trolley'; this.sfx('pick'); return h.mode; }
    if (Math.abs(x - tb - 29) < 34 && y > 615 && y < 700 && this.buns > 0) { h.mode = 'bun'; h.from = 'bag'; this.sfx('paper'); return h.mode; }
    if (Math.hypot(x - tb + 27, y - 656) < 44 && r.table.fruit > 0) { h.mode = 'bun'; h.from = 'fruit'; this.sfx('pick'); return h.mode; }
    for (const f of this.floorBuns) if (Math.hypot(x - f.x, y - f.y) < 44) { h.mode = 'bun'; h.from = 'floor'; this.floorBuns.splice(this.floorBuns.indexOf(f), 1); return h.mode; }
    if ((Math.hypot(x - m.tip.x, y - m.tip.y) < 52 || m.nearTrunk(x, y) < 32) && !(this.place && behind(this.place, r, x, y))) { h.mode = 'trunk'; m.grabbed = true; m.reach = { x, y }; this.goal = null; this.lure = null; this.sfx('grab'); return h.mode; }
    const on = this.wornAt(x, y);
    if (on && !(this.place && behind(this.place, r, x, y))) { h.mode = 'worn'; h.item = on; return h.mode; }
    const it = this.itemAt(x, y);
    const body = m.inside(x, y, 6), hid = this.place && behind(this.place, r, x, y);
    if (it && !(body && !hid && it.home)) { this.items.splice(this.items.indexOf(it), 1); it.home = false; h.mode = 'item'; h.item = it; this.sfx('pick'); return h.mode; }
    if (Math.hypot(x - r.bath.x + 168, y - 552) < 50) { h.mode = 'tap'; r.bath.run = !r.bath.run; this.sfx(r.bath.run ? 'tap' : 'creak'); return h.mode; }
    const p = this.panel(x, y);
    if (body && !(p && (hid || this.place === p))) { h.mode = 'press'; h.in = Math.sign(x - m.c.x) || 1; h.cx = m.c.x; this.sfx('squish', 0.4); return h.mode; }
    if (p) { h.mode = 'panel'; h.panel = p; const q = r[p], shut = p === 'window' ? q.close > 0.5 : q.open < 0.5; q.want = p === 'window' ? (shut ? 0 : 1) : shut ? 1 : 0; this.sfx(p === 'window' ? 'cloth' : 'creak'); return h.mode; }
    void visiting; h.mode = 'pan'; return h.mode;
  }
  move(x, y) {
    const h = this.hand, d = Math.hypot(x - h.x, y - h.y); h.path += d; h.moved = Math.max(h.moved, Math.hypot(x - h.sx, y - h.sy)); h.x = x; h.y = y; h.acc = (h.acc || 0) + d;
    if (h.mode === 'you' && h.moved > 16) { this.you.to = clamp(x + h.ox, 60, 1540); if (this.holding && !this.key) this.exhale(); }
    if (h.mode === 'worn' && h.moved > 26) { this.takeOff(h.item); h.mode = 'item'; }
    if (h.mode === 'press' || h.mode === 'panel') h.stroke += d;
  }
  up() {
    const h = this.hand, m = this.m, mode = h.mode; h.mode = null; this.pushing = false;
    if (mode === 'trunk') { m.grabbed = false; m.reach = null; m.want = 0; this.tryPlace(); }
    if (mode === 'press' && !this.place) { m.want = 0; if (h.pushed) this.tryPlace(); } h.pushed = false;
    if (mode === 'you') { if (this.holding && !this.key) this.exhale(); else if (h.moved < 16 && this.phase === 'visit' && this.casual <= 0) { this.casual = 6; this.youSay(this.pick(SCRIPT.you.casual)); this.notice(this.youHead(), 1.6); } }
    if (mode === 'item') this.drop(h.item, h.x, h.y);
    if (mode === 'worn') { h.item.slip = 0; this.slips = this.slips.filter((s) => s.item !== h.item); }
    if (mode === 'bun') this.dropBun(h);
    if (mode === 'fix' && h.slip) h.slip.held = false;
    h.slip = null; h.item = null;
  }
  letGo() { if (this.hand.mode) this.up(); }
  takeOff(it) { this.worn.splice(this.worn.indexOf(it), 1); it.slip = 0; this.slips = this.slips.filter((s) => s.item !== it); this.sfx('cloth'); }
  nearPlace(x = this.m.c.x, room = this.room) { let best = null, d = 1e9; for (const k in PLACES) { const e = Math.abs(room[k].x - x) / PLACES[k].reach; if (e < 1 && e < d) { d = e; best = k; } } return best; }
  tryPlace() { if (this.place || this.phase === 'dress' || this.squeeze > 0) return; const p = this.nearPlace(); if (p) this.put(p); }
  drop(it, x, y) {
    const m = this.m, slot = KINDS[it.kind].slot, over = m.inside(x, y, 46) || (slot === 'trunk' && m.nearTrunk(x, y) < 60);
    if (over && (!this.place || !behind(this.place, this.room, x, y) || this.place === 'bed')) { this.wear(it, x, y); return; }
    Object.assign(it, { x: clamp(x, 40, 1560), y: clamp(y, 100, 815), vy: 0, home: false }); this.items.push(it); this.sfx('cloth');
  }
  wear(it, x, y) {
    const k = KINDS[it.kind], m = this.m, shed = (f) => { for (const o of this.worn.filter(f)) { this.takeOff(o); Object.assign(o, { x: m.c.x + 150 * (this.rnd() < 0.5 ? -1 : 1), y: m.c.y, vy: -200 }); this.items.push(o); } };
    if (k.slot === 'drape') shed((o) => KINDS[o.kind].slot === 'drape');
    if (k.full) shed((o) => KINDS[o.kind].full);
    for (const s of ['face', 'frame', 'neck', 'trunk']) if (k.slot === s) shed((o) => KINDS[o.kind].slot === s);
    if (k.slot === 'back' || k.slot === 'coat') { let best = 0, d = 1e9; for (let i = 0; i < 26; i++) { const p = m.skin(i / 26, 1), e = Math.hypot(p.x - x, p.y - y); if (e < d) { d = e; best = i / 26; } } it.u = best; it.v = 0.94; if (k.slot === 'back' && m.skin(best).y > m.c.y) it.u = m.around(0.75); }
    it.h = null; it.slip = 0; it.side = this.rnd() < 0.5 ? -1 : 1; it.home = false; it.tilt = (this.rnd() - 0.5) * 0.16; if (it.kind === 'frame') it.picture = false;
    if (k.full) this.worn.unshift(it); else this.worn.push(it);
    m.nudge(x, y, 0, 190, 120); m.blink = 1; m.joy = Math.max(m.joy, 0.5); this.sfx('flump'); this.event('wear', it.kind); if (it.kind === 'lampshade') this.charge('lampshade', this.bill.some((b) => b.k === 'lampshade') ? 0 : 1);
  }
  goHome(it) {
    const r = this.room, b = r.bed.x, y = bedTop(r);
    const at = { lampshade: [r.lamp.x, 404], bedspread: [b + 84, y - 14], rug: [770, 836], cushion: [b - 88, y - 42], cushion2: [b - 16, y - 36], hat: [1366, 520], towel: [85, 430], cap: [356, 404], glasses: [320, 306], frame: [752, 318], sign: [1366, 404] }[it.kind] || [800, 806];
    it.x = at[0]; it.y = at[1]; it.vy = 0;
  }

  // ---------- Buns ----------
  dropBun(h) {
    const m = this.m, near = Math.hypot(h.x - m.tip.x, h.y - m.tip.y) < 90 || m.inside(h.x, h.y, 24); this.lure = null;
    if (h.from === 'bag' && !near && Math.abs(h.x - this.room.table.x) < 60 && h.y < 720) return;
    if (h.from === 'fruit' && !near && Math.abs(h.x - this.room.table.x) < 60 && h.y < 720) return;
    if (h.from === 'bag') this.buns--;
    if (h.from === 'fruit') { this.room.table.fruit--; this.charge('fruit'); }
    if (h.from === 'trolley') { this.trolley.buns--; if (this.v?.on && Math.hypot(this.v.look.x - this.trolley.x, this.v.look.y - 600) < 170) { this.worry(14); this.vSay('I saw that.'); } }
    if (near) return this.eat();
    const p = this.nearPlace(h.x); this.floorBuns.push({ x: clamp(h.x, 60, 1540), y: Math.min(h.y, 805), vy: 0, place: p && Math.abs(h.x - this.room[p].x) < 110 && h.y < 780 ? p : null });
  }
  eat() { this.charge('buns'); this.gas++; this.calm = Math.min(100, this.calm + 13); this.trust = Math.min(100, this.trust + 2.5); this.m.joy = 1; this.m.sulk = 0; this.sfx('munch'); this.slips = this.slips.filter((s) => s.kind !== 'trunk'); this.nextSlip = Math.max(this.nextSlip, 3.5); for (let i = 0; i < 5; i++) this.spark('crumb', this.m.mouth.x, this.m.mouth.y + 10); this.heart(); }
  heart() { this.spark('heart', this.m.head.x, this.m.head.y - 70, { vx: (this.rnd() - 0.5) * 30, vy: -60, len: 1.4, r: 13 }); }
  hurt(n) { if (this.sore > 0) return; this.sore = 1.2; this.trust = Math.max(0, this.trust - n); this.calm = Math.max(0, this.calm - 8); this.m.sulk = 1; this.sfx('sulk'); this.event('sulk'); if (this.phase === 'visit') this.noise(9); }

  // ---------- Breath and coughs ----------
  hold(on, key = true) { if (on && this.busy && this.breath > 0.12 && !this.gasp) { if (!this.holding) this.sfx('inhale'); this.holding = true; this.key = key; } else if (!on && this.holding) this.exhale(); }
  exhale() { this.holding = false; this.key = false; if (this.breath < 0.03) { this.gasp = 1.2; this.sfx('gasp'); this.calm = Math.max(0, this.calm - 10); this.youSay('Haaah!', 1.2); if (this.phase === 'visit') this.noise(7); } else this.sfx('exhale'); }
  coughNow() {
    if (!this.busy || this.cough > 0.5) return; this.cough = 1.2; this.coughs++; this.sfx('cough'); this.youSay(this.pick(SCRIPT.you.cough), 1); this.you.jolt = 1;
    const s = this.slips.find((q) => q.kind === 'rumble'); if (s && s.age > 0.55) { s.done = true; this.sfx('rumble', 0.5); this.calm = Math.min(100, this.calm + 2); this.event('covered'); this.spark('note', this.you.x, FRONT - 300); }
    if (this.phase !== 'visit') return;
    this.coughLog = this.coughLog.filter((t) => this.t - t < 14); this.coughLog.push(this.t);
    if (this.coughLog.length >= 4) { this.coughLog = []; this.charge('lozenge'); this.vSay(LOZENGE); this.worry(7); } else if (!this.q && !this.test) this.notice(this.youHead(), 1.5);
  }
  noise(n) { if (this.phase === 'lobby') { if (this.cough <= 0) this.sus = Math.min(99, this.sus + n * 0.7); return; } if (this.phase !== 'visit' || !this.v) return; if (this.cough > 0) n *= 0.15; this.worry(this.covers.has('noise') ? n * 0.4 : n); if (n > 3) this.notice(this.spot(), 1.6); }
  worry(n) { if (this.phase === 'visit') this.sus = clamp(this.sus + n, 0, 100); }
  notice(pt, t) { const v = this.v; if (!v || !v.on || this.q || this.test) return; v.att = { pt, t }; }

  // ---------- Bits of her getting out ----------
  couldSlip() {
    const hid = !!this.place, head = hid || headCovered(this.worn) || (this.m.pose === 'flat' && draped(this.worn)), out = [], open = (k) => this.slips.some((s) => s.kind === k), fruit = this.room.table;
    if (head && !open('ear')) out.push('ear', 'ear'); if ((hid || draped(this.worn)) && !open('tail')) out.push('tail', 'tail');
    if (!open('rumble')) { out.push('rumble'); if (this.gas > 1) out.push('rumble'); }
    if (!open('trunk') && !this.m.grabbed) { if (this.trolley?.buns > 0) out.push('trunk', 'trunk', 'trunk'); else if (fruit.fruit > 0 && Math.abs(fruit.x - this.m.c.x) < 560) out.push('trunk'); }
    const loose = this.worn.filter((i) => !i.slip && KINDS[i.kind].slot !== 'drape'); if (loose.length && !open('item')) out.push('item'); if (loose.length > 6) out.push('item', 'item');
    if ((this.place === 'wardrobe' || this.place === 'window') && !open('gap')) out.push('gap');
    return out;
  }
  slipOut(kind) {
    const s = { kind, out: 0, hold: 0, age: 0, held: false };
    if (kind === 'item') { const loose = this.worn.filter((i) => !i.slip && KINDS[i.kind].slot !== 'drape'); if (!loose.length) return; s.item = this.pick(loose); s.item.slip = 0.02; }
    if (kind === 'rumble') { this.m.rumbling = 1; this.sfx('tummy'); }
    if (kind === 'ear') this.sfx('pop', 1.2); if (kind === 'tail') this.sfx('swish'); if (kind === 'trunk') this.sfx('sniff'); if (kind === 'gap') this.sfx('creak'); if (kind === 'sneeze') this.sfx('sniff');
    this.slips.push(s); this.event('slip', kind); return s;
  }
  slipTick(dt, freeze) {
    const r = this.room, m = this.m;
    for (const s of this.slips) {
      const still = this.holding && s.kind !== 'item'; s.age += still ? dt * 0.12 : dt;
      s.held = this.hand.mode === 'fix' && this.hand.slip === s;
      if (s.held) { s.hold += dt / 0.5; s.out = Math.max(0.25, s.out - dt * 1.1); } else if (!still) { s.hold = Math.max(0, s.hold - dt); s.out = Math.min(1, s.out + dt * (s.kind === 'trunk' ? 0.42 : 2.2)); }
      if (s.kind === 'item') { const w = wearAt(m, s.item, this.worn); s.at = { x: w.x, y: w.y + (s.item.kind === 'coat' ? 40 : 0) }; if (!s.held) s.item.slip = Math.min(1, s.item.slip + dt * 0.19); if (s.item.slip >= 1) { s.done = true; const it = s.item; this.worn.splice(this.worn.indexOf(it), 1); Object.assign(it, { slip: 0, x: w.x, y: w.y, vy: 0 }); this.items.push(it); this.sfx('flump'); this.noise(6); } }
      else if (s.kind === 'gap') { const k = r[this.place]; if (!k) { s.done = true; continue; } s.at = { x: k.x, y: 486 }; if (this.place === 'wardrobe') k.open = Math.max(k.open, s.out * 0.62); else k.close = Math.min(k.close, 1 - s.out * 0.42); k.want = null; }
      else if (s.kind === 'rumble') { s.at = { x: m.c.x, y: m.c.y + 20 }; m.rumbling = 1; if (s.age > 1.75) { s.done = true; if (!freeze) { this.sfx('rumble', 1); m.nudge(m.c.x, m.c.y, 0, 90, 200); if (this.cough <= 0) { this.noise(15); this.event('rumble'); if (this.sus > 30 && !this.covers.has('noise') && this.nextAsk <= 3) this.ask('noise'); } } } if (s.hold >= 1) { s.done = true; } }
      else if (s.kind === 'sneeze') { s.at = { ...m.tip }; m.sneeze = s.out * 0.7; if (s.age > 3) { s.done = true; m.sneeze = 1; this.sfx('sneeze'); this.charge('sneeze'); this.shake = 0.8; r.vase.v += 2; this.noise(26); for (const it of this.worn.slice(0, 3)) { this.takeOff(it); Object.assign(it, { x: m.head.x + 200 * m.dir, y: m.head.y, vy: -300 }); this.items.push(it); } } }
      else {
        s.at = anchor(s.kind, m, this.place, r, this.worn);
        if (s.kind === 'trunk') { s.to = this.trolley?.buns > 0 ? { x: this.trolley.x, y: 618 } : { x: r.table.x - 27, y: 650 }; if (s.out >= 1 && s.age > 2.9) { const near = Math.hypot(s.to.x - s.at.x, s.to.y - s.at.y) < 420; if (near) { if (this.trolley?.buns > 0) { this.trolley.buns--; this.charge('buns'); } else if (r.table.fruit > 0) { r.table.fruit--; this.charge('fruit'); } this.sfx('munch'); this.gas++; this.calm = Math.min(100, this.calm + 9); this.event('stole'); } s.done = true; } }
        if (s.age > 11) s.done = true;
      }
      if (s.hold >= 1 && !s.done) { s.done = true; this.sfx('tuck'); this.calm = Math.min(100, this.calm + 2.5); this.event('tuck', s.kind); if (s.item) s.item.slip = 0; if (s.kind === 'gap') { const k = r[this.place]; if (k) { if (this.place === 'window') k.want = 1; else { k.open = 0; k.want = null; this.sfx('click'); } } } }
    }
    this.slips = this.slips.filter((s) => { if (s.done && s.held) { this.hand.mode = null; this.hand.slip = null; } return !s.done; });
  }

  // ---------- Questions and terrible answers ----------
  // Somebody has stopped in front of the very thing she is in. The same place two nights running looks worse,
  // unless the hotel staff already expect what you claimed was in there.
  *doubt(p) {
    if (this.place !== p || p === 'bed' || this.claim) return;
    yield { look: () => this.at(p), t: 0.9 }; if (this.place !== p) return;
    const expLines = this.expected && RUMOR_DOUBT[p]?.[this.expected];
    if (expLines) { this.sus = Math.max(this.sus, 24); this.ask('body', this.pick(expLines)); }
    else { this.sus = Math.max(this.sus, 30 + 14 * Math.min(3, this.habit)); this.ask('body', this.pick(this.habit ? AGAIN[p] : DOUBT[p])); }
    yield { t: 0.5 };
  }
  ask(about, line) {
    if (this.q || this.test || !this.v) return; const who = QUESTIONS[this.v.who] ? this.v.who : 'guest', Q = QUESTIONS[who];
    const part = about === 'body' || about === 'head' || about === 'feet' ? (this.seen.head > 0.9 && this.seen.lump < 0.5 && !headCovered(this.worn) ? 'elephant' : 'body') : about;
    let ids;
    if (part === 'body' || part === 'elephant') {
      const fit = WHOLE.filter((k) => k !== 'what' && k !== this.claim && rumorFits(this, k)), rest = WHOLE.filter((k) => !fit.includes(k) && k !== this.claim && k !== 'what' && k !== 'damp');
      if (!this.claim && this.expected && RUMORS[this.expected]) {
        const altFit = fit.filter((k) => k !== this.expected && k !== 'damp'), alt = altFit.length ? this.pick(altFit) : (fit.includes('damp') && this.expected !== 'damp' ? 'damp' : this.pick(rest.filter((k) => k !== this.expected)));
        ids = [this.expected, alt, 'what'];
      } else {
        const specific = fit.filter((k) => k !== 'damp'), pool = specific.length ? specific : fit;
        const good = this.claim ? [this.claim] : [this.pick(pool.length ? pool : ['statue'])], more = pool.filter((k) => !good.includes(k));
        ids = [good[0], more.length && this.rnd() < 0.6 ? this.pick(more) : this.pick(rest.filter((k) => !good.includes(k))), 'what'];
      }
    } else ids = Object.keys(CLAIMS).filter((k) => CLAIMS[k].part === part);
    ids = [...new Set(ids)].slice(0, 3); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    this.q = { about: part, line: line || this.pick(Q[part] || Q.body), options: ids.map((id) => ({ id, text: this.claim === id || this.expected === id ? CLAIMS[id].still : CLAIMS[id].say })), t: 12 }; this.asked++;
    this.vSay(this.q.line, 13); this.sfx('ask'); this.letGo(); this.event('ask', part);
  }
  cloak() {
    const rg = this.expected && RUMORS[this.expected]?.guest;
    this.q = {
      about: 'cloak',
      line: rg ? rg.ask : 'Is this the cloakroom?',
      t: 12,
      options: rg
        ? rg.opts.map((text, i) => ({ id: 'c' + i, text }))
        : [{ id: 'c0', text: 'Yes. That’s the coat stand.' }, { id: 'c1', text: 'Only for very large coats.' }, { id: 'c2', text: 'It’s a bedroom.' }],
    };
    this.vSay(this.q.line, 13); this.sfx('ask'); this.letGo();
  }
  choose(i) {
    const q = this.q; if (!q) return; const o = q.options[i]; if (!o) return; this.q = null; this.v.say = null; this.youSay(o.text, 2.6); this.nextAsk = 8;
    const note = (text) => { if (!this.lies.includes(text)) this.lies.push(text); this.event('lie', text); }; note(o.text.replace(/’/g, "'"));
    if (q.about === 'cloak') {
      const rg = this.expected && RUMORS[this.expected]?.guest, idx = Number(o.id.slice(1)) || 0;
      const reply = rg ? rg.reply[idx] : (o.id === 'c2' ? 'How modern. Where do the coats go?' : o.id === 'c1' ? 'Then you’ll love these.' : 'It’s very sturdy. Is it Danish?');
      this.wait = { t: 1.6, then: () => this.vSay(reply) };
      if (o.id === 'c0') { if (this.expected) this.spreadRumor(this.expected); else this.spreadRumor('coats'); }
      for (const k of ['body', 'feet', 'trunk', 'tail', 'ear']) this.covers.add(k); return;
    }
    const c = CLAIMS[o.id], whole = !c.part, same = this.claim === o.id, clash = whole && this.claim && !same && o.id !== 'what';
    const doubleDown = whole && !this.claim && this.expected === o.id, pivot = whole && !this.claim && this.expected && this.expected !== o.id && o.id !== 'what';
    const fits = whole ? (o.id === 'what' ? c.fits(this) : rumorFits(this, o.id)) : c.fits(this), good = fits && !clash;
    if (!good) {
      this.worry(clash ? 13 : 11);
      const loseLine = clash ? 'A moment ago it was something else.' : doubleDown ? `That doesn’t look like ${RUMORS[o.id].a} at all!` : c.lose;
      this.wait = { t: 1.7, then: () => this.vSay(loseLine) }; return;
    }
    for (const k of c.covers) this.covers.add(k); if (whole && o.id !== 'what') this.claim = o.id;
    if (pivot) {
      this.worry(5); const clashLine = contradictionLine(this.expected, o.id, (a) => this.pick(a));
      if (!c.ask) { this.spreadRumor(o.id); this.wait = { t: 1.7, then: () => { this.vSay(`${clashLine} ${c.win}`); this.sus = Math.max(8, this.sus - 14); this.event('win', o.id); } }; return; }
      this.wait = { t: 1.7, then: () => { this.vSay(`${clashLine} ${c.ask}`); this.test = { id: o.id, c, ...c.test, stage: 'go', t: 0, pivot: true }; } }; return;
    }
    this.sus = Math.max(4, this.sus - (doubleDown ? 20 : 12));
    if (!c.ask || same) {
      if (whole && o.id !== 'what') this.spreadRumor(o.id);
      this.wait = { t: 1.7, then: () => { this.vSay(same ? 'So you said.' : c.win); this.sus = Math.max(0, this.sus - (doubleDown ? 20 : 16)); this.event('win', o.id); } }; return;
    }
    this.wait = { t: 1.7, then: () => { this.vSay(doubleDown ? `Ah, yes—${RUMORS[o.id].the}! ${c.ask}` : c.ask); this.test = { id: o.id, c, ...c.test, stage: 'go', t: 0, doubleDown }; } };
  }
  press() { const t = this.test; if (t?.kind === 'shout' && t.stage === 'prompt') { this.youSay(t.word, 1.6); this.sfx('shout', t.word); this.youJump = 1; if (t.id === 'lamp') this.lit = 1; if (t.id === 'bell') this.sfx('ding'); this.finish(true); } }
  finish(ok) {
    const t = this.test, v = this.v; this.test = null; v.sit = 0; v.lean = 0; v.arm = null; v.lift = 0; v.can = false; v.pull = false; if (v.gaveHat) { v.gaveHat = false; v.hatOff = false; }
    this.vSay(ok ? t.c.win : t.c.lose); this.nextAsk = 9; v.pause = 1.5;
    if (ok) { if (RUMORS[t.id]) this.spreadRumor(t.id); this.sus = Math.max(0, this.sus - (t.doubleDown ? 32 : t.pivot ? 22 : 26)); this.calm = Math.min(100, this.calm + 8); this.sfx('win'); this.event('win', t.id); this.m.joy = 0.8; } else { for (const k of t.c.covers) this.covers.delete(k); if (this.claim === t.id) this.claim = null; this.worry(20); this.sfx('lose'); this.event('lose', t.id); }
  }
  testTick(dt) {
    const t = this.test, v = this.v, m = this.m; t.t += dt; v.att = null; v.on = true;
    const side = v.x > m.c.x ? 1 : -1, near = clamp(m.c.x + side * (t.act === 'sit' ? 0 : t.act === 'tail' || t.act === 'hat' || t.act === 'bow' ? 176 : 190), 500, 1420); v.aim = () => ({ x: m.c.x, y: m.c.y - 30 });
    if (t.stage === 'go') { v.to = near; if (Math.abs(v.x - near) < 14 || t.t > 4) { t.stage = t.kind === 'still' ? 'still' : 'beat'; t.t = 0; if (t.kind === 'still') { this.calm = Math.max(4, this.calm - 6); this.sfx('tense'); } } return; }
    const reach = { x: -side * 78, y: 40 };
    if (t.act === 'sit') { v.sit = Math.min(1, v.sit + dt * 3); const top = topAt(m, m.c.x); v.lift = lerp(v.lift, Math.max(0, 768 - Math.min(768, top)) - 84 * 1, ease(9, dt)); if (t.t < 0.5) m.nudge(m.c.x, top, 0, 26, 110); m.weight = 0.5; } else if (t.act === 'bow') { v.lean = lerp(v.lean, 0.5, ease(5, dt)); v.arm = reach; } else if (t.act === 'peer') v.lean = lerp(v.lean, 0.28, ease(4, dt)); else if (t.act === 'hat') { v.gaveHat = true; v.hatOff = true; v.arm = { x: reach.x, y: -10 }; } else if (t.act === 'pour') { v.can = true; v.arm = { x: reach.x, y: -4 }; if (this.rnd() < dt * 20) this.spark('drop', v.x - side * 120, v.y_ || 560, { vx: 0, vy: 60, r: 4 }); } else if (t.act === 'tail') { v.arm = { x: reach.x, y: 60 + Math.sin(t.t * 9) * 10 }; m.wag = Math.max(m.wag, 0.3); } else { v.arm = { x: reach.x, y: 34 + Math.sin(t.t * 7) * 8 }; if (t.act === 'pat') m.nudge(m.c.x + side * 100, m.c.y, -side * 9, 0, 70); }
    if (t.stage === 'still') {
      this.calm = Math.max(0, this.calm - dt * 5); if (!t.sent && t.t > 0.9) { t.sent = true; const k = this.couldSlip().filter((q) => q === 'ear' || q === 'tail' || q === 'gap' || q === 'item'); if (k.length) this.slipOut(this.pick(k)); }
      if (t.t > 4.4) { m.weight = 0; this.finish(!this.slips.some((s) => s.kind !== 'rumble' && s.out > 0.3 && !(s.kind === 'item' && s.item.slip < 0.5))); }
    } else if (t.stage === 'beat') { if (t.t > 0.7) { t.stage = 'prompt'; t.t = 0; this.sfx('tense'); this.event('prompt'); } } else if (t.t > 3) this.finish(false);
  }

  // ---------- Being looked at ----------
  watch(dt) {
    const v = this.v, L = v.look, m = this.m; let grey = 0, lump = 0, head = 0, body = 0, most = 0, part = '';
    const list = parts(m, this.worn, this.place, this.room), you = this.you.x;
    for (const p of list) {
      if (((p.x - L.x) / GAZE.rx) ** 2 + ((p.y - L.y) / GAZE.ry) ** 2 > 1 || p.hidden) continue;
      if (Math.abs(p.x - you) < 48 && p.y > FRONT - 270) continue; // you are standing, very casually, in the way
      let w = p.w; if (p.part === 'body' && headCovered(this.worn)) w *= 0.35; // without a face it is only something large and grey
      if (this.covers.has(p.part)) w *= 0.1; if (p.worn) { lump += p.w; continue; }
      grey += w; if (p.part === 'head') head += w; if (p.part === 'body') body += w; const g = { head: 0, ear: 0, tail: 0, trunk: 0, body: 0, feet: 0, ...this.tally }; g[p.part] += w; this.tally = g;
    }
    for (const s of this.slips) if (['ear', 'tail', 'trunk'].includes(s.kind) && s.at) {
      const q = s.kind === 'trunk' && s.tip ? s.tip : s.at; if (((q.x - L.x) / GAZE.rx) ** 2 + ((q.y - L.y) / GAZE.ry) ** 2 > 1.1 || (Math.abs(q.x - you) < 56 && q.y > FRONT - 270)) continue;
      const w = s.out * { ear: 1.3, tail: 1, trunk: 1.5 }[s.kind] * (this.covers.has(s.kind) ? 0.15 : 1) * (this.holding ? 0.5 : 1) * (s.held ? 0.5 : 1) * (this.place ? 1.7 : 1); grey += w; this.tally = { ...this.tally, [s.kind]: (this.tally?.[s.kind] || 0) + w * 2 };
    }
    for (const k in this.tally) if (this.tally[k] > most) { most = this.tally[k]; part = k; } this.tally = {};
    const k = ease(6, dt), S = this.seen; S.grey = lerp(S.grey, grey, k); S.lump = lerp(S.lump, lump, k); S.head = lerp(S.head, head, k); if (part) S.part = part;
    if (this.info.who === 'guest') grey *= 0.45; // they have already decided what she is
    const rumorMatch = !this.claim && this.expected && rumorFits(this, this.expected);
    const wrong = this.claim && grey > 0.5 ? 1.35 : 1, odd = this.covers.has('body') ? 0 : lump * (rumorMatch ? 0.7 : 1.7);
    const rate = (grey * 3.3 + odd) * wrong * (1 + this.night * 0.05) * (rumorMatch ? (this.rumorStreak >= 2 ? 0.55 : 0.65) : 1);
    if (rate > 0.4) this.sus = Math.min(100, this.sus + Math.min(rate, 26) * dt); else this.sus = Math.max(0, this.sus - 2.6 * dt);
    if (Math.abs(m.c.vx) > 34 && grey + lump > 0.6) { this.sus = Math.min(100, this.sus + 9 * dt); if (this.claim && this.mutter <= 0) { this.mutter = 7; this.vSay({ sofa: 'The sofa is leaving.', lamp: 'The lamp is leaving.', aunt: 'Your aunt is very light on her feet.', statue: 'The statue has somewhere to be.' }[this.claim] || 'It moved.'); } }
    else if (this.claim && grey > 0.8 && this.mutter <= 0 && !v.say) { const n = { sofa: 'A sofa', lamp: 'A lamp', aunt: 'An aunt', statue: 'A statue', coats: 'Coats', lining: 'Curtains', damp: 'Damp', duck: 'A duck' }[this.claim], w = { ear: 'with ears', tail: 'with a tail', trunk: 'with a trunk', head: 'with eyelashes', feet: 'with toenails' }[S.part]; if (n && w) { this.mutter = 8; this.vSay(`${n}… ${w}.`); } }
    if (this.sus >= 100) return this.catch();
    if (this.nextAsk <= 0 && this.sus > (this.claim ? 46 : 34) && rate > 1 && this.asked < 4) this.ask(!this.covers.has('body') && (lump > 0.7 || S.part === 'body') ? 'body' : S.part || 'body');
  }
  catch() {
    this.caught++; this.q = null; this.test = null; this.wait = null; this.slips = []; this.letGo(); this.phase = 'caught'; this.t0 = 0; this.stage = 0; this.v.say = null; this.v.sit = 0; this.v.lift = 0; this.v.lean = 0; this.v.arm = null; this.v.att = null; this.m.weight = Math.min(this.m.weight, 1); this.you.say = null; this.sfx('silence');
    if (this.v.who !== 'manager') { this.boss = { ...this.visitor('manager', 1478), to: 1400 }; this.v.to = Math.max(this.v.x, 1180); } this.event('caught', this.caught);
  }
  caughtTick(dt) {
    this.t0 += dt; const b = this.boss || this.v, m = this.m; b.aim = () => ({ x: m.head.x, y: m.head.y }); if (!this.boss) b.to = clamp(m.c.x + (b.x > m.c.x ? 260 : -260), 520, 1400); m.shut = 1; b.brow = 1;
    if (this.stage === 0 && this.t0 > 3) { this.stage = 1; b.hatOff = true; b.arm = { x: -b.dir * 6, y: 62 }; b.holdHat = true; this.sfx('cloth'); }
    if (this.stage === 1 && this.t0 > 4.4) { this.stage = 2; const line = CAUGHT[Math.min(this.caught, CAUGHT.length) - 1]; b.say = { text: line, t: 3.2, len: 3.2 }; b.writing = true; this.charge('elephant' + this.caught, 1, line.replace(/\.$/, '')); this.sfx('pencil'); }
    if (this.stage === 2 && this.t0 > 7.6) { this.stage = 3; b.hatOff = false; b.holdHat = false; b.writing = false; b.arm = null; this.goodbye(); }
  }
  goodbye() { this.phase = 'leaving'; this.letGo(); this.q = null; this.test = null; for (const p of [this.v, this.boss, ...this.crowd]) if (p) { p.to = 1478; p.aim = () => ({ x: 1470, y: 500 }); p.on = false; p.att = null; } this.slips = []; this.leaveT = 0; }

  // ---------- Who comes to the door ----------
  at(place) { return { x: this.room[place].x, y: place === 'bath' ? 590 : place === 'bed' ? 660 : 480 }; }
  stand(place) { const x = this.room[place].x; return clamp(x > 900 ? x - 210 : x + 230, 500, 1400); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  *manager() {
    const S = SCRIPT.manager, r = this.room; yield { go: 1330 }; yield { look: () => this.youHead(), t: 1.2 }; this.vSay(S.hello[0]); yield { look: () => this.youHead(), t: 2.4 }; this.vSay(S.hello[1]); yield { look: () => ({ x: 800, y: 60 }), t: 2.6 };
    const places = this.shuffle(['window', 'wardrobe', 'bath', 'bed']);
    for (const p of places) { yield { go: this.stand(p), peek: p }; this.vSay(p === 'bed' ? (r.bed.state ? S.bed : S.bedOk) : p === 'window' ? (r.window.close > 0.5 ? S.window : S.windowOpen) : S[p]); yield { look: () => this.at(p), t: 2.5 }; yield* this.doubt(p); yield { look: () => this.youHead(), t: 0.9 }; if (this.rnd() < 0.5 && !this.place) yield { look: () => this.spot(), t: 2 }; }
    this.vSay(S.vase); yield { look: () => ({ x: r.vase.x, y: 560 }), t: 1.8 };
    yield { go: clamp(this.m.c.x + 250, 520, 1380) }; this.vSay(S.again); yield { look: () => this.spot(), t: 4.6 }; yield { look: () => this.youHead(), t: 1 };
    this.vSay(S.last); yield { go: 1400 }; yield { look: () => this.spot(), t: 1.6 };
  }
  *maid() {
    const S = SCRIPT.maid, r = this.room, v = this.v, rm = this.expected && RUMORS[this.expected]?.maid;
    v.duster = true; if (rm?.act === 'shawl') { v.shawl = true; v.duster = false; } else if (rm?.act === 'fluff') { v.vacuum = true; v.duster = false; } else if (rm?.act === 'damp') { v.bucket = true; }
    yield { go: 1330 }; this.vSay(rm ? rm.hello : S.hello[0]); yield { look: () => this.youHead(), t: 2.8 };
    v.shawl = false; v.vacuum = false; v.duster = true;
    const jobs = this.shuffle(['window', 'wardrobe', ...(r.bath.x < 400 ? ['swap'] : ['bath'])]);
    for (const j of jobs) {
      const p = j === 'swap' ? 'bath' : j; this.vSay(j === 'swap' ? S.swap : S[j] || 'I’ll do the bath next.'); this.next = p; yield { look: () => this.at(p), t: 3.4 }; yield { go: this.stand(p) };
      const found = this.place === p; v.look = this.at(p); if (found) { this.sus = Math.max(this.sus, 36); this.ask('body'); yield { look: () => this.spot(), t: 0.6 }; }
      v.busy = true; v.on = false; v.arm = { x: 70 * (r[p].x > v.x ? 1 : -1), y: 20 }; this.sfx('dust');
      if (p === 'window' && !found) { r.window.want = 0; yield { look: () => this.at(p), t: 3.6 }; } else if (p === 'wardrobe' && !found) { r.wardrobe.want = 1; yield { look: () => this.at(p), t: 3.6 }; }
      else if (j === 'swap') { // the bath ends up in the bedroom, and the bed, such as it is, in the bathroom
        this.sfx('scrape'); const a = r.bath.x, b = r.bed.x; for (let i = 0; i <= 48; i++) { const u = i / 48, e = u * u * (3 - 2 * u), nb = lerp(a, b, e), dx = nb - r.bath.x; if (this.place === 'bath') this.shove(dx); const od = lerp(b, a, e) - r.bed.x; if (this.place === 'bed') this.shove(od); r.bath.x = nb; r.bed.x = lerp(b, a, e); for (const it of this.items) if (it.home && ['bedspread', 'cushion', 'cushion2'].includes(it.kind)) this.goHome(it); if (i % 12 === 0) this.sfx('scrape'); yield { t: 0.07 }; } this.charge('moved', 1, 'Bath, now in the bedroom'); this.puff(r.bath.x, 740, 10);
      } else yield { look: () => this.at(p), t: 3 };
      v.busy = false; v.on = true; v.arm = null; this.next = null; this.vSay(S.turn); yield { look: () => this.youHead(), t: 1.1 }; yield { look: () => ({ x: 800, y: 620 }), t: 1.3 }; yield { look: () => this.spot(), t: 2.2 };
    }
    yield { go: clamp(this.m.c.x + 190, 500, 1400) };
    const curR = this.claim && RUMORS[this.claim] ? this.claim : this.expected, rmNow = curR && RUMORS[curR]?.maid;
    if (rmNow) {
      const fits = rumorFits(this, curR), open = !this.place || this.place === 'bed';
      if (!fits && !this.claim && open) {
        this.ask('body', rmNow.mismatch); yield { look: () => this.spot(), t: 0.8 };
      } else if (rmNow.act === 'shawl') {
        v.shawl = true; v.duster = false; v.lean = 0.32; this.vSay(rmNow.say); yield { look: () => this.spot(), t: 1.8 };
        const shawl = { kind: 'shawl', home: false, x: clamp(this.m.c.x + 120, 120, 1480), y: 740, vy: 0 };
        if (open) this.wear(shawl, this.m.back.x, this.m.back.y); else this.items.push(shawl);
        this.charge('shawl'); v.shawl = false; v.lean = 0; v.duster = true;
        if (fits) { this.sus = Math.max(0, this.sus - 14); this.vSay(rmNow.fitWin); this.m.joy = 1; this.heart(); this.event('rumor_scene', 'maid_shawl'); }
        yield { look: () => this.spot(), t: 2.4 };
      } else if (rmNow.act === 'fluff') {
        v.vacuum = true; v.duster = false; v.busy = true; v.arm = { x: -80, y: 16 }; this.vSay(rmNow.say); yield { look: () => this.spot(), t: 1.2 };
        this.m.nudge(this.m.c.x, this.m.c.y - 40, -18, 90, 130); this.puff(this.m.c.x, this.m.c.y - 40, 8); this.sfx('dust');
        if (open) this.slipOut('sneeze');
        yield { look: () => this.spot(), t: 3.4 }; v.busy = false; v.arm = null; v.vacuum = false; v.duster = true;
        if (fits) { this.sus = Math.max(0, this.sus - 14); this.vSay(rmNow.fitWin); this.event('rumor_scene', 'maid_fluff'); yield { look: () => this.spot(), t: 1.6 }; }
      } else {
        this.vSay(rmNow.say); yield { look: () => this.spot(), t: 1.4 }; v.arm = { x: -80, y: 10 }; this.sfx('dust');
        if (open && ['polish', 'brush', 'pat'].includes(rmNow.act)) this.slipOut('sneeze');
        yield { look: () => this.spot(), t: 3.2 }; v.arm = null;
        if (fits) { this.sus = Math.max(0, this.sus - 12); this.vSay(rmNow.fitWin); this.event('rumor_scene', 'maid_' + rmNow.act); yield { look: () => this.spot(), t: 1.5 }; }
      }
    } else if (!this.place || this.place === 'bed') { this.vSay(S.dust); yield { look: () => this.spot(), t: 1.4 }; v.arm = { x: -80, y: 10 }; this.sfx('dust'); this.slipOut('sneeze'); yield { look: () => this.spot(), t: 4 }; v.arm = null; } else yield { look: () => this.spot(), t: 3 };
    this.vSay(S.last); yield { look: () => this.youHead(), t: 1.6 };
  }
  shove(dx) { const m = this.m; for (const p of [m.c, m.head, ...m.pts]) p.x += dx; for (const p of [...m.trunk, ...m.tail]) { p.x += dx; p.px += dx; } for (const f of m.feet) { f.x += dx; f.from += dx; f.to += dx; } }
  *waiter() {
    const S = SCRIPT.waiter, rw = this.expected && RUMORS[this.expected]?.waiter;
    this.trolley = { x: 1560, buns: 40, to: 1180 }; this.v.trolley = true; yield { go: 1300 }; this.vSay(rw ? rw.hello : S.hello[0]); yield { look: () => this.youHead(), t: 2.8 };
    this.trolley.to = clamp(this.m.c.x < 800 ? this.m.c.x + 380 : this.m.c.x - 360, 620, 1240); yield { go: clamp(this.trolley.to + 170, 560, 1400) }; this.v.trolley = false; let told = 40;
    for (let i = 0; i < 4; i++) {
      const chat = i === 2 && this.rumors.length > 1 ? pivotChatter(this.rumors) : S.chat[i % 3];
      this.vSay(chat || S.chat[i % 3]); yield { look: () => this.youHead(), t: 2.6 }; yield { look: () => this.spot(), t: 2.4 }; yield { look: () => ({ x: 800 + i * 120, y: 420 }), t: 2.4 }; const near = this.place || this.pick(['window', 'wardrobe']); yield { look: () => this.at(near), t: 1.6 }; if (i === 1) yield* this.doubt(near);
      const curW = this.claim && RUMORS[this.claim] ? this.claim : this.expected, rwNow = curW && RUMORS[curW]?.waiter;
      if (i === 1 && rwNow && !this.rumorDone) {
        this.rumorDone = true; const fits = rumorFits(this, curW), open = !this.place || this.place === 'bed', side = this.m.c.x < 1100 ? 1 : -1;
        yield { go: clamp(this.m.c.x + side * 195, 520, 1400) };
        if (!fits && !this.claim && open) {
          this.ask('body', rwNow.mismatch); yield { t: 0.6 };
        } else if (rwNow.act === 'tray') {
          // Sets a bun down on the 'sofa' without looking!
          this.v.offerBun = true; this.vSay(rwNow.say); yield { look: () => ({ x: this.trolley.x, y: 620 }), t: 1.6 }; this.v.offerBun = false;
          if (this.trolley.buns > 0) { this.trolley.buns--; told = this.trolley.buns; if (open) this.eat(); else this.floorBuns.push({ x: clamp(this.m.c.x + side * 60, 80, 1520), y: 680, vy: 0, place: null }); this.sfx('flump', 0.6); }
          if (fits) { this.sus = Math.max(0, this.sus - 14); this.vSay(rwNow.fitWin); this.event('rumor_scene', 'waiter_tray'); }
          yield { look: () => ({ x: this.trolley.x, y: 620 }), t: 1.6 };
        } else if (rwNow.act === 'bun') {
          // Offers your aunt a bun directly!
          this.v.offerBun = true; this.v.lean = 0.25; this.vSay(rwNow.say); yield { look: () => this.spot(), t: 1.8 }; this.v.offerBun = false; this.v.lean = 0;
          if (this.trolley.buns > 0) { this.trolley.buns--; told = this.trolley.buns; if (open) this.eat(); else this.floorBuns.push({ x: clamp(this.m.c.x + side * 80, 80, 1520), y: 740, vy: 0, place: null }); }
          if (fits) { this.sus = Math.max(0, this.sus - 14); this.vSay(rwNow.fitWin); this.event('rumor_scene', 'waiter_bun'); }
          yield { look: () => this.spot(), t: 1.6 };
        } else if (rwNow.act === 'crumb') {
          this.v.offerBun = true; this.vSay(rwNow.say); yield { look: () => this.spot(), t: 1.4 }; this.v.offerBun = false;
          if (this.trolley.buns > 0) { this.trolley.buns--; told = this.trolley.buns; this.floorBuns.push({ x: clamp(this.m.c.x + side * 70, 80, 1520), y: 700, vy: 0, place: this.place || null }); this.sfx('flump', 0.5); }
          if (fits) { this.sus = Math.max(0, this.sus - 12); this.vSay(rwNow.fitWin); this.event('rumor_scene', 'waiter_crumb'); }
          yield { look: () => this.spot(), t: 1.5 };
        } else {
          this.vSay(rwNow.say); yield { look: () => this.spot(), t: 1.9 };
          if (fits) { this.sus = Math.max(0, this.sus - 12); this.vSay(rwNow.fitWin); this.event('rumor_scene', 'waiter_' + rwNow.act); yield { look: () => this.spot(), t: 1.4 }; }
        }
        yield { go: clamp(this.trolley.x + 170, 560, 1400) };
      }
      this.vSay(S.count[i % 3]); yield { look: () => ({ x: this.trolley.x, y: 620 }), t: 2.8 };
      if (this.trolley.buns < told - 1 && !this.covers.has('buns') && !this.q) { this.sus = Math.min(92, this.sus + 12); this.ask('buns'); yield { t: 0.4 }; } else if (this.trolley.buns < told) this.worry(4); told = this.trolley.buns;
    }
    this.vSay(S.last); yield { look: () => this.youHead(), t: 1.8 }; for (const kind of ['cloche', 'napkin', 'doily']) this.items.push({ kind, x: this.trolley.x + (kind === 'cloche' ? 0 : kind === 'napkin' ? 90 : -90), y: 620, vy: 0, home: false }); this.v.trolley = true; yield { go: 1400 };
  }
  *guest() {
    const line = ['bride', 'uncle', 'granny', 'tall', 'aunt', 'twin', 'twin', 'uncle'], rg = this.expected && RUMORS[this.expected]?.guest; let n = 0; const r = this.room;
    for (let i = 0; i < line.length; i++) {
      if (i) { const old = this.v; old.to = 1500; old.on = false; old.say = null; old.att = null; old.aim = () => ({ x: 1500, y: 500 }); this.crowd.push(old); this.v = this.visitor(line[i]); this.v.coats = true; }
      this.v.coats = true; const side = this.m.c.x < 700 ? 1 : this.rnd() < 0.5 && this.m.c.x > 760 ? -1 : 1; yield { go: clamp(this.m.c.x + side * 260, 500, 1400) };
      if (i === 0) { this.cloak(); yield { t: 1.8 }; }
      else {
        const pool = rg ? rg.lines : SCRIPT.guest.lines;
        const chatter = i === 3 && this.rumors.length > 1 ? pivotChatter(this.rumors) : null;
        this.vSay(i === 7 ? (rg ? rg.uncle : SCRIPT.guest.uncle) : chatter || pool[i % pool.length]);
      }
      if (this.place === 'wardrobe') { r.wardrobe.want = 1; r.wardrobe.open = Math.max(0.5, r.wardrobe.open); } if (this.place === 'window') r.window.want = 0;
      yield { look: () => this.spot(), t: 0.9 };
      for (let k = 0; k < 5; k++) { this.toss(n++); this.v.arm = { x: (this.m.c.x < this.v.x ? -1 : 1) * 74, y: -20 }; yield { look: () => this.spot(), t: 0.34 }; } this.v.coats = false; this.v.arm = null;
      yield { look: () => this.spot(), t: 1.5 }; if (i === 7) { this.test = { id: 'hug', c: { covers: [], win: 'You’re a good friend.', lose: 'It hugged me back. Lovely.' }, kind: 'still', act: 'bow', stage: 'go', t: 0 }; yield { t: 0.2 }; }
    }
    this.vSay(SCRIPT.guest.last); yield { look: () => this.youHead(), t: 1.4 }; this.charge('coats', 40); for (const kind of ['veil', 'tophat', 'bouquet']) this.items.push({ kind, x: this.v.x + (kind === 'veil' ? -80 : kind === 'tophat' ? 60 : 0), y: 640, vy: 0, home: false });
  }
  toss(n) { const v = this.v; this.flying.push({ x: v.x, y: 560, sx: v.x, sy: 560, t: 0, len: 0.55, color: COATS[(n * 7) % COATS.length], fur: n % 9 === 4, u: this.m.around(0.5 + ((n * 0.618) % 1) * 0.5), v: 0.5 + ((n * 0.37) % 1) * 0.5, h: n % 4 === 3 ? [((n * 0.53) % 1) * 90 - 50, -58 + ((n * 0.29) % 1) * 40] : null }); this.sfx('cloth'); }
  play(dt) { // works through a visitor's script, one instruction at a time
    const v = this.v; if (this.wait) { this.wait.t -= dt; if (this.wait.t <= 0) { const f = this.wait.then; this.wait = null; f(); } return; } if (v.pause > 0) { v.pause -= dt; return; }
    for (let guard = 0; guard < 4; guard++) {
      if (!this.cmd) { const s = this.script.next(); if (this.q || this.test) { this.cmd = s.done ? { t: 0 } : s.value; this.cmd.left = this.cmd.t || 0; return; } if (s.done) { this.goodbye(); return; } this.cmd = s.value; this.cmd.left = this.cmd.t || 0; }
      const c = this.cmd; if (c.go != null) { v.to = c.go; if (c.peek) v.aim = () => this.at(c.peek); if (Math.abs(v.x - c.go) > 8) return; this.cmd = null; continue; }
      if (c.look) v.aim = c.look; c.left -= dt; if (c.left > 0) return; this.cmd = null;
    }
  }

  // ---------- Time passes ----------
  update(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; const slow = this.q ? 0.12 : 1, d = dt * slow, h = this.hand;
    for (const k of ['cough', 'gasp', 'casual', 'mutter', 'sore']) this[k] = Math.max(0, (this[k] || 0) - dt);
    this.shake = Math.max(0, this.shake - dt * 2.6); this.lit = Math.max(0, this.lit - dt * 0.14); if (this.toast && (this.toast.t -= dt) <= 0) this.toast = null;
    for (const p of [this.you, this.v, this.boss, ...this.crowd]) if (p?.say && (p.say.t -= dt) <= 0) p.say = null;
    h.t += dt; h.speed = lerp(h.speed || 0, (h.acc || 0) / dt, ease(14, dt)); h.acc = 0;
    if (this.phase === 'intro') this.introTick(dt);
    if (this.phase === 'prep') { this.clock -= dt; if (this.clock <= 0) { this.phase = 'knock'; this.knock = 0; this.knocks = 0; this.letGo(); } }
    if (this.phase === 'knock') { this.knock += dt; if (this.knocks < 3 && this.knock > 0.3 + this.knocks * 0.42) { this.knocks++; this.sfx('knock'); this.shake = 0.15; } if (this.knock > 6.5) { this.tell('He has his own key.'); this.enter(); } }
    if (this.phase === 'visit') {
      this.nextAsk -= d; if (this.q) { this.q.t -= dt; if (this.q.t <= 0) { const cloak = this.q.about === 'cloak'; this.q = null; this.v.say = null; if (!cloak) { this.worry(12); this.tell(SILENCE); this.nextAsk = 7; } } } else if (this.test) this.testTick(dt); else this.play(dt);
      if (this.phase === 'visit') {
        this.calm = Math.max(0, this.calm - d * (this.place === 'wardrobe' ? 1.5 : this.place === 'bath' ? 0.7 : 1.1) * (1 + this.m.weight * 0.6));
        if (!this.holding && !this.q) { this.nextSlip -= d; if (this.nextSlip <= 0) { const most = 1 + (this.night > 0 ? 1 : 0) + (this.calm < 25 ? 1 : 0), list = this.couldSlip(); if (this.slips.length < most && list.length) this.slipOut(this.pick(list)); this.nextSlip = lerp(2.3, 6.2, this.calm / 100) * (1.12 - this.night * 0.07) * (0.75 + this.rnd() * 0.5); } }
        if (this.v.on && !this.q) this.watch(d);
      }
    }
    if (this.phase === 'caught') this.caughtTick(dt);
    if (this.phase === 'leaving') { this.leaveT += dt; const all = [this.v, this.boss, ...this.crowd].filter(Boolean); if (all.every((p) => p.x > 1465) || this.leaveT > 7) { this.v = null; this.boss = null; this.crowd = []; this.trolley = null; this.room.door.want = 0; this.sfx('shut'); this.phase = 'after'; this.after = 0; } }
    if (this.phase === 'after') this.afterTick(dt);
    if (this.holding) { this.breath = Math.max(0, this.breath - dt / BREATH); if (this.breath <= 0) this.exhale(); } else this.breath = Math.min(1, this.breath + dt / 5.5);
    if (h.mode === 'you' && h.moved < 16 && h.t > 0.3 && !this.holding && !this.gasp) this.hold(true, false);
    this.slipTick(d, !!this.q); this.handTick(dt); this.furniture(dt); this.mabelTick(dt); this.peopleTick(dt); this.loose(dt);
  }
  introTick(dt) {
    this.introT += dt; const r = this.room;
    if (!this.introBroke && this.introT > 1.5) { this.introBroke = true; r.bed.state = 1; this.bedSat = 0; this.charge('bed1'); this.crash(r.bed.x, 690); this.m.c.vy = 300; this.m.blink = 1; for (const i of this.items) if (i.home) this.goHome(i); }
    if (this.introT > 3.2 && !this.you.said) { this.you.said = true; this.youSay('Mabel. That was a bed.', 2.8); this.m.blush = 1; }
    if (this.introT > 5.6) { this.introBroke = false; this.you.said = false; this.phase = 'prep'; this.leave(); this.goal = 1010; this.event('start'); }
  }
  handTick(dt) {
    const h = this.hand, m = this.m; this.pushing = false; const visiting = this.phase === 'visit', top = visiting ? 132 : 205; let want = 0;
    if (h.mode === 'trunk') {
      m.reach = { x: h.x, y: h.y }; const dx = h.x - m.head.x, far = Math.abs(dx) - 104, s = Math.sign(dx);
      if (this.place) { const px = this.room[this.place].x; if (Math.abs(h.x - px) > (this.place === 'bed' ? 330 : 215)) this.leave(); } else if (far > 0) { want = s * Math.min(top, far * 1.5); if (Math.abs(h.x - m.c.x) > 80) m.dir = Math.sign(h.x - m.c.x); }
      if (h.speed > 2600 && Math.hypot(h.x - m.mouth.x, h.y - m.mouth.y) > 260) this.hurt(4);
    }
    if (h.mode === 'press') {
      const dx = h.x - h.sx, inward = -h.in;
      if (Math.sign(dx) === inward && Math.abs(dx) > 16 && Math.abs(h.y - h.sy) < 190) {
        this.pushing = true; h.pushed = Math.abs(m.c.x - h.cx) > 50; if (!this.place) want = inward * Math.min(visiting ? 110 : 165, Math.abs(dx) * 1.3); else if (this.place === 'bed') this.slide -= 0; if (this.place && Math.abs(dx) > 190) this.leave(); if (this.place === 'bed') this.slide = lerp(this.slide, 0, ease(5, dt));
        if (h.speed > 2300) this.hurt(5); // that was a shove
      } else if (h.stroke > 150) { h.stroke = 0; this.trust = Math.min(100, this.trust + 0.9); this.calm = Math.min(100, this.calm + 4); m.joy = Math.max(m.joy, 0.85); m.sulk = Math.max(0, m.sulk - 0.4); this.sfx('purr'); this.heart(); this.event('stroke'); }
    }
    if (h.mode === 'bun') { this.lure = { x: h.x, y: h.y }; if (Math.hypot(h.x - m.tip.x, h.y - m.tip.y) < 26 && h.t > 0.5 && h.moved > 90) { this.up(); return; } }
    if (!h.mode || h.mode === 'bun') {
      const crumb = this.floorBuns[0], to = this.lure || crumb;
      if (to && !this.place && (this.phase === 'prep' || visiting || this.phase === 'dress')) {
        if (crumb?.place && !this.lure) { const px = this.room[crumb.place].x; if (Math.abs(m.c.x - px) < 34) { const p = crumb.place; this.floorBuns.shift(); this.put(p); this.eat(); return; } want = Math.sign(px - m.c.x) * 150; } else { const dx = to.x - m.mouth.x, d = Math.abs(dx); if (!this.lure && d < 130) { this.floorBuns.shift(); this.eat(); m.reach = null; return; } want = d > 96 ? Math.sign(dx) * Math.min(150, d) : 0; }
        if (Math.abs(want) > 20 && Math.abs(to.x - m.c.x) > 70) m.dir = Math.sign(to.x - m.c.x); if (Math.abs(to.x - m.mouth.x) < 230) m.reach = { x: to.x, y: to.y }; else m.reach = null; if (visiting) want *= 0.6;
      } else if (to && this.place && this.lure && Math.abs(to.x - m.c.x) > 260) this.leave(); else if (!m.grabbed && !this.patting) m.reach = null;
    }
    if (this.goal != null) { if (h.mode || Math.abs(this.goal - m.c.x) < 20 || this.place) this.goal = null; else { want = Math.sign(this.goal - m.c.x) * 110; m.dir = Math.sign(want); } }
    // Squeezing under the archway
    if (!this.place && this.phase !== 'title') {
      const dx = m.c.x - ARCH.x, d = Math.abs(dx), dir = Math.sign(want); m.duck = lerp(m.duck, d < 290 ? 0.55 : 0, ease(6, dt)); this.squeeze = Math.max(0, 1 - d / 120);
      if (d < 175 && want) { want *= 0.5; if (d < 60) { const into = dir === -Math.sign(dx) || d < 14; if (into && !this.popped) { this.wedge += dt * (this.pushing ? 1.7 : 1); want *= 0.16; this.m.blush = 1; if (this.rnd() < dt * 5) this.sfx('squeak'); if (this.wedge > 1.15) { this.popped = true; this.pop(dir); } } } }
      if (d > 190) { this.wedge = 0; this.popped = false; }
      if (this.popped && d < 120 && this.popDir) want = this.popDir * 330;
    } else { m.duck = lerp(m.duck, 0, ease(6, dt)); this.squeeze = 0; }
    if (!this.place && !this.walking) m.want = want;
  }
  pop(dir) { const r = this.room; this.popDir = dir || 1; this.m.c.vx = this.popDir * 430; this.sfx('bigpop'); this.shake = 0.7; this.puff(ARCH.x, ARCH.y, 16); r.chandelier.v += 1; r.vase.v += 3.4; if (r.arch < 4) r.arch++; this.charge('arch', this.bill.some((b) => b.k === 'arch') ? 0 : 1); if (r.tiles < 6) { r.tiles++; this.charge('tiles'); } this.event('pop'); }
  furniture(dt) {
    const r = this.room, w = r.wardrobe, c = r.window, b = r.bath, d = r.door, inW = this.place === 'wardrobe', h = this.hand;
    if (w.want != null) { const push = inW && w.want === 0, held = h.mode === 'panel' && h.panel === 'wardrobe'; if (!push || held) w.open += clamp(w.want - w.open, -dt * (push ? 1.1 : 3), dt * 3); else if (w.open > 0.02) { w.open = Math.min(0.6, w.open + dt * 0.25); } if (Math.abs(w.open - w.want) < 0.01) { w.open = w.want; if (push) this.sfx('click'); w.want = null; } } else if (inW && w.open > 0.02 && w.open < 0.55 && !this.slips.some((s) => s.kind === 'gap')) w.open = Math.min(0.55, w.open + dt * 0.1);
    if (c.want != null) { c.close += clamp(c.want - c.close, -dt * 1.9, dt * 1.9); if (Math.abs(c.close - c.want) < 0.01) { c.close = c.want; c.want = null; } }
    if (d.want != null) { d.open += clamp(d.want - d.open, -dt * 4, dt * 3); if (d.open === d.want) d.want = null; }
    if (b.run) { b.water = Math.min(1, b.water + dt / 5); b.foam = Math.min(1, b.foam + dt / 7.5); if (b.water >= 1 && b.foam >= 1) this.wet(dt * 0.16); if (this.rnd() < dt * 5) this.spark('bubble', b.x + (this.rnd() - 0.5) * 220, 590 - b.foam * 120); } else if (b.foam > 0 && this.phase === 'visit') b.foam = Math.max(0, b.foam - dt * 0.0085 * (this.q ? 0.2 : 1));
    const ch = r.chandelier; ch.v += (-ch.a * 16 - ch.v * 0.7) * dt; ch.a = clamp(ch.a + ch.v * dt, -0.5, 0.5); const v = r.vase; v.v += (-v.wobble * 130 - v.v * 2.1) * dt; v.wobble = clamp(v.wobble + v.v * dt, -0.42, 0.42);
    for (const i of this.items) if (i.home && ['bedspread', 'cushion', 'cushion2'].includes(i.kind)) this.goHome(i);
    if (this.trolley) { const t = this.trolley; if (this.v?.trolley) t.x = lerp(t.x, this.v.x + (this.v.to < this.v.x ? -150 : 130), ease(8, dt)); }
  }
  mabelTick(dt) {
    const m = this.m; this.inT = (this.inT || 0) + dt;
    if (this.place) {
      const P = this.place, x = this.room[P].x;
      if (P === 'bed' && this.phase !== 'intro') { if (this.room.bed.state === 1) this.slide += dt * (this.holding ? 1 : 5.5); if (this.slide > 120) { this.sfx('flump'); this.leave(); m.c.vx = 200; this.noise(12); return m.update(dt, this.env(dt)); } }
      m.want = clamp((x + this.slide - m.c.x) * 7, -520, 520);
    }
    m.holding = this.holding ? 1 : 0; const scared = this.phase === 'visit' || this.phase === 'knock' || this.phase === 'caught'; if (this.phase !== 'caught') m.shut = scared && !this.hand.mode && (this.place || headCovered(this.worn)) && Math.sin(this.t * 0.9) > -0.3 ? 1 : 0; // she thinks that makes her invisible
    m.snorkel = lerp(m.snorkel, this.place === 'bath' ? 1 : 0, ease(4, dt)); m.curl = this.place === 'wardrobe' || this.place === 'window' ? 1 : 0; m.sulk = Math.max(0, m.sulk - dt * 0.1);
    m.lookAt = this.v ? { x: this.v.x, y: 480 } : this.hand.mode ? this.hand : this.youHead(); if (this.phase !== 'visit' || !this.covers.size) m.weight = lerp(m.weight, Math.min(1, this.worn.filter((i) => i.kind === 'coat').length / 34), ease(3, dt));
    m.update(dt, this.env(dt));
  }
  peopleTick(dt) {
    const go = (p, speed) => { const dx = p.to - p.x, step = clamp(dx, -speed * dt, speed * dt); p.x += step; const moving = Math.abs(dx) > 3; p.walk = lerp(p.walk || 0, moving ? 1 : 0, ease(10, dt)); if (moving) { p.phase += dt * speed * 0.052; p.dir = Math.sign(dx); } return moving; };
    const y = this.you; go(y, 420); y.jolt = Math.max(0, (y.jolt || 0) - dt * 3); y.sweat = lerp(y.sweat, this.phase === 'visit' ? clamp(this.sus / 70, 0.1, 1) : this.phase === 'prep' ? clamp(1 - this.clock / 14, 0, 0.6) : this.phase === 'caught' ? 1 : 0, ease(3, dt)); if (!y.walk || y.walk < 0.1) y.dir = (this.v ? this.v.x : this.m.c.x) > y.x ? 1 : -1;
    for (const p of [this.v, this.boss, ...this.crowd]) if (p) {
      const was = Math.floor(p.phase / Math.PI), moving = go(p, this.phase === 'leaving' ? 300 : p.who === 'manager' ? 185 : 235); if (Math.floor(p.phase / Math.PI) !== was && moving) this.sfx('shoe', 0.5);
      let aim = p.aim(); if (p.att) { aim = p.att.pt; if ((p.att.t -= dt) <= 0) p.att = null; }
      const dx = aim.x - p.look.x, dy = aim.y - p.look.y, far = Math.hypot(dx, dy) || 1, s = Math.min(far, (230 + far * 2.1) * dt * (this.q ? 0.5 : 1)); p.look.x += (dx / far) * s; p.look.y += (dy / far) * s; if (!moving) p.dir = p.look.x > p.x ? 1 : -1;
      if (p === this.v && this.phase === 'visit') { p.brow = lerp(p.brow, clamp(this.sus / 85, 0, 1), ease(5, dt)); if (p.on && !this.q && !this.test && !p.att) for (const sl of this.slips) if (sl.at && sl.kind !== 'rumble' && sl.out > 0.6 && !sl.seen && sl.age > 1.1 && Math.hypot(sl.at.x - p.look.x, sl.at.y - p.look.y) < 760) { sl.seen = true; this.notice({ x: sl.at.x, y: sl.at.y }, 1.9); this.sfx('hm'); } } else p.brow = lerp(p.brow, this.phase === 'caught' ? 1 : 0, ease(3, dt));
    }
    this.crowd = this.crowd.filter((p) => p.x < 1470 || this.phase === 'leaving');
  }
  loose(dt) {
    for (const i of this.items) if (!i.home) { const rest = 806; if (i.y < rest) { i.vy += 1500 * dt; i.y = Math.min(rest, i.y + i.vy * dt); if (i.y >= rest) i.vy = 0; } }
    for (const b of this.floorBuns) if (b.y < 806) { b.vy += 1500 * dt; b.y = Math.min(806, b.y + b.vy * dt); }
    for (const f of this.flying) { f.t += dt / f.len; const p = f.h ? { x: this.m.head.x + f.h[0], y: this.m.head.y + f.h[1] } : this.m.skin(f.u, f.v); f.x = lerp(f.sx, p.x, f.t); f.y = lerp(f.sy, p.y - 30, f.t) - Math.sin(Math.min(1, f.t) * Math.PI) * 130; if (f.t >= 1) { this.worn.push({ kind: 'coat', color: f.color, fur: f.fur, u: f.u, v: f.v, h: f.h, slip: 0, side: this.rnd() < 0.5 ? -1 : 1, tilt: (this.rnd() - 0.5) * 0.3 }); this.m.nudge(p.x, p.y, 0, 130, 90); this.sfx('flump', 0.5); } } this.flying = this.flying.filter((f) => f.t < 1);
    for (const p of this.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; if (p.kind === 'crumb' || p.kind === 'drop') p.vy += 700 * dt; else p.vy *= 1 - dt * 0.8; } this.fx = this.fx.filter((p) => p.t < p.len);
  }
  // The door closes. She comes out and pats you on the head.
  afterTick(dt) {
    this.after += dt; const m = this.m, y = this.you; m.shut = 0; this.walking = true;
    if (this.after < 0.8) { m.want = 0; return; } if (this.place) this.leave(); this.sus = 0; const gap = y.x - m.c.x, side = Math.sign(gap) || 1; m.dir = side;
    const goal = y.x - side * 300; if (Math.abs(m.c.x - goal) > 30 && this.after < 5) { m.want = Math.sign(goal - m.c.x) * 220; this.patted = 0; if (this.after > 3.4) { y.to = clamp(m.c.x + side * 300, 120, 1480); } return; }
    m.want = 0; this.patting = true; this.patted = (this.patted || 0) + dt; const bob = Math.abs(Math.sin(this.patted * 5)) * 42; m.reach = { x: y.x, y: FRONT - 292 - (this.patted < 2 ? bob : 60) }; y.pat = this.patted < 2 && bob < 9 ? 1 : 0; m.joy = 1; const n = Math.floor(this.patted / 0.628); if (n !== this.patN && this.patted < 2) { this.patN = n; this.sfx('pat'); this.heart(); }
    if (this.patted > 2.7) { this.patting = false; this.walking = false; this.patted = 0; m.reach = null; m.want = 0; this.endNight(); }
  }
  endNight() {
    const coats = this.worn.filter((i) => i.kind === 'coat'); for (const i of this.worn) if (i.kind !== 'coat') { Object.assign(i, { home: false, slip: 0, x: this.m.c.x, y: 760 }); this.items.push(i); } this.items.push(...coats.slice(0, 6).map((c) => ({ ...c, slip: 0, x: this.m.c.x, y: 760, home: false, h: null }))); this.worn = [];
    this.items = this.items.filter((i) => i.kind !== 'coat').concat(this.items.filter((i) => i.kind === 'coat').slice(0, 6));
    this.phase = 'card'; const done = this.night; this.night++; this.event('done', done);
  }
}
export { GAZE, BACK, clamp, lerp, ease };
