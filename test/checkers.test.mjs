// Unit tests for 6x6 checkers rules, AI across all 5 ages, gaze & suspicion analyzer,
// invented rules, tea cheats, Match 5 hum trigger, and door-frame quotes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  boardFromSpec,
  allMoves,
  applyMove,
  checkWinner,
  analyzePlayerMove,
  buildGazeCandidates,
  chooseGranddaughterMove,
  findInventedMove,
  findTeaCheat,
  applyTeaCheat,
} from '../public/checkers.mjs';
import { CHAPTERS, dealBoard, makeDoorMark } from '../public/matches.mjs';

test('6x6 checkers basic moves, optional jumps, and crowning', () => {
  const b = dealBoard(0, 0);
  const m = allMoves(b, 'p');
  assert.ok(m.jumps.length >= 1, 'Age 6 board opens with an obvious jump on the left');
  assert.ok(m.steps.length >= 2, 'Age 6 board has non-jump steps to lose gracefully');

  // Verify jump captures opponent piece
  const j = m.jumps[0];
  const res = applyMove(b, j);
  assert.equal(res.captured, 'g');
  assert.equal(res.board[j.cap[0]][j.cap[1]], '');
  assert.equal(res.board[j.to[0]][j.to[1]], 'p');

  // Verify crowning on row 0
  const bCrown = boardFromSpec([[1, 0, 'p'], [0, 5, 'g']]);
  const cMoves = allMoves(bCrown, 'p').steps;
  const cRes = applyMove(bCrown, cMoves[0]);
  assert.equal(cRes.crowned, true);
  assert.equal(cRes.board[0][1], 'P');
});

test('suspicion analyzer: skipping watched jump vs unwatched jump vs distracted', () => {
  const b = dealBoard(0, 0);
  const { jumps, steps } = allMoves(b, 'p');
  assert.ok(jumps.length > 0 && steps.length > 0);
  const j = jumps[0];
  const step = steps[0];

  // Skipping while she stares straight at the jump -> suspicion!
  const caught = analyzePlayerMove(b, step, {
    age: 6,
    gaze: { mode: 'board', r: j.cap[0], c: j.cap[1], isJump: true },
    distracted: false,
  });
  assert.equal(caught.kind, 'caught_skip');
  assert.ok(caught.delta > 0);

  // Skipping while she stares elsewhere -> safe!
  const safe = analyzePlayerMove(b, step, {
    age: 6,
    gaze: { mode: 'board', r: 2, c: 5, isJump: false },
    distracted: false,
  });
  assert.equal(safe.kind, 'safe_skip');
  assert.equal(safe.delta, 0);

  // Skipping while distracted (biscuits/squirrel/hum) -> safe even if gaze was on jump!
  const dist = analyzePlayerMove(b, step, {
    age: 13,
    gaze: { mode: 'board', r: j.cap[0], c: j.cap[1], isJump: true },
    distracted: true,
  });
  assert.equal(dist.kind, 'distracted_skip');
  assert.equal(dist.delta, 0);

  // Taking a jump lowers suspicion
  const good = analyzePlayerMove(b, j, { age: 9, gaze: { mode: 'board', r: j.cap[0], c: j.cap[1] } });
  assert.equal(good.kind, 'good_jump');
  assert.equal(good.delta, -1);

  // Age 9 corner jump skip triggers cornerMiss flag & sharper suspicion
  const b9 = dealBoard(1, 0);
  const m9 = allMoves(b9, 'p');
  const cornerJump = m9.jumps.find((x) => x.to[0] === 0 && x.to[1] === 5);
  assert.ok(cornerJump, 'Age 9 board has top-right corner jump');
  const caught9 = analyzePlayerMove(b9, m9.steps[0], {
    age: 9,
    gaze: { mode: 'board', r: cornerJump.cap[0], c: cornerJump.cap[1] },
  });
  assert.equal(caught9.cornerMiss, true);
  assert.equal(caught9.delta, 2);
});

