// Shared TowerRoom state machine: runs authoritatively on the server for multiplayer
// AND locally in the browser for seamless offline single-player + BOT fallback.

import { getItemSpec, pickRandomItem } from './items.mjs';
import {
  ACTIVE_LAYERS,
  PEDESTAL_H,
  PEDESTAL_W,
  analyzeStructure,
  createBody,
  maxMotion,
  measureTower,
  setActiveZone,
  stepPhysics,
  updateTransform,
} from './physics.mjs';
import { BOT_ROSTER, planBotGift, planBotTurn } from './bot.mjs';

export const MAX_HUMANS = 6;
export const MIN_BUILDERS = 3;
export const AIM_SECONDS = 10.0;
export const HOLD_SECONDS = 3.0;
export const SAFE_SECONDS = 1.25;
export const MISS_SECONDS = 1.2;
export const COLLAPSE_SECONDS = 4.6;
export const PLAQUE_SECONDS = 3.2;
export const CRANE_SPAN = 4.8;
export const CRANE_CLEARANCE = 4.4;
export const CABLE_LEN = 2.45;
export const DEFAULT_RECORD = 8.0;
export const STEP_DT = 1 / 60;

export class TowerRoom {
  constructor({
    id = 'tower-1',
    name = 'Tower #1',
    recordHeight = DEFAULT_RECORD,
    starterBodies = null,
    random = Math.random,
    onPlaced = null,
    onCollapse = null,
    onChange = null,
  } = {}) {
    this.id = id;
    this.name = name;
    this.random = random;
    this.onPlaced = onPlaced;
    this.onCollapse = onCollapse;
    this.onChange = onChange;

    this.nextBodyId = 1;
    this.bodies = [];
    this.recordHeight = Math.max(DEFAULT_RECORD, Number(recordHeight) || DEFAULT_RECORD);
    this.topY = PEDESTAL_H;
    this.topX = 0;
    this.heightMetres = 0;
    this.stress = 0;
    this.leanDir = 0;
    this.centerOfMassX = 0;

    // Builders & Spectators
    this.humans = new Map(); // socket -> { key, id, name, seat, isBot: false, socket }
    this.queue = []; // ordered list of active builders (humans + bots)
    this.recentItems = [];
    this.nextIsFirstStone = false;

    // Turn state
    this.phase = 'idle'; // 'idle' | 'aim' | 'drop' | 'hold' | 'safe' | 'miss' | 'collapse' | 'plaque'
    this.phaseTime = 0;
    this.timer = 0;
    this.turnId = 0;
    this.turn = null; // active turn metadata
    this.activeDrop = null; // falling/settling physics body
    this.dropSafeCutY = -1;
    this.overloadTime = 0;
    this.extraHold = 0;
    this.lastPlaque = null;
    this.lastEvent = null;

    // Fixed-step accumulator & network broadcast cadence
    this.lastTickMs = 0;
    this.accum = 0;
    this.netAccum = 0;
    this.simTime = 0;

    if (starterBodies && starterBodies.length) {
      this.loadBodies(starterBodies);
    } else if (starterBodies === null) {
      this.seedLeaningTower();
    }
  }

  get humanCount() {
    return this.humans.size;
  }

  get full() {
    return this.humans.size >= MAX_HUMANS;
  }

  // Build a charming 4-item leaning tower on a brand-new server so the first visitor
  // immediately sees "It has been growing since before you arrived, and it is leaning a bit."
  seedLeaningTower() {
    const starter = [
      { type: 'stone', x: 0.0, a: 0, ownerName: 'CLANK BOT', ownerId: 'bot:clank', isBot: true },
      { type: 'bathtub', x: 0.22, a: 0, ownerName: 'WOBBLE BOT', ownerId: 'bot:wobble', isBot: true },
      { type: 'cow', x: -0.10, a: 0, ownerName: 'PIP BOT', ownerId: 'bot:pip', isBot: true },
      { type: 'bookshelf', x: 0.34, a: 0, ownerName: 'GIZMO BOT', ownerId: 'bot:gizmo', isBot: true },
    ];
    this.bodies = [];
    let topY = PEDESTAL_H;
    for (const s of starter) {
      const spec = getItemSpec(s.type);
      const b = createBody({
        id: this.nextBodyId++,
        type: s.type,
        x: s.x,
        y: topY - spec.minY + 0.04,
        a: s.a,
        ownerId: s.ownerId,
        ownerName: s.ownerName,
        isBot: s.isBot,
        placedAt: Date.now() - 3600_000,
      });
      this.bodies.push(b);
      for (let i = 0; i < 90; i++) stepPhysics(this.bodies, STEP_DT);
      topY = measureTower(this.bodies).topY;
    }
    this.lockSettledBodies();
  }

