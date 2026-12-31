// Authoritative state and rules of the Museum of Lost Things.
import {
  BARNABY_EXHIBITS,
  KIND_BY_ID,
  OFFERINGS,
  ROOM_BY_ID,
  ROOMS,
  WING_THRESHOLD,
  formatLabel,
  validateStrokes,
  validateTiles,
} from './public/catalog.mjs';

export const LOVED = 3; // offerings + "me too"s from unique guards to earn an Idea
const MAX_EXHIBITS = 400;
const MAX_PER_ROOM = 8;

function cloneBarnaby() {
  const map = new Map();
  for (const b of BARNABY_EXHIBITS) {
    map.set(b.id, {
      id: b.id,
      caseNum: b.caseNum,
      room: b.room,
      kind: b.kind,
      title: b.title,
      tiles: { ...b.tiles },
      strokes: b.strokes,
      curator: true,
      ownerId: '',
      ownerName: b.ownerName,
      status: 'approved',
      approvals: [],
      rejections: [],
      offerings: b.initialOfferings ? { ...b.initialOfferings } : { candle: 0, flower: 0, biscuit: 0 },
      offeredBy: {},
      meTooBy: [],
      found: false,
      createdAt: 0,
    });
  }
  return map;
}

export class Museum {
  constructor({ saved = null, report = () => {}, onchange = () => {}, approvalsNeeded = 2 } = {}) {
    this.report = report;
    this.onchange = onchange;
    this.approvalsNeeded = Math.max(1, Number(approvalsNeeded) || 2);
    this.people = new Set();
    this.byId = new Map();
    this.rounds = new Map(); // client -> { runawayIds: Set, returned: Set }

    this.barnaby = cloneBarnaby();
    this.exhibits = []; // player-submitted exhibits
    this.nextCaseNum = 415;
    this.owed = {}; // playerId -> true (pending idea reward)
    this.news = {}; // playerId -> { candles, flowers, biscuits, meToos, approved }

    if (saved && typeof saved === 'object') this.restore(saved);
  }

  restore(saved) {
    if (Number.isInteger(saved.nextCaseNum) && saved.nextCaseNum >= 415) {
      this.nextCaseNum = saved.nextCaseNum;
    }
    if (saved.owed && typeof saved.owed === 'object') {
      for (const [k, v] of Object.entries(saved.owed)) if (v === true) this.owed[k] = true;
    }
    if (saved.news && typeof saved.news === 'object') {
      for (const [k, v] of Object.entries(saved.news)) if (v && typeof v === 'object') this.news[k] = v;
    }
    if (saved.barnabyStats && typeof saved.barnabyStats === 'object') {
      for (const [id, st] of Object.entries(saved.barnabyStats)) {
        const b = this.barnaby.get(id);
        if (!b || !st) continue;
        if (st.offerings) b.offerings = {
          candle: Number(st.offerings.candle) || 0,
          flower: Number(st.offerings.flower) || 0,
          biscuit: Number(st.offerings.biscuit) || 0,
        };
        if (st.offeredBy && typeof st.offeredBy === 'object') b.offeredBy = { ...st.offeredBy };
        if (Array.isArray(st.meTooBy)) b.meTooBy = st.meTooBy.filter((x) => typeof x === 'string');
      }
    }
    if (Array.isArray(saved.exhibits)) {
      for (const ex of saved.exhibits) {
        if (!ex || typeof ex !== 'object' || !ex.id || !ROOM_BY_ID[ex.room] || !KIND_BY_ID[ex.kind]) continue;
        const tiles = validateTiles(ex.tiles);
        const strokes = validateStrokes(ex.strokes);
        if (!tiles || !strokes) continue;
        this.exhibits.push({
          id: String(ex.id),
          caseNum: Number(ex.caseNum) || this.nextCaseNum++,
          room: ex.room,
          kind: ex.kind,
          title: KIND_BY_ID[ex.kind].label,
          tiles,
          strokes,
          curator: false,
          ownerId: String(ex.ownerId || ''),
          ownerName: String(ex.ownerName || 'GUARD'),
          status: ex.status === 'approved' || ex.status === 'rejected' ? ex.status : 'pending',
          approvals: Array.isArray(ex.approvals) ? ex.approvals.filter((x) => typeof x === 'string') : [],
          rejections: Array.isArray(ex.rejections) ? ex.rejections.filter((x) => typeof x === 'string') : [],
          offerings: {
            candle: Number(ex.offerings?.candle) || 0,
            flower: Number(ex.offerings?.flower) || 0,
            biscuit: Number(ex.offerings?.biscuit) || 0,
          },
          offeredBy: ex.offeredBy && typeof ex.offeredBy === 'object' ? { ...ex.offeredBy } : {},
          meTooBy: Array.isArray(ex.meTooBy) ? ex.meTooBy.filter((x) => typeof x === 'string') : [],
          found: ex.found === true,
          createdAt: Number(ex.createdAt) || Date.now(),
          rewarded: ex.rewarded === true,
        });
      }
      if (this.exhibits.length > MAX_EXHIBITS) this.exhibits = this.exhibits.slice(-MAX_EXHIBITS);
    }
  }

