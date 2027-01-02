// Captures rendered Canvas 2D snapshots of Don't You Dare for visual verification with tools/paint.py.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from './fakedom.mjs';
import { drawDoorFramePoster } from '../public/doorframe.mjs';
import { makeDoorMark } from '../public/matches.mjs';
import { recorder } from './recorder.mjs';

const outDir = process.argv[2] || 'shots';
const sizeArg = process.argv[3] || 'wide';
const dims = sizeArg === 'phone' ? { width: 412, height: 820 } : sizeArg === 'short' ? { width: 780, height: 380 } : { width: 1100, height: 720 };

await mkdir(outDir, { recursive: true });
const page = openPage({ ...dims, keep: true });
const { probe } = await import('../public/app.mjs');
const { S } = probe;

async function snap(name) {
  await page.pump(3);
  const data = page.snapshot();
  await writeFile(join(outDir, `${sizeArg}-${name}.json`), JSON.stringify(data));
}

// 1. Age 6 opening scene — she looks up holding a checker in the air and asks about worms!
page.el('play-grandpa').click();
await page.pump(8);
const { QUESTIONS, GROWN_UPS, recordReply } = await import('../public/talks.mjs');
const wormQ = QUESTIONS.find((q) => q.id === 'a6_worms');
S.talkQueue = [wormQ];
S.talk = null;
probe.openNextTalk();
await snap('01-age6-talk');

// 1b. After answering "Very long ones, in bonnets." -> snort face + worm-in-a-bonnet pinned to fridge!
probe.answerTalk(0);
await snap('01b-age6-worm-fridge');

// 2. Age 6 caught glaring + spilled biscuits
S.talk = null;
S.usedTricks.biscuits = true;
S.suspicion = 2;
S.mood = 'glare';
S.speech = '“Grandpa.”';
await snap('02-age6-glare');

// 3. Age 9 watching the corner + 1 mark on door frame + faded worm drawing on fridge
S.marks[0] = makeDoorMark({
  chapterIndex: 0,
  gp: 'Grandpa',
  outcome: 'graceful',
  usedSquirrel: true,
  talkLine: 'Worms have VERY long grandmas.',
});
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
S.marks[1] = makeDoorMark({
  chapterIndex: 1,
  gp: 'Grandpa',
  outcome: 'suspicious_loss',
  caughtBefore: true,
  talkLine: 'Grandpa lost a best friend once too.',
});
S.chapterIndex = 2;
S.board = (await import('../public/matches.mjs')).dealBoard(2, 0);
S.suspicion = 0;
S.mood = 'think';
S.speech = '“Hold on, one sec— okay, your move, Grandpa.”';
S.gaze = { mode: 'phone', r: -1, c: -1, isJump: false };
await snap('04-age13-phone');

// 5. Age 22 as "the one who studies worms" + faded worm on fridge + returning question & Call Her Out!
S.marks[2] = makeDoorMark({
  chapterIndex: 2,
  gp: 'Grandpa',
  outcome: 'graceful',
  usedBiscuits: true,
  talkLine: 'Called Maya. Awkward, then fine.',
});
S.marks[3] = makeDoorMark({
  chapterIndex: 3,
  gp: 'Grandpa',
  outcome: 'real_loss',
  talkLine: 'If I hate it, the door’s unlocked.',
});
S.chapterIndex = 4;
S.board = (await import('../public/matches.mjs')).dealBoard(4, 0);
S.grownUp = GROWN_UPS.worms;
S.hum22Seen = true;
S.mood = 'hum22';
S.speech = '“Hmm…”';
S.gaze = { mode: 'board', r: 2, c: 5, isJump: true };
S.tip = 'You can call her out — or take the win. Both are good.';
await snap('05-age22-hum');
void recordReply;

// 6. Her side of the table: thinking, tricks, caught, hurt, hugging, and the title with a note up
const { replay } = await import('../public/replay.mjs');
const { TIN } = await import('../public/tin.mjs');
probe.link.taken = true;
probe.link.ws?.close();
async function sit(i) {
  S.mode = 'title';
  probe.cellar.tin = i;
  page.el('sit-chair').hidden = false;
  page.el('sit-chair').click();
  await page.pump(2);
}
const until = async (test) => { for (let i = 0; i < 9000 && !test(probe.chair?.view); i++) await page.pump(1); };
async function away() { page.el('leave-chair').onclick(); await until(() => S.mode === 'title'); }
await sit(0);
await until(() => probe.swing?.t > 0.5);
await snap('07-swing');
await until((v) => v.rolling > 0.2 && v.rolling < 0.66);
await snap('08-her-biscuits');
await until(() => probe.chair.canLook && probe.chair.turn.fib);
await snap('09-her-window');
probe.chair.look();
await page.pump(25);
await snap('10-her-caught');
await until((v) => v.hum && v.anim);
await snap('13-her-hum');
await away();
await sit(0);
await until(() => probe.chair.canLook && !probe.chair.turn.fib);
probe.chair.look();
await page.pump(25);
await snap('12-her-hurt');
await away();
await sit(1);
await until((v) => v.squirrel > 0.3 && v.squirrel < 0.6);
await snap('11-her-squirrel');
await until(() => probe.chair.phase === 'over');
page.el('seat-keep').click();
await page.pump(20);
await snap('14-her-hug');
await away();
await sit(5);
await until((v) => v.anim?.hers);
await snap('15-her-age13');
await away();
S.notes = [{ id: 'x', match: TIN[0], sat: [[0, 3, 'keep']], game: replay(TIN[0]) }];
S.freshNotes = 1;
S.mode = 'title';
S.chairOut = true;
await snap('16-title');

// 7. Final Shareable Door Frame Poster (720x1280)
const finalMarks = [
  S.marks[0],
  S.marks[1],
  S.marks[2],
  S.marks[3],
  makeDoorMark({
    chapterIndex: 4,
    gp: 'Grandpa',
    outcome: 'call_out',
    talkLine: 'Worms have VERY long grandmas.',
    grownUp: GROWN_UPS.worms,
  }),
];
finalMarks[0].star = true;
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
if (probe.error) throw probe.error;
console.log('Captured snapshots in', outDir);
process.exit(0);
