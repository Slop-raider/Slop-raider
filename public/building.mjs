// Shared authoritative simulation of the endless elevator building and rides.
// Runs on server.mjs for live multiplayer, and in the browser for offline practice.
import {
  CHAR_BY_ID, FOUNDING_FLOORS, ITEM_BY_ID, MAX_AWKWARD, MAX_RIDERS, MAX_SLOTS, MAX_WEIGHT,
  evaluatePair, formatTiles, randomBlueprint, sanitizeBlueprint,
} from './catalog.mjs';

export const DELIVERIES_FOR_VOTE = 3;
export const FLOOR_FOR_IDEA = 10;

const LOBBY_WAIT_MS = 3500;
const ASCENT_SEC = 3.5;
const DOOR_BASE_SEC = 5.0;
const DOOR_MAX_SEC = 7.5;
const DROP_SEC = 3.2;
const WARN_BAD_SEC = 1.8;
const WARN_GOOD_SEC = 1.3;
const MAX_MOMENTS = 14;

function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export class Building {
  constructor({ saved = null, report = () => {}, onchange = () => {}, now = () => Date.now() } = {}) {
    this.report = report;
    this.onchange = onchange;
    this.now = now;
    this.clients = new Set(); // active connections { id, name, send }
    this.byPlayer = new Map(); // player_id -> client
    this.rides = new Map(); // rideId -> Ride
    this.clientRide = new Map(); // client -> Ride
    this.lobbyCab = { riders: [], departAt: 0 };
    this.nextRideId = 1;
    this.nextMomentId = 1;
    this.floors = []; // permanent player floors, 1-indexed by floorNum
    this.players = {}; // playerId -> profile
    this.record = { floor: 0, riders: [], endedBy: '', char: '', at: 0 };

    if (saved && typeof saved === 'object') this.load(saved);
  }

  load(s) {
    if (Array.isArray(s.floors)) {
      this.floors = s.floors.map((f, i) => ({
        floorNum: Number(f.floorNum) || i + 1,
        ownerId: String(f.ownerId || ''),
        ownerName: String(f.ownerName || 'TENANT').slice(0, 16),
        ...sanitizeBlueprint(f),
        createdAt: Number(f.createdAt) || this.now(),
        updatedAt: Number(f.updatedAt) || this.now(),
        stats: {
          stops: Number(f.stats?.stops) || 0,
          boarded: Number(f.stats?.boarded) || 0,
          slammed: Number(f.stats?.slammed) || 0,
          bestFloor: Number(f.stats?.bestFloor) || 0,
        },
        moments: Array.isArray(f.moments) ? f.moments.slice(-MAX_MOMENTS) : [],
      }));
    }
    if (s.players && typeof s.players === 'object') {
      for (const [id, p] of Object.entries(s.players)) {
        if (!p || typeof p !== 'object') continue;
        this.players[id] = {
          name: String(p.name || 'GUEST').slice(0, 16),
          tips: Number(p.tips) || 0,
          bestFloor: Number(p.bestFloor) || 0,
          rides: Number(p.rides) || 0,
          delivered: Number(p.delivered) || 0,
          deliveredTowardVote: Number(p.deliveredTowardVote) || 0,
          floorNum: Number(p.floorNum) || 0,
          seenMomentId: Number(p.seenMomentId) || 0,
          owedIdea: Boolean(p.owedIdea),
          reached10: Boolean(p.reached10),
        };
      }
    }
    if (s.record && typeof s.record === 'object') {
      this.record = {
        floor: Number(s.record.floor) || 0,
        riders: Array.isArray(s.record.riders) ? s.record.riders.slice(0, 4).map(String) : [],
        endedBy: String(s.record.endedBy || ''),
        char: String(s.record.char || ''),
        at: Number(s.record.at) || 0,
      };
    }
    this.nextMomentId = Number(s.nextMomentId) || 1;
  }

  pack() {
    return {
      version: 1,
      nextMomentId: this.nextMomentId,
      record: this.record,
      floors: this.floors,
      players: this.players,
    };
  }

  online(playerId) {
    return this.byPlayer.get(playerId) || null;
  }

  ensurePlayer(id, name = 'GUEST') {
    const key = id || '';
    if (!key) return null;
    if (!this.players[key]) {
      this.players[key] = {
        name: name || 'GUEST',
        tips: 0,
        bestFloor: 0,
        rides: 0,
        delivered: 0,
        deliveredTowardVote: 0,
        floorNum: 0,
        seenMomentId: 0,
        owedIdea: false,
        reached10: false,
      };
    } else if (name && name !== 'GUEST') {
      this.players[key].name = name;
    }
    return this.players[key];
  }

  playerKey(c) {
    return c.id || c.guestKey;
  }

  getFloorAt(n) {
    const idx = n - 1;
    if (idx >= 0 && idx < this.floors.length) {
      return { ...this.floors[idx], floorNum: n, isHuman: true };
    }
    const offset = idx - this.floors.length;
    if (offset >= 0 && offset < FOUNDING_FLOORS.length) {
      return { ...FOUNDING_FLOORS[offset], floorNum: n, isHuman: false };
    }
    // Endless penthouse above all human + founding floors
    const rng = seededRng(n * 7919 + 31);
    const bp = randomBlueprint(rng);
    return {
      ...bp,
      floorNum: n,
      ownerId: `penthouse:${n}`,
      ownerName: `PENTHOUSE ${n}`,
      isHuman: false,
    };
  }

  getPlayerFloor(playerId) {
    const p = this.players[playerId];
    if (!p?.floorNum) return null;
    return this.floors.find((f) => f.floorNum === p.floorNum) || null;
  }

  lobbySnapshot(c) {
    const key = this.playerKey(c);
    const p = this.ensurePlayer(key, c.name);
    const myFloor = p?.floorNum ? this.getPlayerFloor(key) : null;
    const moments = myFloor?.moments || [];
    const unseenMoments = moments.filter((m) => m.id > (p?.seenMomentId || 0));
    const now = this.now();
    return {
      t: 'lobby',
      me: {
        id: c.id || '',
        name: c.name || 'GUEST',
        tips: p?.tips || 0,
        bestFloor: p?.bestFloor || 0,
        rides: p?.rides || 0,
        delivered: p?.delivered || 0,
        deliveredTowardVote: p?.deliveredTowardVote || 0,
        floorNum: p?.floorNum || 0,
        canBuild: Boolean(p && (p.rides >= 1 || p.floorNum > 0)),
        myFloor: myFloor ? this.publicFloor(myFloor) : null,
        unseenMoments,
        allMoments: moments,
      },
      record: this.record,
      building: {
        humanFloors: this.floors.length,
        totalFloors: Math.max(this.floors.length + FOUNDING_FLOORS.length, 10),
        online: this.clients.size,
        activeRides: this.rides.size,
        lobbyCab: {
          riders: this.lobbyCab.riders.map((r) => ({ key: this.playerKey(r), name: r.name })),
          inCab: this.lobbyCab.riders.includes(c),
          departsIn: this.lobbyCab.departAt ? Math.max(0, (this.lobbyCab.departAt - now) / 1000) : 0,
        },
      },
      directory: this.floors.slice(-14).reverse().map((f) => ({
        floorNum: f.floorNum,
        ownerName: f.ownerName,
        char: f.char,
        room: f.room,
        stops: f.stats.stops,
      })),
    };
  }

  publicFloor(f) {
    return {
      floorNum: f.floorNum,
      ownerName: f.ownerName,
      room: f.room,
      floorMat: f.floorMat,
      light: f.light,
      objects: f.objects,
      sound: f.sound,
      char: f.char,
      item: f.item,
      tiles: f.tiles,
      line: formatTiles(f.tiles),
      isHuman: Boolean(f.isHuman ?? !String(f.ownerId || '').startsWith('founder:')),
      stats: f.stats || null,
    };
  }

  broadcastLobby() {
    for (const c of this.clients) {
      if (!this.clientRide.has(c)) c.send(this.lobbySnapshot(c));
    }
  }

  join(c) {
    c.guestKey ||= 'g:' + Math.random().toString(36).slice(2, 10);
    this.clients.add(c);
    this.ensurePlayer(this.playerKey(c), c.name);
    this.broadcastLobby();
  }

  identify(c, playerId, name) {
    const oldKey = c.guestKey;
    c.id = playerId;
    c.name = name || 'GUEST';
    this.byPlayer.set(playerId, c);
    // Merge guest progress if they just rode as a guest before auth finished
    const guest = oldKey && this.players[oldKey];
    const real = this.ensurePlayer(playerId, c.name);
    if (guest && oldKey !== playerId) {
      real.tips += guest.tips;
      real.bestFloor = Math.max(real.bestFloor, guest.bestFloor);
      real.rides += guest.rides;
      real.delivered += guest.delivered;
      if (guest.floorNum && !real.floorNum) {
        real.floorNum = guest.floorNum;
        const gf = this.floors.find((f) => f.floorNum === guest.floorNum);
        if (gf) { gf.ownerId = playerId; gf.ownerName = c.name; }
      }
      delete this.players[oldKey];
    }
    const myFloor = this.getPlayerFloor(playerId);
    if (myFloor && myFloor.ownerName !== c.name) {
      myFloor.ownerName = c.name;
      this.onchange();
    }
    this.onchange();
    const ride = this.clientRide.get(c);
    if (ride) {
      const r = ride.riders.find((x) => x.client === c);
      if (r) { r.id = playerId; r.name = c.name; }
      ride.broadcast();
    } else {
      c.send(this.lobbySnapshot(c));
    }
  }

  rename(playerId, name) {
    const p = this.players[playerId];
    if (p) p.name = name;
    const f = this.getPlayerFloor(playerId);
    if (f) f.ownerName = name;
    const c = this.byPlayer.get(playerId);
    if (c) c.name = name;
    const ride = c && this.clientRide.get(c);
    if (ride) {
      const r = ride.riders.find((x) => x.client === c);
      if (r) r.name = name;
      ride.broadcast();
    }
    this.onchange();
    this.broadcastLobby();
  }

  leave(c) {
    this.clients.delete(c);
    if (c.id && this.byPlayer.get(c.id) === c) this.byPlayer.delete(c.id);
    this.leaveLobbyCab(c);
    const ride = this.clientRide.get(c);
    if (ride) {
      ride.removeClient(c);
      this.clientRide.delete(c);
    }
    this.broadcastLobby();
  }

  leaveLobbyCab(c) {
    const i = this.lobbyCab.riders.indexOf(c);
    if (i >= 0) {
      this.lobbyCab.riders.splice(i, 1);
      if (!this.lobbyCab.riders.length) this.lobbyCab.departAt = 0;
    }
  }

  hear(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'board') {
      if (this.clientRide.has(c)) return;
      if (!this.lobbyCab.riders.includes(c)) {
        if (this.lobbyCab.riders.length >= MAX_RIDERS) this.launchLobbyCab();
        this.lobbyCab.riders.push(c);
        if (this.lobbyCab.riders.length === 1) {
          // Solo in lobby? Depart immediately if requested or if nobody else is in lobby!
          const othersInLobby = [...this.clients].filter((x) => x !== c && !this.clientRide.has(x)).length;
          if (m.solo || othersInLobby === 0) {
            this.launchLobbyCab();
            return;
          }
          this.lobbyCab.departAt = this.now() + LOBBY_WAIT_MS;
        }
        if (this.lobbyCab.riders.length >= MAX_RIDERS) {
          this.launchLobbyCab();
          return;
        }
      }
      this.broadcastLobby();
      return;
    }
    if (m.t === 'unboard') {
      this.leaveLobbyCab(c);
      this.broadcastLobby();
      return;
    }
    if (m.t === 'depart') {
      if (this.lobbyCab.riders.includes(c)) this.launchLobbyCab();
      return;
    }
    if (m.t === 'save_floor') {
      this.saveFloor(c, m.blueprint);
      return;
    }
    if (m.t === 'seen_replay') {
      const key = this.playerKey(c);
      const p = this.ensurePlayer(key, c.name);
      const f = this.getPlayerFloor(key);
      if (p && f?.moments?.length) {
        p.seenMomentId = Math.max(p.seenMomentId, f.moments.at(-1).id);
        this.onchange();
        if (!this.clientRide.has(c)) c.send(this.lobbySnapshot(c));
      }
      return;
    }

    // Active ride actions
    const ride = this.clientRide.get(c);
    if (!ride) return;
    if (m.t === 'door') {
      const action = m.action === 'open' || m.action === 'close' ? m.action : null;
      ride.onDoor(c, action, Boolean(m.held), Boolean(m.tap));
    } else if (m.t === 'swap') {
      ride.onSwap(c, Number(m.a), Number(m.b));
    } else if (m.t === 'get_off') {
      ride.onGetOff(c);
    }
  }

  saveFloor(c, rawBlueprint) {
    const key = this.playerKey(c);
    const p = this.ensurePlayer(key, c.name);
    if (!p) return;
    if (p.rides < 1 && !p.floorNum) {
      c.send({ t: 'notice', text: 'Take one elevator ride first to claim your floor!' });
      return;
    }
    const bp = sanitizeBlueprint(rawBlueprint);
    const now = this.now();
    let floor = p.floorNum ? this.getPlayerFloor(key) : null;
    const isNew = !floor;
    if (!floor) {
      const floorNum = this.floors.length + 1;
      floor = {
        floorNum,
        ownerId: key,
        ownerName: c.name || p.name || 'TENANT',
        ...bp,
        createdAt: now,
        updatedAt: now,
        stats: { stops: 0, boarded: 0, slammed: 0, bestFloor: 0 },
        moments: [],
      };
      this.floors.push(floor);
      p.floorNum = floorNum;
    } else {
      Object.assign(floor, bp, { ownerName: c.name || p.name || floor.ownerName, updatedAt: now });
    }
    this.onchange();
    c.send({ t: 'floor_saved', isNew, floor: this.publicFloor(floor) });
    this.broadcastLobby();
  }

  launchLobbyCab() {
    if (!this.lobbyCab.riders.length) return;
    const group = this.lobbyCab.riders.splice(0, MAX_RIDERS);
    this.lobbyCab.departAt = 0;
    const ride = new Ride(this, this.nextRideId++, group);
    this.rides.set(ride.id, ride);
    for (const c of group) this.clientRide.set(c, ride);
    ride.broadcast();
    this.broadcastLobby();
  }

  recordFloorMoment(floorNum, moment) {
    const floor = this.floors.find((f) => f.floorNum === floorNum);
    if (!floor) return null;
    const entry = { id: this.nextMomentId++, at: this.now(), ...moment };
    floor.moments.push(entry);
    if (floor.moments.length > MAX_MOMENTS) floor.moments.shift();
    floor.stats.stops++;
    if (moment.action === 'boarded') floor.stats.boarded++;
    if (moment.action === 'slammed') floor.stats.slammed++;
    this.onchange();
    return entry;
  }

  updateFloorMoment(floorNum, momentId, patch) {
    const floor = this.floors.find((f) => f.floorNum === floorNum);
    if (!floor || !momentId) return;
    const m = floor.moments.find((x) => x.id === momentId);
    if (!m) return;
    Object.assign(m, patch);
    if (patch.reachedFloor && patch.reachedFloor > (floor.stats.bestFloor || 0)) {
      floor.stats.bestFloor = patch.reachedFloor;
    }
    this.onchange();
  }

  maybeUpdateRecord(floor, riderNames, endedBy, char) {
    if (floor <= 0) return;
    if (floor > this.record.floor || (floor === this.record.floor && endedBy && !this.record.endedBy)) {
      this.record = {
        floor,
        riders: riderNames.slice(0, 4),
        endedBy: endedBy || '',
        char: char || '',
        at: this.now(),
      };
      this.onchange();
    }
  }

  onDelivery(client) {
    const key = this.playerKey(client);
    const p = this.ensurePlayer(key, client.name);
    if (!p) return;
    p.delivered++;
    p.deliveredTowardVote++;
    this.onchange();
    if (!client.id) return; // guest, not yet authenticated with platform
    if (p.deliveredTowardVote >= DELIVERIES_FOR_VOTE) {
      p.deliveredTowardVote = 0;
      this.onchange();
      this.report('vote', { id: client.id, current: DELIVERIES_FOR_VOTE, target: DELIVERIES_FOR_VOTE });
      this.report('progress', { id: client.id, current: 0, target: DELIVERIES_FOR_VOTE });
    } else {
      this.report('progress', { id: client.id, current: p.deliveredTowardVote, target: DELIVERIES_FOR_VOTE });
    }
  }

  onReachedFloor(client, floorNum) {
    const key = this.playerKey(client);
    const p = this.ensurePlayer(key, client.name);
    if (!p) return;
    if (floorNum > p.bestFloor) {
      p.bestFloor = floorNum;
      this.onchange();
    }
    if (floorNum >= FLOOR_FOR_IDEA && client.id && !p.reached10) {
      p.reached10 = true;
      p.owedIdea = true;
      this.onchange();
      this.report('idea', { id: client.id });
    }
  }

  tick(dt = 0.1) {
    const now = this.now();
    if (this.lobbyCab.riders.length && this.lobbyCab.departAt && now >= this.lobbyCab.departAt) {
      this.launchLobbyCab();
    }
    for (const ride of [...this.rides.values()]) {
      ride.tick(dt);
      if (ride.phase === 'ended') this.rides.delete(ride.id);
    }
  }
}

