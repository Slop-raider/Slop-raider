// Deterministic river physics simulation.
// Shared identically by browser and server for exact replay validation.

import {
  WORLD_W, SEA_Y, ROCKS, TRICKLES, SHEEP, LANDMARKS, FLOTSAM_SPAWNS,
  clamp, lerp, bedAt, terrainGradientX, rockAt, decodeBeds, defaultVillages,
} from './valley.mjs';

export const DT = 1 / 30; // 30 Hz fixed simulation step
export const MAX_TICKS = 30 * 240; // Safety ceiling: 4 minutes

export function createRun(valley) {
  const beds = valley?.beds ? decodeBeds(valley.beds) : null;
  const villages = (valley?.villages || defaultVillages()).map((v) => ({ ...v, flooded: false, spared: false }));
  const bridges = (valley?.bridges || []).map((b) => ({ ...b, crossed: false }));
  const oxbows = (valley?.oxbows || []).map((o) => ({ ...o }));

  return {
    tick: 0,
    started: false,
    finished: false,
    finishTick: 0,
    // River head state
    x: 600,
    y: 42,
    vx: 0,
    vy: 38,
    lean: 0,
    volume: 1.0,       // 1.0 = snowflake drip, up to ~14.0 = mighty river
    maxVol: 1.0,
    width: 10,         // Current channel half-width * 2
    // Rock pooling state
    pooling: 0,        // 0..1 pressure buildup when dammed behind a rock
    poolRockId: null,
    poolX: 0,
    poolY: 0,
    spillBoost: 0,     // Surge after spilling over a rock
    // Speed / canyon feedback
    inBedDepth: 0,
    speed: 38,
    curvature: 0,
    heading: 0,
    // Valley state copies for this run
    beds,
    villages,
    bridges,
    oxbows,
    // Dynamic collectibles & obstacles
    trickles: TRICKLES.map((t) => ({ ...t, taken: false })),
    sheep: SHEEP.map((s) => ({ ...s, nudged: false, offsetX: 0, offsetY: 0, wakeTimer: 0 })),
    landmarks: {
      field: { ...LANDMARKS.field, progress: 0, done: false },
      mill: { ...LANDMARKS.mill, progress: 0, done: false, wheelAngle: 0 },
      frogs: { ...LANDMARKS.frogs, progress: 0, done: false },
      waterfall: { ...LANDMARKS.waterfall, progress: 0, done: false, mighty: false },
    },
    flotsam: FLOTSAM_SPAWNS.map((f) => ({
      ...f,
      state: 'waiting', // 'waiting' | 'floating' | 'beached' | 'sea'
      fx: f.x,
      fy: f.y,
      lat: 0,           // Lateral offset inside river (-1..1)
      latV: 0,
      lag: 0,           // Distance behind river head
      rot: 0,
      bobPhase: (f.y * 0.013) % (Math.PI * 2),
      eventTick: 0,
    })),
    // Trail carved by this river: [x, y, halfWidth, pooling]
    trail: [[600, 32, 4.5, 0], [600, 42, 5, 0]],
    // Pools left behind rocks for rendering: { x, y, r }
    pools: [],
    // Transient events emitted during the latest step (for audio & particles)
    events: [],
  };
}

export function riverHalfWidth(volume) {
  return clamp(5.5 + Math.pow(Math.max(0.5, volume), 0.78) * 6.8, 5, 58);
}

// Quantize lean to 1/20 steps so client & server input tapes stay tiny and identical.
export function quantizeLean(lean) {
  return Math.round(clamp(lean || 0, -1, 1) * 20) / 20;
}

