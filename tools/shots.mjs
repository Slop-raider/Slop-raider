// Renders key scenes of Going Up! to Canvas 2D JSON snapshots so tools/paint.py
// can turn them into PNGs for visual inspection.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { recorder } from './recorder.mjs';
import { renderScene } from '../public/art.mjs';
import { FOUNDING_FLOORS } from '../public/catalog.mjs';

const outDir = process.argv[2] || '/tmp/going-up-shots';
mkdirSync(outDir, { recursive: true });

function snap(name, W, H, state, t = 2.4) {
  const ctx = recorder({ keep: true });
  renderScene(ctx, { W, H, ...state }, t);
  if (ctx.depth() !== 0) throw Error(`Unbalanced canvas save/restore in ${name}: depth=${ctx.depth()}`);
  const payload = { width: W, height: H, ops: ctx.ops, layers: [{ width: W, height: H, ops: ctx.ops }] };
  writeFileSync(join(outDir, name + '.json'), JSON.stringify(payload));
  console.log('Recorded', name, `(${ctx.ops.length} ops)`);
}

// 1. Grand Lobby with Record Counter & Goat Culprit
snap('01-lobby', 1100, 720, {
  mode: 'lobby',
  lobby: {
    me: { name: 'MARTA', tips: 145, bestFloor: 14, rides: 3, floorNum: 2 },
    record: { floor: 19, riders: ['MARTA', 'PIP'], endedBy: "the Goat eating the Bride's Bouquet", char: 'goat' },
    building: { humanFloors: 7, totalFloors: 17, online: 5, lobbyCab: { riders: [{ name: 'PIP' }], departsIn: 3 } },
    directory: [
      { floorNum: 7, ownerName: 'ZOE' },
      { floorNum: 6, ownerName: 'KAI' },
      { floorNum: 5, ownerName: 'NORA' },
      { floorNum: 4, ownerName: 'SAM' },
      { floorNum: 3, ownerName: 'PIP' },
      { floorNum: 2, ownerName: 'MARTA' },
    ],
  },
});

// 2. Doors Open on Floor 1: Swamp + Office Carpet + Walrus in a Tie!
snap('02-swamp-walrus', 1100, 720, {
  mode: 'ride',
  ride: {
    phase: 'doors_open', floor: 1, targetFloor: 1, phaseTime: 1.5, doorTimer: 3.4, doorPos: 0.96, boardProgress: 0.32,
    weight: 105, maxWeight: 480, awkward: 24, maxAwkward: 100, myTips: 28,
    riders: [{ name: 'MARTA', doorCmd: 'open' }, { name: 'PIP', doorCmd: 'close' }],
    floorData: { ...FOUNDING_FLOORS[0], floorNum: 1, line: 'Going up? Excuse me, this meeting is late.' },
    waiting: { char: 'walrus', item: 'tie', weight: 165, dest: 5, tip: 44, line: 'Going up? Excuse me, this meeting is late.' },
    passengers: [
      { uid: 1, slot: 1, char: 'bride', item: 'bouquet', dest: 4, mood: 'neutral' },
      { uid: 2, slot: 2, char: 'goat', item: 'taxes', dest: 6, mood: 'neutral' },
    ],
    warnings: [{ kind: 'bad', actorSlot: 2, targetSlot: 1, progress: 0.72, label: "The Goat ate the Bride's Bouquet!" }],
  },
  toast: { text: 'F1 · BUILDING SUPER — Hold Open or Slam Close!', tone: 'info', until: 10 },
});

// 3. Chaos Mid-Ride: Goat, Bride, Tuba, Baby, Walrus, BBQ Dad, Ice Sculpture!
snap('03-chaos-ride', 1100, 720, {
  mode: 'ride',
  ride: {
    phase: 'doors_open', floor: 6, targetFloor: 6, phaseTime: 2.0, doorTimer: 2.8, doorPos: 0.92, boardProgress: 0.4,
    weight: 410, maxWeight: 480, awkward: 78, maxAwkward: 100, myTips: 96,
    riders: [{ name: 'MARTA', doorCmd: null }],
    floorData: { ...FOUNDING_FLOORS[8], floorNum: 6, ownerName: 'KAI', line: "Don't look, something is haunted." },
    waiting: { char: 'mime', item: 'doll', weight: 55, dest: 9, tip: 34, line: "Don't look, something is haunted." },
    passengers: [
      { uid: 1, slot: 0, char: 'tuba', item: 'tuba_horn', dest: 8, mood: 'neutral' },
      { uid: 2, slot: 1, char: 'baby', item: 'cake', dest: 7, mood: 'crying' },
      { uid: 3, slot: 2, char: 'walrus', item: 'tie', dest: 9, mood: 'crying' },
      { uid: 4, slot: 3, char: 'bbq', item: 'grill_pan', dest: 8, mood: 'neutral' },
      { uid: 5, slot: 4, char: 'ice', item: 'goldfish', dest: 10, mood: 'sweating', melted: true },
    ],
    warnings: [
      { kind: 'bad', actorSlot: 1, targetSlot: 2, progress: 0.65 },
      { kind: 'bad', actorSlot: 3, targetSlot: 4, progress: 0.85 },
    ],
  },
  toast: { text: 'The BBQ Dad melted the Ice Sculpture!', tone: 'bad', until: 10 },
});

// 4. Screaming Drop!
snap('04-screaming-drop', 1100, 720, {
  mode: 'ride',
  ride: {
    phase: 'dropping', floor: 9, targetFloor: 10, phaseTime: 1.1, doorTimer: 0, doorPos: 0,
    weight: 505, maxWeight: 480, awkward: 92, maxAwkward: 100, myTips: 112,
    riders: [{ name: 'MARTA' }],
    passengers: [
      { uid: 1, slot: 1, char: 'walrus', item: 'tie', dest: 12, mood: 'crying' },
      { uid: 2, slot: 2, char: 'goat', item: 'bouquet', dest: 11, mood: 'neutral' },
      { uid: 3, slot: 4, char: 'bride', item: 'bouquet', dest: 11, mood: 'angry', itemRuined: true },
    ],
    warnings: [],
    dropInfo: { fromFloor: 12, reason: "the Goat eating the Bride's Bouquet" },
  },
});

// 5. Mobile Portrait Phone View (390x844) — Beach with a Photocopier!
snap('05-phone-beach', 390, 844, {
  mode: 'ride',
  ride: {
    phase: 'doors_open', floor: 3, targetFloor: 3, phaseTime: 1.2, doorTimer: 3.9, doorPos: 0.96, boardProgress: 0.25,
    weight: 165, maxWeight: 480, awkward: 15, maxAwkward: 100, myTips: 44,
    riders: [{ name: 'MARTA', doorCmd: 'open' }],
    floorData: { ...FOUNDING_FLOORS[7], floorNum: 3, ownerName: 'SAM', line: 'No eye contact. my briefcase is very heavy.' },
    waiting: { char: 'accountant', item: 'coffee', weight: 70, dest: 7, tip: 34, line: 'No eye contact. my briefcase is very heavy.' },
    passengers: [
      { uid: 1, slot: 1, char: 'walrus', item: 'tie', dest: 6, mood: 'happy' },
      { uid: 2, slot: 4, char: 'clown', item: 'sax', dest: 5, mood: 'neutral' },
    ],
    warnings: [],
  },
});
