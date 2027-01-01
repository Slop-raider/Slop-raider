// Shared valley geography, erosion grid, landmarks, flotsam spawns, and landscape evolution.
// Runs identically in Node (server validation) and browser (live simulation & rendering).

export const WORLD_W = 1200;
export const WORLD_L = 7200;
export const SEA_Y = 6960;

// Compact shared erosion grid: 30 cols x 90 rows (40 x 80 world units per cell).
export const GRID_X = 30;
export const GRID_Y = 90;
export const CELL_W = WORLD_W / GRID_X; // 40
export const CELL_H = WORLD_L / GRID_Y; // 80
export const GRID_LEN = GRID_X * GRID_Y; // 2700

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Deterministic hash for subtle procedural rock/hill details.
export function hash2(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Static rocky outcrops & stone ledges across the valley.
// Small streams curve around them or pool up behind them until spilling over the top.
export const ROCKS = [
  { id: 'r1', x: 565, y: 740, rx: 56, ry: 34, h: 0.72 },
  { id: 'r2', x: 740, y: 1280, rx: 74, ry: 42, h: 0.85 },
  { id: 'r3', x: 430, y: 1580, rx: 66, ry: 38, h: 0.78 },
  { id: 'r4', x: 635, y: 2040, rx: 82, ry: 42, h: 0.88 },
  { id: 'r5', x: 525, y: 2740, rx: 78, ry: 44, h: 0.86 },
  { id: 'r6', x: 790, y: 3560, rx: 86, ry: 46, h: 0.90 },
  { id: 'r7', x: 550, y: 4240, rx: 80, ry: 44, h: 0.84 },
  { id: 'r8', x: 355, y: 4920, rx: 70, ry: 40, h: 0.80 },
  { id: 'r9', x: 845, y: 5060, rx: 74, ry: 42, h: 0.82 },
  { id: 'r10', x: 440, y: 6160, rx: 84, ry: 44, h: 0.86 },
  { id: 'r11', x: 765, y: 6380, rx: 78, ry: 42, h: 0.80 },
];

// Tributary trickles & alpine springs that you can touch to swallow and grow wider/heavier.
export const TRICKLES = [
  { id: 't1', x: 530, y: 420, gain: 0.95, fromX: 430 },
  { id: 't2', x: 690, y: 660, gain: 1.05, fromX: 810 },
  { id: 't3', x: 470, y: 1050, gain: 1.10, fromX: 330 },
  { id: 't4', x: 750, y: 1480, gain: 1.15, fromX: 910 },
  { id: 't5', x: 560, y: 1820, gain: 1.10, fromX: 410 },
  { id: 't6', x: 775, y: 2240, gain: 1.25, fromX: 950 },
  { id: 't7', x: 390, y: 2660, gain: 1.15, fromX: 230 },
  { id: 't8', x: 705, y: 3040, gain: 1.20, fromX: 880 },
  { id: 't9', x: 465, y: 3500, gain: 1.25, fromX: 290 },
  { id: 't10', x: 690, y: 3920, gain: 1.20, fromX: 870 },
  { id: 't11', x: 375, y: 4540, gain: 1.35, fromX: 200 },
  { id: 't12', x: 830, y: 4680, gain: 1.35, fromX: 1010 },
  { id: 't13', x: 590, y: 5260, gain: 1.30, fromX: 760 },
  { id: 't14', x: 640, y: 6040, gain: 1.20, fromX: 830 },
];

// Sleeping sheep near the upper mountain meadows: blocks a tiny drip (< 2.3 vol),
// gently nudged out of the way once you are a proper brook.
export const SHEEP = [
  { id: 'sh1', x: 612, y: 530, r: 26 },
  { id: 'sh2', x: 515, y: 900, r: 26 },
  { id: 'sh3', x: 665, y: 1170, r: 26 },
];

// Valley landmarks — the valley wants things, and you can't please everyone easily.
export const LANDMARKS = {
  field: {
    id: 'field',
    name: "Farmer's Field",
    x: 345,
    y: 2380,
    rx: 135,
    ry: 115,
    cost: 1.75,
    minVol: 1.2,
  },
  mill: {
    id: 'mill',
    name: 'Dry Mill',
    x: 845,
    y: 3200,
    rx: 110,
    ry: 95,
    cost: 0.75,
    minVol: 2.0,
  },
  frogs: {
    id: 'frogs',
    name: 'Frog Bend',
    x: 295,
    y: 3980,
    rx: 135,
    ry: 120,
    cost: 0.45,
    minVol: 1.2,
  },
  waterfall: {
    id: 'waterfall',
    name: 'Cliff Waterfall',
    x: 685,
    y: 5680,
    rx: 165,
    ry: 90,
    cost: 0,
    minVol: 4.5, // Needs plenty of water left to thunder with a rainbow!
  },
};

// Floating items you can pick up and carry round the bends to the sea.
// Barn requires mighty volume (>= 7.2) to uproot; others float readily!
export const FLOTSAM_SPAWNS = [
  { id: 'boot', kind: 'boot', label: 'Old Boot', x: 645, y: 920, r: 34, minVol: 1.0, weight: 0.75 },
  { id: 'goose', kind: 'goose', label: 'Furious Goose', x: 525, y: 1710, r: 38, minVol: 1.3, weight: 0.95 },
  { id: 'fisherman', kind: 'fisherman', label: 'Fisherman', x: 625, y: 2910, r: 46, minVol: 1.8, weight: 1.0 },
  { id: 'piano', kind: 'piano', label: 'Upright Piano', x: 730, y: 4410, r: 44, minVol: 3.0, weight: 1.25 },
  { id: 'barn', kind: 'barn', label: 'Red Barn', x: 435, y: 5280, r: 58, minVol: 7.2, weight: 1.45 },
];

// Default starting settlements before strangers shape where they migrate.
export function defaultVillages() {
  return [
    { id: 'v1', name: 'Upper Hamlet', x: 840, y: 1960, houses: 4 },
    { id: 'v2', name: 'Valley Village', x: 595, y: 4780, houses: 7 }, // Built right where you'd like to go!
    { id: 'v3', name: 'Harbor Folk', x: 465, y: 6560, houses: 5 },
  ];
}

// Natural base elevation in [0, 1] from snowy summit (y=0) to sea (y=SEA_Y).
// Includes gentle valley bowls, terraced steps, and mountain flanks on left & right.
export function baseElevation(x, y) {
  const t = clamp(y / SEA_Y, 0, 1);
  // Downhill slope with subtle natural shelves (steeper near peak & waterfall cliff)
  let h = 1 - t;
  // Waterfall escarpment step around y = 5680
  const cliff = smoothstep(5520, 5820, y);
  h = h * 0.88 + (1 - cliff) * 0.12;
  // Subtle natural meander spine down the valley floor
  const spine = 600
    + Math.sin(y * 0.0014) * 110
    + Math.sin(y * 0.0031 + 0.9) * 55;
  const distFromSpine = (x - spine) / 560;
  // Valley walls rise steeply toward edges x=0 and x=1200
  const wall = distFromSpine * distFromSpine * 0.24;
  // Soft rolling hills (low frequency paper-cut undulation)
  const hills =
    Math.sin(x * 0.007 + y * 0.0022) * 0.022 +
    Math.cos(x * 0.005 - y * 0.0035) * 0.018;
  // Keep summit peak centered near x=600, y=0
  const summitGuide = (1 - smoothstep(0, 600, y)) * (((x - 600) / 420) ** 2) * 0.12;
  return clamp(h + wall + hills + summitGuide, 0, 1.35);
}

// Compute lateral downhill gravity pull from base hills + shared beds.
export function terrainGradientX(x, y, beds) {
  const eps = 18;
  const eL = sampleElevation(x - eps, y, beds);
  const eR = sampleElevation(x + eps, y, beds);
  return (eR - eL) / (2 * eps);
}

export function bedAt(beds, x, y) {
  if (!beds || !beds.length) return 0;
  const gx = clamp(x / CELL_W - 0.5, 0, GRID_X - 1.001);
  const gy = clamp(y / CELL_H - 0.5, 0, GRID_Y - 1.001);
  const x0 = gx | 0;
  const y0 = gy | 0;
  const x1 = Math.min(GRID_X - 1, x0 + 1);
  const y1 = Math.min(GRID_Y - 1, y0 + 1);
  const fx = gx - x0;
  const fy = gy - y0;
  const i00 = y0 * GRID_X + x0;
  const i10 = y0 * GRID_X + x1;
  const i01 = y1 * GRID_X + x0;
  const i11 = y1 * GRID_X + x1;
  const top = lerp(beds[i00], beds[i10], fx);
  const bot = lerp(beds[i01], beds[i11], fx);
  return lerp(top, bot, fy);
}

export function sampleElevation(x, y, beds) {
  const base = baseElevation(x, y);
  const depth = bedAt(beds, x, y);
  // Carved beds lower elevation slightly so new drips naturally slip into them
  const bedDrop = (depth / 255) * 0.095;
  return base - bedDrop;
}

// Rock collision info at (x, y)
export function rockAt(x, y, radius = 10) {
  for (let i = 0; i < ROCKS.length; i++) {
    const r = ROCKS[i];
    const dx = (x - r.x) / (r.rx + radius);
    const dy = (y - r.y) / (r.ry + radius);
    const d2 = dx * dx + dy * dy;
    if (d2 < 1) return { rock: r, dx, dy, d2 };
  }
  return null;
}

// Create an initial shared valley state with one subtle ancient thaw channel
// and one tiny quiet oxbow pond so even the very first player sees hints of the living landscape.
export function initialValley() {
  const beds = new Uint8Array(GRID_LEN);
  // Faint ancient glacial crease down the right-center slope (depth ~18)
  for (let gy = 2; gy < GRID_Y - 3; gy++) {
    const y = (gy + 0.5) * CELL_H;
    const cx = 600 + Math.sin(y * 0.0012 + 0.4) * 145 + Math.cos(y * 0.0029) * 45;
    const gx = clamp(Math.round(cx / CELL_W - 0.5), 1, GRID_X - 2);
    const idx = gy * GRID_X + gx;
    beds[idx] = 20;
    beds[idx - 1] = Math.max(beds[idx - 1], 9);
    beds[idx + 1] = Math.max(beds[idx + 1], 9);
  }
  return {
    rev: 1,
    runs: 0,
    beds: Array.from(beds),
    villages: defaultVillages(),
    bridges: [
      { id: 'b0', x: 655, y: 4780, riverName: 'FIRST THAW', width: 58, runs: 1 },
    ],
    oxbows: [
      { id: 'ox0', x: 475, y: 3420, r: 34, ducks: 2, age: 3 },
    ],
    rivers: [],
  };
}

// Compact base64 encoding/decoding for erosion beds over JSON/WebSocket.
export function encodeBeds(beds) {
  const bytes = beds instanceof Uint8Array ? beds : Uint8Array.from(beds);
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function decodeBeds(str) {
  if (Array.isArray(str)) return Uint8Array.from(str);
  if (str instanceof Uint8Array) return str;
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(str, 'base64'));
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Evolve the shared valley after a completed river reaches the sea.
// Mutates `state` in place (server side) so future players experience a living landscape:
// - Beds deepen along the carved path (canyons form with many runs)
// - Abandoned curved bends turn into round oxbow lakes with ducks
// - Villages drift gently toward the water over time (or step back if flooded)
// - Named bridges appear where village paths cross established riverbeds
export function evolveValley(state, { spine, riverName, playerName, playerId, summary }) {
  const beds = Uint8Array.from(state.beds);
  const touched = new Uint8Array(GRID_LEN);

  // 1. Gently weather unused beds slightly (very slow so history stays rich),
  //    and track high-bed areas that are NOT touched this run for oxbow candidates.
  const oxbowCandidates = [];
  for (let i = 0; i < GRID_LEN; i++) {
    if (beds[i] > 10 && beds[i] < 245 && state.runs % 4 === 0) {
      beds[i] = Math.max(8, beds[i] - 1);
    }
  }

  // 2. Carve this river's path into the shared erosion grid.
  //    Each spine point: [x, y, width]
  for (let s = 0; s < spine.length; s++) {
    const [x, y, w] = spine[s];
    const gx = clamp(Math.floor(x / CELL_W), 0, GRID_X - 1);
    const gy = clamp(Math.floor(y / CELL_H), 0, GRID_Y - 1);
    const power = clamp(Math.round(12 + w * 0.25), 14, 28);
    const idx = gy * GRID_X + gx;
    if (!touched[idx]) {
      touched[idx] = 1;
      beds[idx] = Math.min(255, beds[idx] + power);
      // Soft shoulders
      if (gx > 0) beds[idx - 1] = Math.min(255, beds[idx - 1] + Math.round(power * 0.45));
      if (gx < GRID_X - 1) beds[idx + 1] = Math.min(255, beds[idx + 1] + Math.round(power * 0.45));
    }
  }

  // 3. Unused bends become little round oxbow lakes with ducks!
  //    Look for an established old bed cell (>= 24) that wasn't touched this run,
  //    far enough from existing oxbows and landmarks, and away from the very top/sea.
  for (let gy = 14; gy < GRID_Y - 10; gy += 3) {
    for (let gx = 4; gx < GRID_X - 4; gx++) {
      const idx = gy * GRID_X + gx;
      if (beds[idx] >= 24 && !touched[idx]) {
        // Check if current river passed at a different x in this same row (bypassed bend!)
        const y = (gy + 0.5) * CELL_H;
        const x = (gx + 0.5) * CELL_W;
        let bypassed = false;
        for (let k = 0; k < spine.length; k += 2) {
          if (Math.abs(spine[k][1] - y) < 90 && Math.abs(spine[k][0] - x) > 130) {
            bypassed = true;
            break;
          }
        }
        if (bypassed) oxbowCandidates.push({ x, y, depth: beds[idx] });
      }
    }
  }

  state.oxbows ||= [];
  // Age existing oxbows; if this river ran straight through an oxbow, swallow it back into the river.
  state.oxbows = state.oxbows.filter((ox) => {
    for (let k = 0; k < spine.length; k += 2) {
      const dx = spine[k][0] - ox.x;
      const dy = spine[k][1] - ox.y;
      if (dx * dx + dy * dy < (ox.r + 20) ** 2) return false;
    }
    ox.age = (ox.age || 1) + 1;
    return true;
  });

  if (oxbowCandidates.length > 0 && state.oxbows.length < 14) {
    // Pick a candidate spaced nicely from existing oxbows & landmarks
    const pick = oxbowCandidates[(state.runs * 7) % oxbowCandidates.length];
    const clear = state.oxbows.every((o) => Math.hypot(o.x - pick.x, o.y - pick.y) > 260)
      && Object.values(LANDMARKS).every((l) => Math.hypot(l.x - pick.x, l.y - pick.y) > 180);
    if (clear) {
      state.oxbows.push({
        id: 'ox' + (state.runs + 1),
        x: Math.round(pick.x),
        y: Math.round(pick.y),
        r: clamp(Math.round(28 + pick.depth * 0.14), 28, 46),
        ducks: 1 + ((state.runs + Math.round(pick.x)) % 3),
        age: 1,
      });
    }
  }

  // 4. Villages gradually move toward the water over time (staying on a livable bank ~95u away).
  //    And bridges appear with the names of old rivers where villages meet carved beds!
  state.villages ||= defaultVillages();
  state.bridges ||= [];
  for (const v of state.villages) {
    // Find river x at this village's y
    let nearX = null;
    let bestDy = Infinity;
    for (let k = 0; k < spine.length; k++) {
      const dy = Math.abs(spine[k][1] - v.y);
      if (dy < bestDy) {
        bestDy = dy;
        nearX = spine[k][0];
      }
    }
    if (nearX !== null && bestDy < 180) {
      const diff = nearX - v.x;
      const dist = Math.abs(diff);
      const preferredBank = 105;
      if (dist > preferredBank + 20) {
        // Move slowly toward the water!
        v.x = Math.round(clamp(v.x + Math.sign(diff) * Math.min(22, (dist - preferredBank) * 0.18), 190, WORLD_W - 190));
      } else if (dist < 62) {
        // River ran straight through the village: cottages rebuild slightly upslope on the quieter bank
        const pushDir = diff >= 0 ? -1 : 1;
        v.x = Math.round(clamp(v.x + pushDir * 24, 190, WORLD_W - 190));
      }

      // Place or refresh a named bridge at this river crossing!
      const gx = clamp(Math.floor(nearX / CELL_W), 0, GRID_X - 1);
      const gy = clamp(Math.floor(v.y / CELL_H), 0, GRID_Y - 1);
      const crossingDepth = beds[gy * GRID_X + gx];
      if (crossingDepth >= 22) {
        const existing = state.bridges.find((b) => Math.abs(b.y - v.y) < 180 && Math.abs(b.x - nearX) < 190);
        if (existing) {
          existing.x = Math.round(lerp(existing.x, nearX, 0.35));
          existing.width = clamp(Math.round(52 + crossingDepth * 0.35), 54, 118);
          existing.runs = (existing.runs || 1) + 1;
          // Every few crossings, or on a landmark-rich river, update the bridge plaque
          if (riverName && (existing.runs <= 2 || existing.runs % 3 === 0)) {
            existing.riverName = riverName;
          }
        } else {
          state.bridges.push({
            id: 'br' + (state.runs + 1) + '_' + v.id,
            x: Math.round(nearX),
            y: Math.round(v.y),
            riverName: riverName || 'UNNAMED RUN',
            width: clamp(Math.round(52 + crossingDepth * 0.35), 54, 112),
            runs: 1,
          });
        }
      }
    }
  }
  // Keep up to 12 most established/recent bridges so the valley stays readable
  if (state.bridges.length > 12) {
    state.bridges.sort((a, b) => (b.runs || 1) - (a.runs || 1));
    state.bridges = state.bridges.slice(0, 12);
  }

  // 5. Record the named river in the valley ledger (latest 300 rivers; keep recent spines for ghost beds).
  state.runs += 1;
  state.rev += 1;
  state.beds = Array.from(beds);
  const compactSpine = [];
  const step = Math.max(1, Math.floor(spine.length / 42));
  for (let i = 0; i < spine.length; i += step) {
    compactSpine.push([Math.round(spine[i][0]), Math.round(spine[i][1])]);
  }
  if (spine.length) {
    const last = spine[spine.length - 1];
    compactSpine.push([Math.round(last[0]), Math.round(last[1])]);
  }

  state.rivers ||= [];
  state.rivers.unshift({
    num: state.runs,
    riverName: riverName || 'SILVER TRICKLE',
    playerId: playerId || '',
    playerName: playerName || 'GUEST',
    landmarks: summary?.landmarks || [],
    flotsam: summary?.flotsam || [],
    maxVol: Math.round((summary?.maxVol || 1) * 10) / 10,
    seconds: Math.round(summary?.seconds || 0),
    spine: compactSpine,
  });
  if (state.rivers.length > 300) state.rivers.length = 300;
  // Strip spines older than the latest 16 rivers to keep state small & fast
  for (let i = 16; i < state.rivers.length; i++) delete state.rivers[i].spine;

  return state;
}
