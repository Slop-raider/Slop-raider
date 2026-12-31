// Museum world simulation & renderer: 4 interconnected rooms, Wing clustering with
// sliding cases, runaway AI that freezes in torchlight, sound ripples, and warm torchlight.
import { KIND_BY_ID, ROOM_BY_ID, ROOMS, WING_THRESHOLD } from './catalog.mjs';
import {
  drawExhibitStrokes,
  drawFurniture,
  drawGlassCase,
  drawGuard,
  roundRectPath,
} from './art.mjs';

export const WORLD_W = 960;
export const WORLD_H = 600;

const FLOOR_BOUNDS = { x1: 68, y1: 132, x2: 892, y2: 528 };

const CASE_SLOTS = [
  { x: 185, y: 184 }, { x: 382, y: 184 }, { x: 578, y: 184 }, { x: 775, y: 184 },
  { x: 185, y: 422 }, { x: 382, y: 422 }, { x: 578, y: 422 }, { x: 775, y: 422 },
];

const ROOM_FURNITURE = {
  small: [
    { kind: 'umbrella_stand', x: 108, y: 302, label: 'umbrella stand' },
    { kind: 'bench', x: 480, y: 304, label: 'velvet bench' },
    { kind: 'desk', x: 846, y: 302, label: 'curator’s desk' },
  ],
  flew: [
    { kind: 'clock', x: 108, y: 298, label: 'grandfather clock' },
    { kind: 'bench', x: 480, y: 304, label: 'velvet bench' },
    { kind: 'coat_rack', x: 848, y: 302, label: 'coat rack' },
  ],
  brother: [
    { kind: 'curtain', x: 108, y: 302, label: 'velvet curtain' },
    { kind: 'fern', x: 480, y: 304, label: 'potted fern' },
    { kind: 'crates', x: 848, y: 302, label: 'shipping crates' },
  ],
  unmissed: [
    { kind: 'fern', x: 108, y: 302, label: 'potted fern' },
    { kind: 'bench', x: 480, y: 304, label: 'velvet bench' },
    { kind: 'clock', x: 848, y: 298, label: 'grandfather clock' },
  ],
};

// Floorboards that squeak especially loudly when stepped on.
const SQUEAKY_BOARDS = [
  { x: 280, y: 280 }, { x: 640, y: 292 }, { x: 360, y: 332 }, { x: 710, y: 480 },
];

