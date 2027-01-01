// Captures Canvas 2D JSON snapshots of Every Blink across desktop & mobile
// and key gameplay beats so tools/paint.py can render PNGs for visual inspection.
import { openPage } from './fakedom.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

let now = 2000;
let seed = 17;
Math.random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
};
performance.now = () => now;
globalThis.WebSocket = class {};

const p = openPage({ width: 1280, height: 800, keep: true });
const mod = await import('../public/app.mjs');
const dbg = mod._debug;

mkdirSync('.check', { recursive: true });

async function shot(name, width = 1280, height = 800) {
  Object.assign(p.window, { innerWidth: width, innerHeight: height });
  p.listeners.resize[0]();
  now += 20;
  await p.pump();
  writeFileSync('.check/' + name + '.json', JSON.stringify(p.snapshot()));
}

// 1. Title screen (desktop & phone)
await shot('01-title-desktop', 1280, 800);
await shot('02-title-phone', 390, 844);

// 2. Ordinary bedroom (Blink 0, studying)
dbg.startNight();
await shot('03-ordinary-room', 1280, 800);

// 3. Watering eyes at 7.4s hold!
dbg.state.holding = true;
dbg.state.holdTime = 7.4;
await shot('04-watering-eyes', 1280, 800);

// 4. Blink 1: Two Doors! (spot mode)
dbg.state.holding = false;
dbg.state.holdTime = 0;
dbg.state.water = 0;
dbg.state.lidClose = 0;
dbg.state.mode = 'spot';
dbg.state.applied = 1;
await shot('05-blink1-two-doors', 1280, 800);

// 5. Mid-night surrealism (Blink 6, showing two doors + nose handle + drained sea cart + escaped photo man + more!)
dbg.state.applied = 6;
dbg.state.spotted = 5;
dbg.state.mistakes = 1;
dbg.state.mode = 'spot';
await shot('06-mid-night-chaos', 1280, 800);
await shot('07-mid-night-phone', 390, 844);

// 6. Full 12-blink surreal dawn room inside Morning Flipbook!
dbg.openFlipbook({
  owner: 'Your Night',
  deck: [
    'two_doors', 'nose_handle', 'sea_cart', 'man_gone',
    'moon_egg', 'window_giraffe', 'man_sill', 'lamp_jellyfish',
    'rug_pond', 'man_cart', 'books_bread', 'bed_fox',
  ],
  maxPage: 12,
  survived: true,
  mistakes: 1,
  missedId: null,
});
dbg.setFlipPage(10, false); // Page where the photo man is inside the painting pushing the shopping cart!
await shot('08-flipbook-man-in-cart', 1280, 800);
dbg.setFlipPage(12, false); // Dawn final page!
await shot('09-flipbook-dawn-desktop', 1280, 800);
await shot('10-flipbook-dawn-phone', 390, 844);

// 7. Also render a showcase frame with the remaining 12 mutations so every single mutation gets visually inspected!
dbg.openFlipbook({
  owner: 'Showcase',
  deck: [
    'door_ajar', 'sea_cart', 'sea_puddle', 'curtain_vines',
    'clock_melt', 'plant_sunflower', 'cat_giant', 'mirror_dog',
    'water_goldfish', 'ceiling_slippers', 'ceiling_disco', 'slippers_ducks',
    'duvet_checker',
  ],
  maxPage: 13,
  survived: false,
  mistakes: 3,
  missedId: 'duvet_checker',
});
dbg.setFlipPage(13, false);
await shot('11-other-mutations-showcase', 1280, 800);
