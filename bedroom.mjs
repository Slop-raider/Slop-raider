// The one bedroom everybody shares: what the human remembers, whether a night really happened,
// whose cat comes to visit, and how that went.
import { randomBytes } from 'node:crypto';
import { freshMemory, layoutOf, readMemory, remember, SLOTS } from './public/room.mjs';
import { readTape, relive } from './public/night.mjs';
import { HOUSE, HOUSE_COAT, HOUSE_NAME, readRoutine, routineOf, splitGuest, withGuest } from './public/visitor.mjs';

const MANY = 300;      // rooms a player may still be finishing a night in
const WAITING = 3;     // nights one player may have waiting to be looked at
const QUEUE = 400;
const VISITORS = 240;  // recorded nights kept, newest last
const HOMES = 600;     // players whose cats have been out
const FILMS = 120;     // best moments kept whole, newest first
const COATS = 5;       // how many furs there are, besides the house cat's
const pause = () => new Promise((r) => setImmediate(r));
const text = (v, most) => (typeof v === 'string' ? v.slice(0, most) : '');
const count = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
const coatOf = (id) => { let h = 7; for (const ch of id) h = (h * 31 + ch.codePointAt(0)) % 99991; return h % COATS; };
const NEWS = ['beds', 'blamed', 'took', 'breakfasts', 'carried'];

function readTrip(t) {
  if (!t || typeof t !== 'object') return null;
  const trip = { read: !!t.read, framedBy: text(t.framedBy, 16), framedId: text(t.framedId, 128), framedFor: text(t.framedFor, 20), film: null };
  for (const k of NEWS) trip[k] = count(t[k]);
  const f = t.film;
  if (f && typeof f.layout === 'string' && typeof f.tape === 'string') trip.film = { layout: f.layout, tape: f.tape, host: text(f.host, 16), hostId: text(f.hostId, 128), on: count(f.on), off: count(f.off), score: count(f.score) };
  return trip;
}

export class Bedroom {
  // broadcast gets a function from a client to its message, or to nothing.
  constructor(saved, changed, report, broadcast) {
    Object.assign(this, { changed, report, broadcast, memory: readMemory(saved), line: Promise.resolve(), waiting: 0, seen: new Set() });
    this.layouts = new Set((Array.isArray(saved?.layouts) ? saved.layouts : []).filter((t) => typeof t === 'string' && t.length < 400).slice(-MANY));
    this.layouts.add(layoutOf(freshMemory()));
    this.visitors = (Array.isArray(saved?.visitors) ? saved.visitors : []).filter((v) => {
      if (!v || typeof v.vid !== 'string' || typeof v.id !== 'string' || !v.id || typeof v.cat !== 'string' || typeof v.routine !== 'string') return false;
      try { return readRoutine(v.routine).length > 0; } catch { return false; }
    }).map(({ vid, id, cat, routine }) => ({ vid, id, cat, routine })).slice(-VISITORS);
    this.homes = new Map();
    for (const h of Array.isArray(saved?.homes) ? saved.homes : []) {
      if (h && typeof h.id === 'string' && h.id) this.homes.set(h.id, { hosted: (Array.isArray(h.hosted) ? h.hosted : []).filter((v) => typeof v === 'string').slice(-40), trip: readTrip(h.trip) });
    }
    this.now();
  }
  // Tonight's layout, and a note that it was really handed out.
  now() {
    const l = layoutOf(this.memory);
    this.layouts.delete(l); this.layouts.add(l);
    while (this.layouts.size > MANY) this.layouts.delete(this.layouts.values().next().value);
    return l;
  }
  pack() { return { ...this.memory, layouts: [...this.layouts], visitors: this.visitors, homes: [...this.homes].map(([id, h]) => ({ id, ...h })) }; }
  home(id) {
    const h = this.homes.get(id) || { hosted: [], trip: null };
    this.homes.delete(id); this.homes.set(id, h);
    while (this.homes.size > HOMES) this.homes.delete(this.homes.keys().next().value);
    return h;
  }

