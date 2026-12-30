// Generates visual Canvas 2D JSON snapshots of key game moments for inspection via tools/paint.py.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TowerRoom } from '../public/tower.mjs';
import { SceneRenderer } from '../public/scene.mjs';
import { PEDESTAL_H, createBody, measureTower } from '../public/physics.mjs';

function makeRecorderContext() {
  const ops = [];
  const state = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '700 12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  };
  const ctx = {
    ops,
    createLinearGradient: (x0, y0, x1, y1) => {
      const g = { kind: 'linear', args: [x0, y0, x1, y1], stops: [] };
      g.addColorStop = (s, c) => g.stops.push([s, c]);
      return g;
    },
    createRadialGradient: (x0, y0, r0, x1, y1, r1) => {
      const g = { kind: 'radial', args: [x0, y0, r0, x1, y1, r1], stops: [] };
      g.addColorStop = (s, c) => g.stops.push([s, c]);
      return g;
    },
    measureText: (txt) => {
      const m = /([\d.]+)px/.exec(state.font);
      const sz = m ? parseFloat(m[1]) : 12;
      return { width: String(txt).length * sz * 0.58 };
    },
  };
  for (const prop of Object.keys(state)) {
    Object.defineProperty(ctx, prop, {
      get: () => state[prop],
      set: (v) => { state[prop] = v; ops.push([prop, v]); },
    });
  }
  const fns = [
    'save', 'restore', 'setTransform', 'translate', 'rotate', 'scale',
    'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo',
    'rect', 'arc', 'ellipse', 'fill', 'stroke', 'fillRect', 'strokeRect',
    'fillText', 'strokeText', 'setLineDash',
  ];
  for (const fn of fns) {
    ctx[fn] = (...args) => ops.push([fn, ...args]);
  }
  return ctx;
}

const outDir = process.argv[2] || '/tmp/wobbly-shots';
mkdirSync(outDir, { recursive: true });
const W = 900, H = 640;

function snap(name, drawFn) {
  const ctx = makeRecorderContext();
  drawFn(ctx);
  writeFileSync(join(outDir, name + '.json'), JSON.stringify({ width: W, height: H, ops: ctx.ops }));
}

const samplePlaques = [
  { id: 'p1', towerName: 'Tower #1', count: 212, height: 94.0, breakerName: 'ANN', breakerItem: 'canoe' },
  { id: 'p2', towerName: 'Tower #1', count: 47, height: 31.4, breakerName: 'BOB', breakerItem: 'piano' },
  { id: 'p3', towerName: 'Tower #2', count: 19, height: 14.8, breakerName: 'CLANK BOT', breakerItem: 'cow' },
];

const sampleSkyline = {
  towers: [
    { id: 'tower-1', name: 'Tower #1', height: 8.4, count: 6, recordHeight: 16, leanDir: 1, humans: 4, maxHumans: 6 },
    { id: 'tower-2', name: 'Tower #2', height: 12.2, count: 9, recordHeight: 14, leanDir: -1, humans: 3, maxHumans: 6 },
    { id: 'tower-3', name: 'Tower #3', height: 6.5, count: 5, recordHeight: 10, leanDir: 1, humans: 2, maxHumans: 6 },
  ],
};

// 1. Meadow leaning tower with crane holding a planked+glued Canoe & neighboring skyline
snap('1-meadow-crane', (ctx) => {
  const room = new TowerRoom({ id: 'tower-1', random: () => 0.4 });
  const ann = { id: 'ann', name: 'ANN', send() {}, all() {} };
  room.join(ann);
  room.turn.itemType = 'canoe';
  room.turn.glued = true;
  room.turn.planked = true;
  room.turn.gustTimer = 0.5;
  room.turn.gustDir = 1;
  const scene = new SceneRenderer();
  const st = room.fullSnapshot(room.queue[0].key);
  scene.camY = 4.6;
  scene.addBanner('BOB tossed A PLANK!', '#f5b97a', st.topY + 3.2);
  scene.render(ctx, W, H, st, { plaques: samplePlaques, skyline: sampleSkyline, dt: 0.016 });
});

// 2. High Altitude Moon + Stars + Airplane + Birds + Hold Countdown!
snap('2-moon-hold', (ctx) => {
  const bodies = [];
  const types = ['stone', 'bathtub', 'cow', 'piano', 'cake', 'canoe', 'fridge', 'cheese', 'duck', 'sofa', 'anvil', 'bookshelf', 'suitcase'];
  let y = PEDESTAL_H + 0.6;
  for (let i = 0; i < 68; i++) {
    const t = types[i % types.length];
    bodies.push(createBody({
      id: i + 1,
      type: t,
      x: Math.sin(i * 0.25) * 0.35,
      y,
      a: Math.sin(i * 0.4) * 0.04,
      ownerName: i % 3 === 0 ? 'ANN' : i % 3 === 1 ? 'SAM' : 'PIP BOT',
      isBot: i % 3 === 2,
    }));
    y += 1.5;
  }
  const m = measureTower(bodies);
  const scene = new SceneRenderer();
  scene.camY = m.topY;
  scene.camX = m.topX;
  scene.plane = { active: true, x: -3.2, baseY: m.topY + 0.5, y: m.topY + 2.4, dir: 1, swerve: 3.4, cooldown: 0 };
  const st = {
    towerId: 'tower-1',
    phase: 'hold',
    timer: 2.1,
    height: m.heightMetres,
    recordHeight: m.heightMetres + 1.8,
    topY: m.topY,
    topX: m.topX,
    stress: 0.78,
    leanDir: 1,
    bodies,
    drop: null,
    turn: null,
  };
  scene.render(ctx, W, H, st, { plaques: samplePlaques, skyline: sampleSkyline, dt: 0.016 });
});

// 3. Field of Brass Plaques stroll view!
snap('3-field-of-plaques', (ctx) => {
  const scene = new SceneRenderer();
  const st = { towerId: 'tower-1', phase: 'aim', height: 0, bodies: [] };
  scene.render(ctx, W, H, st, { strollMode: true, plaques: samplePlaques, dt: 0.016 });
});

console.log('Wrote snapshots to', outDir);
