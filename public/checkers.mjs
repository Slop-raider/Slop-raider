// Pure 6x6 checkers engine, AI, gaze planner, and suspicion analyzer.
// Dark squares have (r + c) % 2 === 1.
// Granddaughter ('g'/'G') sits at row 0 and moves down (+1).
// Grandparent  ('p'/'P') sits at row 5 and moves up   (-1).

export const SIZE = 6;

export function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
}

export function cloneBoard(board) {
  return board.map((row) => row.slice());
}

export function boardFromSpec(spec) {
  const b = emptyBoard();
  for (const [r, c, piece] of spec) b[r][c] = piece;
  return b;
}

export function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

export function isDark(r, c) {
  return ((r + c) & 1) === 1;
}

export function owner(cell) {
  if (!cell) return null;
  return cell === 'p' || cell === 'P' ? 'p' : 'g';
}

export function isKing(cell) {
  return cell === 'P' || cell === 'G';
}

export function otherSide(side) {
  return side === 'p' ? 'g' : 'p';
}

export function countPieces(board) {
  let p = 0, g = 0, pKings = 0, gKings = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      if (v === 'p') p++;
      else if (v === 'P') { p++; pKings++; }
      else if (v === 'g') g++;
      else if (v === 'G') { g++; gKings++; }
    }
  }
  return { p, g, pKings, gKings };
}

export function boardKey(board, side = '') {
  return side + ':' + board.map((r) => r.map((v) => v || '.').join('')).join('/');
}

function dirsFor(cell) {
  if (cell === 'P' || cell === 'G') return [-1, 1];
  return cell === 'p' ? [-1] : [1];
}

function wouldCrown(cell, toR) {
  if (cell === 'p' && toR === 0) return true;
  if (cell === 'g' && toR === SIZE - 1) return true;
  return false;
}

export function pieceJumps(board, r, c) {
  const cell = board[r][c];
  if (!cell) return [];
  const side = owner(cell);
  const foe = otherSide(side);
  const out = [];
  for (const dr of dirsFor(cell)) {
    for (const dc of [-1, 1]) {
      const mr = r + dr, mc = c + dc;
      const nr = r + dr * 2, nc = c + dc * 2;
      if (!inBounds(nr, nc)) continue;
      if (owner(board[mr][mc]) === foe && !board[nr][nc]) {
        out.push({
          from: [r, c],
          to: [nr, nc],
          cap: [mr, mc],
          jump: true,
          crown: wouldCrown(cell, nr),
        });
      }
    }
  }
  return out;
}

export function pieceSteps(board, r, c) {
  const cell = board[r][c];
  if (!cell) return [];
  const out = [];
  for (const dr of dirsFor(cell)) {
    for (const dc of [-1, 1]) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && !board[nr][nc]) {
        out.push({
          from: [r, c],
          to: [nr, nc],
          cap: null,
          jump: false,
          crown: wouldCrown(cell, nr),
        });
      }
    }
  }
  return out;
}

export function allMoves(board, side) {
  const jumps = [];
  const steps = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (owner(board[r][c]) !== side) continue;
      jumps.push(...pieceJumps(board, r, c));
      steps.push(...pieceSteps(board, r, c));
    }
  }
  return { jumps, steps, all: [...jumps, ...steps] };
}

export function legalMovesForPiece(board, r, c, { chainOnly = false } = {}) {
  const jumps = pieceJumps(board, r, c);
  if (chainOnly) return jumps;
  return [...jumps, ...pieceSteps(board, r, c)];
}

export function applyMove(board, move) {
  const next = cloneBoard(board);
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  let piece = next[fr][fc];
  next[fr][fc] = '';
  let captured = null;
  if (move.cap) {
    captured = next[move.cap[0]][move.cap[1]];
    next[move.cap[0]][move.cap[1]] = '';
  }
  let crowned = false;
  if (piece === 'p' && tr === 0) { piece = 'P'; crowned = true; }
  else if (piece === 'g' && tr === SIZE - 1) { piece = 'G'; crowned = true; }
  next[tr][tc] = piece;
  const moreJumps = move.jump && !crowned ? pieceJumps(next, tr, tc) : [];
  return { board: next, captured, crowned, moreJumps };
}

export function checkWinner(board, nextTurn) {
  const counts = countPieces(board);
  if (counts.p === 0) return 'g';
  if (counts.g === 0) return 'p';
  const moves = allMoves(board, nextTurn);
  if (moves.all.length === 0) return otherSide(nextTurn);
  return null;
}