  // ---------- Visitors ----------
  // The last stranger who played and hasn't been round yet. Failing that, whoever was here longest ago.
  choose(c) {
    const hosted = (c.id && this.homes.get(c.id)?.hosted) || c.hosted || [], latest = new Map();
    for (const v of this.visitors) if (v.id !== c.id) latest.set(v.id, v);
    const list = [...latest.values()].reverse(), fresh = list.find((v) => !hosted.includes(v.vid));
    if (fresh) return fresh;
    let best = null, low = 1e9;
    for (const v of [...HOUSE, ...list]) { const k = hosted.lastIndexOf(v.vid); if (k < low) { low = k; best = v; } }
    return best;
  }
  guestFor(c) {
    // It stays the same cat until the night is done, unless it turns out to be their own.
    if (!c.guest || (c.id && c.guest.id === c.id)) c.guest = this.choose(c);
    const { vid, routine, id, cat } = c.guest;
    return id ? { vid, routine, name: this.visitors.find((v) => v.vid === vid)?.cat || cat, coat: coatOf(id) } : { vid, routine, name: HOUSE_NAME, coat: HOUSE_COAT, house: true };
  }
  known({ vid, routine }) { return [...HOUSE, ...this.visitors].find((v) => v.vid === vid && v.routine === routine) || null; }

  snapshot(c = {}) {
    const m = this.memory;
    return {
      t: 'room', layout: this.now(), nights: m.nights, breakfasts: m.breakfasts, framed: m.framed, guest: this.guestFor(c),
      crimes: m.crimes.slice(0, 20).map(({ cat, did, blamed, at, on }) => ({ cat, did, blamed, at, on })),
      fresh: Object.keys(SLOTS).filter((k) => m.nights > 8 && !m.slots[k].bare && m.slots[k].age < 6),
    };
  }
  tell() { this.broadcast?.((c) => this.snapshot(c)); }

  // ---------- The note on the fridge ----------
  note(id) {
    const trip = this.homes.get(id)?.trip;
    if (!trip?.beds) return null;
    const { film, framedId, ...news } = trip;
    return { t: 'note', note: { ...news, coat: coatOf(id), film: !!film } };
  }
  // They are somebody now: a visitor that isn't themselves, and news of their cat.
  welcome(c) {
    c.send(this.snapshot(c));
    const note = this.note(c.id);
    if (note) c.send(note);
  }
  rename(id, name) {
    let any = false;
    const swap = (o, key, at) => { if (o && o[key] === id && o[at] !== name) { o[at] = name; any = true; } };
    for (const c of this.memory.crimes) { swap(c, 'id', 'cat'); swap(c, 'onId', 'on'); }
    for (const v of this.visitors) swap(v, 'id', 'cat');
    for (const h of this.homes.values()) { swap(h.trip, 'framedId', 'framedBy'); swap(h.trip?.film, 'hostId', 'host'); }
    if (any) { this.changed?.(); this.tell(); }
  }
  // Somebody's cat has been out. Everything since they last read the note goes into one telling.
  wentOut(visitor, client, name, result, message) {
    const h = this.home(visitor.id);
    if (!h.trip || h.trip.read) h.trip = readTrip({});
    const { trip } = h, { looks } = result;
    trip.beds++;
    const blamed = looks.filter((l) => l.who === 'guest'), framed = blamed.filter((l) => l.by === 'me'), took = looks.filter((l) => l.who === 'cat' && l.by === 'guest');
    trip.blamed += blamed.length; trip.took += took.length;
    if (result.guest.state === 'carried' || result.guest.state === 'hall') trip.carried++;
    if (result.over === 'breakfast' && looks.some((l) => l.by === 'guest' && l.lost > 0)) trip.breakfasts++;
    if (framed.length) Object.assign(trip, { framedBy: name, framedId: client.id || '', framedFor: framed.at(-1).item });
    // The best moment: a stranger taking the blame, then being framed, then anything at all.
    for (const l of looks) {
      const score = l.who === 'cat' && l.by === 'guest' ? 5 : l.who === 'guest' && l.by === 'me' ? 4 : l.who === 'guest' ? 3 : l.by === 'guest' ? 2 : 1;
      if (message.tape.length < 7000 && (!trip.film || score >= trip.film.score)) trip.film = { layout: message.layout, tape: message.tape, host: name, hostId: client.id || '', on: l.on, off: l.off, score };
    }
    let films = 0;
    for (const o of [...this.homes.values()].reverse()) if (o.trip?.film && ++films > FILMS) o.trip.film = null;
    this.broadcast?.((c) => (c.id === visitor.id ? this.note(c.id) : null));
  }