const NOISE_WORDS = {
  clink: ['clink!', 'tink-clink!', 'clink...'],
  flutter: ['fwoosh!', 'tap-tap!', 'flutter...'],
  squeak: ['squeak!', 'eeep!', 'boing!'],
  thump: ['thump!', 'pat-pat!', 'shhhk...'],
  rattle: ['rattle!', 'clatter!', 'scritch!'],
};

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class MuseumWorld {
  constructor({ sound, onInteractCase, onCatchRunaway, onRoomChange }) {
    this.sound = sound;
    this.onInteractCase = onInteractCase;
    this.onCatchRunaway = onCatchRunaway;
    this.onRoomChange = onRoomChange;

    this.rooms = { small: [], flew: [], brother: [], unmissed: [] };
    this.wings = {};
    this.currentRoom = 'small';

    // Guard state
    this.guard = {
      x: 480,
      y: 345,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      targetAngle: -Math.PI / 2,
      walkTarget: null,
      walkPhase: 0,
      stepDist: 0,
    };

    // Visual case positions (id -> { x, y, tx, ty }) for smooth Wing sliding!
    this.casePos = new Map();

    // Round state
    this.mode = 'lobby'; // lobby | patrol | dawn | browse
    this.dawnProgress = 0; // 0 = midnight, 1 = golden dawn
    this.roundTime = 0;
    this.clockTickTimer = 0;
    this.runaways = []; // { exhibit, homeRoom, room, x, y, tx, ty, state, frozen, noiseTimer, hideIdx }
    this.carrying = null; // exhibit currently held by guard
    this.sulking = new Map(); // caseId -> wrongExhibit
    this.sulkTimer = 0;
    this.returnedIds = new Set();

    // Floating visual effects
    this.ripples = []; // { room, x, y, r, maxR, alpha, text, color }
    this.sparkles = []; // { room, x, y, vx, vy, life, color }
    this.bellPulse = 0;
    this.restlessMap = new Map(); // exhibitId -> timer

    // Input state
    this.keys = new Set();
    this.pointer = { x: 480, y: 240, down: false, dragWalk: false };
    this.hoveredCaseId = null;
    this.view = { scale: 1, ox: 0, oy: 0, w: WORLD_W, h: WORLD_H };
    this.time = 0;
  }

  setMuseumData(rooms, wings = {}) {
    this.rooms = rooms || this.rooms;
    this.wings = wings || {};
    this.layoutCases(false);
  }

  allExhibits() {
    return ROOMS.flatMap((r) => this.rooms[r.id] || []);
  }

  findExhibit(id) {
    for (const r of ROOMS) {
      const hit = (this.rooms[r.id] || []).find((e) => e.id === id);
      if (hit) return hit;
    }
    return null;
  }

  layoutCases(animate = true) {
    for (const r of ROOMS) {
      const list = this.rooms[r.id] || [];
      // Balance cases nicely across top & bottom gallery rows while keeping Wings contiguous!
      let slots;
      if (list.length <= 4) {
        slots = [
          { x: 265, y: 184 }, { x: 695, y: 184 },
          { x: 265, y: 432 }, { x: 695, y: 432 },
        ];
      } else if (list.length === 5) {
        slots = [
          { x: 220, y: 184 }, { x: 480, y: 184 }, { x: 740, y: 184 },
          { x: 310, y: 432 }, { x: 650, y: 432 },
        ];
      } else if (list.length === 6) {
        slots = [
          { x: 220, y: 184 }, { x: 480, y: 184 }, { x: 740, y: 184 },
          { x: 220, y: 432 }, { x: 480, y: 432 }, { x: 740, y: 432 },
        ];
      } else {
        slots = CASE_SLOTS;
      }
      list.forEach((ex, i) => {
        const slot = slots[i % slots.length];
        const prev = this.casePos.get(ex.id);
        if (prev && animate) {
          prev.tx = slot.x;
          prev.ty = slot.y;
          prev.room = r.id;
        } else {
          this.casePos.set(ex.id, { x: slot.x, y: slot.y, tx: slot.x, ty: slot.y, room: r.id });
        }
      });
    }
  }

  // Called when "Me too" regroups cases in the current room so players watch them slide together!
  regroupRoom(roomId) {
    const list = this.rooms[roomId];
    if (!list) return;
    const before = list.map((e) => e.id).join(',');
    const kindOrder = new Map();
    for (const ex of list) if (!kindOrder.has(ex.kind)) kindOrder.set(ex.kind, kindOrder.size);
    list.sort((a, b) => {
      const aWing = (this.wings[a.kind] || 0) >= WING_THRESHOLD ? 1 : 0;
      const bWing = (this.wings[b.kind] || 0) >= WING_THRESHOLD ? 1 : 0;
      if (aWing !== bWing) return bWing - aWing;
      if (a.kind !== b.kind) return (kindOrder.get(a.kind) ?? 0) - (kindOrder.get(b.kind) ?? 0);
      return a.caseNum - b.caseNum;
    });
    const after = list.map((e) => e.id).join(',');
    this.layoutCases(true);
    if (before !== after) this.sound.slide();
  }

  startRound(runawayIds) {
    this.mode = 'patrol';
    this.dawnProgress = 0;
    this.roundTime = 0;
    this.carrying = null;
    this.sulking.clear();
    this.returnedIds.clear();
    this.runaways = [];
    this.ripples = [];
    this.currentRoom = 'small';
    this.guard.x = 480;
    this.guard.y = 350;
    this.guard.walkTarget = null;
    this.guard.angle = -Math.PI * 0.72;
    this.guard.targetAngle = -Math.PI * 0.72;

    const picked = runawayIds.map((id) => this.findExhibit(id)).filter(Boolean);
    const roomIds = ROOMS.map((r) => r.id);

    picked.forEach((ex, idx) => {
      // First runaway often hides right in Room I (e.g. behind the umbrella stand!) so
      // the first 10 seconds immediately sparkle with discovery; others hide across the museum.
      const hideRoom = idx === 0 ? 'small' : roomIds[(roomIds.indexOf(ex.room) + 1 + idx) % roomIds.length];
      const spots = this.hidingSpots(hideRoom);
      const spot = spots[idx % spots.length];
      this.runaways.push({
        exhibit: ex,
        homeRoom: ex.room,
        room: hideRoom,
        x: spot.x,
        y: spot.y,
        tx: spot.x,
        ty: spot.y,
        hideIdx: idx % spots.length,
        state: 'loose', // loose | carried | sulking | home
        frozen: false,
        wasFrozen: false,
        noiseTimer: 0.9 + idx * 1.1,
        dartTimer: 3.8 + idx * 1.4,
      });
    });
    this.onRoomChange?.(this.currentRoom);
  }

  hidingSpots(roomId) {
    const furn = ROOM_FURNITURE[roomId] || [];
    const pts = furn.map((f) => {
      if (Math.abs(f.x - 480) < 40) return { x: f.x + 76, y: f.y - 14, label: f.label };
      return { x: f.x + (f.x < 480 ? 34 : -34), y: f.y + 16, label: f.label };
    });
    pts.push({ x: 265, y: 295, label: 'the floorboards' });
    pts.push({ x: 695, y: 295, label: 'the shadows' });
    return pts;
  }

  enterRoom(nextRoom, fromDir = null) {
    if (!ROOM_BY_ID[nextRoom] || nextRoom === this.currentRoom) return;
    this.currentRoom = nextRoom;
    this.guard.walkTarget = null;
    if (fromDir === 'east') { this.guard.x = 122; this.guard.y = 304; }
    else if (fromDir === 'west') { this.guard.x = 838; this.guard.y = 304; }
    else if (fromDir === 'south') { this.guard.x = 480; this.guard.y = 148; }
    else if (fromDir === 'north') { this.guard.x = 480; this.guard.y = 502; }
    else { this.guard.x = 480; this.guard.y = 368; }
    this.sound.creak(0.8);
    this.onRoomChange?.(nextRoom);
  }

  doorRects(roomId) {
    const r = ROOM_BY_ID[roomId];
    if (!r) return [];
    const out = [];
    if (r.doors.north) out.push({ dir: 'north', to: r.doors.north, x: 480, y: 74, w: 176, h: 42 });
    if (r.doors.south) out.push({ dir: 'south', to: r.doors.south, x: 480, y: 572, w: 176, h: 42 });
    if (r.doors.west) out.push({ dir: 'west', to: r.doors.west, x: 26, y: 304, w: 46, h: 124 });
    if (r.doors.east) out.push({ dir: 'east', to: r.doors.east, x: 934, y: 304, w: 46, h: 124 });
    return out;
  }

  isInTorch(px, py) {
    if (this.dawnProgress > 0.65) return true;
    const dx = px - this.guard.x;
    const dy = py - this.guard.y;
    const d = Math.hypot(dx, dy);
    if (d < 84) return true; // warm glow right around the guard
    if (d > 385) return false;
    const diff = Math.abs(normAngle(Math.atan2(dy, dx) - this.guard.angle));
    return diff < 0.56;
  }

  isCaseEmpty(ex) {
    if (ex.found) return true;
    const r = this.runaways.find((x) => x.exhibit.id === ex.id);
    if (!r) return false;
    return r.state !== 'home';
  }

  placeCarriedInCase(caseExhibit) {
    if (!this.carrying) return { ok: false };
    if (this.sulking.has(caseExhibit.id)) return { ok: false, reason: 'occupied' };
    if (!this.isCaseEmpty(caseExhibit) || caseExhibit.found) return { ok: false, reason: 'occupied' };

    const item = this.carrying;
    const run = this.runaways.find((r) => r.exhibit.id === item.id);
    this.carrying = null;

    if (item.id === caseExhibit.id) {
      // Rightful home!
      if (run) run.state = 'home';
      this.returnedIds.add(item.id);
      this.sound.settle();
      const pos = this.casePos.get(caseExhibit.id) || { x: 480, y: 240 };
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = 28 + Math.random() * 44;
        this.sparkles.push({
          room: caseExhibit.room,
          x: pos.x,
          y: pos.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          color: '#f7d682',
        });
      }
      return { ok: true, match: true, exhibit: item, allDone: this.returnedIds.size >= this.runaways.length };
    } else {
      // Wrong case — it sulks loudly!
      if (run) run.state = 'sulking';
      this.sulking.set(caseExhibit.id, item);
      this.sound.sulk();
      const pos = this.casePos.get(caseExhibit.id) || { x: 480, y: 240 };
      this.ripples.push({
        room: caseExhibit.room,
        x: pos.x,
        y: pos.y - 26,
        r: 14,
        maxR: 115,
        alpha: 1,
        text: 'HRMPH!',
        color: '#e67267',
      });
      return { ok: true, match: false, exhibit: item, caseExhibit };
    }
  }

  pickUpSulking(caseExhibit) {
    if (this.carrying) return null;
    const item = this.sulking.get(caseExhibit.id);
    if (!item) return null;
    this.sulking.delete(caseExhibit.id);
    this.carrying = item;
    const run = this.runaways.find((r) => r.exhibit.id === item.id);
    if (run) run.state = 'carried';
    this.sound.pickup();
    return item;
  }

  triggerBell() {
    this.bellPulse = 1;
    this.sound.bell();
  }

  screenToWorld(clientX, clientY, rect) {
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.view.ox) / this.view.scale,
      y: (sy - this.view.oy) / this.view.scale,
    };
  }

  hitTest(wx, wy) {
    // 1. Loose runaway in current room (generous tap radius!)
    for (const r of this.runaways) {
      if (r.state === 'loose' && r.room === this.currentRoom) {
        if (dist(wx, wy, r.x, r.y) < 42) return { type: 'runaway', runaway: r };
      }
    }
    // 2. Display cases in current room
    const list = this.rooms[this.currentRoom] || [];
    for (const ex of list) {
      const p = this.casePos.get(ex.id);
      if (!p) continue;
      if (Math.abs(wx - p.x) < 62 && Math.abs(wy - p.y) < 54) return { type: 'case', exhibit: ex, pos: p };
    }
    // 3. Doorways
    for (const d of this.doorRects(this.currentRoom)) {
      if (Math.abs(wx - d.x) < d.w / 2 + 12 && Math.abs(wy - d.y) < d.h / 2 + 12) {
        return { type: 'door', door: d };
      }
    }
    return null;
  }

  handleTap(wx, wy) {
    this.aimTorch(wx, wy);
    const hit = this.hitTest(wx, wy);
    if (!hit) {
      this.guard.walkTarget = {
        x: Math.max(FLOOR_BOUNDS.x1, Math.min(FLOOR_BOUNDS.x2, wx)),
        y: Math.max(FLOOR_BOUNDS.y1, Math.min(FLOOR_BOUNDS.y2, wy)),
      };
      return;
    }
    if (hit.type === 'door') {
      this.enterRoom(hit.door.to, hit.door.dir);
      return;
    }
    if (hit.type === 'runaway') {
      this.tryCatchRunaway(hit.runaway);
      return;
    }
    if (hit.type === 'case') {
      // Walk gently closer if far, and open the label plaque immediately!
      if (dist(this.guard.x, this.guard.y, hit.pos.x, hit.pos.y) > 130) {
        this.guard.walkTarget = {
          x: Math.max(FLOOR_BOUNDS.x1, Math.min(FLOOR_BOUNDS.x2, hit.pos.x)),
          y: hit.pos.y < 300 ? hit.pos.y + 74 : hit.pos.y - 74,
        };
      }
      this.onInteractCase?.(hit.exhibit);
    }
  }

  aimTorch(wx, wy) {
    const dx = wx - this.guard.x;
    const dy = wy - this.guard.y;
    if (dx * dx + dy * dy > 16) this.guard.targetAngle = Math.atan2(dy, dx);
  }

  tryCatchRunaway(r) {
    if (r.state !== 'loose' || r.room !== this.currentRoom) return false;
    if (this.carrying) {
      this.ripples.push({
        room: this.currentRoom,
        x: r.x,
        y: r.y - 24,
        r: 10,
        maxR: 64,
        alpha: 1,
        text: 'Hands full!',
        color: '#f2cb79',
      });
      return false;
    }
    // Aim torch right at it so tapping freezes & catches smoothly
    this.aimTorch(r.x, r.y);
    const d = dist(this.guard.x, this.guard.y, r.x, r.y);
    if (d <= 210 || this.isInTorch(r.x, r.y)) {
      r.state = 'carried';
      this.carrying = r.exhibit;
      this.sound.pickup();
      this.onCatchRunaway?.(r.exhibit);
      return true;
    }
    this.guard.walkTarget = { x: r.x, y: r.y };
    return false;
  }

  update(dt) {
    const clamped = Math.min(0.05, Math.max(0.001, dt));
    this.time += clamped;
    if (this.mode === 'patrol') this.roundTime += clamped;
    if (this.mode === 'dawn' || this.mode === 'browse') {
      this.dawnProgress = Math.min(1, this.dawnProgress + clamped * 0.55);
    } else if (this.mode === 'patrol') {
      this.dawnProgress = Math.max(0, this.dawnProgress - clamped * 0.8);
    }
    if (this.bellPulse > 0) this.bellPulse = Math.max(0, this.bellPulse - clamped * 0.42);

    // Slow grandfather clock tick every ~1.25s while patrolling
    this.clockTickTimer += clamped;
    if (this.clockTickTimer >= 1.25) {
      this.clockTickTimer -= 1.25;
      if (this.mode === 'patrol' || this.mode === 'browse') this.sound.clockTick();
    }

    // Smoothly slide cases into Wing formations
    for (const p of this.casePos.values()) {
      p.x += (p.tx - p.x) * Math.min(1, clamped * 6.5);
      p.y += (p.ty - p.y) * Math.min(1, clamped * 6.5);
    }

    // Smooth torch swing
    const angleDiff = normAngle(this.guard.targetAngle - this.guard.angle);
    this.guard.angle = normAngle(this.guard.angle + angleDiff * Math.min(1, clamped * 14));

    // Guard movement (keyboard OR pointer drag / tap walkTarget)
    let mx = 0, my = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) mx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) mx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) my -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) my += 1;

    const speed = 205;
    if (mx || my) {
      const len = Math.hypot(mx, my);
      this.guard.vx = (mx / len) * speed;
      this.guard.vy = (my / len) * speed;
      this.guard.walkTarget = null;
      if (!this.pointer.down) this.guard.targetAngle = Math.atan2(my, mx);
    } else if (this.pointer.down && this.pointer.dragWalk) {
      const dx = this.pointer.x - this.guard.x;
      const dy = this.pointer.y - this.guard.y;
      const d = Math.hypot(dx, dy);
      if (d > 48) {
        const s = Math.min(speed, (d - 32) * 2.1);
        this.guard.vx = (dx / d) * s;
        this.guard.vy = (dy / d) * s;
      } else {
        this.guard.vx *= 0.7;
        this.guard.vy *= 0.7;
      }
    } else if (this.guard.walkTarget) {
      const dx = this.guard.walkTarget.x - this.guard.x;
      const dy = this.guard.walkTarget.y - this.guard.y;
      const d = Math.hypot(dx, dy);
      if (d < 10) {
        this.guard.walkTarget = null;
        this.guard.vx = 0;
        this.guard.vy = 0;
      } else {
        this.guard.vx = (dx / d) * speed;
        this.guard.vy = (dy / d) * speed;
      }
    } else {
      this.guard.vx *= 0.75;
      this.guard.vy *= 0.75;
    }

    const oldX = this.guard.x, oldY = this.guard.y;
    this.guard.x = Math.max(FLOOR_BOUNDS.x1, Math.min(FLOOR_BOUNDS.x2, this.guard.x + this.guard.vx * clamped));
    this.guard.y = Math.max(FLOOR_BOUNDS.y1, Math.min(FLOOR_BOUNDS.y2, this.guard.y + this.guard.vy * clamped));
    const moved = dist(oldX, oldY, this.guard.x, this.guard.y);
    if (moved > 0.4) {
      this.guard.walkPhase += moved * 0.14;
      this.guard.stepDist += moved;
      if (this.guard.stepDist > 42) {
        this.guard.stepDist = 0;
        const onSqueak = SQUEAKY_BOARDS.some((b) => dist(this.guard.x, this.guard.y, b.x, b.y) < 52);
        if (onSqueak || Math.random() < 0.24) this.sound.creak(onSqueak ? 1.2 : 0.65);
        else this.sound.step();
      }
    }

    // Walk into doorways automatically when moving toward edges
    if (this.mode === 'patrol' || this.mode === 'browse') {
      for (const d of this.doorRects(this.currentRoom)) {
        if (dist(this.guard.x, this.guard.y, d.x, d.y) < 62) {
          this.enterRoom(d.to, d.dir);
          break;
        }
      }
    }

    // Update runaways (restless in the dark, FROZEN the instant torchlight touches them!)
    for (const r of this.runaways) {
      if (r.state !== 'loose') continue;
      const inSameRoom = r.room === this.currentRoom;
      const lit = inSameRoom && this.isInTorch(r.x, r.y);
      r.frozen = lit;

      if (lit && !r.wasFrozen) {
        this.sound.freeze();
        this.ripples.push({
          room: r.room,
          x: r.x,
          y: r.y - 22,
          r: 8,
          maxR: 48,
          alpha: 0.9,
          text: '!',
          color: '#ffe49c',
        });
      }
      r.wasFrozen = lit;

      if (lit) {
        // Frozen stock-still in the torchlight! Walk close to scoop it up automatically.
        if (!this.carrying && dist(this.guard.x, this.guard.y, r.x, r.y) < 54) {
          r.state = 'carried';
          this.carrying = r.exhibit;
          this.sound.pickup();
          this.onCatchRunaway?.(r.exhibit);
        }
        continue;
      }

      // In the dark: dart mischievously between hiding spots & emit noises!
      r.dartTimer -= clamped;
      if (r.dartTimer <= 0) {
        const spots = this.hidingSpots(r.room);
        r.hideIdx = (r.hideIdx + 1 + Math.floor(Math.random() * (spots.length - 1))) % spots.length;
        r.tx = spots[r.hideIdx].x;
        r.ty = spots[r.hideIdx].y;
        r.dartTimer = 4.2 + Math.random() * 2.8;
      }
      const dx = r.tx - r.x;
      const dy = r.ty - r.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        const spd = 92;
        r.x += (dx / d) * Math.min(d, spd * clamped);
        r.y += (dy / d) * Math.min(d, spd * clamped);
      }

      r.noiseTimer -= clamped;
      if (r.noiseTimer <= 0) {
        r.noiseTimer = 2.6 + Math.random() * 2.0;
        const kindMeta = KIND_BY_ID[r.exhibit.kind] || KIND_BY_ID.thing;
        const words = NOISE_WORDS[kindMeta.noise] || NOISE_WORDS.clink;
        const text = words[Math.floor(Math.random() * words.length)];
        this.ripples.push({
          room: r.room,
          x: r.x,
          y: r.y,
          r: 10,
          maxR: 118,
          alpha: 0.95,
          text,
          color: '#f5cc78',
        });
        if (inSameRoom) this.sound.runawayNoise(kindMeta.noise);
      }
    }

    // Occasional restless tap inside glass cases outside the torchlight!
    if (this.mode === 'patrol' && Math.random() < clamped * 0.55) {
      const list = (this.rooms[this.currentRoom] || []).filter((ex) => !this.isCaseEmpty(ex) && !ex.found);
      if (list.length) {
        const ex = list[Math.floor(Math.random() * list.length)];
        const pos = this.casePos.get(ex.id);
        if (pos && !this.isInTorch(pos.x, pos.y)) {
          this.restlessMap.set(ex.id, 0.7);
          this.ripples.push({
            room: this.currentRoom,
            x: pos.x,
            y: pos.y,
            r: 12,
            maxR: 72,
            alpha: 0.72,
            text: ex.kind === 'kite' ? 'bump!' : 'tap-tap',
            color: '#d9bc89',
          });
        }
      }
    }
    for (const [id, t] of this.restlessMap) {
      if (t - clamped <= 0) this.restlessMap.delete(id);
      else this.restlessMap.set(id, t - clamped);
    }

    // Sulking wrong-case exhibits complain loudly every 3.5 seconds!
    if (this.sulking.size > 0) {
      this.sulkTimer += clamped;
      if (this.sulkTimer >= 3.4) {
        this.sulkTimer = 0;
        for (const [caseId] of this.sulking) {
          const ex = this.findExhibit(caseId);
          const pos = this.casePos.get(caseId);
          if (!ex || !pos) continue;
          this.ripples.push({
            room: ex.room,
            x: pos.x,
            y: pos.y - 24,
            r: 12,
            maxR: 112,
            alpha: 1,
            text: 'HRMPH!',
            color: '#e67267',
          });
          if (ex.room === this.currentRoom) this.sound.sulk();
        }
      }
    }

    // Update sound ripples & sparkles
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += clamped * 76;
      rp.alpha -= clamped * 0.58;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) this.ripples.splice(i, 1);
    }
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.x += sp.vx * clamped;
      sp.y += sp.vy * clamped;
      sp.life -= clamped * 1.1;
      if (sp.life <= 0) this.sparkles.splice(i, 1);
    }
  }

  // Computes contiguous Wings in the current room for brass overhead Wing Signs.
  roomWings(roomId) {
    const list = this.rooms[roomId] || [];
    const groups = [];
    for (let i = 0; i < list.length; i++) {
      const ex = list[i];
      const count = this.wings[ex.kind] || 0;
      if (count < WING_THRESHOLD) continue;
      const pos = this.casePos.get(ex.id);
      if (!pos) continue;
      const row = pos.ty < 300 ? 0 : 1;
      const last = groups[groups.length - 1];
      if (last && last.kind === ex.kind && last.row === row) {
        last.x1 = Math.min(last.x1, pos.x);
        last.x2 = Math.max(last.x2, pos.x);
        last.items++;
      } else {
        groups.push({ kind: ex.kind, row, x1: pos.x, x2: pos.x, y: pos.y, count, items: 1 });
      }
    }
    return groups;
  }

  render(ctx, canvasW, canvasH) {
    ctx.save();
    // Deep midnight museum backdrop around canvas
    ctx.fillStyle = '#0d0907';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Responsive aspect-fit transform
    const scale = Math.min(canvasW / WORLD_W, canvasH / WORLD_H);
    const ox = (canvasW - WORLD_W * scale) / 2;
    const oy = (canvasH - WORLD_H * scale) / 2;
    this.view = { scale, ox, oy, w: canvasW, h: canvasH };

    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Clip to museum room frame
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_W, WORLD_H);
    ctx.clip();

    const room = ROOM_BY_ID[this.currentRoom] || ROOM_BY_ID.small;
    this.drawRoomArchitecture(ctx, room);

    // Brass Wing Signs mounted over clustered cases
    for (const w of this.roomWings(this.currentRoom)) {
      const meta = KIND_BY_ID[w.kind];
      if (!meta) continue;
      const cx = (w.x1 + w.x2) / 2;
      const sy = w.row === 0 ? 114 : 362;
      const text = `${meta.wing.toUpperCase()} · ${w.count} LOST`;
      const bw = Math.max(170, Math.min(480, Math.max(w.x2 - w.x1 + 96, text.length * 7.2 + 28)));
      ctx.fillStyle = '#b98c3c';
      roundRectPath(ctx, cx - bw / 2, sy - 11, bw, 22, 4);
      ctx.fill();
      ctx.strokeStyle = '#5c3f14';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#241409';
      ctx.font = '700 10.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, sy);
    }

    // Furniture
    for (const prop of ROOM_FURNITURE[this.currentRoom] || []) {
      drawFurniture(ctx, prop, this.time);
    }

    // Glass Display Cases
    const list = this.rooms[this.currentRoom] || [];
    for (const ex of list) {
      const pos = this.casePos.get(ex.id);
      if (!pos) continue;
      const empty = this.isCaseEmpty(ex);
      const sulkingEx = this.sulking.get(ex.id) || null;
      const restless = this.restlessMap.has(ex.id);
      const highlighted = this.hoveredCaseId === ex.id;
      drawGlassCase(ctx, ex, pos.x, pos.y, this.time, {
        empty,
        sulkingExhibit: sulkingEx,
        highlighted,
        restless,
      });
    }

    // Loose Runaways in current room
    for (const r of this.runaways) {
      if (r.state !== 'loose' || r.room !== this.currentRoom) continue;
      const hop = r.frozen ? 0 : Math.abs(Math.sin(this.time * 8 + r.hideIdx)) * 6;
      ctx.save();
      ctx.translate(r.x, r.y - hop);
      if (r.frozen) {
        // Warm highlight halo showing it's caught in torchlight and ready to pick up!
        ctx.fillStyle = 'rgba(255, 228, 150, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 138, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Subtle floor shadow
      ctx.fillStyle = 'rgba(6, 4, 3, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 18 + hop * 0.5, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      drawExhibitStrokes(ctx, r.exhibit.strokes, -22, -22, 44, { shadow: false });
      if (r.frozen) {
        ctx.fillStyle = '#fff1c4';
        ctx.font = '700 11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('Tap to catch', 0, -28);
      }
      ctx.restore();
    }

    // Night Guard
    drawGuard(ctx, this.guard.x, this.guard.y, this.guard.angle, this.guard.walkPhase, this.carrying, this.time);

    // Warm Torchlight & Midnight Shadow Veil (smoothly lifts at Dawn!)
    this.drawLighting(ctx, list);

    // Glowing brass doorway plaques remain gently readable in the dark
    this.drawDoorways(ctx, room);

    // Sound ripples, sparkles, and doorway noise hints ABOVE the darkness so you can follow sounds in the dark!
    this.drawSoundHints(ctx, room);

    // Golden Museum Bell ripple across the hall when someone finds their exhibit!
    if (this.bellPulse > 0) {
      const r = (1 - this.bellPulse) * 560;
      ctx.strokeStyle = `rgba(255, 222, 130, ${(this.bellPulse * 0.65).toFixed(3)})`;
      ctx.lineWidth = 6 * this.bellPulse;
      ctx.beginPath();
      ctx.arc(WORLD_W / 2, WORLD_H / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle brass museum clock & ring of keys HUD on canvas top corners
    this.drawMuseumHUD(ctx, room);

    ctx.restore();
  }

  drawRoomArchitecture(ctx, room) {
    // Upper museum wall & wainscoting
    ctx.fillStyle = room.wall;
    ctx.fillRect(0, 0, WORLD_W, 108);
    ctx.fillStyle = room.wainscot;
    ctx.fillRect(0, 62, WORLD_W, 46);
    // Wainscot paneling details
    ctx.strokeStyle = 'rgba(222, 178, 92, 0.14)';
    ctx.lineWidth = 1.4;
    for (let px = 56; px < WORLD_W - 60; px += 110) {
      ctx.strokeRect(px, 70, 92, 30);
    }
    // Brass chair rail & baseboard
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 58, WORLD_W, 5);
    ctx.fillStyle = '#24150d';
    ctx.fillRect(0, 104, WORLD_W, 6);

    // Dark hardwood oak floorboards
    ctx.fillStyle = room.floor;
    ctx.fillRect(46, 108, WORLD_W - 92, 444);

    // Horizontal wood plank seams & gentle tone variations
    const plankH = 26;
    for (let row = 0; row * plankH < 444; row++) {
      const py = 108 + row * plankH;
      ctx.fillStyle = row % 2 ? 'rgba(255, 224, 180, 0.03)' : 'rgba(0, 0, 0, 0.07)';
      ctx.fillRect(46, py, WORLD_W - 92, plankH);
      ctx.strokeStyle = 'rgba(18, 10, 6, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(46, py);
      ctx.lineTo(WORLD_W - 46, py);
      ctx.stroke();
      const offset = (row * 97) % 180;
      for (let jx = 46 + offset; jx < WORLD_W - 46; jx += 180) {
        ctx.beginPath();
        ctx.moveTo(jx, py);
        ctx.lineTo(jx, py + plankH);
        ctx.stroke();
      }
    }

    // Cozy woven gallery runner rug down the center aisle
    ctx.save();
    ctx.fillStyle = room.velvet;
    ctx.globalAlpha = 0.52;
    roundRectPath(ctx, 180, 266, 600, 76, 6);
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, 188, 273, 584, 62, 4);
    ctx.stroke();
    ctx.restore();

    // Subtle squeaky loose floorboard marks
    ctx.fillStyle = 'rgba(14, 8, 5, 0.28)';
    for (const b of SQUEAKY_BOARDS) {
      ctx.fillRect(b.x - 24, b.y - 8, 48, 16);
    }

    // Side & bottom dark wood trim walls
    ctx.fillStyle = room.wall;
    ctx.fillRect(0, 108, 46, WORLD_H - 108);
    ctx.fillRect(WORLD_W - 46, 108, 46, WORLD_H - 108);
    ctx.fillRect(0, 552, WORLD_W, 48);
    ctx.strokeStyle = '#5c3c24';
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 108, WORLD_W - 92, 444);
  }

  drawDoorways(ctx, room) {
    for (const d of this.doorRects(room.id)) {
      const target = ROOM_BY_ID[d.to];
      ctx.save();
      // Warm archway opening
      ctx.fillStyle = '#180f0a';
      roundRectPath(ctx, d.x - d.w / 2, d.y - d.h / 2, d.w, d.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#c89a4a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label showing destination room
      ctx.fillStyle = '#f2dca8';
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (d.dir === 'west' || d.dir === 'east') {
        ctx.translate(d.x, d.y);
        ctx.rotate(d.dir === 'west' ? -Math.PI / 2 : Math.PI / 2);
        ctx.fillText(`→ ${target.short}`, 0, 0);
      } else {
        const arrow = d.dir === 'north' ? '↑ ' : '↓ ';
        ctx.fillText(`${arrow}${target.short}`, d.x, d.y);
      }
      ctx.restore();
    }
  }

  drawLighting(ctx, cases) {
    const night = 1 - this.dawnProgress;
    if (night > 0.02) {
      const gx = this.guard.x;
      const gy = this.guard.y;
      const a = this.guard.angle;
      const tx = gx + Math.cos(a) * 24;
      const ty = gy + Math.sin(a) * 24;

      // Silky feathered shadow wedges outside the torch cone (8 thin overlapping steps)
      for (let i = 0; i < 8; i++) {
        const half = 0.39 + i * 0.052;
        const alpha = (0.115 + i * 0.008) * night;
        ctx.fillStyle = `rgba(9, 7, 11, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.arc(tx, ty, 1250, a + half, a + Math.PI * 2 - half, false);
        ctx.closePath();
        ctx.fill();
      }

      // Distance falloff radial gradient centered in front of the torch beam
      const fx = tx + Math.cos(a) * 145;
      const fy = ty + Math.sin(a) * 145;
      const rg = ctx.createRadialGradient(fx, fy, 18, fx, fy, 420);
      rg.addColorStop(0, `rgba(255, 224, 152, ${(0.22 * night).toFixed(3)})`);
      rg.addColorStop(0.42, `rgba(255, 198, 110, ${(0.07 * night).toFixed(3)})`);
      rg.addColorStop(0.75, `rgba(11, 8, 12, ${(0.28 * night).toFixed(3)})`);
      rg.addColorStop(1, `rgba(8, 6, 10, ${(0.76 * night).toFixed(3)})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Gentle warm personal lantern pool right around the guard
      const pg = ctx.createRadialGradient(gx, gy, 10, gx, gy, 105);
      pg.addColorStop(0, `rgba(255, 218, 145, ${(0.18 * night).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(255, 218, 145, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(gx, gy, 105, 0, Math.PI * 2);
      ctx.fill();

      // Tiny warm flickering candle glows left by other guards!
      for (const ex of cases) {
        if (!ex.offerings?.candle) continue;
        const pos = this.casePos.get(ex.id);
        if (!pos) continue;
        const flick = 34 + Math.sin(this.time * 11 + pos.x) * 3;
        const cg = ctx.createRadialGradient(pos.x - 38, pos.y + 52, 2, pos.x - 38, pos.y + 52, flick);
        cg.addColorStop(0, `rgba(255, 206, 108, ${(0.34 * night).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 180, 80, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(pos.x - 38, pos.y + 52, flick, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm golden-rose dawn sunbeams washing through skylights at 6:00 AM!
    if (this.dawnProgress > 0.02) {
      const dg = ctx.createLinearGradient(0, 0, WORLD_W * 0.85, WORLD_H);
      dg.addColorStop(0, `rgba(255, 212, 142, ${(0.28 * this.dawnProgress).toFixed(3)})`);
      dg.addColorStop(0.55, `rgba(255, 178, 128, ${(0.12 * this.dawnProgress).toFixed(3)})`);
      dg.addColorStop(1, 'rgba(255, 190, 140, 0)');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  drawSoundHints(ctx, room) {
    // Ripples inside current room
    for (const rp of this.ripples) {
      if (rp.room !== this.currentRoom) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, rp.alpha));
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.text) {
        ctx.fillStyle = rp.color;
        ctx.font = 'italic 700 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(rp.text, rp.x, rp.y - rp.r * 0.32 - 8);
      }
      ctx.restore();
    }

    // Golden sparkles on successful return
    for (const sp of this.sparkles) {
      if (sp.room !== this.currentRoom) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.2 * sp.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle pulsing amber dot at doorways leading toward loose runaways or sulking cases!
    if (this.mode === 'patrol') {
      const interestingRooms = new Set();
      for (const r of this.runaways) if (r.state === 'loose' && r.room !== this.currentRoom) interestingRooms.add(r.room);
      for (const caseId of this.sulking.keys()) {
        const ex = this.findExhibit(caseId);
        if (ex && ex.room !== this.currentRoom) interestingRooms.add(ex.room);
      }
      if (this.carrying && this.carrying.room !== this.currentRoom) {
        // Note: we deliberately do NOT tell the player which room the carried item belongs to!
        // ("Nobody tells you which case is whose. You have to read the labels.")
      }
      for (const d of this.doorRects(room.id)) {
        // Show a soft sound-ripple cue if a noisy runaway or sulking exhibit is right through this door
        if (!interestingRooms.has(d.to)) continue;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);
        ctx.save();
        ctx.strokeStyle = `rgba(245, 204, 120, ${(0.35 + pulse * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 18 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawMuseumHUD(ctx, room) {
    // Top-left: Brass room placard
    ctx.save();
    ctx.fillStyle = 'rgba(26, 17, 12, 0.88)';
    roundRectPath(ctx, 18, 12, 310, 38, 6);
    ctx.fill();
    ctx.strokeStyle = '#c49647';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f4dfb0';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Hall ${room.num} · ${room.name}`, 32, 31);

    // Top-right: Slow museum clock + keys/runaways indicator
    if (this.mode === 'patrol' || this.mode === 'dawn' || this.mode === 'browse') {
      const boxW = 248;
      const bx = WORLD_W - boxW - 18;
      ctx.fillStyle = 'rgba(26, 17, 12, 0.88)';
      roundRectPath(ctx, bx, 12, boxW, 38, 6);
      ctx.fill();
      ctx.strokeStyle = '#c49647';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tiny slow clock face (midnight -> 6:00 AM based on returned runaways + time)
      const cx = bx + 22, cy = 31;
      ctx.fillStyle = '#f3e5c5';
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c49647';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const frac = this.mode === 'dawn' || this.mode === 'browse'
        ? 1
        : Math.min(0.95, (this.returnedIds.size / 3) * 0.72 + Math.min(0.24, this.roundTime / 500));
      const hourAngle = -Math.PI / 2 + frac * Math.PI; // 12 o'clock to 6 o'clock
      const minAngle = -Math.PI / 2 + frac * Math.PI * 12;
      ctx.strokeStyle = '#25150c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(hourAngle) * 6, cy + Math.sin(hourAngle) * 6);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(minAngle) * 8.5, cy + Math.sin(minAngle) * 8.5);
      ctx.stroke();

      // Runaway status text
      ctx.fillStyle = '#f4dfb0';
      ctx.font = '700 12.5px Georgia, serif';
      ctx.textAlign = 'left';
      const label = this.mode === 'patrol'
        ? (this.carrying ? `Carrying: ${this.carrying.title}` : `Returned: ${this.returnedIds.size} / ${this.runaways.length || 3}`)
        : '6:00 AM · Dawn';
      ctx.fillText(label.slice(0, 28), bx + 42, 31);
    }
    ctx.restore();
  }
}