export function isCornerSquare(r, c) {
  return (r === 0 && (c === 1 || c === 5)) || (r === 1 && c === 0) || (r === 4 && c === 5) || (r === 5 && (c === 0 || c === 4));
}

// Analyze how suspicious a grandparent's move looks to the granddaughter.
export function analyzePlayerMove(boardBefore, move, {
  age = 6,
  playForReal = false,
  gaze = null,
  distracted = false,
  forcedChain = false,
} = {}) {
  if (playForReal) {
    return { delta: 0, kind: 'real', cornerMiss: false, watchedJump: null };
  }

  const movesBefore = forcedChain
    ? { jumps: pieceJumps(boardBefore, move.from[0], move.from[1]), steps: [], all: [] }
    : allMoves(boardBefore, 'p');

  // Taking a jump always looks earnest and reassuring.
  if (move.jump) {
    return { delta: -1, kind: 'good_jump', cornerMiss: false, watchedJump: null };
  }

  const availableJumps = movesBefore.jumps;
  const { board: boardAfter, crowned } = applyMove(boardBefore, move);

  // Skipped an available jump!
  if (availableJumps.length > 0) {
    const cornerJump = availableJumps.find((j) => isCornerSquare(j.to[0], j.to[1]) || isCornerSquare(j.cap[0], j.cap[1]));
    if (distracted) {
      return { delta: 0, kind: 'distracted_skip', cornerMiss: Boolean(cornerJump), watchedJump: null };
    }
    const watched = gaze && gaze.mode === 'board'
      ? availableJumps.find((j) =>
          (gaze.r === j.from[0] && gaze.c === j.from[1]) ||
          (gaze.r === j.cap[0] && gaze.c === j.cap[1]) ||
          (gaze.r === j.to[0] && gaze.c === j.to[1])
        )
      : null;

    if (watched) {
      const cornerMiss = isCornerSquare(watched.to[0], watched.to[1]) || isCornerSquare(watched.cap[0], watched.cap[1]);
      let delta = 1;
      if (age >= 13) delta = 2;
      else if (age >= 9) delta = cornerMiss ? 2 : 1;
      return { delta, kind: 'caught_skip', cornerMiss, watchedJump: watched };
    }
    return { delta: 0, kind: 'safe_skip', cornerMiss: Boolean(cornerJump), watchedJump: null };
  }

  // No jump was skipped. Did we walk straight into her capture while she watched?
  const herJumpsAfter = allMoves(boardAfter, 'g').jumps;
  const fedMovedPiece = herJumpsAfter.find((j) => j.cap[0] === move.to[0] && j.cap[1] === move.to[1]);

  if (fedMovedPiece) {
    // Check if there was a safe non-feeding move available.
    const safeAlternative = movesBefore.steps.some((m) => {
      const { board: b2 } = applyMove(boardBefore, m);
      return !allMoves(b2, 'g').jumps.some((j) => j.cap[0] === m.to[0] && j.cap[1] === m.to[1]);
    });
    const watchingLanding = gaze && gaze.mode === 'board' && (
      (gaze.r === move.to[0] && gaze.c === move.to[1]) ||
      (gaze.r === fedMovedPiece.from[0] && gaze.c === fedMovedPiece.from[1])
    );

    if (safeAlternative && !distracted && watchingLanding) {
      if (age >= 13) return { delta: 1, kind: 'blatant_feed', cornerMiss: false, watchedJump: null };
      if (age >= 9) return { delta: 1, kind: 'blatant_feed', cornerMiss: false, watchedJump: null };
      // Age 6: she's just excited to jump you!
      return { delta: 0, kind: 'natural_feed', cornerMiss: false, watchedJump: null };
    }
    return { delta: 0, kind: 'natural_feed', cornerMiss: false, watchedJump: null };
  }

  // Crowning or setting up a credible threat lowers suspicion slightly.
  const threatsAfter = pieceJumps(boardAfter, move.to[0], move.to[1]).length > 0;
  if (crowned || threatsAfter) {
    return { delta: -1, kind: 'strong_step', cornerMiss: false, watchedJump: null };
  }

  return { delta: 0, kind: 'natural', cornerMiss: false, watchedJump: null };
}