  // ---------- Players ----------
  hear(client, m) {
    if (m.t === 'progress') {
      const woken = Math.max(0, Math.min(3, Number(m.woken) | 0));
      if (client.id && woken !== client.woken) { client.woken = woken; this.report?.(client.id, 'goal-progress', { label: 'Times woken, not blamed', current: woken, target: 3 }); }
    } else if (m.t === 'finish') this.queue(client, m);
    else if (m.t === 'read') {
      const trip = this.homes.get(client.id)?.trip;
      if (trip && !trip.read) { trip.read = true; this.changed?.(); }
    } else if (m.t === 'film') {
      const film = this.homes.get(client.id)?.trip?.film;
      if (film) { const { layout, tape, host, on, off } = film; client.send({ t: 'film', layout, tape, host, on, off, name: client.name, coat: coatOf(client.id) }); } else client.send({ t: 'film' });
    }
  }
  queue(client, m) {
    const key = typeof m.key === 'string' ? m.key.slice(0, 64) : '';
    const no = (reason) => client.send({ t: 'rejected', key, reason });
    if (!key || typeof m.tape !== 'string' || typeof m.layout !== 'string') return no('unreadable');
    if (this.seen.has(key)) return client.send({ t: 'saved', key, room: this.snapshot(client) });
    const [base, guest] = splitGuest(m.layout), visitor = guest && this.known(guest);
    if (!this.layouts.has(base)) return no('unknown room');
    if (guest && (!visitor || m.layout !== withGuest(base, visitor, guest.late))) return no('unknown visitor');
    if ((client.inLine || 0) >= WAITING || this.waiting >= QUEUE) return no('busy');
    let tape;
    try { tape = readTape(m.tape); } catch { return no('torn tape'); }
    this.seen.add(key);
    if (this.seen.size > 4000) this.seen.delete(this.seen.values().next().value);
    client.inLine = (client.inLine || 0) + 1; this.waiting++;
    // One night at a time, in small bites, so everyone else's messages keep flowing.
    this.line = this.line.then(async () => {
      const it = relive(m.layout, tape);
      let r = it.next();
      while (!r.done) { await pause(); r = it.next(); }
      if (!r.value.over) { this.seen.delete(key); return no('unfinished night'); }
      this.record(client, key, r.value, visitor, m);
    }).catch((err) => { console.error('Night not relived:', err); no('unreadable'); }).finally(() => { client.inLine--; this.waiting--; });
  }
  record(client, key, night, visitor, message) {
    const result = night.result(), name = client.name || 'GUEST', id = client.id || '';
    remember(this.memory, result, name, id, visitor && { cat: visitor.cat || HOUSE_NAME, id: visitor.id || '' });
    if (visitor) {
      const hosted = id ? this.home(id).hosted : (client.hosted ||= []);
      hosted.push(visitor.vid); hosted.splice(0, hosted.length - 40);
      if (visitor.id && visitor.id !== id) this.wentOut(visitor, client, name, result, message);
    }
    client.guest = null;
    // And now this cat goes out too.
    const routine = id ? routineOf(night) : null;
    if (routine) {
      this.visitors.push({ vid: randomBytes(5).toString('hex'), id, cat: name, routine });
      this.visitors.splice(0, this.visitors.length - VISITORS);
    }
    this.changed?.();
    client.send({ t: 'saved', key, over: result.over, alibis: result.alibis, visiting: routine ? coatOf(id) : null, room: this.snapshot(client) });
    this.broadcast?.((c) => (c === client ? null : this.snapshot(c)));
    if (!id) return;
    this.report?.(id, 'goal-progress', { label: 'Times woken, not blamed', current: 3 - result.sleep, target: 3 });
    client.woken = 0;
    if (result.vote) this.report?.(id, 'grant-vote', { reason: 'breakfast' });
    if (result.idea) this.report?.(id, 'grant-proposal', { reason: 'perfect_alibi' });
  }
}
