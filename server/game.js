import {
  ARENA_W,
  ARENA_H,
  TICK_DT,
  SNAPSHOT_RATE,
  PILLARS,
  WEAPONS,
  UPGRADES,
  ENEMY_TYPES,
  BOSS_ARCHETYPES,
  PLAYER_COLORS,
} from './config.js';
import { platform } from './platform.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class SlopRaiderGame {
  constructor() {
    this.players = new Map(); // player_id -> player object
    this.sockets = new Map(); // ws -> player_id
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.drops = [];
    this.hazards = []; // ground warning circles (boss meteors)
    this.events = []; // queued per-snapshot visual/audio events

    this.nextEntityId = 1;
    this.time = 0;
    this.tickCount = 0;
    this.snapshotAccum = 0;
    this.lastBossProgressSync = 0;
    this.lastBossPersist = 0;

    // Persistent world boss state
    this.bossRank = 1;
    this.bossDefeats = 0;

    // Raid state
    this.phase = 'idle'; // idle | prep | wave | boss_intro | boss | victory | wipe
    this.phaseTimer = 0;
    this.wave = 1;
    this.cycle = 1;
    this.wavesClearedThisCycle = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.boss = null;

    this.loopTimer = null;
  }

  hydrateBossState(bossState) {
    if (!bossState) return;
    this.bossRank = Math.max(1, Math.floor(Number(bossState.rank || 1)));
    this.bossDefeats = Math.max(0, Math.floor(Number(bossState.defeats || 0)));
  }

  getOnlineCount() {
    return this.players.size;
  }

  start() {
    if (this.loopTimer) return;
    let last = performance.now();
    this.loopTimer = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (this.players.size > 0) {
        try {
          this.step(dt);
        } catch (err) {
          console.error('[Slop Raider] Tick error:', err);
        }
      }
    }, Math.round(TICK_DT * 1000));
  }

  stop() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  attachSocket(ws) {
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString('utf8'));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;
      this.handleMessage(ws, msg).catch(() => {});
    });

    ws.on('close', () => {
      this.handleDisconnect(ws);
    });
    ws.on('error', () => {
      this.handleDisconnect(ws);
    });
  }

  sendTo(ws, payload) {
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // ignore broken pipe
    }
  }

  broadcast(payload) {
    const str = JSON.stringify(payload);
    for (const p of this.players.values()) {
      if (p.ws && p.ws.readyState === 1) {
        try {
          p.ws.send(str);
        } catch {
          // ignore
        }
      }
    }
  }

  queueEvent(ev) {
    this.events.push(ev);
  }

  async handleMessage(ws, msg) {
    if (msg.type === 'hello') {
      await this.handleHello(ws, msg);
      return;
    }

    const playerId = this.sockets.get(ws);
    if (!playerId) return;
    const player = this.players.get(playerId);
    if (!player) return;

    switch (msg.type) {
      case 'input': {
        const mx = Number(msg.mx) || 0;
        const my = Number(msg.my) || 0;
        const mag = Math.hypot(mx, my);
        player.input.mx = mag > 1 ? mx / mag : mx;
        player.input.my = mag > 1 ? my / mag : my;
        if (Number.isFinite(msg.aim)) player.input.aim = msg.aim;
        player.input.fire = Boolean(msg.fire);
        if (msg.dash) player.input.dashRequested = true;
        if (msg.ult) player.input.ultRequested = true;
        break;
      }
      case 'choose_upgrade': {
        this.applyUpgradeChoice(player, String(msg.id || ''));
        break;
      }
      case 'rename': {
        const requested = String(msg.name || '').trim().slice(0, 20);
        if (!requested) return;
        const res = await platform.renamePlayer({
          player_id: player.id,
          token: player.token,
          name: requested,
        });
        if (res.ok && res.name) {
          player.name = res.name;
          this.sendTo(player.ws, {
            type: 'auth_update',
            auth: {
              player_id: player.id,
              token: player.token,
              name: player.name,
              color: player.color,
            },
          });
          this.queueEvent({
            kind: 'banner',
            text: `${player.name} updated callsign`,
            sub: '',
            color: player.color,
            subtle: true,
          });
        }
        break;
      }
      case 'ping': {
        this.sendTo(ws, { type: 'pong', t: msg.t });
        break;
      }
    }
  }

  async handleHello(ws, msg) {
    // Prevent duplicate hello on same socket
    if (this.sockets.has(ws)) return;

    const ensured = await platform.ensureAuth({
      player_id: msg.player_id || '',
      token: msg.token || '',
      name: msg.name || '',
    });

    if (ws.readyState !== 1) return;

    const auth = ensured.auth;
    const playerId = auth.player_id;

    // If same player reconnects from another tab, detach old socket smoothly
    const existing = this.players.get(playerId);
    let player;
    if (existing) {
      if (existing.ws && existing.ws !== ws) {
        this.sockets.delete(existing.ws);
        try {
          existing.ws.close(4000, 'Replaced by new session');
        } catch {}
      }
      existing.ws = ws;
      existing.name = auth.name || existing.name;
      existing.token = auth.token || existing.token;
      existing.shield = Math.max(existing.shield, 2.0);
      player = existing;
    } else {
      const spawnAngle = Math.random() * Math.PI * 2;
      const spawnDist = randRange(50, 160);
      const color = auth.color || PLAYER_COLORS[this.players.size % PLAYER_COLORS.length];

      // Compute catch-up level if joining an active higher-level raid
      let avgLevel = 1;
      if (this.players.size > 0) {
        let sum = 0;
        for (const p of this.players.values()) sum += p.level;
        avgLevel = Math.max(1, Math.floor(sum / this.players.size));
      }

      player = {
        id: playerId,
        token: auth.token,
        name: auth.name || 'Raider',
        color,
        ws,
        x: clamp(ARENA_W / 2 + Math.cos(spawnAngle) * spawnDist, 120, ARENA_W - 120),
        y: clamp(ARENA_H / 2 + Math.sin(spawnAngle) * spawnDist, 120, ARENA_H - 120),
        vx: 0,
        vy: 0,
        aim: 0,
        radius: 17,
        hp: 100,
        maxHp: 100,
        shield: 3.0,
        hitFlash: 0,
        downed: false,
        reviveProgress: 0,
        fireCooldown: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashDirX: 1,
        dashDirY: 0,
        ultCharge: 35,
        overdriveTimer: 0,
        weapon: 'carbine',
        mods: {
          overclock: 0,
          caliber: 0,
          multishot: 0,
          thrusters: 0,
          vampiric: 0,
          chain: 0,
          novadash: 0,
          drone: 0,
          critcore: 0,
          weaponBonus: 0,
        },
        droneAngle: Math.random() * Math.PI * 2,
        droneCooldown: 0,
        level: 1,
        xp: 0,
        xpNext: 70,
        pendingChoices: [],
        score: 0,
        kills: 0,
        bossDamage: 0,
        input: {
          mx: 0,
          my: 0,
          aim: 0,
          fire: false,
          dashRequested: false,
          ultRequested: false,
        },
      };

      // Offer catch-up upgrade cards if joining mid-raid
      const catchUp = Math.min(3, Math.max(0, avgLevel - 1));
      for (let i = 0; i < catchUp; i++) {
        player.level += 1;
        player.xpNext = Math.round(player.xpNext * 1.28);
        this.enqueueUpgradeOffer(player);
      }

      this.players.set(playerId, player);
    }

    this.sockets.set(ws, playerId);

    // Send welcome packet with static arena metadata, auth, and platform progress
    this.sendTo(ws, {
      type: 'welcome',
      id: player.id,
      auth: {
        player_id: player.id,
        token: player.token,
        name: player.name,
        color: player.color,
      },
      progress: ensured.progress,
      config: {
        arenaW: ARENA_W,
        arenaH: ARENA_H,
        pillars: PILLARS,
        weapons: WEAPONS,
      },
      bossRank: this.bossRank,
      bossDefeats: this.bossDefeats,
    });

    if (player.pendingChoices.length > 0) {
      this.sendUpgradeOffer(player);
    }

    // Start raid if arena was idle
    if (this.phase === 'idle') {
      this.startFreshRaid();
    } else {
      // Sync current goal progress for late joiner
      this.syncPlayerGoalProgress(player).catch(() => {});
    }

    this.queueEvent({
      kind: 'join',
      x: player.x,
      y: player.y,
      color: player.color,
      name: player.name,
    });
  }

  handleDisconnect(ws) {
    const playerId = this.sockets.get(ws);
    if (!playerId) return;
    this.sockets.delete(ws);

    const player = this.players.get(playerId);
    if (player && player.ws === ws) {
      this.players.delete(playerId);
    }

    // If arena becomes empty, cleanly reset to idle so next player gets a crisp start
    if (this.players.size === 0) {
      this.phase = 'idle';
      this.enemies = [];
      this.bullets = [];
      this.enemyBullets = [];
      this.drops = [];
      this.hazards = [];
      this.boss = null;
      this.spawnQueue = [];
      this.wave = 1;
      this.cycle = 1;
      this.wavesClearedThisCycle = 0;
    }
  }

  applyExternalRename(playerId, newName) {
    const clean = String(newName || '').trim().slice(0, 20);
    if (!playerId || !clean) return false;
    const player = this.players.get(playerId);
    if (!player) return false;
    player.name = clean;
    this.sendTo(player.ws, {
      type: 'auth_update',
      auth: {
        player_id: player.id,
        token: player.token,
        name: player.name,
        color: player.color,
      },
    });
    return true;
  }

  startFreshRaid() {
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.drops = [];
    this.hazards = [];
    this.boss = null;
    this.wave = 1;
    this.wavesClearedThisCycle = 0;
    this.phase = 'prep';
    this.phaseTimer = 1.6;
    this.syncAllGoalProgress();
  }

  beginWave(waveNum) {
    this.wave = waveNum;
    this.phase = 'wave';
    this.enemies = [];
    this.enemyBullets = [];
    this.hazards = [];
    this.spawnQueue = [];
    this.spawnTimer = 0.25;

    const pCount = Math.max(1, this.players.size);
    const scaleCount = 1 + (pCount - 1) * 0.42;

    const pushBatch = (type, count) => {
      const total = Math.max(1, Math.round(count * scaleCount));
      for (let i = 0; i < total; i++) this.spawnQueue.push(type);
    };

    if (waveNum === 1) {
      pushBatch('blob', 8);
      pushBatch('wisp', 6);
    } else if (waveNum === 2) {
      pushBatch('blob', 7);
      pushBatch('wisp', 6);
      pushBatch('spitter', 4);
      pushBatch('brute', 2);
    } else {
      pushBatch('blob', 6);
      pushBatch('wisp', 6);
      pushBatch('spitter', 4);
      pushBatch('stalker', 4);
      pushBatch('turret', 2);
      pushBatch('brute', 3);
    }

    // Shuffle spawn order for exciting pacing
    for (let i = this.spawnQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.spawnQueue[i], this.spawnQueue[j]] = [this.spawnQueue[j], this.spawnQueue[i]];
    }

    const titles = {
      1: ['WAVE 1 / 3', 'PROMPT SWARM'],
      2: ['WAVE 2 / 3', 'ENGAGEMENT SURGE'],
      3: ['WAVE 3 / 3', 'HALLUCINATION STORM — CLEAR FOR +1 VOTE'],
    };
    const [t, sub] = titles[waveNum] || [`WAVE ${waveNum}`, 'PURGE THE SLOP'];
    this.queueEvent({ kind: 'banner', text: t, sub, color: '#38f8ff' });
    this.syncAllGoalProgress();
  }

  beginBossIntro() {
    this.phase = 'boss_intro';
    this.phaseTimer = 2.6;
    this.enemies = [];
    this.enemyBullets = [];
    this.hazards = [];

    const arch = this.getBossArchetype();
    this.queueEvent({
      kind: 'boss_alarm',
      title: `RANK ${this.bossRank}: ${arch.title}`,
      sub: `${arch.subtitle} — SLAY FOR +1 IDEA PROPOSAL`,
      color: arch.color,
    });
  }

  getBossArchetype() {
    const idx = (this.bossRank - 1) % BOSS_ARCHETYPES.length;
    return BOSS_ARCHETYPES[idx];
  }

  spawnBoss() {
    this.phase = 'boss';
    this.wave = 4;
    const arch = this.getBossArchetype();
    const pCount = Math.max(1, this.players.size);
    const maxHp = Math.round(
      (1350 + (this.bossRank - 1) * 320 + (this.cycle - 1) * 180) *
      (1 + 0.55 * (pCount - 1))
    );

    for (const p of this.players.values()) {
      p.bossDamage = 0;
    }

    this.boss = {
      id: this.nextEntityId++,
      key: arch.key,
      title: `RANK ${this.bossRank} ${arch.title}`,
      color: arch.color,
      accent: arch.accent,
      core: arch.core,
      x: ARENA_W / 2,
      y: 280,
      vx: 0,
      vy: 0,
      radius: 56,
      hp: maxHp,
      maxHp,
      stage: 1,
      hitFlash: 0,
      angle: 0,
      spiralTimer: 0.5,
      spiralAngle: 0,
      burstTimer: 2.2,
      hazardTimer: 3.8,
      minionTimer: 6.5,
      moveTargetX: ARENA_W / 2,
      moveTargetY: 360,
      moveTimer: 2.0,
    };

    this.queueEvent({
      kind: 'shockwave',
      x: this.boss.x,
      y: this.boss.y,
      r: 220,
      color: arch.color,
    });
    this.syncAllGoalProgress();
  }

  spawnEnemy(typeKey, overridePos = null) {
    const tpl = ENEMY_TYPES[typeKey];
    if (!tpl) return null;

    let x, y;
    if (overridePos) {
      x = clamp(overridePos.x, 70, ARENA_W - 70);
      y = clamp(overridePos.y, 70, ARENA_H - 70);
    } else {
      // Spawn along arena edges away from players
      const edge = Math.floor(Math.random() * 4);
      if (edge === 0) {
        x = randRange(90, ARENA_W - 90);
        y = 75;
      } else if (edge === 1) {
        x = randRange(90, ARENA_W - 90);
        y = ARENA_H - 75;
      } else if (edge === 2) {
        x = 75;
        y = randRange(90, ARENA_H - 90);
      } else {
        x = ARENA_W - 75;
        y = randRange(90, ARENA_H - 90);
      }
    }

    const cycleMult = 1 + (this.cycle - 1) * 0.25 + (this.bossRank - 1) * 0.08;
    const hp = Math.round(tpl.hp * cycleMult);

    const enemy = {
      id: this.nextEntityId++,
      type: typeKey,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: tpl.radius,
      hp,
      maxHp: hp,
      speed: tpl.speed * (1 + Math.min(0.35, (this.cycle - 1) * 0.06)),
      damage: tpl.damage,
      score: tpl.score,
      xp: tpl.xp,
      color: tpl.color,
      accent: tpl.accent,
      splits: Boolean(tpl.splits),
      hitFlash: 0,
      aiTimer: randRange(0.4, 1.4),
      fireTimer: tpl.fireCooldown ? randRange(0.8, tpl.fireCooldown) : 99,
      phaseSeed: Math.random() * Math.PI * 2,
      blinkTelegraph: 0,
      blinkX: x,
      blinkY: y,
    };

    this.enemies.push(enemy);
    this.queueEvent({ kind: 'spawn', x, y, color: tpl.color, r: tpl.radius });
    return enemy;
  }

  step(dt) {
    this.time += dt;
    this.tickCount += 1;

    this.updatePhase(dt);
    this.updatePlayers(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateHazards(dt);
    this.updateBullets(dt);
    this.updateEnemyBullets(dt);
    this.updateDrops(dt);

    // Check full team wipe
    if (this.phase === 'wave' || this.phase === 'boss') {
      const aliveCount = [...this.players.values()].filter((p) => !p.downed).length;
      if (this.players.size > 0 && aliveCount === 0) {
        this.triggerTeamWipe();
      }
    }

    // Broadcast snapshots at SNAPSHOT_RATE
    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 1 / SNAPSHOT_RATE) {
      this.snapshotAccum = 0;
      this.broadcastSnapshot();
    }
  }

  updatePhase(dt) {
    if (this.phase === 'prep') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.beginWave(this.wave);
      }
      return;
    }

    if (this.phase === 'boss_intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.spawnBoss();
      }
      return;
    }

    if (this.phase === 'victory') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.cycle += 1;
        this.wave = 1;
        this.wavesClearedThisCycle = 0;
        this.phase = 'prep';
        this.phaseTimer = 1.6;
        this.syncAllGoalProgress();
      }
      return;
    }

    if (this.phase === 'wipe') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        // Reboot everyone with full HP and restart current wave/boss cleanly
        for (const p of this.players.values()) {
          p.downed = false;
          p.reviveProgress = 0;
          p.hp = p.maxHp;
          p.shield = 3.0;
          p.x = ARENA_W / 2 + randRange(-100, 100);
          p.y = ARENA_H / 2 + randRange(-80, 80);
        }
        if (this.wave >= 4) {
          this.beginBossIntro();
        } else {
          this.beginWave(this.wave);
        }
      }
      return;
    }

    if (this.phase === 'wave') {
      // Spawn enemies from queue with healthy cap
      const maxConcurrent = 14 + this.players.size * 4;
      if (this.spawnQueue.length > 0 && this.enemies.length < maxConcurrent) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const nextType = this.spawnQueue.shift();
          this.spawnEnemy(nextType);
          const cadence = Math.max(0.28, 0.72 - this.wave * 0.1 - this.players.size * 0.04);
          this.spawnTimer = cadence;
        }
      }

      // Check wave clear
      if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
        this.onWaveCleared();
      }
    }
  }

  onWaveCleared() {
    this.wavesClearedThisCycle = Math.min(3, this.wave);

    // Revive downed players & give wave recovery + upgrade offer
    for (const p of this.players.values()) {
      if (p.downed) {
        p.downed = false;
        p.reviveProgress = 0;
        p.hp = Math.round(p.maxHp * 0.6);
      } else {
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.38));
      }
      p.shield = Math.max(p.shield, 2.0);
      p.score += 150 * this.wave;
      this.enqueueUpgradeOffer(p);
    }

    if (this.wave < 3) {
      this.queueEvent({
        kind: 'banner',
        text: `WAVE ${this.wave} CLEARED!`,
        sub: 'CHOOSE AN UPGRADE — NEXT WAVE INCOMING',
        color: '#7cff6b',
      });
      this.wave += 1;
      this.phase = 'prep';
      this.phaseTimer = 3.2;
      this.syncAllGoalProgress();
    } else {
      // WAVE 3 CLEARED -> Grant Vote to all active players!
      this.queueEvent({
        kind: 'banner',
        text: 'WAVE 3 CLEARED! VOTE UNLOCKED',
        sub: 'WARNING: SLOP OVERLORD DETECTED',
        color: '#ffe066',
      });
      this.grantWaveVotes();
      this.beginBossIntro();
    }
  }

  triggerTeamWipe() {
    this.phase = 'wipe';
    this.phaseTimer = 2.6;
    this.enemies = [];
    this.enemyBullets = [];
    this.hazards = [];
    this.boss = null;
    this.spawnQueue = [];
    this.queueEvent({
      kind: 'banner',
      text: 'SYSTEM OVERRUN — REBOOTING RAID',
      sub: 'UPGRADES KEPT · RETRYING CURRENT STAGE',
      color: '#ff5e7e',
    });
  }

  async grantWaveVotes() {
    const players = [...this.players.values()];
    for (const p of players) {
      try {
        await platform.updateGoalProgress(p.id, 'Raid Wave', 3, 3);
        const res = await platform.grantVote(p.id, 'wave_clear');
        this.sendTo(p.ws, {
          type: 'reward',
          rewardType: 'vote',
          granted: res.granted,
          progress: res.progress,
          reason: 'Cleared Wave 3!',
        });
      } catch {
        // ignore network hiccup
      }
    }
  }

  async grantBossProposals(defeatedTitle) {
    const players = [...this.players.values()];
    for (const p of players) {
      try {
        const res = await platform.grantProposal(p.id, 'boss_kill');
        // Also ensure vote is attempted if they joined directly on boss wave
        let finalProgress = res.progress;
        if (!res.granted) {
          const v = await platform.grantVote(p.id, 'boss_kill');
          if (v.progress) finalProgress = v.progress;
          if (v.granted) {
            this.sendTo(p.ws, {
              type: 'reward',
              rewardType: 'vote',
              granted: true,
              progress: v.progress,
              reason: `Slayed ${defeatedTitle}!`,
            });
          }
        }
        this.sendTo(p.ws, {
          type: 'reward',
          rewardType: 'proposal',
          granted: res.granted,
          progress: finalProgress,
          reason: `Slayed ${defeatedTitle}!`,
        });
      } catch {
        // ignore
      }
    }
  }

  async syncPlayerGoalProgress(player) {
    if (!player) return;
    let label = 'Raid Wave';
    let current = this.wavesClearedThisCycle;
    let target = 3;
    if (this.boss) {
      label = `Overlord R${this.bossRank}`;
      current = Math.round(this.boss.maxHp - this.boss.hp);
      target = Math.round(this.boss.maxHp);
    }
    const progress = await platform.updateGoalProgress(player.id, label, current, target);
    if (progress) {
      this.sendTo(player.ws, { type: 'progress', progress });
    }
  }

  syncAllGoalProgress() {
    for (const p of this.players.values()) {
      this.syncPlayerGoalProgress(p).catch(() => {});
    }
  }

  updatePlayers(dt) {
    for (const p of this.players.values()) {
      if (p.shield > 0) p.shield = Math.max(0, p.shield - dt);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
      if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.overdriveTimer > 0) p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);

      p.aim = p.input.aim;

      if (p.downed) {
        p.vx *= 0.85;
        p.vy *= 0.85;
        // Check teammate revive proximity
        let helperNearby = false;
        for (const other of this.players.values()) {
          if (other.id !== p.id && !other.downed && distSq(p.x, p.y, other.x, other.y) <= 95 * 95) {
            helperNearby = true;
            break;
          }
        }
        // Only auto-reboot if at least one teammate is alive (otherwise wipe triggers)
        const rate = helperNearby ? 1 / 2.0 : 1 / 8.0;
        p.reviveProgress += dt * rate;
        if (p.reviveProgress >= 1) {
          p.downed = false;
          p.reviveProgress = 0;
          p.hp = Math.round(p.maxHp * 0.7);
          p.shield = 2.5;
          this.queueEvent({ kind: 'revive', x: p.x, y: p.y, color: '#6bff95', name: p.name });
        }
        continue;
      }

      // Ultimate Overdrive trigger
      if (p.input.ultRequested) {
        p.input.ultRequested = false;
        if (p.ultCharge >= 100) {
          this.triggerOverdrive(p);
        }
      }

      // Dash trigger
      if (p.input.dashRequested) {
        p.input.dashRequested = false;
        if (p.dashCooldown <= 0 && p.dashTimer <= 0) {
          const dx = p.input.mx || Math.cos(p.aim);
          const dy = p.input.my || Math.sin(p.aim);
          const len = Math.hypot(dx, dy) || 1;
          p.dashDirX = dx / len;
          p.dashDirY = dy / len;
          p.dashTimer = 0.16;
          p.dashCooldown = Math.max(0.45, 1.25 * Math.pow(0.78, p.mods.thrusters));
          this.queueEvent({ kind: 'dash', x: p.x, y: p.y, angle: Math.atan2(p.dashDirY, p.dashDirX), color: p.color });

          if (p.mods.novadash > 0) {
            this.triggerNovaDash(p);
          }
        }
      }

      // Movement
      const baseSpeed = 305 * (1 + p.mods.thrusters * 0.16) * (p.overdriveTimer > 0 ? 1.28 : 1);
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        const dashSpeed = baseSpeed * 3.1;
        p.vx = p.dashDirX * dashSpeed;
        p.vy = p.dashDirY * dashSpeed;
      } else {
        const targetVx = p.input.mx * baseSpeed;
        const targetVy = p.input.my * baseSpeed;
        const accel = 16;
        p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
        p.vy += (targetVy - p.vy) * Math.min(1, accel * dt);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this.resolveArenaCollision(p);

      // Firing
      if (p.input.fire && p.fireCooldown <= 0) {
        this.firePlayerWeapon(p);
      }

      // Orbital Drones
      if (p.mods.drone > 0) {
        p.droneAngle += dt * 2.5;
        p.droneCooldown -= dt;
        if (p.droneCooldown <= 0) {
          p.droneCooldown = 0.62;
          const count = Math.min(3, p.mods.drone);
          for (let i = 0; i < count; i++) {
            const ang = p.droneAngle + (i * Math.PI * 2) / count;
            const dx = p.x + Math.cos(ang) * 44;
            const dy = p.y + Math.sin(ang) * 44;
            const target = this.findNearestHostile(dx, dy, 520);
            if (target) {
              const a = Math.atan2(target.y - dy, target.x - dx);
              this.bullets.push({
                id: this.nextEntityId++,
                ownerId: p.id,
                x: dx,
                y: dy,
                vx: Math.cos(a) * 860,
                vy: Math.sin(a) * 860,
                damage: Math.round(14 * (1 + p.mods.caliber * 0.2)),
                radius: 4.5,
                life: 0.7,
                pierce: 0,
                bounces: 0,
                color: '#38f8ff',
                knockback: 35,
                weapon: 'drone',
                hitIds: new Set(),
              });
            }
          }
        }
      }
    }
  }

  triggerOverdrive(p) {
    p.ultCharge = 0;
    p.overdriveTimer = 5.5;
    p.shield = Math.max(p.shield, 1.5);
    p.hp = Math.min(p.maxHp, p.hp + 20);

    const blastR = 290;
    // Erase nearby enemy bullets
    this.enemyBullets = this.enemyBullets.filter((b) => distSq(b.x, b.y, p.x, p.y) > blastR * blastR);

    // Massive radial blast damage
    for (const e of [...this.enemies]) {
      if (!e || e.hp <= 0) continue;
      if (distSq(e.x, e.y, p.x, p.y) <= (blastR + e.radius) ** 2) {
        this.damageEnemy(e, 145 * (1 + p.mods.caliber * 0.25), p, true);
      }
    }
    if (this.boss && distSq(this.boss.x, this.boss.y, p.x, p.y) <= (blastR + this.boss.radius) ** 2) {
      this.damageBoss(180 * (1 + p.mods.caliber * 0.25), p, true);
    }

    this.queueEvent({
      kind: 'overdrive',
      x: p.x,
      y: p.y,
      r: blastR,
      color: '#ffe066',
      name: p.name,
    });
  }

  triggerNovaDash(p) {
    const r = 130 + p.mods.novadash * 35;
    const dmg = 38 * p.mods.novadash;
    this.enemyBullets = this.enemyBullets.filter((b) => distSq(b.x, b.y, p.x, p.y) > r * r);
    for (const e of [...this.enemies]) {
      if (!e || e.hp <= 0) continue;
      if (distSq(e.x, e.y, p.x, p.y) <= (r + e.radius) ** 2) {
        this.damageEnemy(e, dmg, p, false);
      }
    }
    if (this.boss && distSq(this.boss.x, this.boss.y, p.x, p.y) <= (r + this.boss.radius) ** 2) {
      this.damageBoss(dmg, p, false);
    }
    this.queueEvent({ kind: 'shockwave', x: p.x, y: p.y, r, color: '#ff9f43' });
  }

  firePlayerWeapon(p) {
    const w = WEAPONS[p.weapon] || WEAPONS.carbine;
    const fireRateMult = (1 + p.mods.overclock * 0.22) * (p.overdriveTimer > 0 ? 1.65 : 1);
    p.fireCooldown = 1 / (w.fireRate * fireRateMult);

    const dmgMult = 1 + p.mods.caliber * 0.26 + p.mods.weaponBonus * 0.18;
    const totalPellets = w.pellets + p.mods.multishot;
    const spreadTotal = w.spread + (p.mods.multishot > 0 && w.pellets === 1 ? 0.12 : 0);

    const muzzleX = p.x + Math.cos(p.aim) * 22;
    const muzzleY = p.y + Math.sin(p.aim) * 22;

    for (let i = 0; i < totalPellets; i++) {
      let angleOffset = 0;
      if (totalPellets > 1) {
        const t = i / (totalPellets - 1) - 0.5;
        angleOffset = t * spreadTotal + randRange(-0.02, 0.02);
      } else {
        angleOffset = randRange(-w.spread, w.spread);
      }
      const a = p.aim + angleOffset;
      const isCrit = Math.random() < 0.08 + p.mods.critcore * 0.18;
      const dmg = Math.round(w.damage * dmgMult * (isCrit ? 2.1 : 1));

      this.bullets.push({
        id: this.nextEntityId++,
        ownerId: p.id,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(a) * w.speed,
        vy: Math.sin(a) * w.speed,
        damage: dmg,
        crit: isCrit,
        radius: w.radius + p.mods.caliber * 0.6,
        life: w.life,
        pierce: w.pierce,
        bounces: w.bounces,
        color: isCrit ? '#ffe066' : w.color,
        knockback: w.knockback,
        weapon: w.id,
        hitIds: new Set(),
      });
    }

    this.queueEvent({
      kind: 'shoot',
      x: muzzleX,
      y: muzzleY,
      angle: p.aim,
      weapon: w.id,
      color: w.color,
      ownerId: p.id,
    });
  }

  resolveArenaCollision(ent) {
    const pad = ent.radius + 14;
    ent.x = clamp(ent.x, pad, ARENA_W - pad);
    ent.y = clamp(ent.y, pad, ARENA_H - pad);

    for (const pil of PILLARS) {
      const dx = ent.x - pil.x;
      const dy = ent.y - pil.y;
      const minD = ent.radius + pil.r;
      const dSq = dx * dx + dy * dy;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      }
    }
  }

  findNearestLivingPlayer(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.players.values()) {
      if (p.downed) continue;
      const d = distSq(x, y, p.x, p.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  findNearestHostile(x, y, maxRange = 9999) {
    let best = null;
    let bestD = maxRange * maxRange;
    for (const e of this.enemies) {
      const d = distSq(x, y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (this.boss) {
      const d = distSq(x, y, this.boss.x, this.boss.y);
      if (d < bestD) {
        best = this.boss;
      }
    }
    return best;
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      const target = this.findNearestLivingPlayer(e.x, e.y);
      if (!target) continue;

      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;

      if (e.type === 'wisp') {
        const weave = Math.sin(this.time * 5.2 + e.phaseSeed) * 0.85;
        const px = -ny * weave;
        const py = nx * weave;
        e.vx += ((nx + px) * e.speed - e.vx) * Math.min(1, 6 * dt);
        e.vy += ((ny + py) * e.speed - e.vy) * Math.min(1, 6 * dt);
      } else if (e.type === 'spitter') {
        const desired = d > 330 ? 1 : d < 210 ? -0.7 : 0;
        const strafe = Math.sin(this.time * 2 + e.phaseSeed) * 0.55;
        e.vx += ((nx * desired - ny * strafe) * e.speed - e.vx) * Math.min(1, 5 * dt);
        e.vy += ((ny * desired + nx * strafe) * e.speed - e.vy) * Math.min(1, 5 * dt);
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && d < 620) {
          e.fireTimer = 2.05;
          const a = Math.atan2(dy, dx);
          this.spawnEnemyBullet(e.x, e.y, a, 320, 12, 8, '#ffbe0b');
        }
      } else if (e.type === 'turret') {
        e.vx *= 0.88;
        e.vy *= 0.88;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 2.4;
          const base = this.time * 0.9 + e.phaseSeed;
          for (let k = 0; k < 6; k++) {
            this.spawnEnemyBullet(e.x, e.y, base + (k * Math.PI * 2) / 6, 250, 12, 7.5, '#ff595e');
          }
        }
      } else if (e.type === 'stalker') {
        if (e.blinkTelegraph > 0) {
          e.blinkTelegraph -= dt;
          e.vx *= 0.8;
          e.vy *= 0.8;
          if (e.blinkTelegraph <= 0) {
            this.queueEvent({ kind: 'blink', x1: e.x, y1: e.y, x2: e.blinkX, y2: e.blinkY, color: '#00f5d4' });
            e.x = e.blinkX;
            e.y = e.blinkY;
            this.resolveArenaCollision(e);
            e.aiTimer = 2.6;
          }
        } else {
          e.vx += (nx * e.speed - e.vx) * Math.min(1, 6 * dt);
          e.vy += (ny * e.speed - e.vy) * Math.min(1, 6 * dt);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0 && d > 170 && d < 560) {
            e.blinkTelegraph = 0.55;
            const ang = Math.atan2(dy, dx) + randRange(-0.4, 0.4);
            e.blinkX = clamp(target.x - Math.cos(ang) * 115, 70, ARENA_W - 70);
            e.blinkY = clamp(target.y - Math.sin(ang) * 115, 70, ARENA_H - 70);
          }
        }
      } else if (e.type === 'brute') {
        e.aiTimer -= dt;
        const speedMult = e.aiTimer < 0.7 ? 2.15 : 1.0;
        if (e.aiTimer <= 0) e.aiTimer = 3.2;
        e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, 4.5 * dt);
        e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, 4.5 * dt);
      } else {
        // Blob & miniblob
        e.vx += (nx * e.speed - e.vx) * Math.min(1, 6 * dt);
        e.vy += (ny * e.speed - e.vy) * Math.min(1, 6 * dt);
      }

      // Soft separation between enemies
      for (let j = i - 1; j >= 0; j--) {
        const o = this.enemies[j];
        const sdx = e.x - o.x;
        const sdy = e.y - o.y;
        const minD = e.radius + o.radius;
        const dSq = sdx * sdx + sdy * sdy;
        if (dSq < minD * minD && dSq > 0.01) {
          const sd = Math.sqrt(dSq);
          const push = (minD - sd) * 2.2;
          const px = (sdx / sd) * push * dt;
          const py = (sdy / sd) * push * dt;
          e.x += px;
          e.y += py;
          o.x -= px;
          o.y -= py;
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      this.resolveArenaCollision(e);

      // Contact damage against living players
      for (const p of this.players.values()) {
        if (p.downed || p.shield > 0 || p.dashTimer > 0) continue;
        const minR = e.radius + p.radius - 3;
        if (distSq(e.x, e.y, p.x, p.y) <= minR * minR) {
          this.damagePlayer(p, e.damage, e.x, e.y);
        }
      }
    }
  }

  updateBoss(dt) {
    const b = this.boss;
    if (!b) return;

    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.angle += dt * (b.stage === 3 ? 2.4 : b.stage === 2 ? 1.5 : 0.9);

    // Stage transitions
    const hpRatio = b.hp / b.maxHp;
    if (hpRatio <= 0.6 && b.stage === 1) {
      b.stage = 2;
      this.queueEvent({
        kind: 'banner',
        text: `${b.title} — PHASE 2!`,
        sub: 'METEOR SLOP & OVERCLOCKED VOLLEYS',
        color: b.accent,
      });
      this.queueEvent({ kind: 'shockwave', x: b.x, y: b.y, r: 280, color: b.accent });
      this.spawnDrop(b.x + randRange(-90, 90), b.y + 80, 'medkit');
    } else if (hpRatio <= 0.3 && b.stage === 2) {
      b.stage = 3;
      this.queueEvent({
        kind: 'banner',
        text: `${b.title} — CORE EXPOSED!`,
        sub: '1.25× DAMAGE · FINISH IT!',
        color: '#ffe066',
      });
      this.queueEvent({ kind: 'shockwave', x: b.x, y: b.y, r: 340, color: '#ffe066' });
      this.spawnDrop(b.x - 90, b.y + 70, 'medkit');
      this.spawnDrop(b.x + 90, b.y + 70, 'medkit');
    }

    // Tactical glide movement
    b.moveTimer -= dt;
    if (b.moveTimer <= 0) {
      b.moveTimer = b.stage === 3 ? 2.1 : 3.0;
      const target = this.findNearestLivingPlayer(b.x, b.y);
      if (target) {
        const ang = Math.atan2(target.y - b.y, target.x - b.x) + randRange(-0.9, 0.9);
        b.moveTargetX = clamp(b.x + Math.cos(ang) * 320, 220, ARENA_W - 220);
        b.moveTargetY = clamp(b.y + Math.sin(ang) * 260, 200, ARENA_H - 200);
      }
    }
    const mdx = b.moveTargetX - b.x;
    const mdy = b.moveTargetY - b.y;
    const md = Math.hypot(mdx, mdy) || 1;
    const bSpeed = b.stage === 3 ? 165 : b.stage === 2 ? 130 : 95;
    if (md > 18) {
      b.vx += ((mdx / md) * bSpeed - b.vx) * Math.min(1, 3 * dt);
      b.vy += ((mdy / md) * bSpeed - b.vy) * Math.min(1, 3 * dt);
    } else {
      b.vx *= 0.9;
      b.vy *= 0.9;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    this.resolveArenaCollision(b);

    // Attack 1: Rotating spiral slop orbs
    b.spiralTimer -= dt;
    if (b.spiralTimer <= 0) {
      b.spiralTimer = b.stage === 3 ? 0.2 : b.stage === 2 ? 0.28 : 0.36;
      b.spiralAngle += b.stage === 3 ? 0.34 : 0.28;
      const arms = b.stage === 3 ? 4 : b.stage === 2 ? 3 : 2;
      for (let i = 0; i < arms; i++) {
        const a = b.spiralAngle + (i * Math.PI * 2) / arms;
        this.spawnEnemyBullet(b.x + Math.cos(a) * 44, b.y + Math.sin(a) * 44, a, 275 + b.stage * 22, 13, 8.5, b.color);
      }
    }

    // Attack 2: Aimed fan or radial ring burst
    b.burstTimer -= dt;
    if (b.burstTimer <= 0) {
      b.burstTimer = b.stage === 3 ? 2.4 : b.stage === 2 ? 3.0 : 3.6;
      const target = this.findNearestLivingPlayer(b.x, b.y);
      if (target) {
        const baseA = Math.atan2(target.y - b.y, target.x - b.x);
        const count = b.stage === 1 ? 5 : 12;
        if (b.stage === 1) {
          for (let i = -2; i <= 2; i++) {
            this.spawnEnemyBullet(b.x, b.y, baseA + i * 0.16, 355, 14, 9, b.accent);
          }
        } else {
          for (let i = 0; i < count; i++) {
            this.spawnEnemyBullet(b.x, b.y, baseA + (i * Math.PI * 2) / count, 315, 14, 8.5, b.accent);
          }
        }
      }
    }

    // Attack 3 (Stage 2+): Telegraphed Slop Meteor Hazards under players
    if (b.stage >= 2) {
      b.hazardTimer -= dt;
      if (b.hazardTimer <= 0) {
        b.hazardTimer = b.stage === 3 ? 2.6 : 3.8;
        const targets = [...this.players.values()].filter((p) => !p.downed);
        const count = Math.min(4, Math.max(2, targets.length + (b.stage === 3 ? 1 : 0)));
        for (let i = 0; i < count; i++) {
          const tp = targets[i % Math.max(1, targets.length)];
          const hx = tp ? clamp(tp.x + randRange(-85, 85), 90, ARENA_W - 90) : randRange(200, ARENA_W - 200);
          const hy = tp ? clamp(tp.y + randRange(-85, 85), 90, ARENA_H - 90) : randRange(200, ARENA_H - 200);
          this.hazards.push({
            id: this.nextEntityId++,
            x: hx,
            y: hy,
            radius: 78,
            timer: 1.15,
            maxTimer: 1.15,
            damage: 24,
            color: b.accent,
          });
        }
      }
    }

    // Attack 4: Periodic minion pods (keeps XP/vampiric/ult economy flowing!)
    b.minionTimer -= dt;
    if (b.minionTimer <= 0 && this.enemies.length < 6) {
      b.minionTimer = 7.5;
      const minionCount = Math.min(3, 1 + Math.floor(this.players.size / 2));
      for (let i = 0; i < minionCount; i++) {
        const a = Math.random() * Math.PI * 2;
        this.spawnEnemy(i === 0 ? 'wisp' : 'miniblob', {
          x: b.x + Math.cos(a) * 95,
          y: b.y + Math.sin(a) * 95,
        });
      }
    }

    // Contact damage
    for (const p of this.players.values()) {
      if (p.downed || p.shield > 0 || p.dashTimer > 0) continue;
      const minR = b.radius + p.radius - 4;
      if (distSq(b.x, b.y, p.x, p.y) <= minR * minR) {
        this.damagePlayer(p, 22, b.x, b.y);
      }
    }

    // Throttled live boss HP progress bar sync to platform
    const now = Date.now();
    if (now - this.lastBossProgressSync > 1800) {
      this.lastBossProgressSync = now;
      this.syncAllGoalProgress();
    }
    if (now - this.lastBossPersist > 6000) {
      this.lastBossPersist = now;
      platform.saveBoss({
        rank: this.bossRank,
        hp: b.hp,
        max_hp: b.maxHp,
        defeats: this.bossDefeats,
      }, false).catch(() => {});
    }
  }

  updateHazards(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer -= dt;
      if (h.timer <= 0) {
        this.hazards.splice(i, 1);
        this.queueEvent({ kind: 'meteor', x: h.x, y: h.y, r: h.radius, color: h.color });
        for (const p of this.players.values()) {
          if (p.downed || p.shield > 0 || p.dashTimer > 0) continue;
          if (distSq(p.x, p.y, h.x, h.y) <= (h.radius + p.radius - 8) ** 2) {
            this.damagePlayer(p, h.damage, h.x, h.y);
          }
        }
      }
    }
  }

  spawnEnemyBullet(x, y, angle, speed, damage, radius, color) {
    if (this.enemyBullets.length > 260) return;
    this.enemyBullets.push({
      id: this.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage,
      radius,
      life: 4.5,
      color,
    });
  }

  updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Arena walls
      let hitWall = false;
      if (b.x < 18 || b.x > ARENA_W - 18) {
        if (b.bounces > 0) {
          b.vx = -b.vx;
          b.x = clamp(b.x, 18, ARENA_W - 18);
          b.bounces -= 1;
          this.queueEvent({ kind: 'spark', x: b.x, y: b.y, color: b.color });
        } else {
          hitWall = true;
        }
      }
      if (b.y < 18 || b.y > ARENA_H - 18) {
        if (b.bounces > 0) {
          b.vy = -b.vy;
          b.y = clamp(b.y, 18, ARENA_H - 18);
          b.bounces -= 1;
          this.queueEvent({ kind: 'spark', x: b.x, y: b.y, color: b.color });
        } else {
          hitWall = true;
        }
      }
      if (hitWall) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Pillars
      let removed = false;
      for (const pil of PILLARS) {
        const dx = b.x - pil.x;
        const dy = b.y - pil.y;
        const minD = pil.r + b.radius;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD) {
          if (b.bounces > 0) {
            const d = Math.sqrt(dSq) || 1;
            const nx = dx / d;
            const ny = dy / d;
            const dot = b.vx * nx + b.vy * ny;
            b.vx -= 2 * dot * nx;
            b.vy -= 2 * dot * ny;
            b.x = pil.x + nx * (minD + 2);
            b.y = pil.y + ny * (minD + 2);
            b.bounces -= 1;
            this.queueEvent({ kind: 'spark', x: b.x, y: b.y, color: b.color });
          } else {
            this.queueEvent({ kind: 'spark', x: b.x, y: b.y, color: b.color });
            this.bullets.splice(i, 1);
            removed = true;
          }
          break;
        }
      }
      if (removed) continue;

      const owner = this.players.get(b.ownerId);

      // Hit Boss
      if (this.boss && !b.hitIds.has(this.boss.id)) {
        const minD = this.boss.radius + b.radius;
        if (distSq(b.x, b.y, this.boss.x, this.boss.y) <= minD * minD) {
          b.hitIds.add(this.boss.id);
          this.damageBoss(b.damage, owner, Boolean(b.crit));
          this.queueEvent({ kind: 'hit', x: b.x, y: b.y, dmg: b.damage, crit: Boolean(b.crit), color: b.color });
          if (b.pierce > 0) {
            b.pierce -= 1;
          } else {
            this.bullets.splice(i, 1);
            continue;
          }
        }
      }

      // Hit Enemies (iterate snapshot: damageEnemy/chainLightning can splice or spawn multiple enemies)
      for (const e of [...this.enemies]) {
        if (!e || e.hp <= 0 || b.hitIds.has(e.id)) continue;
        const minD = e.radius + b.radius;
        if (distSq(b.x, b.y, e.x, e.y) <= minD * minD) {
          b.hitIds.add(e.id);
          // Apply knockback
          const bLen = Math.hypot(b.vx, b.vy) || 1;
          e.vx += (b.vx / bLen) * b.knockback;
          e.vy += (b.vy / bLen) * b.knockback;

          this.damageEnemy(e, b.damage, owner, Boolean(b.crit));
          this.queueEvent({ kind: 'hit', x: b.x, y: b.y, dmg: b.damage, crit: Boolean(b.crit), color: b.color });

          // Chain Static lightning proc
          if (owner && owner.mods.chain > 0) {
            this.triggerChainLightning(e, owner, Math.round(b.damage * (0.35 + owner.mods.chain * 0.15)));
          }

          if (b.pierce > 0) {
            b.pierce -= 1;
          } else {
            const bIdx = this.bullets.indexOf(b);
            if (bIdx !== -1) this.bullets.splice(bIdx, 1);
            break;
          }
        }
      }
    }
  }

  triggerChainLightning(sourceEnemy, owner, chainDmg) {
    let jumps = Math.min(3, owner.mods.chain);
    let fromX = sourceEnemy.x;
    let fromY = sourceEnemy.y;
    const hit = new Set([sourceEnemy.id]);
    for (let k = 0; k < jumps; k++) {
      let best = null;
      let bestD = 210 * 210;
      for (const e of this.enemies) {
        if (hit.has(e.id) || e.hp <= 0) continue;
        const d = distSq(fromX, fromY, e.x, e.y);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (!best) break;
      hit.add(best.id);
      this.queueEvent({ kind: 'arc', x1: fromX, y1: fromY, x2: best.x, y2: best.y, color: '#a78bfa' });
      fromX = best.x;
      fromY = best.y;
      this.damageEnemy(best, chainDmg, owner, false);
    }
  }

  updateEnemyBullets(dt) {
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.life <= 0 || b.x < 16 || b.x > ARENA_W - 16 || b.y < 16 || b.y > ARENA_H - 16) {
        this.enemyBullets.splice(i, 1);
        continue;
      }

      // Blocked by cover pillars!
      let blocked = false;
      for (const pil of PILLARS) {
        const minD = pil.r + b.radius;
        if (distSq(b.x, b.y, pil.x, pil.y) < minD * minD) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        this.enemyBullets.splice(i, 1);
        continue;
      }

      for (const p of this.players.values()) {
        if (p.downed || p.shield > 0 || p.dashTimer > 0) continue;
        const minD = p.radius + b.radius - 3;
        if (distSq(b.x, b.y, p.x, p.y) <= minD * minD) {
          this.damagePlayer(p, b.damage, b.x, b.y);
          this.enemyBullets.splice(i, 1);
          break;
        }
      }
    }
  }

  damagePlayer(p, dmg, srcX, srcY) {
    p.hp = Math.max(0, p.hp - dmg);
    p.hitFlash = 0.25;
    p.shield = 0.48; // brief i-frames to prevent instant melt
    const ang = Math.atan2(p.y - srcY, p.x - srcX);
    p.vx += Math.cos(ang) * 240;
    p.vy += Math.sin(ang) * 240;
    this.queueEvent({ kind: 'player_hit', id: p.id, x: p.x, y: p.y, dmg });

    if (p.hp <= 0) {
      p.downed = true;
      p.reviveProgress = 0;
      this.queueEvent({ kind: 'player_down', id: p.id, x: p.x, y: p.y, name: p.name });
    }
  }

  damageEnemy(e, dmg, owner, isCrit) {
    if (e.hp <= 0) return;
    e.hp -= dmg;
    e.hitFlash = 0.12;
    if (owner) {
      owner.ultCharge = Math.min(100, owner.ultCharge + (isCrit ? 1.8 : 1.0) * (1 + owner.mods.critcore * 0.35));
    }

    if (e.hp <= 0) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);

      this.queueEvent({
        kind: 'splat',
        x: e.x,
        y: e.y,
        r: e.radius,
        color: e.color,
      });

      if (owner) {
        owner.kills += 1;
        owner.score += e.score;
        if (owner.mods.vampiric > 0 && !owner.downed) {
          owner.hp = Math.min(owner.maxHp, owner.hp + 2 + owner.mods.vampiric * 2);
        }
      }

      // Split big blobs into 2 mini blobs
      if (e.splits && this.enemies.length < 35) {
        this.spawnEnemy('miniblob', { x: e.x - 16, y: e.y + randRange(-12, 12) });
        this.spawnEnemy('miniblob', { x: e.x + 16, y: e.y + randRange(-12, 12) });
      }

      // Drop Clean-Data XP Shard
      this.spawnDrop(e.x, e.y, 'xp', e.xp);

      // Chance for medkit from tougher enemies
      if ((e.type === 'brute' || e.type === 'turret' || e.type === 'spitter') && Math.random() < 0.28) {
        this.spawnDrop(e.x + randRange(-18, 18), e.y + randRange(-18, 18), 'medkit');
      }
    }
  }

  damageBoss(rawDmg, owner, isCrit) {
    const b = this.boss;
    if (!b || b.hp <= 0) return;
    const dmg = Math.round(rawDmg * (b.stage === 3 ? 1.25 : 1));
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 0.09;

    if (owner) {
      owner.bossDamage += dmg;
      owner.score += Math.round(dmg * 0.4);
      owner.ultCharge = Math.min(100, owner.ultCharge + (isCrit ? 1.5 : 0.8) * (1 + owner.mods.critcore * 0.35));
    }

    if (b.hp <= 0) {
      this.onBossDefeated(b);
    }
  }

  onBossDefeated(b) {
    const defeatedTitle = b.title;
    this.boss = null;
    this.enemies = [];
    this.enemyBullets = [];
    this.hazards = [];
    this.phase = 'victory';
    this.phaseTimer = 5.2;

    this.bossRank += 1;
    this.bossDefeats += 1;

    const nextMaxHp = 1350 + (this.bossRank - 1) * 320;
    platform.saveBoss({
      rank: this.bossRank,
      hp: nextMaxHp,
      max_hp: nextMaxHp,
      defeats: this.bossDefeats,
    }, true).catch(() => {});

    this.queueEvent({ kind: 'boss_death', x: b.x, y: b.y, color: b.color, accent: b.accent });
    this.queueEvent({
      kind: 'banner',
      text: `${defeatedTitle} PURGED!`,
      sub: `IDEA PROPOSAL UNLOCKED · NEXT BOSS: RANK ${this.bossRank}`,
      color: '#ffe066',
    });

    for (const p of this.players.values()) {
      p.downed = false;
      p.reviveProgress = 0;
      p.hp = p.maxHp;
      p.shield = 3.0;
      p.score += 1000;
      this.enqueueUpgradeOffer(p);
    }

    // Drop celebratory XP burst
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      this.spawnDrop(b.x + Math.cos(a) * 65, b.y + Math.sin(a) * 65, 'xp', 30);
    }

    this.grantBossProposals(defeatedTitle);
  }

  spawnDrop(x, y, kind, value = 16) {
    if (this.drops.length > 90) this.drops.shift();
    this.drops.push({
      id: this.nextEntityId++,
      x: clamp(x, 40, ARENA_W - 40),
      y: clamp(y, 40, ARENA_H - 40),
      kind,
      value,
      life: 20,
    });
  }

  updateDrops(dt) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.drops.splice(i, 1);
        continue;
      }

      // Find nearest living player for magnet pull
      let nearest = null;
      let bestDist = 175 * 175;
      for (const p of this.players.values()) {
        if (p.downed) continue;
        if (d.kind === 'medkit' && p.hp >= p.maxHp) continue;
        const dd = distSq(d.x, d.y, p.x, p.y);
        if (dd < bestDist) {
          bestDist = dd;
          nearest = p;
        }
      }

      if (nearest) {
        const dx = nearest.x - d.x;
        const dy = nearest.y - d.y;
        const len = Math.hypot(dx, dy) || 1;
        if (len < nearest.radius + 14) {
          if (d.kind === 'xp') {
            this.grantPlayerXp(nearest, d.value);
            nearest.ultCharge = Math.min(100, nearest.ultCharge + 5);
            this.queueEvent({ kind: 'pickup_xp', x: d.x, y: d.y, ownerId: nearest.id });
          } else if (d.kind === 'medkit') {
            nearest.hp = Math.min(nearest.maxHp, nearest.hp + 34);
            this.queueEvent({ kind: 'pickup_heal', x: d.x, y: d.y, ownerId: nearest.id });
          }
          this.drops.splice(i, 1);
          continue;
        }
        const pullSpeed = 420;
        d.x += (dx / len) * pullSpeed * dt;
        d.y += (dy / len) * pullSpeed * dt;
      }
    }
  }

  grantPlayerXp(p, amount) {
    p.xp += amount;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level += 1;
      p.xpNext = Math.round(p.xpNext * 1.28 + 18);
      p.maxHp += 6;
      p.hp = Math.min(p.maxHp, p.hp + 15);
      this.enqueueUpgradeOffer(p);
      this.queueEvent({ kind: 'levelup', x: p.x, y: p.y, ownerId: p.id, level: p.level });
    }
  }

  enqueueUpgradeOffer(p) {
    if (p.pendingChoices.length >= 3) return;
    const pool = UPGRADES.filter((u) => {
      if (u.id === 'drone' && p.mods.drone >= 3) return false;
      if (u.id === 'multishot' && p.mods.multishot >= 3) return false;
      return true;
    });

    // Guarantee at most 1 weapon card per offer so mods shine
    const weapons = pool.filter((u) => u.kind === 'weapon');
    const mods = pool.filter((u) => u.kind === 'mod');
    const picks = [];

    if (Math.random() < 0.55 && weapons.length > 0) {
      picks.push(pickRandom(weapons));
    }
    const shuffledMods = [...mods].sort(() => Math.random() - 0.5);
    for (const m of shuffledMods) {
      if (picks.length >= 3) break;
      picks.push(m);
    }

    p.pendingChoices.push(picks);
    if (p.pendingChoices.length === 1) {
      this.sendUpgradeOffer(p);
    }
  }

  sendUpgradeOffer(p) {
    const current = p.pendingChoices[0] || null;
    this.sendTo(p.ws, {
      type: 'upgrade_offer',
      choices: current,
      queued: p.pendingChoices.length,
    });
  }

  applyUpgradeChoice(p, choiceId) {
    const current = p.pendingChoices[0];
    if (!current) return;
    const chosen = current.find((c) => c.id === choiceId);
    if (!chosen) return;

    p.pendingChoices.shift();

    if (chosen.kind === 'weapon') {
      if (p.weapon === chosen.weapon) {
        p.mods.weaponBonus += 1;
      } else {
        p.weapon = chosen.weapon;
      }
    } else if (chosen.id === 'vampiric') {
      p.mods.vampiric += 1;
      p.maxHp += 25;
      p.hp = Math.min(p.maxHp, p.hp + 35);
    } else if (chosen.id in p.mods) {
      p.mods[chosen.id] += 1;
    }

    this.queueEvent({ kind: 'upgrade_picked', x: p.x, y: p.y, color: chosen.color, ownerId: p.id, title: chosen.title });
    this.sendUpgradeOffer(p);
  }

  broadcastSnapshot() {
    const playersArr = [];
    for (const p of this.players.values()) {
      playersArr.push({
        id: p.id,
        name: p.name,
        color: p.color,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        aim: Math.round(p.aim * 100) / 100,
        hp: Math.round(p.hp),
        maxHp: p.maxHp,
        shield: p.shield > 0 ? 1 : 0,
        hitFlash: p.hitFlash > 0 ? 1 : 0,
        dashing: p.dashTimer > 0 ? 1 : 0,
        dashCd: Math.round(p.dashCooldown * 100) / 100,
        downed: p.downed ? 1 : 0,
        revive: Math.round(p.reviveProgress * 100) / 100,
        ult: Math.round(p.ultCharge),
        overdrive: p.overdriveTimer > 0 ? Math.round(p.overdriveTimer * 10) / 10 : 0,
        weapon: p.weapon,
        level: p.level,
        xp: p.xp,
        xpNext: p.xpNext,
        score: p.score,
        kills: p.kills,
        drones: Math.min(3, p.mods.drone),
        droneAngle: Math.round(p.droneAngle * 100) / 100,
        mods: p.mods,
      });
    }

    const enemiesArr = this.enemies.map((e) => ({
      id: e.id,
      t: e.type,
      x: Math.round(e.x),
      y: Math.round(e.y),
      r: e.radius,
      hp: Math.round(e.hp),
      mhp: e.maxHp,
      c: e.color,
      ac: e.accent,
      f: e.hitFlash > 0 ? 1 : 0,
      bt: e.blinkTelegraph > 0 ? 1 : 0,
      bx: Math.round(e.blinkX),
      by: Math.round(e.blinkY),
    }));

    const bulletsArr = this.bullets.map((b) => ({
      x: Math.round(b.x),
      y: Math.round(b.y),
      vx: Math.round(b.vx),
      vy: Math.round(b.vy),
      r: Math.round(b.radius * 10) / 10,
      c: b.color,
      w: b.weapon,
    }));

    const eBulletsArr = this.enemyBullets.map((b) => ({
      x: Math.round(b.x),
      y: Math.round(b.y),
      r: b.radius,
      c: b.color,
    }));

    const dropsArr = this.drops.map((d) => ({
      x: Math.round(d.x),
      y: Math.round(d.y),
      k: d.kind,
    }));

    const hazardsArr = this.hazards.map((h) => ({
      x: Math.round(h.x),
      y: Math.round(h.y),
      r: h.radius,
      p: Math.round((1 - h.timer / h.maxTimer) * 100) / 100,
      c: h.color,
    }));

    const bossSnap = this.boss
      ? {
          id: this.boss.id,
          key: this.boss.key,
          title: this.boss.title,
          x: Math.round(this.boss.x),
          y: Math.round(this.boss.y),
          r: this.boss.radius,
          hp: Math.round(this.boss.hp),
          maxHp: this.boss.maxHp,
          stage: this.boss.stage,
          angle: Math.round(this.boss.angle * 100) / 100,
          color: this.boss.color,
          accent: this.boss.accent,
          core: this.boss.core,
          f: this.boss.hitFlash > 0 ? 1 : 0,
        }
      : null;

    const payload = {
      type: 'state',
      t: Math.round(this.time * 100) / 100,
      phase: this.phase,
      wave: this.wave,
      cycle: this.cycle,
      remaining: this.spawnQueue.length + this.enemies.length,
      bossRank: this.bossRank,
      bossDefeats: this.bossDefeats,
      players: playersArr,
      enemies: enemiesArr,
      bullets: bulletsArr,
      eBullets: eBulletsArr,
      drops: dropsArr,
      hazards: hazardsArr,
      boss: bossSnap,
      events: this.events,
    };

    this.events = [];
    this.broadcast(payload);
  }
}
