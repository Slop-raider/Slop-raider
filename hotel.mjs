// The front desk: remembers bookings, decides when the Ballot should hear about one, counts
// elephants, and keeps photographs of guests who got out. No names are kept with any of it.
import { createHash, randomBytes } from 'node:crypto';
import { COATS, KINDS } from './public/items.mjs';

export const NIGHTS = 5, VOTE_AT = 2;
const MAX_BOOKINGS = 3000, MAX_PHOTOS = 60, KEEP = 21 * 86_400_000;
const count = (v, most = 1e9) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
const owner = (c) => createHash('sha256').update('guest:' + (c.id || c.mark || '')).digest('base64url').slice(0, 12);

// What she wore, as [kind, place on her, colour, fur], with anything odd left out.
export function cleanWorn(list) {
  return (Array.isArray(list) ? list : []).slice(0, 24).filter((w) => Array.isArray(w) && Object.hasOwn(KINDS, w[0])).map((w) => [w[0], count(w[1], 100), COATS.includes(w[2]) ? w[2] : '', w[3] === 1 ? 1 : 0]);
}

export class Hotel {
  constructor(saved, onChange = () => {}, report = () => {}) {
    Object.assign(this, { onChange, report });
    const s = saved && typeof saved === 'object' ? saved : {}, t = s.stats || {};
    this.stats = { checkouts: count(t.checkouts), unseen: count(t.unseen), elephants: count(t.elephants), buns: count(t.buns) };
    this.bookings = new Map();
    for (const b of Array.isArray(s.bookings) ? s.bookings : []) if (Array.isArray(b) && typeof b[0] === 'string') this.bookings.set(b[0], { at: Number(b[1]) || 0, next: count(b[2], NIGHTS), out: b[3] === 1 });
    this.photos = (Array.isArray(s.photos) ? s.photos : []).filter((p) => p && typeof p === 'object').slice(-MAX_PHOTOS).map((p) => ({ worn: cleanWorn(p.worn), caught: count(p.caught, 20), lies: count(p.lies, 99), by: String(p.by || '').slice(0, 12) }));
  }
  pack() { return { stats: this.stats, bookings: [...this.bookings].map(([k, b]) => [k, b.at, b.next, b.out ? 1 : 0]), photos: this.photos }; }
  book(client) {
    const me = client ? owner(client) : '', list = this.photos.filter((p) => p.by !== me).slice(-9).reverse();
    return { t: 'book', stats: { ...this.stats }, photos: list.map(({ worn, caught, lies }) => ({ worn, caught, lies })) };
  }
  quickest() { const v = Number(process.env.SLOP_QUICKEST_NIGHT_MS ?? NaN); return Number.isFinite(v) && v >= 0 ? v : 12_000; }

  hear(client, m) {
    const now = Date.now(), b = typeof m.key === 'string' ? this.bookings.get(m.key) : null;
    if (m.t === 'start') {
      const key = randomBytes(12).toString('base64url');
      this.bookings.set(key, { at: now, next: 0, out: false });
      for (const [k, o] of this.bookings) { if (this.bookings.size <= MAX_BOOKINGS && now - o.at < KEEP) break; this.bookings.delete(k); }
      client.send({ t: 'run', key }); this.onChange(); return;
    }
    if (m.t !== 'night' && m.t !== 'photo') return;
    if (!b) return client.send({ t: 'unknown' });
    if (m.t === 'night') { // nights happen in order, and take a while
      const n = m.night; if (!Number.isInteger(n) || n < 0 || n >= NIGHTS) return client.send({ t: 'rejected', why: 'no such night' });
      if (n < b.next) return client.send({ t: 'slept', night: n, nights: b.next });
      if (n > b.next && !(client.id && n < NIGHTS - 1 && b.next === 0)) return client.send({ t: 'rejected', why: 'out of order' });
      if (now - b.at < this.quickest()) return client.send({ t: 'rejected', why: 'too early' });
      const was = b.next; b.next = n + 1; b.at = now; this.onChange(); client.send({ t: 'slept', night: n, nights: b.next });
      if (client.id) {
        const first = b.next <= VOTE_AT; this.report(client.id, 'goal-progress', { label: first ? 'Nights with an elephant (Vote)' : 'Nights with an elephant (Idea)', current: b.next, target: first ? VOTE_AT : NIGHTS });
        if (was < VOTE_AT && b.next >= VOTE_AT) this.report(client.id, 'grant-vote', { reason: 'two_nights' });
        if (b.next === NIGHTS) this.report(client.id, 'grant-proposal', { reason: 'checkout' });
      }
      return;
    }
    if (b.next < NIGHTS || b.out) return; // one photograph per booking, on the way out
    b.out = true; const caught = count(m.caught, 20); this.stats.checkouts++; this.stats.elephants += caught; if (!caught) this.stats.unseen++; this.stats.buns += count(m.buns, 200);
    this.photos.push({ worn: cleanWorn(m.worn), caught, lies: count(m.lies, 99), by: owner(client) }); if (this.photos.length > MAX_PHOTOS) this.photos.shift();
    this.onChange(); client.send(this.book(client));
  }
}