  loadBodies(savedList) {
    this.bodies = [];
    let maxId = 0;
    for (const s of savedList) {
      if (!s || typeof s.type !== 'string') continue;
      const id = Number(s.id) || this.nextBodyId++;
      if (id > maxId) maxId = id;
      const b = createBody({
        id,
        type: s.type,
        x: Number(s.x) || 0,
        y: Number(s.y) || PEDESTAL_H + 0.6,
        a: Number(s.a) || 0,
        glued: Boolean(s.glued),
        planked: Boolean(s.planked),
        ownerId: String(s.ownerId || ''),
        ownerName: String(s.ownerName || 'GUEST'),
        isBot: Boolean(s.isBot),
        placedAt: Number(s.placedAt) || 0,
      });
      this.bodies.push(b);
    }
    this.nextBodyId = Math.max(this.nextBodyId, maxId + 1);
    this.lockSettledBodies();
  }

  exportBodies() {
    return this.bodies.map((b) => ({
      id: b.id,
      type: b.type,
      x: +b.x.toFixed(4),
      y: +b.y.toFixed(4),
      a: +b.a.toFixed(4),
      glued: b.glued,
      planked: b.planked,
      ownerId: b.ownerId,
      ownerName: b.ownerName,
      isBot: b.isBot,
      placedAt: b.placedAt,
    }));
  }

  lockSettledBodies() {
    for (const b of this.bodies) {
      b.vx = 0;
      b.vy = 0;
      b.va = 0;
      b.restingX = b.x;
      b.restingY = b.y;
      b.restingA = b.a;
      updateTransform(b);
    }
    setActiveZone(this.bodies, ACTIVE_LAYERS);
    this.refreshMetrics();
  }

  refreshMetrics() {
    const m = measureTower(this.bodies);
    this.topY = m.topY;
    this.topX = m.topX;
    this.heightMetres = m.heightMetres;
    const st = analyzeStructure(this.bodies);
    this.stress = st.maxStress;
    this.leanDir = st.leanDir;
    this.centerOfMassX = st.centerOfMassX;
  }

  // Ensure bots fill up to MIN_BUILDERS when fewer than 3 humans are playing.
  reconcileBots() {
    const currentBuilder = this.turn?.builder;
    // Remove excess bots (never remove a bot currently mid-turn)
    while (this.queue.length > MIN_BUILDERS) {
      const idx = this.queue.findIndex((b) => b.isBot && b !== currentBuilder);
      if (idx === -1) break;
      this.queue.splice(idx, 1);
    }
    // Add bots if fewer than MIN_BUILDERS
    if (this.humans.size > 0) {
      for (const spec of BOT_ROSTER) {
        if (this.queue.length >= MIN_BUILDERS) break;
        if (this.queue.some((b) => b.key === spec.key)) continue;
        this.queue.push({ ...spec, isBot: true });
      }
    } else {
      this.queue = [];
    }
  }

  join(socket) {
    if (this.humans.has(socket)) return true;
    if (this.full) return false;
    const key = socket.id ? 'p:' + socket.id : 's:' + Math.random().toString(36).slice(2, 10);
    const builder = {
      key,
      id: socket.id || '',
      name: socket.name || 'GUEST',
      isBot: false,
      socket,
    };
    this.humans.set(socket, builder);

    // If only bots were in queue (first human!), put human right at front!
    const wasEmpty = this.humans.size === 1;
    if (wasEmpty) {
      this.queue = [builder];
      this.reconcileBots();
      if (this.phase === 'idle') {
        this.startNextTurn();
      }
    } else {
      // Insert ahead of waiting bots so humans don't wait behind bots
      const firstBotIdx = this.queue.findIndex((b, idx) => idx > 0 && b.isBot);
      if (firstBotIdx !== -1) this.queue.splice(firstBotIdx, 0, builder);
      else this.queue.push(builder);
      this.reconcileBots();
    }

    socket.send(this.fullSnapshot(builder.key));
    this.broadcastQueue();
    return true;
  }

