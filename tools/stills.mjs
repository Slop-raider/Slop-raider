// Captures rendered Canvas 2D snapshots of Don't You Dare for visual verification with tools/paint.py.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from './fakedom.mjs';
import { drawDoorFramePoster } from '../public/doorframe.mjs';
import { makeDoorMark } from '../public/matches.mjs';
import { recorder } from './recorder.mjs';

const outDir = process.argv[2] || 'shots';
const sizeArg = process.argv[3] || 'wide';
const dims = sizeArg === 'phone' ? { width: 412, height: 820 } : { width: 1100, height: 720 };

await mkdir(outDir, { recursive: true });
const page = openPage({ ...dims, keep: true });
const { probe } = await import('../public/app.mjs');
const { S } = probe;

async function snap(name) {
  await page.pump(3);
  const data = page.snapshot();
  await writeFile(join(outDir, `${sizeArg}-${name}.json`), JSON.stringify(data));
}

// 1. Age 6 opening scene
page.el('play-grandpa').click();
await page.pump(8);
S.gaze = { mode: 'board', r: 2, c: 1, isJump: true };
await snap('01-age6');

// 2. Age 6 caught glaring + spilled biscuits
S.usedTricks.biscuits = true;
S.suspicion = 2;
S.mood = 'glare';
S.speech = '“Grandpa.”';
await snap('02-age6-glare');

// 3. Age 9 watching the corner + 1 mark on door frame
S.marks[0] = makeDoorMark({ chapterIndex: 0, gp: 'Grandpa', outcome: 'graceful', usedSquirrel: true });
S.chapterIndex = 1;
S.board = (await import('../public/matches.mjs')).dealBoard(1, 0);
S.usedTricks = { hum: false, sigh: false, biscuits: false, squirrel: false };
S.squirrelUsedInEarlierMatch = true;
S.suspicion = 1;
S.mood = 'think';
S.speech = '“Wait — why do you always miss the corner, Grandpa?”';
S.gaze = { mode: 'board', r: 1, c: 4, isJump: true };
await snap('03-age9');

// 4. Age 13 with phone + 2 marks on door frame
S.marks[1] = makeDoorMark({ chapterIndex: 1, gp: 'Grandpa', outcome: 'suspicious_loss', caughtBefore: true });
S.chapterIndex = 2;
S.board = (await import('../public/matches.mjs')).dealBoard(2, 0);
S.suspicion = 0;
S.mood = 'think';
S.speech = '“Hold on, one sec— okay, your move, Grandpa.”';
S.gaze = { mode: 'phone', r: -1, c: -1, isJump: false };
await snap('04-age13-phone');

// 5. Age 22 pivotal hum moment + Call Her Out button + 4 marks on door frame!
S.marks[2] = makeDoorMark({ chapterIndex: 2, gp: 'Grandpa', outcome: 'graceful', usedBiscuits: true });
S.marks[3] = makeDoorMark({ chapterIndex: 3, gp: 'Grandpa', outcome: 'real_loss' });
S.chapterIndex = 4;
S.board = (await import('../public/matches.mjs')).dealBoard(4, 0);
S.hum22Seen = true;
S.mood = 'hum22';
S.speech = '“Hmm…”';
S.gaze = { mode: 'board', r: 2, c: 5, isJump: true };
S.tip = 'You can call her out — or take the win. Both are good.';
await snap('05-age22-hum');

// 6. Final Shareable Door Frame Poster (720x1280)
const finalMarks = [
  S.marks[0],
  S.marks[1],
  S.marks[2],
  S.marks[3],
  makeDoorMark({ chapterIndex: 4, gp: 'Grandpa', outcome: 'call_out' }),
];
const pctx = recorder({ keep: true });
drawDoorFramePoster(pctx, 720, 1280, {
  marks: finalMarks,
  gp: 'Grandpa',
  stats: { completed: 42, callOut: 19, takeWin: 23 },
});
await writeFile(
  join(outDir, '06-doorframe-poster.json'),
  JSON.stringify({ width: 720, height: 1280, ops: pctx.ops, layers: [] })
);
console.log('Captured snapshots in', outDir);
process.exit(0);