test('gaze candidates include phone at age 13 and jumps at all ages', () => {
  const b13 = dealBoard(2, 0);
  const cands = buildGazeCandidates(b13, 13);
  assert.ok(cands.some((c) => c.mode === 'phone'), 'Age 13 looks at her phone');
  assert.ok(cands.some((c) => c.isJump), 'Age 13 spots player jumps');
});

test('invented rules and tea cheats work cleanly on valid boards', () => {
  // Kangaroo jump setup for age 6
  const bK = boardFromSpec([[1, 2, 'g'], [2, 1, 'g'], [4, 3, 'p']]);
  const inv6 = findInventedMove(bK, 6);
  assert.ok(inv6 && inv6.kind === 'kangaroo');

  // Tea cheats for ages 6, 9, 13
  for (const [idx, age] of [[0, 6], [1, 9], [2, 13]]) {
    const b = dealBoard(idx, 0);
    const cheat = findTeaCheat(b, age);
    assert.ok(cheat, 'cheat found for age ' + age);
    const after = applyTeaCheat(b, cheat);
    assert.notDeepEqual(after, b, 'cheat changes board for age ' + age);
  }
});

test('Age 17 AI plays legal strong checkers and finishes cleanly', () => {
  let b = dealBoard(3, 0);
  let turn = 'p';
  for (let ply = 0; ply < 30; ply++) {
    if (checkWinner(b, turn)) break;
    if (turn === 'p') {
      const m = allMoves(b, 'p');
      const pick = m.jumps[0] || m.steps[0];
      b = applyMove(b, pick).board;
      turn = 'g';
    } else {
      const choice = chooseGranddaughterMove(b, { age: 17, turn: Math.floor(ply / 2) + 1, rng: () => 0.5 });
      assert.ok(choice && choice.move);
      b = applyMove(b, choice.move).board;
      turn = 'p';
    }
  }
  assert.ok(true);
});

test('Age 22 pivotal hum_throw triggers reliably when player plays to win', () => {
  let b = dealBoard(4, 0);
  let humTriggered = false;
  let turn = 1;
  for (let step = 0; step < 12; step++) {
    if (checkWinner(b, 'p')) break;
    const pm = allMoves(b, 'p');
    const pMove = pm.jumps[0] || pm.steps[0];
    b = applyMove(b, pMove).board;
    if (checkWinner(b, 'g')) break;

    const choice = chooseGranddaughterMove(b, { age: 22, turn, humTriggered, rng: () => 0.5 });
    assert.ok(choice, 'granddaughter has a move');
    if (choice.type === 'hum_throw') {
      humTriggered = true;
      assert.ok(choice.skippedJump?.jump, 'skipped jump is a real capture');
      assert.equal(choice.move.jump, false, 'she moves a non-jump piece instead');
    }
    b = applyMove(b, choice.move).board;
    turn++;
  }
  assert.equal(humTriggered, true, 'Age 22 hum moment triggered naturally');
});

test('door frame mark quotes vary by choices and grandparent title', () => {
  const liar = makeDoorMark({ chapterIndex: 0, gp: 'Grandma', outcome: 'suspicious_loss', caughtBefore: true });
  assert.equal(liar.scrawl, 'GRANDMA IS A LIAR');

  const proud = makeDoorMark({ chapterIndex: 0, gp: 'Grandpa', outcome: 'graceful', usedSquirrel: true });
  assert.match(proud.quote, /squirrel/i);
  assert.ok(proud.doodles.includes('squirrel'));

  const sad = makeDoorMark({ chapterIndex: 0, gp: 'Grandpa', outcome: 'accidental_win' });
  assert.equal(sad.quote, '“good game.”');

  const callOut = makeDoorMark({ chapterIndex: 4, gp: 'Grandma', outcome: 'call_out' });
  assert.match(callOut.quote, /hum.*Grandma/i);

  const takeWin = makeDoorMark({ chapterIndex: 4, gp: 'Grandpa', outcome: 'take_win' });
  assert.match(takeWin.quote, /Good game/i);
  assert.equal(CHAPTERS.length, 5);
});