  leave(socket) {
    const builder = this.humans.get(socket);
    if (!builder) return;
    this.humans.delete(socket);
    const idx = this.queue.indexOf(builder);
    if (idx !== -1) this.queue.splice(idx, 1);

    if (this.humans.size === 0) {
      // Pause cleanly when nobody is watching (keep the tower standing!)
      if (this.phase === 'collapse' || this.phase === 'plaque') {
        // Finish collapse cleanly so tower doesn't persist mid-fall
        this.bodies = [];
        this.activeDrop = null;
        this.refreshMetrics();
        this.nextIsFirstStone = true;
      } else {
        this.activeDrop = null;
        this.lockSettledBodies();
      }
      this.phase = 'idle';
      this.turn = null;
      this.queue = [];
      return;
    }

    // If the leaving player was currently aiming, drop or skip immediately
    if (this.turn?.builder === builder && this.phase === 'aim') {
      this.reconcileBots();
      this.startNextTurn();
    } else {
      this.reconcileBots();
      this.broadcastQueue();
    }
  }

  rename(playerId, newName) {
    let changed = false;
    for (const builder of this.humans.values()) {
      if (builder.id === playerId && builder.name !== newName) {
        builder.name = newName;
        changed = true;
      }
    }
    for (const b of this.bodies) {
      if (b.ownerId === playerId && b.ownerName !== newName) {
        b.ownerName = newName;
        changed = true;
      }
    }
    if (this.activeDrop && this.activeDrop.ownerId === playerId) {
      this.activeDrop.ownerName = newName;
      changed = true;
    }
    if (changed) {
      this.broadcast({ t: 'rename', playerId, name: newName });
      this.broadcastQueue();
      this.onChange?.();
    }
  }

  updateIdentity(socket, playerId, name) {
    const builder = this.humans.get(socket);
    if (!builder) return;
    builder.id = playerId;
    builder.name = name;
    this.broadcastQueue();
  }

  hear(socket, msg) {
    const builder = this.humans.get(socket);
    if (!builder || !msg || typeof msg !== 'object') return;

    if (msg.t === 'aim' && this.phase === 'aim' && this.turn?.builder === builder) {
      const target = Number(msg.x);
      if (Number.isFinite(target)) {
        const minX = this.topX - CRANE_SPAN;
        const maxX = this.topX + CRANE_SPAN;
        this.turn.targetX = Math.max(minX, Math.min(maxX, target));
      }
    } else if (msg.t === 'rotate' && this.phase === 'aim' && this.turn?.builder === builder) {
      const dir = msg.dir === -1 ? -1 : 1;
      this.turn.rotSteps = (this.turn.rotSteps + dir + 12) % 12;
      this.turn.targetAngle = (this.turn.rotSteps * Math.PI) / 6;
      this.broadcast({ t: 'rot', turnId: this.turnId, rotSteps: this.turn.rotSteps });
    } else if (msg.t === 'drop' && this.phase === 'aim' && this.turn?.builder === builder) {
      if (Number.isFinite(Number(msg.x))) {
        const minX = this.topX - CRANE_SPAN;
        const maxX = this.topX + CRANE_SPAN;
        this.turn.targetX = Math.max(minX, Math.min(maxX, Number(msg.x)));
      }
      this.releaseDrop();
    } else if (msg.t === 'gift' && this.phase === 'aim' && this.turn && this.turn.builder !== builder) {
      this.applyGift(builder, msg.kind);
    }
  }

  applyGift(giver, kind) {
    if (!this.turn || this.phase !== 'aim') return false;
    if (!['glue', 'plank', 'gust'].includes(kind)) return false;
    if (this.turn.giftsBy.has(giver.key)) return false;
    this.turn.giftsBy.add(giver.key);

    let dir = 0;
    if (kind === 'glue') {
      this.turn.glued = true;
    } else if (kind === 'plank') {
      this.turn.planked = true;
    } else if (kind === 'gust') {
      // Playful breeze nudge on the pendulum! Never extreme enough to grief.
      dir = this.turn.swingVa >= 0 ? 1 : -1;
      if (Math.abs(this.turn.swingVa) < 0.08) dir = this.random() < 0.5 ? -1 : 1;
      this.turn.swingVa = Math.max(-2.2, Math.min(2.2, this.turn.swingVa + dir * 1.45));
      this.turn.gustTimer = 0.7;
      this.turn.gustDir = dir;
    }

    this.broadcast({
      t: 'gift',
      turnId: this.turnId,
      fromName: giver.name,
      isBot: giver.isBot,
      kind,
      dir,
      glued: this.turn.glued,
      planked: this.turn.planked,
    });
    return true;
  }