class Ride {
  constructor(building, id, clients) {
    this.building = building;
    this.id = id;
    this.riders = clients.map((client) => ({
      client,
      key: building.playerKey(client),
      id: client.id || '',
      name: client.name || 'GUEST',
      rideTips: 0,
      doorCmd: null,
      wantExit: false,
    }));
    this.phase = 'ascending';
    this.floor = 0; // lobby
    this.targetFloor = 1;
    this.phaseTime = 0;
    this.doorTimer = DOOR_BASE_SEC;
    this.doorElapsed = 0;
    this.doorPos = 0;
    this.boardProgress = 0;
    this.boardedHere = false;
    this.slammedBy = [];
    this.openedBy = [];
    this.currentFloorData = null;
    this.waiting = null;

    this.passengers = []; // array of passenger objects, each with slot 0..MAX_SLOTS-1
    this.nextPassengerUid = 1;
    this.weight = 0;
    this.awkward = 0;
    this.overweightTimer = 0;
    this.warnings = new Map(); // pairKey -> { ...pair, elapsed, triggeredAt }
    this.cooldowns = new Map(); // pairKey -> remaining seconds
    this.lastIncident = '';
    this.lastIncidentChar = '';
    this.events = []; // recent transient events sent to clients
    this.eventSeq = 1;
    this.dropInfo = null;
    this.dropFloorVis = 0;
    this.syncAccum = 0;
  }