// Compute what squares her eyes should wander over during the player's turn.
export function buildGazeCandidates(board, age = 6) {
  const { jumps } = allMoves(board, 'p');
  const herMoves = allMoves(board, 'g');
  const candidates = [];

  for (const j of jumps) {
    const corner = isCornerSquare(j.to[0], j.to[1]) || isCornerSquare(j.cap[0], j.cap[1]);
    const weight = age >= 13 ? 4.5 : age >= 9 ? (corner ? 3.8 : 2.5) : 1.3;
    candidates.push({
      mode: 'board',
      r: j.cap[0],
      c: j.cap[1],
      isJump: true,
      jumpMove: j,
      corner,
      weight,
    });
  }

  // Her own pieces she's plotting with
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (owner(board[r][c]) !== 'g') continue;
      const w = age >= 13 ? 0.9 : age >= 9 ? 1.4 : 2.2;
      candidates.push({ mode: 'board', r, c, isJump: false, jumpMove: null, corner: false, weight: w });
    }
  }

  // Her own threatening targets
  for (const m of herMoves.steps.slice(0, 3)) {
    candidates.push({
      mode: 'board',
      r: m.to[0],
      c: m.to[1],
      isJump: false,
      jumpMove: null,
      corner: isCornerSquare(m.to[0], m.to[1]),
      weight: age >= 9 ? 1.2 : 0.8,
    });
  }

  if (age === 13) {
    candidates.push({ mode: 'phone', r: -1, c: -1, isJump: false, jumpMove: null, corner: false, weight: 3.4 });
  }

  if (candidates.length === 0) {
    candidates.push({ mode: 'board', r: 2, c: 3, isJump: false, jumpMove: null, corner: false, weight: 1 });
  }

  return candidates;
}

// ---------- Minimax Evaluator for Smart AI (Ages 13, 17, 22) ----------
function evaluate(board, forSide) {
  let score = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      if (!v) continue;
      const centerBonus = (c >= 1 && c <= 4 && r >= 1 && r <= 4) ? 10 : 0;
      if (v === 'g') score += 100 + r * 14 + centerBonus + (r === 0 ? 12 : 0);
      else if (v === 'G') score += 185 + centerBonus;
      else if (v === 'p') score -= 100 + (SIZE - 1 - r) * 14 + centerBonus + (r === SIZE - 1 ? 12 : 0);
      else if (v === 'P') score -= 185 + centerBonus;
    }
  }
  const gMob = allMoves(board, 'g').all.length;
  const pMob = allMoves(board, 'p').all.length;
  score += (gMob - pMob) * 6;
  return forSide === 'g' ? score : -score;
}

// Full turn expansion (respecting mandatory jumps for strict minimax simulation)
function strictMoves(board, side) {
  const { jumps, steps } = allMoves(board, side);
  return jumps.length ? jumps : steps;
}

function alphabeta(board, depth, alpha, beta, side, rootSide) {
  const winner = checkWinner(board, side);
  if (winner) {
    return winner === rootSide ? 10000 + depth * 20 : -10000 - depth * 20;
  }
  if (depth <= 0) return evaluate(board, rootSide);

  const moves = strictMoves(board, side);
  const maximizing = side === rootSide;

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const { board: b2, moreJumps } = applyMove(board, m);
      const val = moreJumps.length > 0
        ? alphabeta(b2, depth, alpha, beta, side, rootSide)
        : alphabeta(b2, depth - 1, alpha, beta, otherSide(side), rootSide);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const { board: b2, moreJumps } = applyMove(board, m);
      const val = moreJumps.length > 0
        ? alphabeta(b2, depth, alpha, beta, side, rootSide)
        : alphabeta(b2, depth - 1, alpha, beta, otherSide(side), rootSide);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

function scoreMoveMinimax(board, move, depth) {
  const { board: b2, moreJumps } = applyMove(board, move);
  if (moreJumps.length > 0) {
    // Evaluate best follow-up chain
    let best = -Infinity;
    for (const j2 of moreJumps) {
      const v = scoreMoveMinimax(b2, j2, depth);
      if (v > best) best = v;
    }
    return best;
  }
  return alphabeta(b2, depth - 1, -Infinity, Infinity, 'p', 'g');
}

// Find an invented rule move for Age 6 ("Kangaroo Jump": hop over own piece) or Age 9 ("Early Princess Crown").
export function findInventedMove(board, age) {
  if (age === 6) {
    // Kangaroo jump: one of her regular pieces hops diagonally over her OWN piece to an empty dark square!
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] !== 'g') continue;
        for (const dc of [-1, 1]) {
          const mr = r + 1, mc = c + dc;
          const nr = r + 2, nc = c + dc * 2;
          if (!inBounds(nr, nc)) continue;
          if (owner(board[mr][mc]) === 'g' && !board[nr][nc]) {
            return {
              kind: 'kangaroo',
              move: { from: [r, c], to: [nr, nc], cap: null, jump: false, crown: nr === SIZE - 1, invented: 'kangaroo' },
              over: [mr, mc],
            };
          }
        }
      }
    }
    // Fallback invented rule at 6: "Sideways slide! It's a crab piece!"
    for (let r = 1; r <= 4; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] !== 'g') continue;
        for (const dc of [-2, 2]) {
          const nc = c + dc;
          if (inBounds(r, nc) && isDark(r, nc) && !board[r][nc]) {
            return {
              kind: 'crab',
              move: { from: [r, c], to: [r, nc], cap: null, jump: false, crown: false, invented: 'crab' },
              over: null,
            };
          }
        }
      }
    }
  } else if (age === 9) {
    // "Maya's school rule": a piece on row 3 or 4 gets promoted to a King early, or steps backward once.
    for (let r = 3; r <= 4; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] !== 'g') continue;
        for (const dc of [-1, 1]) {
          const nr = r + 1, nc = c + dc;
          if (inBounds(nr, nc) && !board[nr][nc]) {
            return {
              kind: 'early_king',
              move: { from: [r, c], to: [nr, nc], cap: null, jump: false, crown: true, invented: 'early_king' },
              over: null,
            };
          }
        }
      }
    }
  }
  return null;
}