  pack() {
    const barnabyStats = {};
    for (const [id, b] of this.barnaby) {
      barnabyStats[id] = { offerings: b.offerings, offeredBy: b.offeredBy, meTooBy: b.meTooBy };
    }
    return {
      v: 1,
      nextCaseNum: this.nextCaseNum,
      owed: this.owed,
      news: this.news,
      barnabyStats,
      exhibits: this.exhibits,
    };
  }

  online(id) {
    return this.byId.get(id) || null;
  }

  allExhibits() {
    return [...this.exhibits, ...this.barnaby.values()];
  }

  findExhibit(id) {
    return this.barnaby.get(id) || this.exhibits.find((e) => e.id === id) || null;
  }

  wingCounts() {
    const counts = {};
    for (const ex of this.allExhibits()) {
      if (!ex.curator && ex.status !== 'approved') continue;
      counts[ex.kind] = (counts[ex.kind] || 0) + 1 + ex.meTooBy.length;
    }
    return counts;
  }

  // Unique guards who showed kindness (offering or "me too") to a player exhibit.
  kindnessCount(ex) {
    if (!ex || ex.curator) return 0;
    const set = new Set([...Object.keys(ex.offeredBy || {}), ...(ex.meTooBy || [])]);
    set.delete(ex.ownerId);
    return set.size;
  }

  viewExhibit(ex, viewerId = '') {
    return {
      id: ex.id,
      caseNum: ex.caseNum,
      room: ex.room,
      kind: ex.kind,
      title: ex.title || KIND_BY_ID[ex.kind]?.label || 'Something small',
      tiles: ex.tiles,
      label: ex.found ? 'Found it. It was in my coat.' : formatLabel(ex.tiles),
      strokes: ex.strokes,
      curator: ex.curator === true,
      ownerName: ex.ownerName,
      isMine: Boolean(viewerId && ex.ownerId && ex.ownerId === viewerId),
      status: ex.status,
      approvals: ex.approvals.length,
      approvalsNeeded: this.approvalsNeeded,
      offerings: { ...ex.offerings },
      myOffering: viewerId ? ex.offeredBy[viewerId] || '' : '',
      meToo: ex.meTooBy.length,
      myMeToo: Boolean(viewerId && ex.meTooBy.includes(viewerId)),
      found: ex.found === true,
    };
  }

  // Build the curated gallery visible to a specific player (up to MAX_PER_ROOM per room).
  galleryFor(viewerId = '') {
    const byRoom = {};
    for (const r of ROOMS) {
      const mine = viewerId
        ? this.exhibits.filter((e) => e.room === r.id && e.ownerId === viewerId && e.status !== 'rejected')
        : [];
      const approved = this.exhibits
        .filter((e) => e.room === r.id && e.status === 'approved' && e.ownerId !== viewerId)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const barnaby = [...this.barnaby.values()].filter((e) => e.room === r.id);

      const picked = [];
      for (const list of [mine, approved, barnaby]) {
        for (const ex of list) {
          if (picked.length >= MAX_PER_ROOM) break;
          if (!picked.some((p) => p.id === ex.id)) picked.push(ex);
        }
      }
      // Group same-kind exhibits together so linked cases sit side by side (Wings).
      const wingCounts = this.wingCounts();
      const kindOrder = new Map();
      for (const ex of picked) {
        if (!kindOrder.has(ex.kind)) kindOrder.set(ex.kind, kindOrder.size);
      }
      picked.sort((a, b) => {
        const wa = wingCounts[a.kind] || 0;
        const wb = wingCounts[b.kind] || 0;
        const aWing = wa >= WING_THRESHOLD ? 1 : 0;
        const bWing = wb >= WING_THRESHOLD ? 1 : 0;
        if (aWing !== bWing) return bWing - aWing;
        if (a.kind !== b.kind) return (kindOrder.get(a.kind) ?? 0) - (kindOrder.get(b.kind) ?? 0);
        return a.caseNum - b.caseNum;
      });
      byRoom[r.id] = picked.map((ex) => this.viewExhibit(ex, viewerId));
    }
    return byRoom;
  }