export function stepRun(s, rawLean = 0) {
  s.events.length = 0;
  if (s.finished) return s;

  const lean = quantizeLean(rawLean);
  s.lean = lean;
  if (!s.started) {
    s.started = true;
    s.events.push({ type: 'melt', x: s.x, y: s.y });
  }

  s.tick += 1;
  const vol = s.volume;
  const halfW = riverHalfWidth(vol);
  s.width = halfW * 2;
  if (vol > s.maxVol) s.maxVol = vol;

  // Bed depth beneath the river head (from strangers' past rivers!)
  const depth = bedAt(s.beds, s.x, s.y);
  s.inBedDepth = depth;
  const inBed = depth >= 10;
  const inCanyon = depth >= 55;

  // Steering & inertia: tiny drip is nimble; wide mighty river is heavy and sweeps wide bends!
  const mass = 1 + (vol - 1) * 0.42; // 1.0 at drip -> ~5.6 at huge river
  const steerAccel = (260 / Math.pow(mass, 0.48)) * lean;

  // Natural valley slope pull (soft hills + shared dried beds pull you gently into channels)
  const gradX = terrainGradientX(s.x, s.y, s.beds);
  const bedPullScale = inCanyon ? 39000 : inBed ? 27000 : 18500;
  const slopeAccel = clamp(-gradX * bedPullScale, -165, 165);

  // Lateral damping decreases as mass grows (momentum carries you into wide swings!)
  const damping = lerp(3.4, 1.35, clamp((vol - 1) / 9, 0, 1));
  let ax = steerAccel + slopeAccel - s.vx * damping;

  // Soft valley flank bumpers so you never leave the valley
  if (s.x < 105) ax += (105 - s.x) * 14;
  else if (s.x > WORLD_W - 105) ax -= (s.x - (WORLD_W - 105)) * 14;

  // Target downhill speed grows with volume, canyon beds, waterfall slope, and spill boost
  const baseDown = 46 + Math.pow(vol, 0.55) * 16.5;
  const bedBonus = inCanyon ? 1.36 : inBed ? 1.18 : 1.0;
  const cliffBonus = (s.y > 5550 && s.y < 5900) ? 1.38 : 1.0;
  const spillFactor = 1 + s.spillBoost * 0.45;
  let targetVy = baseDown * bedBonus * cliffBonus * spillFactor;

  // Rock pooling & obstacle deflection
  const rockHit = rockAt(s.x, s.y + 10, halfW * 0.45);
  if (rockHit) {
    const { rock, dx, dy } = rockHit;
    const centered = Math.abs(dx) < 0.62 && dy < 0.35;
    if (centered && s.spillBoost <= 0.05) {
      // You hit the rock face head-on: pool up behind it until you spill over the top!
      const poolRate = (0.42 + vol * 0.055) * DT;
      s.pooling = Math.min(1, s.pooling + poolRate);
      s.poolRockId = rock.id;
      s.poolX = s.x;
      s.poolY = s.y;
      targetVy *= lerp(0.18, 0.34, s.pooling);
      // Slight lateral nudge if player leans strongly to slip around the edge
      ax += lean * 130;
      if (s.tick % 9 === 0) s.events.push({ type: 'pool', x: s.x, y: s.y, p: s.pooling });
      if (s.pooling >= 1) {
        // Spill over the top of the rock!
        s.pooling = 0;
        s.spillBoost = 1.0;
        s.pools.push({ x: s.x, y: s.y - 6, r: clamp(halfW * 1.45 + 16, 22, 68) });
        s.events.push({ type: 'spill', x: s.x, y: s.y, vol });
      }
    } else if (s.spillBoost <= 0.05) {
      // Glancing side of rock: curve around its flank smoothly
      const pushDir = dx >= 0 ? 1 : -1;
      ax += pushDir * (240 / Math.pow(mass, 0.3));
      targetVy *= 0.85;
      s.pooling = Math.max(0, s.pooling - DT * 1.5);
    }
  } else {
    s.pooling = Math.max(0, s.pooling - DT * 2.2);
    if (s.pooling === 0) s.poolRockId = null;
  }

  s.spillBoost = Math.max(0, s.spillBoost - DT * 0.85);

  // Sleeping sheep on the upper alpine slope!
  for (let i = 0; i < s.sheep.length; i++) {
    const sh = s.sheep[i];
    if (sh.wakeTimer > 0) sh.wakeTimer = Math.max(0, sh.wakeTimer - DT);
    const dx = s.x - (sh.x + sh.offsetX);
    const dy = s.y - (sh.y + sh.offsetY);
    const hitR = sh.r + halfW * 0.55;
    if (dx * dx + dy * dy < hitR * hitR) {
      if (vol < 2.25) {
        // Tiny drip gets blocked & deflected by a sleeping sheep!
        const pushDir = dx === 0 ? (lean >= 0 ? 1 : -1) : Math.sign(dx);
        ax += pushDir * 320;
        targetVy *= 0.42;
        if (sh.wakeTimer <= 0) {
          sh.wakeTimer = 1.4;
          s.events.push({ type: 'sheep_block', x: sh.x, y: sh.y });
        }
      } else if (!sh.nudged) {
        // Bigger brook gently scoots the sheep onto the grassy bank
        sh.nudged = true;
        const side = dx >= 0 ? -1 : 1;
        sh.offsetX = side * 36;
        sh.offsetY = -8;
        sh.wakeTimer = 2.0;
        s.events.push({ type: 'sheep_nudge', x: sh.x, y: sh.y });
      }
    }
  }

  // Integrate velocity and position
  const prevHeading = s.heading;
  s.vx = clamp(s.vx + ax * DT, -230, 230);
  s.vy = lerp(s.vy, targetVy, clamp(DT * 3.8, 0, 1));
  s.x = clamp(s.x + s.vx * DT, 70, WORLD_W - 70);
  s.y += s.vy * DT;
  s.speed = Math.hypot(s.vx, s.vy);
  s.heading = Math.atan2(s.vx, Math.max(12, s.vy));
  const dHeading = s.heading - prevHeading;
  s.curvature = lerp(s.curvature, dHeading / DT, 0.25);

  // Record river spine point every ~14 units traveled
  const lastPt = s.trail[s.trail.length - 1];
  if (Math.hypot(s.x - lastPt[0], s.y - lastPt[1]) >= 14) {
    s.trail.push([s.x, s.y, halfW, s.pooling]);
  }

  // Swallow tributary trickles!
  for (let i = 0; i < s.trickles.length; i++) {
    const tr = s.trickles[i];
    if (tr.taken) continue;
    const dx = s.x - tr.x;
    const dy = s.y - tr.y;
    const catchR = 38 + halfW;
    if (dx * dx + dy * dy < catchR * catchR) {
      tr.taken = true;
      s.volume = Math.min(14.5, s.volume + tr.gain);
      s.events.push({ type: 'trickle', x: tr.x, y: tr.y, vol: s.volume });
    }
  }

  // Valley Landmarks (field, mill, frogs, waterfall)
  const lm = s.landmarks;
  // 1. Farmer's cracked dry field (spends water to soak & bloom!)
  if (!lm.field.done) {
    const f = lm.field;
    if (Math.abs(s.x - f.x) < f.rx + halfW * 0.6 && Math.abs(s.y - f.y) < f.ry) {
      f.progress = Math.min(1, f.progress + DT * 0.72);
      s.vy *= 0.96; // Thirsty earth slows you slightly
      if (f.progress >= 1) {
        f.done = true;
        s.volume = Math.max(1.15, s.volume - f.cost);
        s.events.push({ type: 'landmark', id: 'field', x: f.x, y: f.y });
      }
    }
  }

  // 2. Dry Watermill (needs decent flow to turn the wheel)
  if (!lm.mill.done) {
    const m = lm.mill;
    if (Math.abs(s.x - m.x) < m.rx + halfW * 0.6 && Math.abs(s.y - m.y) < m.ry) {
      if (s.volume >= m.minVol) {
        m.progress = Math.min(1, m.progress + DT * 0.95);
        m.wheelAngle += DT * 4.2;
        if (m.progress >= 1) {
          m.done = true;
          s.volume = Math.max(1.2, s.volume - m.cost);
          s.events.push({ type: 'landmark', id: 'mill', x: m.x, y: m.y });
        }
      }
    }
  } else {
    lm.mill.wheelAngle += DT * 3.2;
  }

  // 3. Frog Bend (wide outer bend; cutting the corner skips them!)
  if (!lm.frogs.done) {
    const fr = lm.frogs;
    if (Math.abs(s.x - fr.x) < fr.rx + halfW * 0.6 && Math.abs(s.y - fr.y) < fr.ry) {
      fr.progress = Math.min(1, fr.progress + DT * 0.85);
      if (fr.progress >= 1) {
        fr.done = true;
        s.volume = Math.max(1.2, s.volume - fr.cost);
        s.events.push({ type: 'landmark', id: 'frogs', x: fr.x, y: fr.y });
      }
    }
  }

  // 4. Village encounter (built right where you'd like to go!)
  for (let i = 0; i < s.villages.length; i++) {
    const v = s.villages[i];
    if (!v.flooded && !v.spared && Math.abs(s.y - v.y) < 75) {
      const dist = Math.abs(s.x - v.x);
      if (dist < 62 + halfW * 0.4) {
        v.flooded = true;
        s.events.push({ type: 'village_flood', id: v.id, x: v.x, y: v.y });
      }
    } else if (!v.flooded && !v.spared && s.y > v.y + 95) {
      v.spared = true;
      if (v.id === 'v2') s.events.push({ type: 'village_spare', id: v.id, x: v.x, y: v.y });
    }
  }

  // 5. Named Bridges from strangers
  for (let i = 0; i < s.bridges.length; i++) {
    const br = s.bridges[i];
    if (!br.crossed && Math.abs(s.y - br.y) < 36 && Math.abs(s.x - br.x) < br.width * 0.75 + halfW) {
      br.crossed = true;
      s.events.push({ type: 'bridge', name: br.riverName, x: br.x, y: br.y });
    }
  }

  // 6. Cliff Waterfall (rewards saving enough volume!)
  if (!lm.waterfall.done && s.y >= lm.waterfall.y - 35 && s.y <= lm.waterfall.y + 75) {
    if (Math.abs(s.x - lm.waterfall.x) < lm.waterfall.rx + halfW) {
      lm.waterfall.done = true;
      lm.waterfall.mighty = s.volume >= lm.waterfall.minVol;
      lm.waterfall.progress = 1;
      s.events.push({
        type: 'waterfall',
        mighty: lm.waterfall.mighty,
        x: s.x,
        y: lm.waterfall.y,
        vol: s.volume,
      });
    }
  }

  // Flotsam pickup & gentle-bend carry physics!
  let floatingCount = 0;
  for (let i = 0; i < s.flotsam.length; i++) {
    const fl = s.flotsam[i];
    fl.bobPhase += DT * (2.6 + s.speed * 0.015);
    if (fl.state === 'waiting') {
      const dx = s.x - fl.fx;
      const dy = s.y - fl.fy;
      const pickR = fl.r + halfW * 0.75;
      if (dx * dx + dy * dy < pickR * pickR) {
        if (s.volume >= fl.minVol) {
          fl.state = 'floating';
          fl.lag = 36 + floatingCount * 30;
          fl.lat = clamp((fl.fx - s.x) / Math.max(18, halfW), -0.45, 0.45);
          fl.latV = 0;
          fl.eventTick = s.tick;
          s.events.push({ type: 'pickup', kind: fl.kind, label: fl.label, x: fl.fx, y: fl.fy });
        } else if (fl.kind === 'barn' && s.tick - fl.eventTick > 45) {
          // Barn is too heavy for a small river — gently curves around it!
          fl.eventTick = s.tick;
          const pushDir = dx >= 0 ? 1 : -1;
          s.vx += pushDir * 45;
        }
      }
    }
    if (fl.state === 'floating') {
      floatingCount++;
      // Find spine point at `lag` units behind river head
      const desiredLag = 32 + (floatingCount - 1) * 32;
      fl.lag = lerp(fl.lag, desiredLag, DT * 3.5);
      const anchor = sampleTrailBehind(s.trail, fl.lag);

      // Centrifugal drift on sharp turns!
      // Non-linear in curvature: gentle sweeping bends stay rock-solid, sharp yanks sling items onto the bank!
      const sharp = Math.sign(s.curvature) * Math.pow(Math.abs(s.curvature), 1.45);
      const centrifugal = -sharp * (s.speed / 65) * 1.85 * fl.weight;
      const centerRestore = -fl.lat * 1.15;
      fl.latV = (fl.latV + (centrifugal + centerRestore) * DT) * Math.exp(-1.62 * DT);
      fl.lat += fl.latV * DT;

      const channelHalf = Math.max(14, anchor.w * 0.85);
      const perpX = Math.cos(anchor.angle);
      const perpY = -Math.sin(anchor.angle);
      fl.fx = anchor.x + perpX * (fl.lat * channelHalf);
      fl.fy = anchor.y + perpY * (fl.lat * channelHalf);
      fl.rot = lerp(fl.rot, anchor.angle + Math.sin(fl.bobPhase) * 0.14 + fl.latV * 0.25, DT * 6);

      // Periodic personality cues (piano chords, goose honks)
      if (fl.kind === 'goose' && (s.tick - fl.eventTick) % 165 === 90) {
        s.events.push({ type: 'goose_honk', x: fl.fx, y: fl.fy });
      } else if (fl.kind === 'piano' && (s.tick - fl.eventTick) % 140 === 70) {
        s.events.push({ type: 'piano_plink', x: fl.fx, y: fl.fy });
      }

      // If pushed past the bank edge, it strands on the bank!
      if (Math.abs(fl.lat) > 1.0) {
        fl.state = 'beached';
        fl.fx = anchor.x + perpX * Math.sign(fl.lat) * (channelHalf + 18);
        fl.fy = anchor.y + perpY * Math.sign(fl.lat) * (channelHalf + 18);
        fl.eventTick = s.tick;
        s.events.push({ type: 'beach', kind: fl.kind, label: fl.label, x: fl.fx, y: fl.fy });
      }
    }
  }

  // Reached the open sea!
  if (s.y >= SEA_Y || s.tick >= MAX_TICKS) {
    s.finished = true;
    s.finishTick = s.tick;
    s.y = Math.min(s.y, SEA_Y + 40);
    s.trail.push([s.x, SEA_Y + 24, halfW * 1.45, 0]);
    for (const fl of s.flotsam) {
      if (fl.state === 'floating') {
        fl.state = 'sea';
        fl.fy = SEA_Y + 35 + (fl.lag * 0.35);
      }
    }
    s.events.push({ type: 'sea', x: s.x, y: SEA_Y });
  }

  return s;
}