// Find a cheeky tea-time cheat for Matches 1, 2, 3.
export function findTeaCheat(board, age) {
  if (age === 6) {
    // Quietly slides one of her pieces 1 square closer (forward diagonally) onto an empty dark square
    for (let r = 0; r < SIZE - 1; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (owner(board[r][c]) !== 'g') continue;
        for (const dc of [-1, 1]) {
          const nr = r + 1, nc = c + dc;
          if (inBounds(nr, nc) && !board[nr][nc]) {
            return {
              kind: 'slide',
              from: [r, c],
              to: [nr, nc],
              piece: board[r][c],
              label: 'slides a red checker one square forward',
            };
          }
        }
      }
    }
  } else if (age === 9) {
    // Quietly flips one of her regular pieces upside-down into a King!
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 'g') {
          return {
            kind: 'flip_king',
            from: [r, c],
            to: [r, c],
            piece: 'G',
            label: 'flips a red checker over into a king',
          };
        }
      }
    }
  } else if (age === 13) {
    // Quietly sneaks a red piece back onto her back row (or slides one out of danger)
    for (const c of [1, 3, 5]) {
      if (!board[0][c]) {
        return {
          kind: 'sneak_back',
          from: [-1, c],
          to: [0, c],
          piece: 'g',
          label: 'slips a captured red piece back onto the back row',
        };
      }
    }
    for (let r = 1; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (owner(board[r][c]) !== 'g') continue;
        for (const dc of [-1, 1]) {
          const nr = r - 1, nc = c + dc;
          if (inBounds(nr, nc) && !board[nr][nc]) {
            return {
              kind: 'nudge',
              from: [r, c],
              to: [nr, nc],
              piece: board[r][c],
              label: 'nudges her piece one square out of reach',
            };
          }
        }
      }
    }
  }
  return null;
}

export function applyTeaCheat(board, cheat) {
  const next = cloneBoard(board);
  if (!cheat) return next;
  if (cheat.kind === 'slide' || cheat.kind === 'nudge') {
    const piece = next[cheat.from[0]][cheat.from[1]];
    next[cheat.from[0]][cheat.from[1]] = '';
    next[cheat.to[0]][cheat.to[1]] = (piece === 'g' && cheat.to[0] === SIZE - 1) ? 'G' : piece;
  } else if (cheat.kind === 'flip_king') {
    next[cheat.to[0]][cheat.to[1]] = 'G';
  } else if (cheat.kind === 'sneak_back') {
    next[cheat.to[0]][cheat.to[1]] = 'g';
  }
  return next;
}