  backRoomFor(viewerId = '') {
    if (!viewerId) return [];
    return this.exhibits
      .filter((e) => e.status === 'pending' && e.ownerId !== viewerId && !e.approvals.includes(viewerId) && !e.rejections.includes(viewerId))
      .slice(0, 6)
      .map((ex) => this.viewExhibit(ex, viewerId));
  }

  myExhibitsFor(viewerId = '') {
    if (!viewerId) return [];
    return this.exhibits
      .filter((e) => e.ownerId === viewerId && e.status !== 'rejected')
      .map((ex) => this.viewExhibit(ex, viewerId));
  }

  snapshotFor(c) {
    const viewerId = c.id || '';
    const news = viewerId && this.news[viewerId] ? { ...this.news[viewerId] } : null;
    if (viewerId && this.news[viewerId]) {
      delete this.news[viewerId];
      this.onchange();
    }
    return {
      t: 'museum',
      rooms: this.galleryFor(viewerId),
      wings: this.wingCounts(),
      wingThreshold: WING_THRESHOLD,
      backRoom: this.backRoomFor(viewerId),
      mine: this.myExhibitsFor(viewerId),
      online: this.people.size,
      totalExhibits: this.exhibits.filter((e) => e.status === 'approved').length + this.barnaby.size,
      news,
    };
  }

  broadcast(msg, except = null) {
    for (const c of this.people) if (c !== except) c.send(msg);
  }

  join(c) {
    this.people.add(c);
    c.send(this.snapshotFor(c));
  }

  identify(c, id, name) {
    c.id = id;
    c.name = name;
    this.byId.set(id, c);
    c.send(this.snapshotFor(c));
    this.syncProgress(id);
  }

  leave(c) {
    this.people.delete(c);
    this.rounds.delete(c);
    if (c.id && this.byId.get(c.id) === c) this.byId.delete(c.id);
  }

  rename(playerId, name) {
    const c = this.byId.get(playerId);
    if (c) c.name = name;
    let touched = false;
    for (const ex of this.exhibits) {
      if (ex.ownerId === playerId) {
        ex.ownerName = name;
        touched = true;
      }
    }
    if (touched) this.onchange();
  }

  syncProgress(playerId) {
    if (!playerId) return;
    const mine = this.exhibits.filter((e) => e.ownerId === playerId && e.status !== 'rejected');
    if (!mine.length) return;
    const best = Math.max(0, ...mine.map((e) => this.kindnessCount(e)));
    this.report('progress', { id: playerId, current: Math.min(LOVED, best), target: LOVED });
  }

  addNews(playerId, field) {
    if (!playerId) return;
    const online = this.online(playerId);
    if (online) return; // online player gets live toast instead
    const n = (this.news[playerId] ||= { candle: 0, flower: 0, biscuit: 0, meToo: 0, approved: 0 });
    n[field] = (n[field] || 0) + 1;
    this.onchange();
  }

  checkLoved(ex) {
    if (!ex || ex.curator || !ex.ownerId) return;
    const count = this.kindnessCount(ex);
    this.report('progress', { id: ex.ownerId, current: Math.min(LOVED, count), target: LOVED });
    if (count >= LOVED && !ex.rewarded) {
      ex.rewarded = true;
      this.onchange();
      this.report('loved', { id: ex.ownerId, current: LOVED, target: LOVED });
    }
  }

  startRound(c) {
    const viewerId = c.id || '';
    const gallery = this.galleryFor(viewerId);
    const pool = [];
    for (const r of ROOMS) {
      for (const ex of gallery[r.id]) {
        if (!ex.found) pool.push(ex);
      }
    }
    // Prefer a mix of stranger exhibits & different rooms so the guard explores.
    const strangers = pool.filter((e) => !e.curator && !e.isMine);
    const others = pool.filter((e) => e.curator || e.isMine);
    const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const chosen = [];
    const usedRooms = new Set();
    const pickFrom = (list) => {
      for (const ex of shuffle(list)) {
        if (chosen.length >= 3) break;
        if (chosen.some((x) => x.id === ex.id)) continue;
        if (usedRooms.has(ex.room) && usedRooms.size < 3) continue;
        chosen.push(ex);
        usedRooms.add(ex.room);
      }
    };
    pickFrom(strangers);
    pickFrom(others);
    // Fallback if fewer than 3 rooms had non-found items
    for (const ex of shuffle(pool)) {
      if (chosen.length >= 3) break;
      if (!chosen.some((x) => x.id === ex.id)) chosen.push(ex);
    }

    const ids = chosen.map((e) => e.id);
    this.rounds.set(c, { runawayIds: new Set(ids), returned: new Set(), startedAt: Date.now() });
    c.send({ t: 'round', runaways: ids });
  }

