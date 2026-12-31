// The rules of the game: who is hiding where, who looked, who tapped, who got caught.
// The server runs one Gallery for everybody; the browser runs a private one when the
// museum can't be reached.
import { MAX_OPS, POSES, POSE_KEYS, cleanPaint, distanceTo } from './body.mjs';
import { PH, PW, THEMES, makeScene, namesNear } from './scenes.mjs';

export const TAPS = 5, REST = 25_000, IDLE_REFILL = 180_000;
export const PATIENCE = 10; // different people to outlast for an idea
export const WEEK = 7 * 24 * 3600e3;
export const MAX_HIDERS = 120;
const FEW = 6, MOST_BOTS = 5, BOT_PAUSE = 20_000;
const REACH = 12, NEAR = 170, LOG = 60, FRAMES = 18, LETTERS = 2000;
const DAYLIGHT = 2200; // a wider view than this sees dots, not people

// The colour a bot sees when it looks at a thing: its own, or the one it is painted in.
const COATS = { sheep: '#efe8d8', hay: '#dcb052', bush: '#6a9a4e', tree: '#5d8f4a', ruin: '#a39c84', idol: '#9f9882', crate: '#c0905a', barrel: '#a56b3c', basket: '#c79350', tiger: '#e58f36', hippo: '#8d7f8c', bananas: '#efc93f', sandcastle: '#d9b26a', cheese: '#eebc45' };
const TINTED = new Set(['house', 'stall', 'teapot', 'pot', 'boat', 'rowboat', 'container', 'parasol', 'cabinet', 'drawer', 'suitcase', 'seat', 'bunk', 'shirt', 'sheet', 'pants', 'door', 'balloon', 'bloom', 'leaf', 'tent', 'cart', 'cake']);
const coat = (o) => COATS[o.k] || (TINTED.has(o.k) ? o.c : null);

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Gallery {
  constructor({ now = Date.now, random = Math.random, report = () => {}, onchange = () => {}, saved = null } = {}) {
    Object.assign(this, { now, random, report, onchange });
    this.pictures = [];
    this.museum = [];
    this.letters = {}; // playerId -> what happened to them while they were away
    this.owed = {}; // playerId -> true: an idea earned while the ballot said "not yet"
    this.nextId = 1;
    this.people = new Set();
    this.taps = new Map();
    this.scenes = new Map();
    this.botAt = 0;
    if (saved) this.restore(saved);
    if (!this.pictures.length) this.hang();
    this.keepBots(true);
  }

  // ---------- pictures ----------
  get current() { return this.pictures[this.pictures.length - 1]; }
  sceneOf(pic) {
    const key = pic.theme + pic.seed;
    if (!this.scenes.has(key)) {
      if (this.scenes.size > 3) this.scenes.clear();
      this.scenes.set(key, makeScene(pic.theme, pic.seed));
    }
    return this.scenes.get(key);
  }
  hang() {
    const id = this.nextId++;
    for (const p of this.pictures) p.hiders = p.hiders.filter((h) => !h.bot);
    this.pictures.push({ id, theme: THEMES[(id - 1) % THEMES.length].key, seed: id, openedAt: this.now(), hiders: [] });
    this.onchange();
    return this.current;
  }
  // A fresh painting every week. Last week's stays up one more week, to be searched only.
  turnOver() {
    const now = this.now();
    if (now - this.current.openedAt < WEEK) return false;
    this.hang();
    for (const p of this.pictures.slice(0, -2)) for (const h of p.hiders) this.endHide(p, h, { why: 'survived' });
    this.pictures = this.pictures.slice(-2);
    this.keepBots(true);
    for (const s of this.people) { s.picture = this.current.id; s.views?.clear(); s.waiting = []; s.send(this.world(this.current, true)); }
    return true;
  }
  pictureOf(s) { return this.pictures.find((p) => p.id === s.picture) || this.current; }
  count(pic) {
    const real = pic.hiders.filter((h) => !h.bot), now = this.now();
    let searching = 0;
    for (const s of this.people) if (s.picture === pic.id) searching++;
    return { id: pic.id, people: real.length, bots: pic.hiders.length - real.length, longest: real.reduce((m, h) => Math.max(m, now - h.born), 0), online: this.people.size, here: searching };
  }
  world(pic, fresh = false) {
    return {
      t: 'world', now: this.now(), fresh, picture: pic.id,
      pictures: this.pictures.map((p) => ({ theme: p.theme, seed: p.seed, openedAt: p.openedAt, closesAt: p.openedAt + 2 * WEEK, current: p === this.current, ...this.count(p) })),
      hiders: pic.hiders.map(seen),
    };
  }
  tell(pic, msg, except) { for (const s of this.people) if (s.picture === pic.id && s !== except) s.send(msg); }
  tellCount(pic) { this.tell(pic, { t: 'count', ...this.count(pic) }); }
  online(id) { if (id) for (const s of this.people) if (s.id === id) return s; return null; }

  // ---------- coming and going ----------
  join(s) {
    s.picture = this.current.id;
    s.views = new Map();
    s.passed = new Map();
    s.waiting = [];
    s.key ||= 'guest:' + Math.floor(this.random() * 1e12);
    this.people.add(s);
    s.send(this.world(this.current));
    this.you(s);
    this.tellCount(this.current);
  }
  leave(s) {
    if (!this.people.delete(s)) return;
    this.look(s, null);
    this.tellCount(this.pictureOf(s));
  }
  // Called once the ballot desk has said who this is.
  identify(s, id, name) {
    const old = s.key;
    s.id = id; s.name = name; s.key = id;
    if (old !== id && this.taps.has(old) && !this.taps.has(id)) this.taps.set(id, this.taps.get(old));
    for (const pic of this.pictures) {
      const mine = pic.hiders.find((h) => h.owner === old);
      if (!mine || old === id) continue;
      if (pic.hiders.some((h) => h.owner === id)) this.remove(pic, mine);
      else { mine.owner = id; mine.name = name; }
    }
    this.onchange();
    if (this.people.has(s)) this.you(s);
  }
  rename(id, name) {
    for (const s of this.people) if (s.id === id) { s.name = name; s.send({ t: 'name', name }); }
    for (const p of this.pictures) for (const h of p.hiders) if (h.owner === id) h.name = name;
    for (const f of this.museum) if (f.owner === id) f.name = name;
    this.onchange();
  }
  mine(s) {
    return this.pictures.flatMap((p) => p.hiders.filter((h) => h.owner === s.key).map((h) => ({
      ...seen(h), as: h.as, picture: p.id, theme: p.theme, pseed: p.seed, searchers: h.seen.length, passes: h.passes, nears: h.nears,
      news: h.log.filter((e) => e.at > h.read), read: h.read,
    })));
  }
  you(s) { s.send({ t: 'you', name: s.name, taps: this.tapsOf(s), mine: this.mine(s), letter: this.letters[s.key] || null }); }

  // ---------- hiding ----------
  hide(s, m) {
    const pic = this.current, no = (why) => s.send({ t: 'no', why });
    if (s.picture !== pic.id) return no('old');
    if (pic.hiders.some((h) => h.owner === s.key)) return no('already');
    if (pic.hiders.filter((h) => !h.bot).length >= MAX_HIDERS) return no('full');
    if (!num(m.x) || !num(m.y) || !POSE_KEYS.includes(m.pose) || !Array.isArray(m.paint) || m.paint.length > MAX_OPS * 2) return no('bad');
    const scene = this.sceneOf(pic), x = Math.round(clamp(m.x, 30, PW - 30)), y = Math.round(clamp(m.y, 30, PH - 30));
    const h = {
      id: this.freshId(), owner: s.key, name: s.name || 'GUEST', bot: false, x, y, pose: m.pose, flip: m.flip === true, paint: cleanPaint(m.paint),
      as: scene.names.has(m.as) ? m.as : namesNear(scene, x, y)[0] || 'nothing at all',
      born: this.now(), seed: Math.floor(this.random() * 1e6), seen: [], passes: 0, nears: 0, log: [], read: this.now(), paid: false,
    };
    pic.hiders.push(h);
    delete this.letters[s.key];
    this.onchange();
    s.send({ t: 'hidden', hider: this.mine(s).find((o) => o.id === h.id) });
    // Nobody sees you pop into place: whoever is staring at the spot hears of you later.
    for (const o of this.people) {
      if (o === s || o.picture !== pic.id) continue;
      if (inView(o.view, h, 0.7)) o.waiting.push({ h, until: this.now() + 60_000 });
      else o.send({ t: 'new', hider: seen(h) });
    }
    this.keepBots();
    this.tellCount(pic);
    if (s.id) this.report('progress', { id: s.id, socket: s, current: 0, target: PATIENCE });
  }
  freshId() { return Math.floor(this.random() * 2 ** 40).toString(36) + (this.serial = (this.serial || 0) + 1).toString(36); }
  comeOut(s, id) {
    for (const pic of this.pictures) {
      const h = pic.hiders.find((o) => o.owner === s.key && o.id === id);
      if (!h) continue;
      this.remove(pic, h);
      if (this.now() - h.born > 60_000) this.frame(pic, h, { why: 'left' });
      this.tell(pic, { t: 'gone', id: h.id });
      this.keepBots();
      this.tellCount(pic);
      this.you(s);
    }
  }
  remove(pic, h) { pic.hiders = pic.hiders.filter((o) => o !== h); for (const s of this.people) { s.views?.delete(h.id); s.waiting = s.waiting?.filter((w) => w.h !== h); } this.onchange(); }

  // The end of somebody's hiding: a letter for them, and perhaps a golden frame.
  endHide(pic, h, { why, by = '', byBot = false }) {
    this.remove(pic, h);
    if (h.bot) return;
    this.frame(pic, h, { why, by });
    this.letters[h.owner] = { why, by, byBot, ended: this.now(), theme: pic.theme, pseed: pic.seed, hider: { ...seen(h), as: h.as, searchers: h.seen.length, passes: h.passes, nears: h.nears }, news: h.log.filter((e) => e.at > h.read || e.k === 'found') };
    const keys = Object.keys(this.letters);
    if (keys.length > LETTERS) delete this.letters[keys[0]];
    const owner = [...this.people].find((s) => s.key === h.owner);
    if (owner) owner.send({ t: 'caught', letter: this.letters[h.owner] });
  }
  frame(pic, h, { why, by = '' }) {
    this.museum.push({ id: h.id, owner: h.owner, name: h.name, as: h.as, theme: pic.theme, pseed: pic.seed, x: h.x, y: h.y, pose: h.pose, flip: h.flip, paint: h.paint, seed: h.seed, born: h.born, ended: this.now(), why, by, searchers: h.seen.length });
    this.museum.sort((a, b) => b.ended - b.born - (a.ended - a.born));
    this.museum.length = Math.min(FRAMES, this.museum.length);
    this.onchange();
  }

  // ---------- looking ----------
  // Browsers report where they are looking, so that hiders can be told about it.
  look(s, m) {
    const ok = m && ['x', 'y', 'w', 'h'].every((k) => num(m[k])) && m.w > 0 && m.h > 0 && m.w < DAYLIGHT;
    const view = (s.view = ok ? { x: m.x, y: m.y, w: m.w, h: m.h } : null), now = this.now(), pic = this.pictureOf(s);
    s.lookedAt = now;
    if (s.waiting?.length) s.waiting = s.waiting.filter((w) => { if (inView(view, w.h, 0.7) && now < w.until) return true; s.send({ t: 'new', hider: seen(w.h) }); return false; });
    for (const h of pic.hiders) {
      if (h.bot || h.owner === s.key) continue;
      let v = s.views.get(h.id);
      if (inView(view, h, 0.46)) {
        const dx = Math.round(view.x - h.x), dy = Math.round(view.y - h.y);
        if (!v) { s.views.set(h.id, (v = { since: now, p: [] })); if (now - (s.passed.get(h.id) || 0) > 300_000) this.nudge(h, { how: 'pass', n: s.name }); }
        if (v.p.length >= 12) v.p.splice(2, 2);
        v.p.push(dx, dy);
        if (!v.told && now - v.since > 9000 && Math.abs(dx) < view.w * 0.22 && Math.abs(dy) < view.h * 0.22) { v.told = true; this.nudge(h, { how: 'stare', n: s.name }); }
      } else if (v) { s.views.delete(h.id); this.passedBy(s, h, v); }
    }
  }
  passedBy(s, h, v) {
    const now = this.now(), secs = Math.round((now - v.since) / 1000);
    if (secs < 1 || now - (s.passed.get(h.id) || 0) < 300_000) return;
    s.passed.set(h.id, now);
    h.passes++;
    this.note(h, { k: 'pass', n: s.name || 'GUEST', at: now, p: v.p, s: secs });
  }
  note(h, e) {
    h.log.push(e);
    if (h.log.length > LOG) { const i = h.log.findIndex((o) => o.k === 'pass'); h.log.splice(i < 0 ? 0 : i, 1); }
    this.onchange();
  }
  nudge(h, e) { for (const s of this.people) if (s.key === h.owner) s.send({ t: 'felt', ...e, n: e.n || 'GUEST' }); }

  // ---------- tapping ----------
  tapsOf(s) {
    const now = this.now();
    let t = this.taps.get(s.key);
    if (!t || (t.left <= 0 && now >= t.refill) || now - t.last > IDLE_REFILL) { t = { left: TAPS, refill: 0, last: now }; this.taps.set(s.key, t); if (this.taps.size > 5000) this.taps.delete(this.taps.keys().next().value); }
    return { left: t.left, wait: t.left > 0 ? 0 : Math.max(0, t.refill - now) };
  }
  tap(s, m) {
    if (!num(m.x) || !num(m.y) || m.x < 0 || m.y < 0 || m.x > PW || m.y > PH) return;
    const pic = this.pictureOf(s), now = this.now(), { x, y } = m;
    if (this.tapsOf(s).left <= 0) return s.send({ t: 'tapped', x, y, spent: false, taps: this.tapsOf(s) });
    const near = pic.hiders.map((h) => ({ h, d: distanceTo(h, x, y) })).reverse();
    const hit = near.find((o) => o.d === 0) || near.filter((o) => o.d <= REACH).sort((a, b) => a.d - b.d)[0];
    if (hit?.h.owner === s.key) return s.send({ t: 'tapped', x, y, spent: false, self: true, taps: this.tapsOf(s) });
    const t = this.taps.get(s.key);
    t.left--; t.last = now;
    if (t.left <= 0) t.refill = now + REST;
    if (hit) {
      const h = hit.h;
      if (!h.bot) this.note(h, { k: 'found', n: s.name || 'GUEST', at: now, dx: Math.round(x - h.x), dy: Math.round(y - h.y) });
      const card = { t: 'found', hider: seen(h), name: h.name, as: h.as, lasted: now - h.born, by: s.name || 'GUEST', x, y };
      this.endHide(pic, h, { why: 'found', by: s.name || 'GUEST' });
      for (const o of this.people) if (o.picture === pic.id) o.send({ ...card, you: o === s });
      if (!h.bot && s.id) this.report('found', { id: s.id, socket: s });
      if (h.bot) this.botAt = now + BOT_PAUSE;
    } else this.tell(pic, { t: 'poke', x, y, n: s.name || 'GUEST' }, s);
    for (const { h, d } of near) {
      if (h.bot || h === hit?.h || h.owner === s.key) continue;
      if (d <= NEAR) {
        const dx = Math.round(x - h.x), dy = Math.round(y - h.y);
        h.nears++;
        this.note(h, { k: 'near', n: s.name || 'GUEST', at: now, dx, dy, d: Math.round(d) });
        this.nudge(h, { how: 'near', n: s.name, dx, dy, d: Math.round(d) });
      }
      // Somebody who spends a tap in this picture has searched it.
      if (s.id && !h.seen.includes(s.id)) {
        h.seen.push(s.id);
        this.onchange();
        const owner = this.online(h.owner);
        if (h.seen.length <= PATIENCE && !h.owner.startsWith('guest:')) this.report('progress', { id: h.owner, socket: owner, current: h.seen.length, target: PATIENCE });
        if (h.seen.length >= PATIENCE && !h.paid && !h.owner.startsWith('guest:')) { h.paid = true; this.report('patient', { id: h.owner, socket: owner }); }
        if (owner) this.you(owner);
      }
    }
    s.send({ t: 'tapped', x, y, spent: true, hit: Boolean(hit), taps: this.tapsOf(s) });
    this.tellCount(pic);
  }

  // ---------- museum bots ----------
  keepBots(now = false) {
    const pic = this.current, real = pic.hiders.filter((h) => !h.bot).length, bots = pic.hiders.filter((h) => h.bot);
    const want = clamp(FEW - real, 0, MOST_BOTS);
    if (bots.length > want) { const h = bots[0]; this.remove(pic, h); this.tell(pic, { t: 'gone', id: h.id }); }
    while (pic.hiders.filter((h) => h.bot).length < want && (now === true || this.now() >= this.botAt)) {
      const h = this.makeBot(pic);
      pic.hiders.push(h);
      this.botAt = this.now() + BOT_PAUSE;
      this.tell(pic, { t: 'new', hider: seen(h) });
      this.onchange();
      if (now !== true) break;
    }
  }
  // Bots copy the colour of whatever they stand beside, in a great hurry.
  makeBot(pic) {
    const r = this.random, scene = this.sceneOf(pic), pick = (l) => l[Math.floor(r() * l.length)];
    const fits = scene.things.filter((o) => { const w = o.box[2] - o.box[0], h = o.box[3] - o.box[1]; return coat(o) && w > 60 && w < 330 && h > 60 && h < 330 && o.box[0] > 80 && o.box[2] < PW - 80 && o.box[1] > 80 && o.box[3] < PH - 80; });
    let o = pick(fits);
    for (let i = 0; i < 20 && pic.hiders.some((h) => Math.hypot(h.x - o.x, h.y - o.y) < 420); i++) o = pick(fits);
    const pose = pick(POSE_KEYS), b = POSES[pose].box, side = r() < 0.5 ? -1 : 1, paint = [];
    for (let y = b[1] + 8; y < b[3]; y += 21) if (r() < 0.86) paint.push({ k: 'line', c: coat(o), s: 2, p: [b[0] + 10 + r() * 30, y, 0, y + r() * 12 - 6, b[2] - 8 - r() * 34, y + r() * 16 - 8] });
    paint.push({ k: { sheep: 'wool', house: 'bricks', teapot: 'teapot', leaf: 'leaf', stall: 'stripes', sheet: 'stripes', boat: 'stripes' }[o.k] || pick(['dots', 'stripes', 'leaf']), c: pick(['#f3ead8', '#d9553f', '#e8c04c', '#4a78a8']), s: 0, p: [r() * 30 - 15, r() * 40] });
    const no = 1 + Math.floor(r() * 99);
    return { id: this.freshId(), owner: 'bot', name: 'MUSEUM BOT ' + no, bot: true, x: Math.round(clamp((o.box[0] + o.box[2]) / 2 + side * (30 + r() * 50), 90, PW - 90)), y: Math.round(clamp(o.box[3] - b[3] - r() * 10, 90, PH - 90)), pose, flip: r() < 0.5, paint: cleanPaint(paint), as: o.name, born: this.now(), seed: Math.floor(r() * 1e6), seen: [], passes: 0, nears: 0, log: [], read: 0 };
  }

  // ---------- messages ----------
  hear(s, m) {
    if (!this.people.has(s)) return;
    if (m.t === 'look') this.look(s, m.w ? m : null);
    else if (m.t === 'tap') this.tap(s, m);
    else if (m.t === 'hide') this.hide(s, m);
    else if (m.t === 'out') this.comeOut(s, m.id);
    else if (m.t === 'visit') {
      const pic = this.pictures.find((p) => p.id === m.picture);
      if (!pic) return;
      this.look(s, null);
      const from = this.pictureOf(s);
      s.picture = pic.id; s.views.clear(); s.waiting = [];
      s.send(this.world(pic));
      this.tellCount(pic); this.tellCount(from);
    } else if (m.t === 'museum') s.send({ t: 'museum', frames: this.museum.map(({ owner, ...f }) => ({ ...f, mine: owner === s.key })) });
    else if (m.t === 'read') {
      delete this.letters[s.key];
      for (const p of this.pictures) for (const h of p.hiders) if (h.owner === s.key) h.read = this.now();
      this.onchange();
    }
  }
  tick() {
    this.turnOver();
    this.keepBots();
    const now = this.now();
    for (const s of this.people) if (s.waiting?.length) s.waiting = s.waiting.filter((w) => { if (now < w.until) return true; s.send({ t: 'new', hider: seen(w.h) }); return false; });
  }

  // ---------- keeping it ----------
  pack() { return { version: 1, nextId: this.nextId, pictures: this.pictures.map((p) => ({ ...p, hiders: p.hiders.filter((h) => !h.bot && !h.owner.startsWith('guest:')) })), museum: this.museum, letters: this.letters, owed: this.owed }; }
  restore(d) {
    if (!d || d.version !== 1 || !Array.isArray(d.pictures)) throw Error('not a gallery');
    const themes = new Set(THEMES.map((t) => t.key)), body = (h) => h && num(h.x) && num(h.y) && num(h.born) && POSES[h.pose] && typeof h.owner === 'string' && typeof h.name === 'string';
    this.pictures = d.pictures.filter((p) => themes.has(p?.theme) && num(p.seed) && num(p.openedAt)).slice(-2)
      .map((p) => ({ ...p, hiders: (p.hiders || []).filter(body).map((h) => ({ seen: [], passes: 0, nears: 0, log: [], read: 0, ...h, bot: false, paint: cleanPaint(h.paint) })) }));
    this.nextId = Math.max(num(d.nextId) ? d.nextId : 1, ...this.pictures.map((p) => p.id + 1));
    this.museum = (d.museum || []).filter((f) => body(f) && themes.has(f.theme)).slice(0, FRAMES);
    this.letters = d.letters && typeof d.letters === 'object' ? d.letters : {};
    this.owed = d.owed && typeof d.owed === 'object' ? d.owed : {};
  }
}

// What a stranger's browser may know about a hider: how they look, not who they are.
const seen = (h) => ({ id: h.id, x: h.x, y: h.y, pose: h.pose, flip: h.flip, paint: h.paint, born: h.born, seed: h.seed, bot: h.bot });
const inView = (v, h, part) => Boolean(v) && Math.abs(v.x - h.x) < v.w * part && Math.abs(v.y - h.y) < v.h * part;