  emitEvent(ev) {
    this.events.push({ seq: this.eventSeq++, ...ev });
    if (this.events.length > 10) this.events.shift();
  }

  recalcWeight() {
    this.weight = this.passengers.reduce((s, p) => s + p.weight, 0);
  }

  removeClient(c) {
    const idx = this.riders.findIndex((r) => r.client === c);
    if (idx >= 0) this.riders.splice(idx, 1);
    if (!this.riders.length) this.phase = 'ended';
    else this.broadcast();
  }

  onDoor(c, action, held, tap) {
    if (this.phase !== 'doors_open') return;
    const rider = this.riders.find((r) => r.client === c);
    if (!rider) return;
    rider.doorCmd = held ? action : null;
    if (action === 'open') {
      if (!this.openedBy.includes(rider.name)) this.openedBy.push(rider.name);
      if (tap) {
        this.boardProgress = Math.min(1, this.boardProgress + 0.18);
        this.doorTimer = Math.min(DOOR_MAX_SEC - this.doorElapsed, this.doorTimer + 0.35);
      }
      this.emitEvent({ kind: 'btn', action: 'open', by: rider.name });
    } else if (action === 'close') {
      if (!this.slammedBy.includes(rider.name)) this.slammedBy.push(rider.name);
      if (tap) {
        const openers = this.riders.filter((r) => r.doorCmd === 'open').length;
        const punch = openers > 0 ? 0.35 : 0.78;
        this.doorTimer = Math.max(0, this.doorTimer - punch);
        this.boardProgress = Math.max(0, this.boardProgress - (openers > 0 ? 0.12 : 0.28));
        this.doorPos = Math.max(0.14, this.doorPos - 0.18);
      }
      this.emitEvent({ kind: 'btn', action: 'close', by: rider.name });
    }
    this.broadcast();
  }