  hear(c, m) {
    switch (m.t) {
      case 'start_round':
        return this.startRound(c);

      case 'return_runaway': {
        const id = typeof m.id === 'string' ? m.id : '';
        const r = this.rounds.get(c);
        if (!r || !r.runawayIds.has(id)) return;
        r.returned.add(id);
        if (r.returned.size >= r.runawayIds.size && !r.completed) {
          r.completed = true;
          c.send({ t: 'round_done', ok: true });
          if (c.id) this.report('round', { id: c.id });
        }
        return;
      }

      case 'offer': {
        const id = typeof m.id === 'string' ? m.id : '';
        const item = typeof m.item === 'string' ? m.item : '';
        if (!OFFERINGS.includes(item)) return c.send({ t: 'err', msg: 'Unknown offering.' });
        const ex = this.findExhibit(id);
        if (!ex) return c.send({ t: 'err', msg: 'Exhibit not found.' });
        if (!c.id) return c.send({ t: 'offered', ok: false, reason: 'guest' });
        if (ex.ownerId && ex.ownerId === c.id) return c.send({ t: 'offered', ok: false, reason: 'own' });
        if (ex.offeredBy[c.id]) return c.send({ t: 'offered', ok: false, reason: 'already' });
        ex.offeredBy[c.id] = item;
        ex.offerings[item] = (ex.offerings[item] || 0) + 1;
        this.onchange();
        c.send({ t: 'offered', ok: true, id: ex.id, item, offerings: { ...ex.offerings } });
        this.broadcast({ t: 'exhibit_update', id: ex.id, offerings: { ...ex.offerings }, meToo: ex.meTooBy.length, wings: this.wingCounts() }, c);
        if (!ex.curator && ex.ownerId) {
          const owner = this.online(ex.ownerId);
          if (owner) owner.send({ t: 'visitor_gift', caseNum: ex.caseNum, title: ex.title, item, from: c.name });
          else this.addNews(ex.ownerId, item);
          this.checkLoved(ex);
        }
        return;
      }

      case 'me_too': {
        const id = typeof m.id === 'string' ? m.id : '';
        const ex = this.findExhibit(id);
        if (!ex) return c.send({ t: 'err', msg: 'Exhibit not found.' });
        if (!c.id) return c.send({ t: 'me_too_ack', ok: false, reason: 'guest' });
        if (ex.ownerId && ex.ownerId === c.id) return c.send({ t: 'me_too_ack', ok: false, reason: 'own' });
        if (ex.meTooBy.includes(c.id)) return c.send({ t: 'me_too_ack', ok: false, reason: 'already' });
        ex.meTooBy.push(c.id);
        this.onchange();
        const wings = this.wingCounts();
        c.send({ t: 'me_too_ack', ok: true, id: ex.id, kind: ex.kind, meToo: ex.meTooBy.length, wings });
        this.broadcast({ t: 'exhibit_update', id: ex.id, offerings: { ...ex.offerings }, meToo: ex.meTooBy.length, wings }, c);
        if (!ex.curator && ex.ownerId) {
          const owner = this.online(ex.ownerId);
          if (owner) owner.send({ t: 'visitor_metoo', caseNum: ex.caseNum, title: ex.title, kind: ex.kind, wingCount: wings[ex.kind] || 1, from: c.name });
          else this.addNews(ex.ownerId, 'meToo');
          this.checkLoved(ex);
        }
        return;
      }

      case 'submit_exhibit': {
        if (!c.id) return c.send({ t: 'submitted', ok: false, reason: 'guest' });
        const room = typeof m.room === 'string' && ROOM_BY_ID[m.room] ? m.room : null;
        const kind = typeof m.kind === 'string' && KIND_BY_ID[m.kind] ? m.kind : null;
        const tiles = validateTiles(m.tiles);
        const strokes = validateStrokes(m.strokes);
        if (!room || !kind || !tiles || !strokes) {
          return c.send({ t: 'submitted', ok: false, reason: 'invalid' });
        }
        // Each player can have up to 3 active (unfound) exhibits so the museum stays varied.
        const activeMine = this.exhibits.filter((e) => e.ownerId === c.id && !e.found && e.status !== 'rejected');
        if (activeMine.length >= 3) {
          return c.send({ t: 'submitted', ok: false, reason: 'limit' });
        }
        const ex = {
          id: 'ex-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          caseNum: this.nextCaseNum++,
          room,
          kind,
          title: KIND_BY_ID[kind].label,
          tiles,
          strokes,
          curator: false,
          ownerId: c.id,
          ownerName: c.name || 'GUARD',
          status: 'pending',
          approvals: [],
          rejections: [],
          offerings: { candle: 0, flower: 0, biscuit: 0 },
          offeredBy: {},
          meTooBy: [],
          found: false,
          createdAt: Date.now(),
          rewarded: false,
        };
        this.exhibits.push(ex);
        if (this.exhibits.length > MAX_EXHIBITS) {
          // Prune oldest rejected first, otherwise oldest exhibit.
          const rejIdx = this.exhibits.findIndex((e) => e.status === 'rejected');
          this.exhibits.splice(rejIdx >= 0 ? rejIdx : 0, 1);
        }
        this.onchange();
        c.send({ t: 'submitted', ok: true, exhibit: this.viewExhibit(ex, c.id), rooms: this.galleryFor(c.id), wings: this.wingCounts() });
        this.report('curate', { id: c.id });
        this.syncProgress(c.id);
        return;
      }

      case 'review_exhibit': {
        if (!c.id) return c.send({ t: 'reviewed', ok: false, reason: 'guest' });
        const id = typeof m.id === 'string' ? m.id : '';
        const wave = m.approve === true;
        const ex = this.exhibits.find((e) => e.id === id && e.status === 'pending');
        if (!ex) return c.send({ t: 'reviewed', ok: false, reason: 'missing' });
        if (ex.ownerId === c.id) return c.send({ t: 'reviewed', ok: false, reason: 'own' });
        if (ex.approvals.includes(c.id) || ex.rejections.includes(c.id)) {
          return c.send({ t: 'reviewed', ok: false, reason: 'already' });
        }
        if (wave) ex.approvals.push(c.id);
        else ex.rejections.push(c.id);

        let becameApproved = false;
        if (ex.approvals.length >= this.approvalsNeeded) {
          ex.status = 'approved';
          becameApproved = true;
        } else if (ex.rejections.length >= 3) {
          ex.status = 'rejected';
        }
        this.onchange();
        c.send({ t: 'reviewed', ok: true, id: ex.id, approved: becameApproved, backRoom: this.backRoomFor(c.id) });
        if (becameApproved) {
          const owner = this.online(ex.ownerId);
          if (owner) owner.send({ t: 'exhibit_approved', caseNum: ex.caseNum, title: ex.title, room: ex.room });
          else this.addNews(ex.ownerId, 'approved');
          for (const p of this.people) {
            p.send({ t: 'gallery_refresh', rooms: this.galleryFor(p.id), wings: this.wingCounts() });
          }
        }
        return;
      }

      case 'found_it': {
        if (!c.id) return c.send({ t: 'found_ack', ok: false, reason: 'guest' });
        const id = typeof m.id === 'string' ? m.id : '';
        const ex = this.exhibits.find((e) => e.id === id && e.ownerId === c.id);
        if (!ex || ex.found) return c.send({ t: 'found_ack', ok: false, reason: 'invalid' });
        ex.found = true;
        this.onchange();
        const bell = {
          t: 'museum_bell',
          id: ex.id,
          caseNum: ex.caseNum,
          title: ex.title,
          ownerName: ex.ownerName,
          room: ex.room,
        };
        c.send({ t: 'found_ack', ok: true, id: ex.id });
        this.broadcast(bell);
        return;
      }

      case 'refresh': {
        c.send({
          t: 'gallery_refresh',
          rooms: this.galleryFor(c.id),
          wings: this.wingCounts(),
          backRoom: this.backRoomFor(c.id),
          mine: this.myExhibitsFor(c.id),
        });
        return;
      }
    }
  }

  tick() {
    // Clean up stale round records if any
    const cutoff = Date.now() - 3_600_000;
    for (const [c, r] of this.rounds) {
      if (!this.people.has(c) || r.startedAt < cutoff) this.rounds.delete(c);
    }
  }
}
