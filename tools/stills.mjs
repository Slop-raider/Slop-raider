// Renders key gameplay scenes to Canvas JSON so tools/paint.py can turn them into PNGs for inspection.
import { writeFileSync, mkdirSync } from 'node:fs';
import { openPage } from './fakedom.mjs';
import { initialValley, evolveValley, SEA_Y } from '../public/valley.mjs';
import { createRun, stepRun, summarizeRun, quantizeLean } from '../public/sim.mjs';
import { computeCamera, drawScene } from '../public/scene.mjs';

const dir = process.argv[2] || 'shots';
mkdirSync(dir, { recursive: true });

function steer(valley, wps, stopY = SEA_Y + 100) {
  const sim = createRun(valley);
  let idx = 0;
  while (!sim.finished && sim.y < stopY && sim.tick < 30 * 210) {
    while (idx < wps.length && sim.y > wps[idx][1] + 25) idx++;
    let lean = 0;
    if (idx < wps.length) lean = Math.max(-1, Math.min(1, (wps[idx][0] - (sim.x + sim.vx * 0.45)) / 95));
    stepRun(sim, quantizeLean(lean));
  }
  return sim;
}

// Evolve a lived-in shared valley with canyons, named bridges, shifted villages & oxbow duck lakes!
const valley = initialValley();
const pastNames = ['SILVER GOOSE', 'OLD MILL RUN', 'PIP BEND', 'HIGH THAW', 'FROG CREEK'];
for (let i = 0; i < 5; i++) {
  const s = steer(valley, [[780, 2100], [820, 4780], [790, SEA_Y]]);
  evolveValley(valley, { spine: s.trail, riverName: pastNames[i], playerName: 'PIP', playerId: 'p1', summary: summarizeRun(s) });
}
const sAlt = steer(valley, [[320, 2400], [310, 4600], [360, SEA_Y]]);
evolveValley(valley, { spine: sAlt.trail, riverName: 'LILY BEND', playerName: 'ZED', playerId: 'p2', summary: summarizeRun(sAlt) });

function snap(name, W, H, sim, reveal = 0, toast = null) {
  const page = openPage({ width: W, height: H, keep: true });
  const canvas = page.el('c');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const cam = computeCamera(sim, W, H, reveal, null);
  drawScene(ctx, sim, valley, { w: W, h: H, time: 3.4, reveal, cam, toast, showHud: true });
  writeFileSync(`${dir}/${name}.json`, JSON.stringify(page.snapshot()));
}

// 1. Mountain summit snowflake before melting (desktop)
snap('01_summit', 1280, 720, createRun(valley), 0, null);

// 2. Early alpine trickle passing sheep, boot, pooling near rock (mobile portrait)
const sEarly = steer(valley, [[530, 420], [565, 740], [645, 920]], 980);
snap('02_mobile_alpine', 390, 800, sEarly, 0, { text: 'Floating along: Old Boot', alpha: 1 });

// 3. Mid-valley: blooming field, fisherman, watermill, oxbow lake & goose!
const sMid = steer(valley, [[530, 420], [690, 660], [645, 920], [525, 1710], [345, 2380], [625, 2910], [845, 3200]], 3340);
snap('03_midvalley_mill', 1280, 720, sMid, 0, { text: 'The old mill wheel turns!', alpha: 1 });

// 4. Lower valley: canyon, village, named bridges, piano & mighty waterfall!
const sLower = steer(valley, [
  [530, 420], [690, 660], [470, 1050], [525, 1710], [345, 2380],
  [625, 2910], [705, 3040], [845, 3200], [690, 3920], [730, 4410],
  [830, 4680], [685, 5680],
], 5820);
snap('04_waterfall_canyon', 1280, 720, sLower, 0, { text: 'A thundering rainbow waterfall!', alpha: 1 });

// 5. The Ending: full-valley aerial camera lift with glowing river, green spread, fisherman on the sea!
const sEnd = steer(valley, [
  [530, 420], [690, 660], [470, 1050], [525, 1710], [345, 2380],
  [625, 2910], [705, 3040], [845, 3200], [690, 3920], [730, 4410],
  [830, 4680], [685, 5680], [650, SEA_Y],
]);
snap('05_ending_overview', 1280, 720, sEnd, 1.0, null);