  onSwap(c, a, b) {
    if (this.phase === 'dropping' || this.phase === 'ended') return;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a === b) return;
    if (a < 0 || a >= MAX_SLOTS || b < 0 || b >= MAX_SLOTS) return;
    const rider = this.riders.find((r) => r.client === c);
    if (!rider) return;
    const pa = this.passengers.find((p) => p.slot === a);
    const pb = this.passengers.find((p) => p.slot === b);
    if (!pa && !pb) return;
    if (pa) pa.slot = b;
    if (pb) pb.slot = a;
    this.emitEvent({ kind: 'swap', by: rider.name, a, b });
    // Immediately refresh warnings so moving someone out of danger cancels the warning!
    this.syncWarnings(0);
    this.broadcast();
  }

  onGetOff(c) {
    if (this.phase === 'dropping' || this.phase === 'ended') return;
    const rider = this.riders.find((r) => r.client === c);
    if (!rider) return;
    if (this.phase === 'doors_open' && this.floor >= 1) {
      this.exitRider(rider);
    } else {
      rider.wantExit = !rider.wantExit;
      this.broadcast();
    }
  }

  exitRider(rider) {
    const idx = this.riders.indexOf(rider);
    if (idx < 0) return;
    this.riders.splice(idx, 1);
    this.building.clientRide.delete(rider.client);

    const p = this.building.ensurePlayer(rider.key, rider.name);
    const wasFirstRide = p.rides === 0 && !p.floorNum;
    p.tips += rider.rideTips;
    p.bestFloor = Math.max(p.bestFloor, this.floor);
    p.rides++;
    this.building.maybeUpdateRecord(this.floor, [rider.name], '', '');
    this.building.onchange();

    rider.client.send({
      t: 'ride_end',
      outcome: 'banked',
      floor: this.floor,
      tips: rider.rideTips,
      totalTips: p.tips,
      unlockedFloor: wasFirstRide,
      canBuild: true,
    });
    rider.client.send(this.building.lobbySnapshot(rider.client));

    if (!this.riders.length) {
      this.phase = 'ended';
    } else {
      this.emitEvent({ kind: 'exit', by: rider.name, tips: rider.rideTips, text: `${rider.name} got off & banked $${rider.rideTips}!` });
      this.broadcast();
    }
    this.building.broadcastLobby();
  }

  arriveAtFloor(n) {
    this.floor = n;
    this.phase = 'doors_open';
    this.phaseTime = 0;
    this.doorTimer = DOOR_BASE_SEC;
    this.doorElapsed = 0;
    this.doorPos = 0.05;
    this.boardProgress = 0;
    this.boardedHere = false;
    this.slammedBy = [];
    this.openedBy = [];
    for (const r of this.riders) r.doorCmd = null;

    for (const r of this.riders) this.building.onReachedFloor(r.client, n);

    const f = this.building.getFloorAt(n);
    this.currentFloorData = f;
    const ch = CHAR_BY_ID[f.char] || CHAR_BY_ID.walrus;
    // Destination is 2..5 floors above current floor
    const hop = 2 + ((n * 7 + this.id * 3) % 4);
    const dest = n + hop;
    const tip = ch.tip + hop * 4;
    this.waiting = {
      char: f.char,
      item: f.item,
      weight: ch.weight,
      dest,
      tip,
      fromFloor: n,
      ownerName: f.ownerName,
      isHumanFloor: f.isHuman,
      line: formatTiles(f.tiles),
    };

    // Deliver any passengers whose destination is this floor!
    const leaving = this.passengers.filter((p) => p.dest === n);
    if (leaving.length) {
      this.passengers = this.passengers.filter((p) => p.dest !== n);
      for (const p of leaving) {
        const ruined = p.itemRuined || p.melted;
        const payout = ruined ? Math.max(6, Math.round(p.tip * 0.45)) : p.tip + (p.mood === 'happy' ? 8 : 0);
        for (const r of this.riders) {
          r.rideTips += payout;
          this.building.onDelivery(r.client);
        }
        this.awkward = clamp(this.awkward - (ruined ? 3 : 9), 0, MAX_AWKWARD);
        const label = CHAR_BY_ID[p.char]?.label || p.char;
        this.emitEvent({
          kind: 'deliver',
          char: p.char,
          tip: payout,
          ruined,
          text: ruined ? `${label} stomped out grumpy (+$${payout})` : `Delivered ${label}! +$${payout} tip!`,
        });
        if (p.momentId) {
          this.building.updateFloorMoment(p.fromFloor, p.momentId, {
            outcome: 'delivered',
            reachedFloor: n,
            tipEarned: payout,
          });
        }
      }
      this.recalcWeight();
      this.syncWarnings(0);
    }

    this.emitEvent({ kind: 'ding', floor: n, sound: f.sound, ownerName: f.ownerName });

    // Process anyone who queued "get off at next floor"
    for (const r of [...this.riders]) {
      if (r.wantExit) this.exitRider(r);
    }
    if (this.phase === 'ended') return;
    this.broadcast();
  }

  boardWaitingPassenger() {
    if (this.boardedHere || !this.waiting) return;
    const occupied = new Set(this.passengers.map((p) => p.slot));
    // Prefer middle-out slots so solo/small rides look well-balanced
    const order = [2, 3, 1, 4, 0, 5];
    const slot = order.find((s) => !occupied.has(s));
    if (slot === undefined) return;

    this.boardedHere = true;
    const w = this.waiting;
    let momentId = null;
    if (w.isHumanFloor) {
      const m = this.building.recordFloorMoment(w.fromFloor, {
        action: 'boarded',
        riders: this.riders.map((r) => r.name),
        argued: this.openedBy.length > 0 && this.slammedBy.length > 0,
        char: w.char,
        item: w.item,
        reachedFloor: w.fromFloor,
        outcome: 'riding',
      });
      momentId = m?.id || null;
    }

    const passenger = {
      uid: this.nextPassengerUid++,
      slot,
      char: w.char,
      item: w.item,
      weight: w.weight,
      dest: w.dest,
      tip: w.tip,
      fromFloor: w.fromFloor,
      ownerName: w.ownerName,
      momentId,
      mood: 'neutral', // neutral | happy | crying | angry | sweating
      itemRuined: false,
      melted: false,
    };
    this.passengers.push(passenger);
    this.recalcWeight();
    const label = CHAR_BY_ID[w.char]?.label || w.char;
    this.emitEvent({
      kind: 'boarded',
      char: w.char,
      slot,
      text: `${label} stepped in (→ F${w.dest})`,
    });
    if (this.weight > MAX_WEIGHT) {
      this.lastIncident = `${label} (${w.weight} kg) snapped the cable`;
      this.lastIncidentChar = w.char;
      this.emitEvent({ kind: 'overload', text: `TOO HEAVY! Cable straining (${this.weight}/${MAX_WEIGHT} kg)!` });
    }
    // Speed up closing slightly once boarded if nobody is holding open
    this.doorTimer = Math.min(this.doorTimer, 1.1);
    this.broadcast();
  }

  closeDoorsAndAscend() {
    if (!this.boardedHere && this.waiting) {
      const w = this.waiting;
      const activelySlammed = this.slammedBy.length > 0;
      const cabFull = this.passengers.length >= MAX_SLOTS;
      if (w.isHumanFloor) {
        this.building.recordFloorMoment(w.fromFloor, {
          action: 'slammed',
          riders: this.riders.map((r) => r.name),
          slammedBy: this.slammedBy.slice(0, 4),
          argued: this.openedBy.length > 0 && this.slammedBy.length > 0,
          char: w.char,
          item: w.item,
          cabFull,
          reachedFloor: w.fromFloor,
          outcome: 'left_behind',
        });
      }
      if (activelySlammed && !cabFull) {
        this.awkward = clamp(this.awkward + 5, 0, MAX_AWKWARD);
        const label = CHAR_BY_ID[w.char]?.label || w.char;
        this.lastIncident = `slamming the door on the ${label}`;
        this.lastIncidentChar = w.char;
        this.emitEvent({ kind: 'slam', text: `Slammed door on ${label}! Avoided eye contact (+5 Awkward)` });
      }
    }

    if (this.awkward >= MAX_AWKWARD) {
      this.startDrop(this.lastIncident || 'unbearable elevator awkwardness', this.lastIncidentChar || 'mime');
      return;
    }
    if (this.weight > MAX_WEIGHT) {
      this.startDrop(this.lastIncident || `too much weight (${this.weight} kg)`, this.lastIncidentChar || 'walrus');
      return;
    }

    this.phase = 'ascending';
    this.phaseTime = 0;
    this.targetFloor = this.floor + 1;
    this.doorPos = 0;
    this.waiting = null;
    for (const r of this.riders) r.doorCmd = null;
    this.broadcast();
  }

  syncWarnings(dt) {
    // Decrement pair cooldowns
    for (const [k, rem] of [...this.cooldowns.entries()]) {
      if (rem - dt <= 0) this.cooldowns.delete(k);
      else this.cooldowns.set(k, rem - dt);
    }

    const activeKeys = new Set();
    const sorted = [...this.passengers].sort((a, b) => a.slot - b.slot);
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const res = evaluatePair(sorted[i], sorted[j]);
        if (!res) continue;
        if (this.cooldowns.has(res.key)) continue;
        activeKeys.add(res.key);
        const existing = this.warnings.get(res.key);
        if (existing) {
          existing.elapsed += dt;
        } else {
          this.warnings.set(res.key, { ...res, elapsed: dt });
        }
      }
    }

    // Cancel warnings whose passengers moved apart
    for (const k of [...this.warnings.keys()]) {
      if (!activeKeys.has(k)) this.warnings.delete(k);
    }

    // Fire mature interactions
    for (const [k, w] of [...this.warnings.entries()]) {
      const need = w.kind === 'bad' ? WARN_BAD_SEC : WARN_GOOD_SEC;
      if (w.elapsed < need) continue;
      this.warnings.delete(k);
      this.cooldowns.set(k, w.kind === 'bad' ? 6.5 : 18);
      this.applyInteraction(w);
    }
  }

  applyInteraction(w) {
    const target = this.passengers.find((p) => p.uid === w.target);
    const actor = this.passengers.find((p) => p.uid === w.actor);
    if (!target || !actor) return;

    this.awkward = clamp(this.awkward + w.awkward, 0, MAX_AWKWARD);
    if (w.effect === 'ruin_target_item') { target.itemRuined = true; target.mood = 'angry'; }
    else if (w.effect === 'cry_target') { target.mood = 'crying'; }
    else if (w.effect === 'melt_target') { target.melted = true; target.mood = 'sweating'; target.weight = Math.max(40, target.weight - 35); this.recalcWeight(); }
    else if (w.effect === 'anger_target') { target.mood = 'angry'; }
    else if (w.effect === 'sweat_target') { target.mood = 'sweating'; }
    else if (w.effect === 'calm_target') { target.mood = 'happy'; }

    if (w.tipBonus) {
      for (const r of this.riders) r.rideTips += w.tipBonus;
    }
    if (w.kind === 'bad') {
      this.lastIncident = w.culprit || w.label;
      this.lastIncidentChar = actor.char;
    }

    // Update replay moment note for involved human-floor passengers
    for (const p of [actor, target]) {
      if (p.momentId) {
        this.building.updateFloorMoment(p.fromFloor, p.momentId, {
          note: w.label,
          reachedFloor: Math.max(this.floor, 1),
        });
      }
    }

    this.emitEvent({
      kind: 'interact',
      tone: w.kind,
      sfx: w.sfx,
      actorSlot: actor.slot,
      targetSlot: target.slot,
      awkwardDelta: w.awkward,
      tipBonus: w.tipBonus || 0,
      text: w.label,
    });
    this.broadcast();
  }

  startDrop(reason, culpritChar) {
    if (this.phase === 'dropping' || this.phase === 'ended') return;
    this.phase = 'dropping';
    this.phaseTime = 0;
    this.doorPos = 0;
    this.dropFloorVis = Math.max(1, this.floor);
    this.dropInfo = {
      fromFloor: Math.max(1, this.floor),
      reason: reason || 'cable snapped under pressure',
      culpritChar: culpritChar || this.passengers[0]?.char || 'goat',
    };

    const riderNames = this.riders.map((r) => r.name);
    this.building.maybeUpdateRecord(this.floor, riderNames, this.dropInfo.reason, this.dropInfo.culpritChar);

    // Update replay moments for passengers aboard
    for (const p of this.passengers) {
      if (p.momentId) {
        this.building.updateFloorMoment(p.fromFloor, p.momentId, {
          outcome: 'dropped',
          reachedFloor: Math.max(1, this.floor),
          note: `Dropped screaming from F${this.floor}: ${this.dropInfo.reason}`,
        });
      }
    }

    this.emitEvent({ kind: 'drop', reason: this.dropInfo.reason, fromFloor: this.floor });
    this.broadcast();
  }

  finishDrop() {
    const fromFloor = this.dropInfo?.fromFloor || this.floor;
    const reason = this.dropInfo?.reason || 'dropped back to the lobby';
    const culpritChar = this.dropInfo?.culpritChar || 'goat';
    const departing = [...this.riders];
    this.riders = [];
    this.phase = 'ended';

    for (const r of departing) {
      this.building.clientRide.delete(r.client);
      const p = this.building.ensurePlayer(r.key, r.name);
      const wasFirstRide = p.rides === 0 && !p.floorNum;
      p.bestFloor = Math.max(p.bestFloor, fromFloor);
      p.rides++;
      this.building.onchange();
      r.client.send({
        t: 'ride_end',
        outcome: 'dropped',
        floor: fromFloor,
        lostTips: r.rideTips,
        totalTips: p.tips,
        reason,
        culpritChar,
        unlockedFloor: wasFirstRide,
        canBuild: true,
      });
      r.client.send(this.building.lobbySnapshot(r.client));
    }
    this.building.broadcastLobby();
  }

  tick(dt) {
    if (this.phase === 'ended') return;
    this.phaseTime += dt;
    this.syncAccum += dt;

    if (this.phase === 'dropping') {
      const progress = clamp(this.phaseTime / DROP_SEC, 0, 1);
      this.dropFloorVis = Math.max(0, Math.round((this.dropInfo.fromFloor) * (1 - progress * progress)));
      if (this.phaseTime >= DROP_SEC) {
        this.finishDrop();
        return;
      }
      if (this.syncAccum >= 0.2) { this.syncAccum = 0; this.broadcast(); }
      return;
    }

    // Active ride strain & interactions
    this.syncWarnings(dt);

    // Passive strain: cramped elevator or crying passengers
    if (this.passengers.length >= 5) this.awkward = clamp(this.awkward + 0.75 * dt, 0, MAX_AWKWARD);
    const cryingCount = this.passengers.filter((p) => p.mood === 'crying').length;
    if (cryingCount > 0) this.awkward = clamp(this.awkward + 1.1 * cryingCount * dt, 0, MAX_AWKWARD);

    if (this.weight > MAX_WEIGHT) {
      this.overweightTimer += dt;
      if (this.overweightTimer >= 1.25) {
        this.startDrop(this.lastIncident || `overweight cable snap (${this.weight} kg)`, this.lastIncidentChar || 'walrus');
        return;
      }
    } else {
      this.overweightTimer = 0;
    }

    if (this.awkward >= MAX_AWKWARD) {
      this.startDrop(this.lastIncident || 'peak awkwardness', this.lastIncidentChar || 'mime');
      return;
    }

    if (this.phase === 'ascending') {
      if (this.phaseTime >= ASCENT_SEC) {
        this.arriveAtFloor(this.targetFloor);
        return;
      }
    } else if (this.phase === 'doors_open') {
      this.doorElapsed += dt;
      const openers = this.riders.filter((r) => r.doorCmd === 'open').length;
      const closers = this.riders.filter((r) => r.doorCmd === 'close').length;
      const net = openers - closers;

      // Animate doors
      if (this.doorElapsed < 0.45 && closers === 0) {
        this.doorPos = clamp(this.doorElapsed / 0.45, 0, 1);
      } else if (net < 0) {
        this.doorPos = clamp(this.doorPos - 0.55 * dt * Math.abs(net), 0.14, 1);
      } else {
        this.doorPos = clamp(this.doorPos + 1.6 * dt, 0, 1);
      }

      // Countdown speed based on tug-of-war
      const rate = net > 0 ? 0.35 : net < 0 ? 1 + 1.45 * Math.abs(net) : 1.0;
      this.doorTimer = Math.max(0, this.doorTimer - rate * dt);
      if (this.doorElapsed >= DOOR_MAX_SEC) this.doorTimer = 0;

      // Waiting passenger boarding progress
      const hasRoom = this.passengers.length < MAX_SLOTS;
      if (!this.boardedHere && this.waiting && hasRoom && this.doorPos > 0.55) {
        const stepRate = net > 0 ? 0.72 : net < 0 ? -0.45 : 0.34;
        this.boardProgress = clamp(this.boardProgress + stepRate * dt, 0, 1);
        if (this.boardProgress >= 1) this.boardWaitingPassenger();
      }

      if (this.doorTimer <= 0) {
        this.closeDoorsAndAscend();
        return;
      }
    }

    if (this.syncAccum >= 0.2) {
      this.syncAccum = 0;
      this.broadcast();
    }
  }

  snapshot(forRider) {
    return {
      t: 'ride',
      rideId: this.id,
      phase: this.phase,
      floor: this.phase === 'dropping' ? this.dropFloorVis : this.floor,
      targetFloor: this.targetFloor,
      phaseTime: Number(this.phaseTime.toFixed(2)),
      ascentSec: ASCENT_SEC,
      doorTimer: Number(this.doorTimer.toFixed(2)),
      doorPos: Number(this.doorPos.toFixed(2)),
      boardProgress: Number(this.boardProgress.toFixed(2)),
      boardedHere: this.boardedHere,
      weight: this.weight,
      maxWeight: MAX_WEIGHT,
      awkward: Math.round(this.awkward),
      maxAwkward: MAX_AWKWARD,
      myTips: forRider.rideTips,
      myDoorCmd: forRider.doorCmd,
      myWantExit: forRider.wantExit,
      riders: this.riders.map((r) => ({
        name: r.name,
        doorCmd: r.doorCmd,
        wantExit: r.wantExit,
        tips: r.rideTips,
        isMe: r === forRider,
      })),
      floorData: this.currentFloorData ? this.building.publicFloor(this.currentFloorData) : null,
      waiting: this.boardedHere ? null : this.waiting,
      passengers: this.passengers.map((p) => ({
        uid: p.uid,
        slot: p.slot,
        char: p.char,
        item: p.item,
        weight: p.weight,
        dest: p.dest,
        tip: p.tip,
        ownerName: p.ownerName,
        mood: p.mood,
        itemRuined: p.itemRuined,
        melted: p.melted,
      })),
      warnings: [...this.warnings.values()].map((w) => {
        const a = this.passengers.find((p) => p.uid === w.actor);
        const b = this.passengers.find((p) => p.uid === w.target);
        return {
          kind: w.kind,
          actorSlot: a?.slot ?? -1,
          targetSlot: b?.slot ?? -1,
          progress: Number(clamp(w.elapsed / (w.kind === 'bad' ? WARN_BAD_SEC : WARN_GOOD_SEC), 0, 1).toFixed(2)),
          label: w.label,
        };
      }),
      dropInfo: this.dropInfo,
      events: this.events.slice(-6),
    };
  }

  broadcast() {
    for (const r of this.riders) r.client.send(this.snapshot(r));
  }
}