function sampleTrailBehind(trail, dist) {
  let acc = 0;
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i];
    const b = trail[i - 1];
    const seg = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (acc + seg >= dist) {
      const f = seg > 0.001 ? (dist - acc) / seg : 0;
      const x = lerp(a[0], b[0], f);
      const y = lerp(a[1], b[1], f);
      const w = lerp(a[2], b[2], f);
      const angle = Math.atan2(a[0] - b[0], Math.max(1, a[1] - b[1]));
      return { x, y, w, angle };
    }
    acc += seg;
  }
  const first = trail[0];
  return { x: first[0], y: first[1], w: first[2], angle: 0 };
}

// Replay a run-length-encoded input tape `[ [ticks, lean], ... ]` deterministically.
export function replayTape(valley, tape) {
  const s = createRun(valley);
  if (!Array.isArray(tape) || tape.length > 4000) return s;
  for (let i = 0; i < tape.length && !s.finished; i++) {
    const entry = tape[i];
    if (!Array.isArray(entry) || entry.length !== 2) break;
    const count = Math.min(Math.max(0, entry[0] | 0), MAX_TICKS - s.tick);
    const lean = quantizeLean(Number(entry[1]) || 0);
    for (let k = 0; k < count && !s.finished; k++) {
      stepRun(s, lean);
    }
  }
  return s;
}

