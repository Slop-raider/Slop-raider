// A match somebody played, written down so it can be watched from her side of the table.
// Shared by the browser and the server: the server replays every match before keeping it.
import {
  SIZE, owner, allMoves, pieceJumps, pieceSteps, applyMove, checkWinner,
  findInventedMove, findTeaCheat, applyTeaCheat, emptyBoard,
} from './checkers.mjs';
import { CHAPTERS, dealBoard } from './matches.mjs';

export const LOOKS = 3;
export const STAR_SITS = 2;
export const QUIET_LIMIT = 18;
const MAX_EVENTS = 110;
const MAX_TURNS = 18;
const TRICKS = ['hum', 'sigh', 'biscuits', 'squirrel'];
const CHEATS = ['slide', 'flip_king', 'sneak_back', 'nudge'];
const RULES = ['kangaroo', 'crab', 'early_king'];

export const boardText = (board) => board.map((row) => row.map((v) => v || '.').join('')).join('');

export function boardFromText(text) {
  if (typeof text !== 'string' || !/^[pPgG.]{36}$/.test(text)) throw Error('bad board');
  const b = emptyBoard();
  for (let i = 0; i < 36; i++) if (text[i] !== '.') b[Math.floor(i / SIZE)][i % SIZE] = text[i];
  return b;
}

const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

// A copy holding only the fields a match may have, so nothing else can travel in it.
export function cleanMatch(raw) {
  if (!raw || typeof raw !== 'object') throw Error('no match');
  if (!whole(raw.ch, 0, 2)) throw Error('bad chapter');
  if (raw.gp !== 'Grandpa' && raw.gp !== 'Grandma') throw Error('bad grandparent');
  boardFromText(raw.board);
  if (!Array.isArray(raw.ev) || !raw.ev.length || raw.ev.length > MAX_EVENTS) throw Error('bad length');
  const ev = raw.ev.map((e) => {
    if (!e || typeof e !== 'object') throw Error('bad event');
    const out = { k: e.k, d: whole(e.d, 0, 60) ? e.d : 10 };
    const squares = (n) => {
      if (!Array.isArray(e.m) || e.m.length !== n || !e.m.every((v, i) => whole(v, i === 0 && e.k === 'tea' ? -1 : 0, 5))) throw Error('bad squares');
      out.m = e.m.slice();
    };
    if (e.k === 'p' || e.k === 'g') squares(4);
    else if (e.k === 'hum' || e.k === 'lift') squares(2);
    else if (e.k === 'tea' || e.k === 'rule') {
      squares(4);
      if (!(e.k === 'tea' ? CHEATS : RULES).includes(e.kind)) throw Error('bad kind');
      out.kind = e.kind;
      out.ok = e.ok === true;
    } else if (e.k !== 'stop' && e.k !== 'chat' && !TRICKS.includes(e.k)) throw Error('bad event');
    return out;
  });
  return { ch: raw.ch, gp: raw.gp, board: raw.board, ev };
}