  startNextTurn() {
    this.reconcileBots();
    if (!this.queue.length) {
      this.phase = 'idle';
      this.turn = null;
      return;
    }

    const builder = this.queue[0];
    const isFirstStone = this.bodies.length === 0 || this.nextIsFirstStone;
    this.nextIsFirstStone = false;
    const itemType = isFirstStone ? 'stone' : pickRandomItem(this.random, this.recentItems);
    if (!isFirstStone) {
      this.recentItems.push(itemType);
      if (this.recentItems.length > 6) this.recentItems.shift();
    }

    this.refreshMetrics();
    this.turnId++;
    const pivotY = this.topY + CRANE_CLEARANCE + CABLE_LEN;
    const startOffset = isFirstStone ? 0 : (this.random() < 0.5 ? -1 : 1) * (1.2 + this.random() * 0.8);
    const startX = Math.max(this.topX - CRANE_SPAN, Math.min(this.topX + CRANE_SPAN, this.topX + startOffset));

    this.turn = {
      id: this.turnId,
      builder,
      itemType,
      isFirstStone,
      pivotY,
      trolleyX: startX,
      trolleyVx: 0,
      targetX: startX,
      swingA: startOffset > 0 ? -0.14 : 0.14,
      swingVa: 0,
      rotSteps: 0,
      angle: 0,
      targetAngle: 0,
      glued: false,
      planked: false,
      giftsBy: new Set(),
      gustTimer: 0,
      gustDir: 0,
      botPlan: builder.isBot
        ? planBotTurn({
            bot: builder,
            itemType,
            topX: this.topX,
            towerCenterX: this.centerOfMassX,
            leanDir: this.leanDir,
            stress: this.stress,
            isFirstStone,
            random: this.random,
          })
        : null,
      botGifts: this.queue
        .slice(1)
        .filter((b) => b.isBot)
        .map((b) => ({
          bot: b,
          plan: planBotGift({ itemType, stress: this.stress, random: this.random }),
        }))
        .filter((g) => g.plan),
    };

    this.activeDrop = null;
    this.phase = 'aim';
    this.phaseTime = 0;
    this.timer = AIM_SECONDS;
    this.overloadTime = 0;
    this.extraHold = 0;

    this.broadcast({
      t: 'turn',
      turn: this.packTurn(),
      queue: this.packQueue(),
      height: this.heightMetres,
      recordHeight: this.recordHeight,
      topY: this.topY,
      topX: this.topX,
      stress: this.stress,
      leanDir: this.leanDir,
    });
  }

  rotateQueue() {
    if (this.queue.length > 1) {
      const first = this.queue.shift();
      this.queue.push(first);
    }
    this.reconcileBots();
  }

  getHangingPos() {
    const t = this.turn;
    if (!t) return { x: 0, y: PEDESTAL_H + CRANE_CLEARANCE, vx: 0, a: 0 };
    const x = t.trolleyX + Math.sin(t.swingA) * CABLE_LEN;
    const y = t.pivotY - Math.cos(t.swingA) * CABLE_LEN;
    const vx = t.trolleyVx + Math.cos(t.swingA) * CABLE_LEN * t.swingVa;
    return { x, y, vx, a: t.angle + t.swingA * 0.45 };
  }

  releaseDrop() {
    if (this.phase !== 'aim' || !this.turn) return;
    const t = this.turn;
    const hang = this.getHangingPos();
    const dropVx = Math.max(-3.0, Math.min(3.0, hang.vx * 0.42));

    this.activeDrop = createBody({
      id: this.nextBodyId++,
      type: t.itemType,
      x: hang.x,
      y: hang.y,
      a: hang.a,
      vx: dropVx,
      vy: -0.6,
      va: t.swingVa * 0.25,
      glued: t.glued,
      planked: t.planked,
      ownerId: t.builder.id,
      ownerName: t.builder.name,
      isBot: t.builder.isBot,
      placedAt: Date.now(),
    });
    this.activeDrop._touchedTower = false;
    this.dropSafeCutY = this.bodies.length > 0 ? this.topY - 2.1 : -1;

    setActiveZone(this.bodies, ACTIVE_LAYERS);
    this.phase = 'drop';
    this.phaseTime = 0;
    this.timer = 0;

    this.broadcast({
      t: 'released',
      turnId: this.turnId,
      drop: this.packBodyFull(this.activeDrop),
    });
  }