// Summarize run accomplishments for Ballot rewards and valley ledger.
export function summarizeRun(s) {
  const landmarks = [];
  if (s.landmarks.field.done) landmarks.push('field');
  if (s.landmarks.mill.done) landmarks.push('mill');
  if (s.landmarks.frogs.done) landmarks.push('frogs');
  if (s.landmarks.waterfall.mighty) landmarks.push('waterfall');

  const flotsam = s.flotsam.filter((f) => f.state === 'sea').map((f) => f.kind);
  const villageSpared = s.villages.find((v) => v.id === 'v2')?.spared || false;
  const villageFlooded = s.villages.find((v) => v.id === 'v2')?.flooded || false;
  const progressStage = s.finished
    ? 3
    : (landmarks.length > 0 || s.y > 4200)
      ? 2
      : (s.y > 1800 ? 1 : 0);

  return {
    finished: s.finished && s.y >= SEA_Y,
    seconds: Math.round(s.tick * DT),
    maxVol: Math.round(s.maxVol * 10) / 10,
    landmarks,
    flotsam,
    villageSpared,
    villageFlooded,
    progressStage,
    // Ballot rules:
    // Vote: reach the sea!
    // Proposal (Idea): reach the sea with >= 2 awakened landmarks AND >= 2 floating treasures brought to sea!
    earnsVote: s.finished && s.y >= SEA_Y,
    earnsProposal: s.finished && s.y >= SEA_Y && landmarks.length >= 2 && flotsam.length >= 2,
  };
}
