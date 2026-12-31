// Captures visual snapshots of the Museum of Lost Things scenes into JSON files
// that tools/paint.py renders to PNGs via libcairo.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from './fakedom.mjs';

const outDir = process.argv[2] || '/tmp/museum-shots';
await mkdir(outDir, { recursive: true });

// Suppress real network WebSocket during pure visual snapshot rendering
globalThis.WebSocket = class {
  constructor() { this.readyState = 3; }
  send() {}
  close() {}
};

const page = openPage({ width: 960, height: 600, keep: true });
const { probe } = await import('../public/app.mjs');

async function snap(name) {
  await page.pump(2, 16);
  const data = page.snapshot();
  await writeFile(join(outDir, name + '.json'), JSON.stringify(data));
}

// 1. Night patrol in Room I (Small Things): torch shining toward Case 212 & umbrella stand runaway!
probe.hideCard();
probe.world.startRound(['barnaby-108', 'barnaby-201', 'barnaby-302']);
probe.world.guard.x = 390;
probe.world.guard.y = 320;
probe.world.guard.angle = -2.55;
probe.world.guard.targetAngle = -2.55;
// Position runaway spoon peeking right behind the umbrella stand, caught in torchlight!
probe.world.runaways[0].room = 'small';
probe.world.runaways[0].x = 152;
probe.world.runaways[0].y = 316;
probe.world.runaways[0].frozen = true;
probe.world.ripples.push({ room: 'small', x: 695, y: 184, r: 30, maxR: 110, alpha: 0.85, text: 'tap-tap', color: '#f5cc78' });
await snap('01-night-small-things');

// 2. Room II (Things That Flew Away): Hat Wing brass sign over 3 hats + grandfather clock + sulking case!
probe.world.enterRoom('flew');
probe.world.guard.x = 460;
probe.world.guard.y = 318;
probe.world.guard.angle = -1.42;
probe.world.guard.targetAngle = -1.42;
probe.world.sulking.set('barnaby-201', probe.world.findExhibit('barnaby-108'));
const kitePos = probe.world.casePos.get('barnaby-201');
probe.world.ripples.push({ room: 'flew', x: kitePos.x, y: kitePos.y - 24, r: 30, maxR: 110, alpha: 0.9, text: 'HRMPH!', color: '#e67267' });
await snap('02-night-hat-wing-sulk');

// 3. Dawn sunlight in Room I with an open & found Case 212 + museum bell ripple!
probe.world.sulking.clear();
probe.world.runaways = [];
probe.world.ripples = [];
probe.world.enterRoom('small');
probe.world.mode = 'dawn';
probe.world.dawnProgress = 0.95;
const mitten = probe.world.findExhibit('barnaby-212');
mitten.found = true;
mitten.offerings = { candle: 2, flower: 1, biscuit: 1 };
probe.world.bellPulse = 0.55;
await snap('03-dawn-bell-found');

console.log('Snapshots written to', outDir);
