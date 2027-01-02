// Fills the biscuit tin: plays matches against the real granddaughter and keeps a varied
// handful, so her chair is never empty. Usage: node tools/tin.mjs > public/tin.mjs
import { allMoves, applyMove, checkWinner, countPieces, chooseGranddaughterMove, findInventedMove, findTeaCheat, pieceJumps } from '../public/checkers.mjs';
import { CHAPTERS, dealBoard } from '../public/matches.mjs';
import { boardText, cleanMatch, findFib, replay, QUIET_LIMIT } from '../public/replay.mjs';

export function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function playOne(ch, variant, gp, seed) {
  const rng = dice(seed), age = CHAPTERS[ch].age, ev = [], flat = (m) => [...m.from, ...m.to];
  const pick = (a) => a[Math.floor(rng() * a.length)], d = (lo, hi) => Math.round(lo + rng() * (hi - lo));
  const tricks = ['hum', 'sigh', 'biscuits', 'squirrel'];
  const start = dealBoard(ch, variant);
  let board = start, quiet = 0, tea = false, rule = false;
  const trick = (chance) => {
    if (!tricks.length || rng() > chance) return;
    const k = tricks.splice(Math.floor(rng() * tricks.length), 1)[0];
    const e = { k, d: d(8, 22) };
    if (k === 'hum') e.m = (pick(allMoves(board, 'p').steps) || pick(allMoves(board, 'p').all)).from.slice();
    ev.push(e);
  };
  for (let turn = 1; turn < 30; turn++) {
    const { jumps, steps } = allMoves(board, 'p');
    const honest = steps.filter((m) => !findFib(board, m)), fibs = steps.filter((m) => findFib(board, m));
    const fib = fibs.length && (rng() < 0.52 || (!jumps.length && !honest.length));
    const move = fib ? pick(fibs) : pick(jumps.length ? jumps : honest);
    if (!move) return null;
    if (rng() < 0.3) ev.push({ k: 'lift', d: d(7, 16), m: (jumps[0] || pick(steps)).from.slice() });
    trick(fib ? 0.5 : 0.22);
    ev.push({ k: 'p', d: d(8, 30), m: flat(move) });
    let res = applyMove(board, move);
    board = res.board;
    quiet = res.captured ? 0 : quiet + 1;
    while (res.moreJumps.length) {
      if (checkWinner(board, 'g')) return null;
      if (rng() < 0.6) { ev.push({ k: 'stop', d: d(8, 18) }); break; }
      const j = res.moreJumps[0];
      ev.push({ k: 'p', d: d(6, 12), m: flat(j) });
      res = applyMove(board, j);
      board = res.board;
    }
    if (checkWinner(board, 'g')) return null;
    const n = countPieces(board);
    if (!tea && turn >= 2 && n.p >= 2 && n.g >= 1) {
      const cheat = findTeaCheat(board, age);
      if (cheat) {
        tea = true;
        const ok = rng() < 0.7;
        ev.push({ k: 'tea', d: 10, m: [...cheat.from, ...cheat.to], kind: cheat.kind, ok });
        if (ok) board = replayTea(board, cheat);
      }
    }
    const inv = !rule && turn >= 2 && !allMoves(board, 'g').jumps.length && findInventedMove(board, age);
    if (inv) {
      rule = true;
      ev.push({ k: 'rule', d: 8, m: flat(inv.move), kind: inv.kind, ok: rng() < 0.6 });
      const next = board.map((r) => r.slice());
      next[inv.move.to[0]][inv.move.to[1]] = inv.move.crown ? 'G' : 'g';
      next[inv.move.from[0]][inv.move.from[1]] = '';
      board = next;
    } else {
      let choice = chooseGranddaughterMove(board, { age, turn, rng });
      if (!choice) return null;
      for (;;) {
        ev.push({ k: 'g', d: 8, m: flat(choice.move) });
        const r = applyMove(board, choice.move);
        board = r.board;
        quiet = r.captured ? 0 : quiet + 1;
        if (!r.moreJumps.length) break;
        choice = { move: pieceJumps(board, ...choice.move.to)[0] };
      }
    }
    const w = checkWinner(board, 'p');
    if (w === 'p') return null;
    if (w === 'g' || quiet >= QUIET_LIMIT) return cleanMatch({ ch, gp, board: boardText(start), ev });
  }
  return null;
}

function replayTea(board, cheat) {
  const next = board.map((r) => r.slice());
  const piece = cheat.kind === 'flip_king' ? 'G' : cheat.from[0] < 0 ? 'g' : next[cheat.from[0]][cheat.from[1]];
  if (cheat.from[0] >= 0) next[cheat.from[0]][cheat.from[1]] = '';
  next[cheat.to[0]][cheat.to[1]] = piece === 'g' && cheat.to[0] === 5 ? 'G' : piece;
  return next;
}

if (process.argv[1]?.endsWith('tin.mjs')) {
  const out = [];
  let seed = Number(process.argv[2] || 7);
  for (let i = 0; i < 12; i++) {
    const ch = i % 3, want = ['skip', 'feed', 'stop', 'skip'][Math.floor(i / 3)];
    for (let tries = 0; tries < 60000; tries++) {
      const m = playOne(ch, Math.floor(i / 3) % 2, (i + Math.floor(i / 3)) % 2 ? 'Grandma' : 'Grandpa', seed++);
      if (!m) continue;
      let g;
      try { g = replay(m, { strict: true }); } catch { continue; } // some go on too long
      const t = g.turns.length, f = g.fibs.length, covers = m.ev.filter((e) => ['hum', 'biscuits', 'squirrel'].includes(e.k)).length;
      const range = ch === 0 ? [4, 6] : [5, 8];
      if (t < range[0] || t > range[1] || f < 2 || f > 4 || t - f < 2 || covers < 2) continue;
      if (!g.fibs.some((x) => x.fib.kind === want) || !g.fibs.some((x) => x.fib.kind === 'skip')) continue;
      out.push(m);
      break;
    }
  }
  console.log('// Matches that come with the kitchen. Made by tools/tin.mjs.\nexport const TIN = [\n' + out.map((m) => '  ' + JSON.stringify(m)).join(',\n') + ',\n];');
}