// Main granddaughter move selector across all 5 ages.
export function chooseGranddaughterMove(board, {
  age = 6,
  turn = 1,
  humTriggered = false,
  chainFrom = null,
  rng = Math.random,
} = {}) {
  if (chainFrom) {
    const jumps = pieceJumps(board, chainFrom[0], chainFrom[1]);
    if (!jumps.length) return null;
    // In Match 5 after humming, she quietly stops chaining so grandparent can win!
    if (age === 22 && humTriggered) return null;
    return { type: 'normal', move: jumps[0] };
  }

  const { jumps, steps, all } = allMoves(board, 'g');
  if (all.length === 0) return null;

  // ---------- Age 22: The Final Match ----------
  if (age === 22) {
    // Pivotal moment: she spots a clear jump she could take, hums, and moves something else!
    if (!humTriggered && jumps.length > 0 && steps.length > 0 && (turn >= 2 || countPieces(board).p <= 2 || countPieces(board).g <= 2)) {
      const bestJump = jumps.slice().sort((a, b) => scoreMoveMinimax(board, b, 2) - scoreMoveMinimax(board, a, 2))[0];
      // Pick a harmless step that gives grandparent a nice capture or clean winning path
      const scoredSteps = steps.map((m) => {
        const { board: b2 } = applyMove(board, m);
        const pJumps = allMoves(b2, 'p').jumps.length;
        const val = evaluate(b2, 'p') + pJumps * 90;
        return { m, val };
      }).sort((a, b) => b.val - a.val);
      return {
        type: 'hum_throw',
        skippedJump: bestJump,
        move: scoredSteps[0].m,
      };
    }

    // After she hummed: gently let the grandparent take the win cleanly
    if (humTriggered) {
      if (steps.length > 0) {
        const gentle = steps.map((m) => {
          const { board: b2 } = applyMove(board, m);
          const pJumps = allMoves(b2, 'p').jumps.length;
          return { m, score: pJumps * 120 + evaluate(b2, 'p') };
        }).sort((a, b) => b.score - a.score);
        return { type: 'normal', move: gentle[0].m };
      }
      return { type: 'normal', move: jumps[0] };
    }

    // Turn 1 of Age 22 (before the hum): play solid natural checkers while keeping a jump opportunity alive
    const pool = jumps.length ? jumps : steps;
    const scored = pool.map((m) => {
      const { board: b2 } = applyMove(board, m);
      const c2 = countPieces(b2);
      // Avoid ending the game on Turn 1 before the hum can happen!
      const prematureEnd = c2.p === 0 || allMoves(b2, 'p').all.length === 0;
      let s = scoreMoveMinimax(board, m, 3);
      if (prematureEnd) s -= 5000;
      // Favor advancing into contact so a jump arises on Turn 2
      if (!m.jump) {
        const pAdj = allMoves(b2, 'p').jumps.length;
        if (pAdj === 0) s += 25;
      }
      return { m, s };
    }).sort((a, b) => b.s - a.s);
    return { type: 'normal', move: scored[0].m };
  }

  // ---------- Age 17: Simply Better Than You (Play For Real!) ----------
  if (age === 17) {
    const pool = jumps.length ? jumps : steps;
    const scored = pool.map((m) => ({ m, s: scoreMoveMinimax(board, m, 5) + (rng() - 0.5) * 4 }))
      .sort((a, b) => b.s - a.s);
    return { type: 'normal', move: scored[0].m };
  }

  // ---------- Age 13: Sharp, half on phone, still sees everything ----------
  if (age === 13) {
    const pool = jumps.length ? jumps : steps;
    const scored = pool.map((m) => ({ m, s: scoreMoveMinimax(board, m, 3) + (rng() - 0.5) * 12 }))
      .sort((a, b) => b.s - a.s);
    return { type: 'normal', move: scored[0].m };
  }

  // ---------- Age 9: Clever & eager ----------
  if (age === 9) {
    const pool = jumps.length ? jumps : steps;
    const scored = pool.map((m) => ({ m, s: scoreMoveMinimax(board, m, 2) + (rng() - 0.5) * 20 }))
      .sort((a, b) => b.s - a.s);
    return { type: 'normal', move: scored[0].m };
  }

  // ---------- Age 6: Always takes jumps eagerly, otherwise advances enthusiastically ----------
  if (jumps.length) {
    const sorted = jumps.slice().sort((a, b) => (b.crown ? 1 : 0) - (a.crown ? 1 : 0));
    return { type: 'normal', move: sorted[0] };
  }
  const scored = steps.map((m) => {
    const { board: b2 } = applyMove(board, m);
    // She loves advancing toward crowning and accidentally leaving open jumps!
    const advance = m.to[0] * 14 + (m.crown ? 60 : 0);
    const invitesJump = allMoves(b2, 'p').jumps.length > 0 ? 18 : 0;
    return { m, s: advance + invitesJump + rng() * 24 };
  }).sort((a, b) => b.s - a.s);
  return { type: 'normal', move: scored[0].m };
}