  tick(nowMs) {
    if (!this.lastTickMs) this.lastTickMs = nowMs;
    const rawDt = Math.min(0.08, Math.max(0, (nowMs - this.lastTickMs) / 1000));
    this.lastTickMs = nowMs;
    if (this.phase === 'idle') return;

    this.accum += rawDt;
    while (this.accum >= STEP_DT) {
      this.step(STEP_DT);
      this.accum -= STEP_DT;
    }

    this.netAccum += rawDt;
    if (this.netAccum >= 0.05) {
      this.netAccum = 0;
      this.broadcastFrame();
    }
  }

  step(dt) {
    this.simTime += dt;
    this.phaseTime += dt;

    if (this.phase === 'aim') {
      this.stepAim(dt);
    } else if (this.phase === 'drop') {
      this.stepDrop(dt);
    } else if (this.phase === 'hold') {
      this.stepHold(dt);
    } else if (this.phase === 'safe' || this.phase === 'miss') {
      this.timer -= dt;
      if (this.phase === 'miss' && this.activeDrop) {
        stepPhysics([this.activeDrop], dt, { collapseMode: true });
      }
      if (this.timer <= 0) {
        this.activeDrop = null;
        this.rotateQueue();
        this.startNextTurn();
      }
    } else if (this.phase === 'collapse') {
      this.stepCollapse(dt);
    } else if (this.phase === 'plaque') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.bodies = [];
        this.activeDrop = null;
        this.refreshMetrics();
        this.nextIsFirstStone = true;
        this.startNextTurn();
      }
    }
  }

  stepAim(dt) {
    const t = this.turn;
    if (!t) return;
    this.timer = Math.max(0, this.timer - dt);
    if (t.gustTimer > 0) t.gustTimer = Math.max(0, t.gustTimer - dt);

    // Bot steering
    if (t.botPlan) {
      const bp = t.botPlan;
      const sway = Math.sin(this.phaseTime * 2.4 + bp.wobblePhase) * Math.max(0, 1 - this.phaseTime / bp.dropAt) * 0.7;
      t.targetX = Math.max(this.topX - CRANE_SPAN, Math.min(this.topX + CRANE_SPAN, bp.targetX + sway));
      if (!bp.rotated && this.phaseTime >= bp.rotateAt && bp.targetRotSteps !== 0) {
        bp.rotated = true;
        t.rotSteps = bp.targetRotSteps;
        t.targetAngle = (t.rotSteps * Math.PI) / 6;
        this.broadcast({ t: 'rot', turnId: this.turnId, rotSteps: t.rotSteps });
      }
      if (this.phaseTime >= bp.dropAt) {
        this.releaseDrop();
        return;
      }
    }

    // Waiting bots occasionally toss helpful gifts to human builders!
    if (!t.builder.isBot && t.botGifts.length) {
      for (const bg of t.botGifts) {
        if (!bg.plan.sent && this.phaseTime >= bg.plan.at) {
          bg.plan.sent = true;
          this.applyGift(bg.bot, bg.plan.kind);
        }
      }
    }

    // Smooth crane trolley spring + pendulum swing physics
    const prevVx = t.trolleyVx;
    const dx = t.targetX - t.trolleyX;
    const desiredVx = Math.max(-7.5, Math.min(7.5, dx * 7.0));
    t.trolleyVx += (desiredVx - t.trolleyVx) * Math.min(1, dt * 11.0);
    t.trolleyX += t.trolleyVx * dt;
    const accX = (t.trolleyVx - prevVx) / dt;

    // Pendulum ODE driven by trolley acceleration
    const swingAcc = -(9.8 / CABLE_LEN) * Math.sin(t.swingA) - (accX / CABLE_LEN) * Math.cos(t.swingA) * 0.38;
    t.swingVa = (t.swingVa + swingAcc * dt) * Math.pow(0.28, dt);
    t.swingA = Math.max(-0.52, Math.min(0.52, t.swingA + t.swingVa * dt));

    // Smooth item rotation toward targetAngle
    let da = t.targetAngle - t.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    t.angle += da * Math.min(1, dt * 16);

    if (this.timer <= 0) {
      this.releaseDrop();
    }
  }

  stepDrop(dt) {
    const drop = this.activeDrop;
    if (!drop) return;

    const impacts = stepPhysics(this.bodies, dt, {
      activeDrop: drop,
      dropSafeCutY: this.dropSafeCutY,
    });
    this.emitImpacts(impacts);

    // Anti-spoiler clean miss check: never touched the tower top and fell past it!
    if (!drop._touchedTower) {
      const missedTower =
        (this.bodies.length > 0 && drop.y < this.topY - 2.1) ||
        (this.bodies.length === 0 && drop.aabb.minY <= 0.08 && Math.abs(drop.x) > PEDESTAL_W * 0.5 + 0.5);
      if (missedTower) {
        drop.missed = true;
        // Comical springy bounce away from the tower!
        drop.vy = Math.max(drop.vy, 3.8);
        drop.vx = (drop.x >= this.topX ? 1 : -1) * Math.max(2.6, Math.abs(drop.vx));
        drop.va = (drop.x >= this.topX ? -1 : 1) * 4.5;
        this.phase = 'miss';
        this.phaseTime = 0;
        this.timer = MISS_SECONDS;
        this.broadcast({
          t: 'outcome',
          kind: 'miss',
          builderName: this.turn.builder.name,
          itemType: drop.type,
        });
        return;
      }
    }

    // As soon as it touches the tower (or foundation pedestal for first stone), hold your breath!
    if (drop._touchedTower) {
      this.phase = 'hold';
      this.phaseTime = 0;
      this.timer = HOLD_SECONDS;
      this.overloadTime = 0;
      this.extraHold = 0;
      this.broadcast({ t: 'hold', turnId: this.turnId, duration: HOLD_SECONDS });
    } else if (this.phaseTime > 5.0) {
      // Safety fallback
      this.phase = 'miss';
      this.timer = 0.6;
    }
  }

  stepHold(dt) {
    const drop = this.activeDrop;
    if (!drop) return;

    const impacts = stepPhysics(this.bodies, dt, { activeDrop: drop });
    this.emitImpacts(impacts);

    // 1. Check if any EXISTING settled tower block fell off or toppled!
    let existingFell = false;
    for (const b of this.bodies) {
      if (b.frozen) continue;
      const droppedFar = b.restingY - b.y > 1.65;
      const hitGrass = b.restingY > 1.35 && b.aabb.minY <= 0.14;
      const slidOff = Math.abs(b.x - b.restingX) > 3.0 && b.y < b.restingY - 0.65;
      const tippedHard = Math.abs(b.a - b.restingA) > 1.25 && b.y < b.restingY - 0.4;
      if (droppedFar || hitGrass || slidOff || tippedHard) {
        existingFell = true;
        break;
      }
    }

    if (existingFell) {
      this.triggerCollapse('toppled');
      return;
    }

    // 2. Check whole-tower structural balance (catches deep-layer hinge failures even at 50+ items!)
    const allNow = [...this.bodies, drop];
    const st = analyzeStructure(allNow);
    this.stress = st.maxStress;
    this.leanDir = st.leanDir;
    this.centerOfMassX = st.centerOfMassX;

    if (this.bodies.length >= 2 && st.maxStress > 1.14) {
      this.overloadTime += dt;
      if (this.overloadTime >= 0.38) {
        this.triggerCollapse('structural', st.hingeIndex, st.leanDir);
        return;
      }
    } else {
      this.overloadTime = Math.max(0, this.overloadTime - dt * 1.5);
    }

    // 3. Check if ONLY the newly dropped item slipped off the edge without toppling the tower!
    const dropSlipped =
      (this.bodies.length > 0 && drop.aabb.minY <= 0.12) ||
      (this.bodies.length > 0 && drop.y < Math.max(PEDESTAL_H + 0.3, this.topY - 2.8)) ||
      (this.bodies.length === 0 && drop.aabb.minY <= 0.08 && Math.abs(drop.x) > PEDESTAL_W * 0.5 + 0.8);

    if (dropSlipped) {
      drop.missed = true;
      this.phase = 'miss';
      this.phaseTime = 0;
      this.timer = MISS_SECONDS;
      this.lockSettledBodies();
      this.broadcast({
        t: 'outcome',
        kind: 'slip',
        builderName: this.turn.builder.name,
        itemType: drop.type,
      });
      return;
    }

    // Countdown 3 seconds!
    this.timer = Math.max(0, this.timer - dt);
    if (this.timer <= 0) {
      // If still sliding/rocking hard, hold breath a tiny bit longer (up to 1.4s) so physics resolves honestly!
      const motion = maxMotion([drop, ...this.bodies.slice(-4)]);
      if (motion > 0.95 && this.extraHold < 1.4) {
        this.extraHold += dt;
        return;
      }
      this.completeSafePlacement();
    }
  }

  completeSafePlacement() {
    const drop = this.activeDrop;
    const builder = this.turn.builder;
    this.bodies.push(drop);
    this.activeDrop = null;
    this.lockSettledBodies();

    const prevRecord = this.recordHeight;
    const isRecord = this.bodies.length >= 2 && this.heightMetres > prevRecord;
    if (isRecord) {
      this.recordHeight = this.heightMetres;
    }

    this.phase = 'safe';
    this.phaseTime = 0;
    this.timer = SAFE_SECONDS;

    const info = {
      towerId: this.id,
      builder,
      body: drop,
      height: this.heightMetres,
      count: this.bodies.length,
      isRecord,
      recordHeight: this.recordHeight,
    };

    this.broadcast({
      t: 'placed',
      body: this.packBodyFull(drop),
      height: this.heightMetres,
      count: this.bodies.length,
      isRecord,
      recordHeight: this.recordHeight,
      stress: this.stress,
      leanDir: this.leanDir,
      topY: this.topY,
      topX: this.topX,
    });

    this.onPlaced?.(info);
    this.onChange?.();
  }

  triggerCollapse(reason = 'toppled', hingeIndex = -1, leanDir = 0) {
    const preCount = this.bodies.length;
    const preHeight = this.heightMetres;
    const breaker = this.turn.builder;
    const drop = this.activeDrop;

    if (drop && !this.bodies.includes(drop)) {
      this.bodies.push(drop);
    }
    this.activeDrop = null;

    // Unfreeze upper tower (or from hinge layer upward) for glorious slow-motion cascade!
    const sorted = [...this.bodies].sort((a, b) => a.y - b.y);
    const startIdx = hingeIndex >= 0
      ? Math.max(0, hingeIndex - 1)
      : Math.max(0, sorted.length - 26);

    const dir = leanDir || this.leanDir || (drop && drop.x >= this.topX ? 1 : -1);
    for (let i = startIdx; i < sorted.length; i++) {
      const b = sorted[i];
      b.frozen = false;
      const frac = (i - startIdx + 1) / Math.max(1, sorted.length - startIdx);
      if (reason === 'structural') {
        b.vx += dir * (1.2 + frac * 3.4);
        b.va -= dir * (0.6 + frac * 1.4);
      } else {
        b.vx += dir * (0.5 + frac * 1.8);
        b.va -= dir * (0.3 + frac * 0.8);
      }
    }

    // Summarize human contributors whose items were standing in this tower (for returning-player plaques!)
    const contribMap = new Map();
    for (let i = 0; i < preCount; i++) {
      const b = this.bodies[i];
      if (!b.ownerId || b.isBot) continue;
      contribMap.set(b.ownerId, {
        ownerId: b.ownerId,
        ownerName: b.ownerName,
        itemType: b.type,
        thingsAbove: Math.max(0, preCount - 1 - i),
      });
    }

    const plaque = {
      id: 'plq-' + Date.now().toString(36) + '-' + Math.floor(this.random() * 9999).toString(36),
      towerId: this.id,
      towerName: this.name,
      count: preCount,
      height: +preHeight.toFixed(1),
      breakerId: breaker.id,
      breakerName: breaker.name,
      breakerIsBot: breaker.isBot,
      breakerItem: drop?.type || this.turn.itemType,
      fallenAt: Date.now(),
      contributors: [...contribMap.values()],
    };
    this.lastPlaque = plaque;

    // Whoever topples the tower starts the next one with the First Stone!
    const qIdx = this.queue.indexOf(breaker);
    if (qIdx > 0) {
      this.queue.splice(qIdx, 1);
      this.queue.unshift(breaker);
    }
    this.nextIsFirstStone = true;

    this.phase = 'collapse';
    this.phaseTime = 0;
    this.timer = COLLAPSE_SECONDS;

    this.broadcast({
      t: 'collapse',
      plaque,
      reason,
      dir,
      items: this.bodies.map((b) => this.packBodyFull(b)),
    });

    this.onCollapse?.({ plaque, breaker, towerId: this.id });
    this.onChange?.();
  }

  stepCollapse(dt) {
    // Glorious slow motion! (0.30x time scale)
    const slowDt = dt * 0.30;
    const impacts = stepPhysics(this.bodies, slowDt, { collapseMode: true });
    this.emitImpacts(impacts);

    this.timer -= dt;
    if (this.timer <= 0) {
      this.phase = 'plaque';
      this.phaseTime = 0;
      this.timer = PLAQUE_SECONDS;
      this.broadcast({
        t: 'plaque',
        plaque: this.lastPlaque,
      });
    }
  }

  emitImpacts(impacts) {
    if (!impacts.length) return;
    // Send at most the strongest 2 impacts per tick so audio is rich, never clipped
    impacts.sort((a, b) => b.speed - a.speed);
    const best = impacts.slice(0, 2);
    for (const imp of best) {
      if (imp.speed < 2.2) continue;
      this.broadcast({
        t: 'hit',
        type: imp.type,
        speed: +Math.min(18, imp.speed).toFixed(1),
        x: +imp.x.toFixed(2),
        y: +imp.y.toFixed(2),
        ground: imp.hitGround,
      });
    }
  }

  packBodyFull(b) {
    return {
      id: b.id,
      type: b.type,
      x: +b.x.toFixed(3),
      y: +b.y.toFixed(3),
      a: +b.a.toFixed(3),
      glued: b.glued,
      planked: b.planked,
      ownerId: b.ownerId,
      ownerName: b.ownerName,
      isBot: b.isBot,
      frozen: b.frozen,
      missed: b.missed,
    };
  }

  packTurn() {
    const t = this.turn;
    if (!t) return null;
    const hang = this.getHangingPos();
    return {
      id: t.id,
      builderKey: t.builder.key,
      builderId: t.builder.id,
      builderName: t.builder.name,
      isBot: t.builder.isBot,
      itemType: t.itemType,
      isFirstStone: t.isFirstStone,
      pivotY: +t.pivotY.toFixed(3),
      trolleyX: +t.trolleyX.toFixed(3),
      swingA: +t.swingA.toFixed(3),
      angle: +t.angle.toFixed(3),
      rotSteps: t.rotSteps,
      hangX: +hang.x.toFixed(3),
      hangY: +hang.y.toFixed(3),
      glued: t.glued,
      planked: t.planked,
      gustTimer: +t.gustTimer.toFixed(2),
      gustDir: t.gustDir,
    };
  }

  packQueue() {
    return this.queue.map((b) => ({
      key: b.key,
      id: b.id,
      name: b.name,
      isBot: b.isBot,
    }));
  }

  fullSnapshot(myKey) {
    return {
      t: 'state',
      towerId: this.id,
      towerName: this.name,
      myKey,
      phase: this.phase,
      timer: +this.timer.toFixed(2),
      height: this.heightMetres,
      recordHeight: this.recordHeight,
      topY: +this.topY.toFixed(3),
      topX: +this.topX.toFixed(3),
      stress: this.stress,
      leanDir: this.leanDir,
      bodies: this.bodies.map((b) => this.packBodyFull(b)),
      drop: this.activeDrop ? this.packBodyFull(this.activeDrop) : null,
      turn: this.packTurn(),
      queue: this.packQueue(),
      lastPlaque: this.lastPlaque,
    };
  }

  broadcastQueue() {
    this.broadcast({ t: 'queue', queue: this.packQueue() });
  }

  broadcastFrame() {
    if (!this.humans.size) return;
    // Compact high-frequency frame (20Hz) containing moving bodies + crane + timer
    const moving = [];
    for (const b of this.bodies) {
      if (!b.frozen || this.phase === 'collapse') {
        moving.push([b.id, +b.x.toFixed(3), +b.y.toFixed(3), +b.a.toFixed(3)]);
      }
    }
    const drop = this.activeDrop
      ? [
          this.activeDrop.id,
          +this.activeDrop.x.toFixed(3),
          +this.activeDrop.y.toFixed(3),
          +this.activeDrop.a.toFixed(3),
          this.activeDrop.missed ? 1 : 0,
        ]
      : null;

    const frameMsg = {
      t: 'f',
      p: this.phase,
      tm: +this.timer.toFixed(2),
      st: this.stress,
      ld: this.leanDir,
      tr: this.phase === 'aim' && this.turn
        ? [
            +this.turn.trolleyX.toFixed(3),
            +this.turn.swingA.toFixed(3),
            +this.turn.angle.toFixed(3),
            +this.turn.gustTimer.toFixed(2),
            this.turn.gustDir,
          ]
        : null,
      m: moving,
      d: drop,
    };
    this.broadcast(frameMsg);
  }

  broadcast(msg) {
    for (const socket of this.humans.keys()) {
      socket.all ? socket.all(msg) : socket.send(msg);
    }
  }
}
