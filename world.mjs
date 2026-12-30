// Multi-tower skyline manager: handles up to 6 humans per crane, spawns neighboring towers
// when crowded, broadcasts the crooked skyline, tracks returning players, and routes rewards.

import { DEFAULT_RECORD, MAX_HUMANS, TowerRoom } from './public/tower.mjs';
import { WorldStore } from './storage.mjs';

const MAX_TOWERS = 12;

export function plainName(raw) {
  const clean = String(raw || '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .slice(0, 14)
    .toUpperCase();
  return clean || 'GUEST';
}

export class WorldHall {
  constructor({ store = new WorldStore(), report = () => {}, random = Math.random } = {}) {
    this.store = store;
    this.report = report;
    this.random = random;
    this.towers = new Map(); // id -> TowerRoom
    this.nextTowerNum = 1;
    this.lastSkylineBroadcast = 0;

    this.restoreFromStore();
  }

  restoreFromStore() {
    if (this.store.towers.length > 0) {
      for (const saved of this.store.towers) {
        const numMatch = /(\d+)$/.exec(saved.id || '');
        if (numMatch) this.nextTowerNum = Math.max(this.nextTowerNum, Number(numMatch[1]) + 1);
        this.createTower({
          id: saved.id,
          name: saved.name || 'Tower #' + this.nextTowerNum,
          recordHeight: saved.recordHeight || DEFAULT_RECORD,
          starterBodies: saved.bodies || [],
        });
      }
    }
    if (this.towers.size === 0) {
      this.createTower({
        id: 'tower-1',
        name: 'Tower #1',
        recordHeight: DEFAULT_RECORD,
        starterBodies: null, // seeds charming 4-item leaning starter tower!
      });
      this.nextTowerNum = 2;
    }
  }

  createTower({ id, name, recordHeight = DEFAULT_RECORD, starterBodies = [] }) {
    const room = new TowerRoom({
      id,
      name,
      recordHeight,
      starterBodies,
      random: this.random,
      onPlaced: (info) => this.handlePlaced(info),
      onCollapse: (info) => this.handleCollapse(info),
      onChange: () => this.persistTowers(),
    });
    this.towers.set(id, room);
    this.persistTowers();
    return room;
  }

  get onlinePlayers() {
    let total = 0;
    for (const room of this.towers.values()) total += room.humanCount;
    return total;
  }

  persistTowers() {
    const snap = [];
    for (const room of this.towers.values()) {
      snap.push({
        id: room.id,
        name: room.name,
        recordHeight: room.recordHeight,
        bodies: room.exportBodies(),
      });
    }
    this.store.setTowersSnapshot(snap);
  }

  handlePlaced(info) {
    const { builder, height, isRecord, recordHeight } = info;
    if (!builder.isBot && builder.socket) {
      this.report(builder.socket, 'placed', { height, isRecord, recordHeight });
    }
    this.broadcastSkyline();
  }

  handleCollapse({ plaque }) {
    this.store.addPlaque(plaque);
    // Notify every connected player across all towers about the fresh plaque!
    for (const room of this.towers.values()) {
      room.broadcast({ t: 'new_plaque', plaque: this.packPlaquePublic(plaque) });
    }
    this.broadcastSkyline();
  }

  packPlaquePublic(p) {
    return {
      id: p.id,
      towerId: p.towerId,
      towerName: p.towerName,
      count: p.count,
      height: p.height,
      breakerName: p.breakerName,
      breakerIsBot: Boolean(p.breakerIsBot),
      breakerItem: p.breakerItem,
      fallenAt: p.fallenAt,
    };
  }

  pickTowerFor(preferredId = null) {
    if (preferredId && this.towers.has(preferredId)) {
      const target = this.towers.get(preferredId);
      if (!target.full) return target;
    }
    // Prefer the fullest non-full tower so players build together!
    let best = null;
    for (const room of this.towers.values()) {
      if (room.full) continue;
      if (!best || room.humanCount > best.humanCount || (room.humanCount === best.humanCount && room.heightMetres > best.heightMetres)) {
        best = room;
      }
    }
    if (best) return best;
    if (this.towers.size < MAX_TOWERS) {
      const num = this.nextTowerNum++;
      return this.createTower({
        id: 'tower-' + num,
        name: 'Tower #' + num,
        recordHeight: DEFAULT_RECORD,
        starterBodies: null,
      });
    }
    return null;
  }

  join(socket, preferredTowerId = null) {
    if (socket.room) {
      if (!preferredTowerId || socket.room.id === preferredTowerId) return true;
      this.leave(socket);
    }
    const room = this.pickTowerFor(preferredTowerId);
    if (!room) {
      socket.send({ t: 'full' });
      return false;
    }
    if (!room.join(socket)) {
      socket.send({ t: 'full' });
      return false;
    }
    socket.room = room;
    socket.send({
      t: 'plaques',
      plaques: this.store.plaques.slice(0, 60).map((p) => this.packPlaquePublic(p)),
    });
    socket.send(this.packSkyline());
    this.broadcastSkyline();
    return true;
  }

  leave(socket) {
    if (!socket.room) return;
    const room = socket.room;
    socket.room = null;
    room.leave(socket);
    this.pruneEmptyExtraTowers();
    this.broadcastSkyline();
  }

  pruneEmptyExtraTowers() {
    if (this.towers.size <= 1) return;
    for (const [id, room] of this.towers) {
      if (id === 'tower-1') continue;
      if (room.humanCount === 0 && room.bodies.length === 0) {
        this.towers.delete(id);
      }
    }
  }

  // When a player authenticates, update their identity and check if they have a standing item
  // or a brass plaque from an earlier visit!
  identify(socket, playerId, name) {
    if (socket.room) {
      socket.room.updateIdentity(socket, playerId, name);
    }
    const welcome = this.buildWelcomeBack(playerId);
    if (welcome) {
      socket.send({ t: 'welcome_back', ...welcome });
    }
  }

  buildWelcomeBack(playerId) {
    if (!playerId) return null;

    // 1. Check if they have an item STILL STANDING in any tower!
    let bestStanding = null;
    for (const room of this.towers.values()) {
      const sorted = [...room.bodies].sort((a, b) => a.y - b.y);
      for (let i = sorted.length - 1; i >= 0; i--) {
        const b = sorted[i];
        if (b.ownerId === playerId) {
          const thingsAbove = sorted.length - 1 - i;
          if (!bestStanding || b.placedAt > bestStanding.placedAt) {
            bestStanding = {
              status: 'standing',
              towerId: room.id,
              towerName: room.name,
              bodyId: b.id,
              itemType: b.type,
              thingsAbove,
              itemY: +b.y.toFixed(2),
              towerHeight: room.heightMetres,
              placedAt: b.placedAt,
            };
          }
          break;
        }
      }
    }
    if (bestStanding) return bestStanding;

    // 2. Otherwise check the most recent brass plaque where they had a standing piece!
    for (const p of this.store.plaques) {
      const contrib = Array.isArray(p.contributors)
        ? p.contributors.find((c) => c.ownerId === playerId)
        : null;
      if (contrib || p.breakerId === playerId) {
        return {
          status: 'fallen',
          itemType: contrib ? contrib.itemType : p.breakerItem,
          wasBreaker: p.breakerId === playerId,
          plaque: this.packPlaquePublic(p),
        };
      }
    }

    return null;
  }

  rename(playerId, newName) {
    for (const room of this.towers.values()) {
      room.rename(playerId, newName);
    }
    this.store.rename(playerId, newName);
  }

  packSkyline() {
    const towers = [];
    let bestRecord = DEFAULT_RECORD;
    for (const room of this.towers.values()) {
      if (room.recordHeight > bestRecord) bestRecord = room.recordHeight;
      towers.push({
        id: room.id,
        name: room.name,
        height: room.heightMetres,
        count: room.bodies.length,
        recordHeight: room.recordHeight,
        leanDir: room.leanDir,
        stress: room.stress,
        humans: room.humanCount,
        maxHumans: MAX_HUMANS,
        phase: room.phase,
        topTypes: room.bodies.slice(-12).map((b) => b.type),
      });
    }
    return {
      t: 'skyline',
      towers,
      bestRecord,
      plaquesCount: this.store.plaques.length,
    };
  }

  broadcastSkyline() {
    const msg = this.packSkyline();
    for (const room of this.towers.values()) {
      room.broadcast(msg);
    }
  }

  tick(nowMs) {
    for (const room of this.towers.values()) {
      try {
        room.tick(nowMs);
      } catch (err) {
        console.error('Tower tick failed (' + room.id + '):', err);
      }
    }
    if (nowMs - this.lastSkylineBroadcast > 2500) {
      this.lastSkylineBroadcast = nowMs;
      this.broadcastSkyline();
    }
  }
}