// Did the grandparent lose ground on purpose? Returns the jump that gives them away.
export function findFib(before, move) {
  if (move.jump) return null;
  const { jumps, steps } = allMoves(before, 'p');
  if (jumps.length) {
    const own = jumps.find((j) => j.from[0] === move.from[0] && j.from[1] === move.from[1]);
    return { kind: 'skip', jump: own || jumps[0] };
  }
  const eaten = (m) => allMoves(applyMove(before, m).board, 'g').jumps
    .find((j) => j.cap[0] === m.to[0] && j.cap[1] === m.to[1]);
  const jump = eaten(move);
  return jump && steps.some((m) => !eaten(m)) ? { kind: 'feed', jump } : null;
}

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// Plays a match through. Throws if it breaks the rules or she didn't win it.
// strict: also demand that it starts from a real deal and her cheats are ones she would make.
export function replay(match, { strict = false } = {}) {
  const age = CHAPTERS[match.ch].age;
  if (strict && !CHAPTERS[match.ch].boards.some((_, v) => boardText(dealBoard(match.ch, v)) === match.board)) throw Error('not a real deal');
  let board = boardFromText(match.board);
  let side = 'p', chain = null, quiet = 0, over = false, turn = null, first = 0, chats = 0;
  const beats = [], turns = [], once = new Set();
  const only = (k) => { if (once.has(k)) throw Error('twice: ' + k); once.add(k); };
  const open = () => (turn ||= { n: turns.length + 1, first, fib: null, last: -1 });
  const close = () => { turn.last = beats.length - 1; turns.push(turn); turn = null; side = 'g'; chain = null; };

  for (const e of match.ev) {
    if (over) throw Error('moves after the end');
    const beat = { k: e.k, wait: e.d / 10, before: board, after: board };
    if (e.k === 'p' || e.k === 'g') {
      if (e.k !== side) throw Error('out of turn');
      const [fr, fc, tr, tc] = e.m;
      if (owner(board[fr][fc]) !== side) throw Error('no such piece');
      if (chain && !same(chain, [fr, fc])) throw Error('wrong piece in a chain');
      const options = chain ? pieceJumps(board, fr, fc) : [...pieceJumps(board, fr, fc), ...pieceSteps(board, fr, fc)];
      const move = options.find((m) => same(m.to, [tr, tc]));
      if (!move) throw Error('not a legal move');
      const res = applyMove(board, move);
      Object.assign(beat, { move, after: res.board, captured: res.captured, crowned: res.crowned });
      quiet = res.captured ? 0 : quiet + 1;
      if (side === 'p') {
        open();
        if (!chain) turn.fib = findFib(board, move);
        beat.turn = turn;
      }
      board = res.board;
      beats.push(beat);
      if (checkWinner(board, side === 'p' ? 'g' : 'p') === 'p') throw Error('she did not win');
      chain = res.moreJumps.length ? move.to : null;
      if (chain) continue;
      if (side === 'p') close();
      else { side = 'p'; first = beats.length; over = checkWinner(board, 'p') === 'g' || quiet >= QUIET_LIMIT; }
      continue;
    }
    if (e.k === 'stop') {
      if (side !== 'p' || !chain) throw Error('nothing to stop');
      turn.fib = { kind: 'stop', jump: pieceJumps(board, chain[0], chain[1])[0] };
      beat.turn = turn;
      beats.push(beat);
      close();
      continue;
    }
    if (e.k === 'tea' || e.k === 'rule') {
      if (side !== 'g' || chain) throw Error('not her moment');
      only(e.k);
      const from = [e.m[0], e.m[1]], to = [e.m[2], e.m[3]];
      const tea = e.k === 'tea';
      if (strict) {
        const real = tea ? findTeaCheat(board, age) : findInventedMove(board, age);
        const at = tea ? real : real?.move;
        if (!real || real.kind !== e.kind || !same(at.from, from) || !same(at.to, to)) throw Error('she would not do that');
      }
      if (from[0] >= 0 && owner(board[from[0]][from[1]]) !== 'g') throw Error('not her piece');
      if (!same(from, to) && board[to[0]][to[1]]) throw Error('square taken');
      if (from[0] < 0 && e.kind !== 'sneak_back') throw Error('from nowhere');
      let next;
      if (tea) next = applyTeaCheat(board, { kind: e.kind, from, to });
      else {
        next = board.map((r) => r.slice());
        next[to[0]][to[1]] = e.kind === 'early_king' || to[0] === SIZE - 1 ? 'G' : next[from[0]][from[1]];
        next[from[0]][from[1]] = '';
      }
      Object.assign(beat, { move: { from, to, jump: true }, after: next, kind: e.kind, ok: e.ok });
      beats.push(beat);
      if (!tea || e.ok) board = next;
      if (!tea) { side = 'p'; first = beats.length; over = checkWinner(board, 'p') === 'g' || quiet >= QUIET_LIMIT; }
      continue;
    }
    // Tricks, chats, and hesitations happen while the grandparent is thinking.
    if (side !== 'p') throw Error('trick out of turn');
    if (e.k === 'lift') { if (owner(board[e.m[0]][e.m[1]]) !== 'p') throw Error('lifted nothing'); }
    else if (e.k === 'chat') {
      chats++;
      if (chats > 4) throw Error('too many chats');
    } else only(e.k);
    if (e.m) beat.at = e.m;
    beats.push(beat);
  }
  if (!over) throw Error('unfinished');
  if (turns.length > MAX_TURNS) throw Error('too long');
  const fibs = turns.filter((t) => t.fib);
  fibs.forEach((t, i) => { t.fibIndex = i; });
  return { age, beats, turns, fibs, board };
}

// What three looks made of a match. Fibs are bits, in order.
// A fib only fools you if you still had a look to spend on it.
export function judge(game, looks) {
  const spent = [...new Set(looks)].filter((n) => whole(n, 1, game.turns.length)).sort((a, b) => a - b).slice(0, LOOKS);
  let caught = 0, fooled = 0;
  for (const t of game.fibs) {
    if (spent.includes(t.n)) caught |= 1 << t.fibIndex;
    else if (spent.filter((n) => n < t.n).length < LOOKS) fooled |= 1 << t.fibIndex;
  }
  return { caught, fooled, wrong: spent.filter((n) => !game.turns[n - 1].fib).length };
}

// sat: one [caught, fooled, ending] for everybody who sat through the match.
export function starFib(sat, count) {
  for (let i = 0; i < count; i++) {
    const bit = 1 << i;
    if (!sat.some((s) => s[0] & bit) && sat.filter((s) => s[1] & bit).length >= STAR_SITS) return i;
  }
  return -1;
}

const NUMBERS = ['Nobody', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const number = (n) => NUMBERS[n] || String(n);
export const FIB_WORDS = { skip: 'skip the jump', stop: 'stop halfway through a double jump', feed: 'walk right into my jump' };
export const FIB_PAST = { skip: 'Skipped a jump', stop: 'Stopped halfway through a double jump', feed: 'Walked into your jump' };

// The fib a note talks about: the one most people caught, or else the first.
export function talkedAbout(sat, count) {
  let best = 0, most = 0;
  for (let i = 0; i < count; i++) {
    const n = sat.filter((s) => s[0] & (1 << i)).length;
    if (n > most) { most = n; best = i; }
  }
  return { index: best, seen: most };
}

export function noteText(sat, fibs) {
  const n = sat.length, believed = sat.filter((s) => !s[0]).length, caught = n - believed;
  const { index, seen } = talkedAbout(sat, fibs.length);
  const what = fibs[index] ? `${FIB_WORDS[fibs[index].fib.kind]} on move ${fibs[index].n}` : '';
  const told = sat.filter((s) => (s[0] & (1 << index)) && s[2] === 'tell').length;
  const hush = told === 0 ? 'didn’t say anything' : told === seen ? 'said so' : '';
  if (n === 1) return `Somebody sat in my chair. ${caught ? `They saw you ${what} and ${hush}.` : 'They believed you.'}`;
  const start = `${number(n)} people sat in my chair. `;
  if (!caught) return start + (n === 2 ? 'Both believed you.' : `All ${number(n).toLowerCase()} believed you.`);
  const faith = believed ? `${number(believed)} believed you. ` : 'Nobody believed you. ';
  const end = hush ? `and ${hush}.` : `and ${number(told).toLowerCase()} said so.`;
  return `${start}${faith}${number(seen)} saw you ${what} ${end}`;
}
