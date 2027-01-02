// Main interactive client for Don't You Dare.
import {
  owner,
  allMoves,
  legalMovesForPiece,
  applyMove,
  checkWinner,
  countPieces,
  analyzePlayerMove,
  buildGazeCandidates,
  chooseGranddaughterMove,
  findInventedMove,
  findTeaCheat,
  applyTeaCheat,
} from './checkers.mjs';
import { CHAPTERS, dealBoard, makeDoorMark } from './matches.mjs';
import { computeLayout, squareCenter, pixelToSquare, renderScene } from './art.mjs';
import { drawDoorFramePoster, renderDoorFrameDataURL } from './doorframe.mjs';
import { Sound } from './sound.mjs';
import { Link, whoAmI } from './link.mjs';
import { Chair } from './chair.mjs';
import { herLayout, drawHerSide } from './herside.mjs';
import { LOOKS, FIB_PAST, boardText, noteText, replay, starFib, talkedAbout } from './replay.mjs';
import { TIN } from './tin.mjs';
import {
  createMemory,
  pickMatchTalks,
  buildAge22Talk,
  recordReply,
  recordNeverMind,
  resolveGrownUp,
  doorTalkLineForAge,
  fillGP,
} from './talks.mjs';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const soundBtn = document.getElementById('sound');
const titleEl = document.getElementById('title');
const playGrandpaBtn = document.getElementById('play-grandpa');
const playGrandmaBtn = document.getElementById('play-grandma');
const openGalleryBtn = document.getElementById('open-gallery');

const promptEl = document.getElementById('prompt');
const promptTitle = document.getElementById('prompt-title');
const promptText = document.getElementById('prompt-text');
const promptA = document.getElementById('prompt-a');
const promptB = document.getElementById('prompt-b');

const doorModal = document.getElementById('door-modal');
const doorHeading = document.getElementById('door-heading');
const doorSub = document.getElementById('door-sub');
const posterCanvas = document.getElementById('poster-canvas');
const rewardLine = document.getElementById('reward-line');
const copyNote = document.getElementById('copy-note');
const doorNextBtn = document.getElementById('door-next');
const doorSaveBtn = document.getElementById('door-save');
const doorCopyBtn = document.getElementById('door-copy');
const doorAgainBtn = document.getElementById('door-again');
const doorCloseBtn = document.getElementById('door-close');

const galleryModal = document.getElementById('gallery-modal');
const galleryList = document.getElementById('gallery-list');
const galCloseBtn = document.getElementById('gal-close');

const $ = (id) => document.getElementById(id);
const sitBtn = $('sit-chair'), noteBtn = $('open-note'), doorChairBtn = $('door-chair'), shareLine = $('share-line');
const lookBar = $('look-bar'), lookBtn = $('look-up'), leaveBtn = $('leave-chair');
const seatModal = $('seat-modal'), seatHeading = $('seat-heading'), seatSub = $('seat-sub'), seatRows = $('seat-rows'), seatAsk = $('seat-ask'), seatTell = $('seat-tell'), seatKeep = $('seat-keep');
const noteModal = $('note-modal'), noteTextEl = $('note-text'), noteStar = $('note-star'), noteShow = $('note-show'), noteNext = $('note-next'), noteClose = $('note-close');

const sound = new Sound();

const S = {
  mode: 'title', // 'title' | 'match' | 'mark' | 'final' | 'chair'
  phase: 'play', // 'play' | 'anim' | 'girl_think' | 'tea' | 'rule' | 'caught' | 'accidental' | 'hum22_beat' | 'ending22'
  gp: 'Grandpa',
  chapterIndex: 0,
  variant: 0,
  board: dealBoard(0, 0),
  turn: 1,
  quietHalfMoves: 0,
  suspicion: 0,
  mood: 'think', // 'think' | 'glare' | 'caught' | 'sad' | 'happy' | 'blush' | 'hum22' | 'warm'
  speech: '',
  tip: '',
  clock: 0,
  gaze: { mode: 'board', r: 2, c: 1, isJump: true, jumpMove: null },
  gazeTimer: 0,
  squirrelTimer: 0,
  squirrelIgnored: false,
  biscuitDistract: 0,
  humDistract: false,
  usedTricks: { hum: false, sigh: false, biscuits: false, squirrel: false },
  squirrelUsedInEarlierMatch: false,
  squirrelBackfired: false,
  teaDone: false,
  teaMoment: false,
  pendingCheat: null,
  boardBeforeCheat: null,
  letHerCheat: false,
  caughtHerCheat: false,
  ruleDone: false,
  acceptedRule: false,
  caughtBefore: false,
  hum22Triggered: false,
  hum22Seen: false,
  hum22SkippedJump: null,
  hum22Move: null,
  hum22Timer: 0,
  drag: null,
  selected: null,
  legalTargets: [],
  chainPiece: null,
  hoverDecoy: null,
  anim: null,
  girlTimer: 0,
  marks: [null, null, null, null, null],
  runKey: '',
  seed: 0,
  stats: { completed: 0, callOut: 0, takeWin: 0, squirrels: 0, liars: 0 },
  rewards: { vote: false, proposal: false },
  pendingMarks: [],
  peekingDoor: false,
  written: null, // this match so far, for whoever sits in her chair
  chairOut: false,
  notes: [],
  freshNotes: 0,
  memory: createMemory(1),
  talkQueue: [],
  talkReserve: null,
  talk: null,
  talkDelay: 0,
  talkTriggerTurn: 1,
  faceTimer: 0,
  grownUp: null,
};

let L = computeLayout(window.innerWidth || 1100, window.innerHeight || 720);
let HL = null; // the same kitchen laid out from her chair
let chair = null; // the match being watched
let seat = null; // where that match came from
let swing = null; // the camera on its way round the table

function announce(text) {
  statusEl.textContent = text;
}

function galleryKey() {
  const id = whoAmI().player_id || 'guest';
  return 'dontyoudare_frames_' + id;
}

function loadGallery() {
  try {
    const raw = window.localStorage.getItem(galleryKey());
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveToGallery(entry) {
  try {
    const list = loadGallery();
    list.unshift(entry);
    window.localStorage.setItem(galleryKey(), JSON.stringify(list.slice(0, 12)));
  } catch {}
  refreshGalleryButton();
}

function refreshGalleryButton() {
  openGalleryBtn.hidden = loadGallery().length === 0;
}

const RECENT_TALKS_KEY = 'dontyoudare_recent_talks';
function loadRecentTalks() {
  try {
    const arr = JSON.parse(window.localStorage.getItem(RECENT_TALKS_KEY) || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function rememberRecentTalk(id) {
  if (!id || id.startsWith('a22_')) return;
  try {
    const next = [id, ...loadRecentTalks().filter((x) => x !== id)].slice(0, 28);
    window.localStorage.setItem(RECENT_TALKS_KEY, JSON.stringify(next));
  } catch {}
}

// ---------- Server & Ballot Bridge ----------
let known = false; // has the server told us who we are on this line?
const link = new Link((msg) => {
  if (msg.t === 'table' && msg.stats) {
    S.stats = msg.stats;
  } else if (msg.t === 'auth' || msg.t === 'guest') {
    known = true;
    flushChair();
  } else if (msg.t === 'lost' || msg.t === 'taken') {
    known = false;
  } else if (msg.t === 'seat') {
    takeSeat(msg);
  } else if (msg.t === 'shared' || msg.t === 'unshared') {
    keepChair({ outbox: cellar.outbox.filter((m) => m.id !== msg.id) });
  } else if (msg.t === 'seated') {
    if (seat?.ticket === msg.ticket) seat.tally = msg;
    showTally();
  } else if (msg.t === 'notes') {
    pinNotes(msg.notes);
  } else if (msg.t === 'run') {
    S.runKey = msg.key || '';
    S.seed = msg.seed || 0;
    if (msg.stats) S.stats = msg.stats;
    flushPendingMarks();
  } else if (msg.t === 'marked' && msg.stats) {
    S.stats = msg.stats;
    S.pendingMarks = S.pendingMarks.filter((p) => p.chapter !== msg.chapter);
    if (S.mode === 'final') renderPosterCanvas();
  } else if (msg.t === 'reward') {
    if (msg.granted && msg.kind === 'grant-vote') S.rewards.vote = true;
    if (msg.granted && msg.kind === 'grant-proposal') S.rewards.proposal = true;
    updateRewardLine();
  }
});

function flushPendingMarks() {
  if (!S.runKey || !link.live) return;
  for (const p of S.pendingMarks) {
    link.send({ t: 'mark', key: S.runKey, ...p });
  }
}

function updateRewardLine() {
  const bits = [];
  if (S.rewards.vote) bits.push('+1 Ballot Vote earned');
  if (S.rewards.proposal) bits.push('+1 Ballot Idea earned');
  rewardLine.textContent = bits.join(' · ');
}

function reportMarkToServer(mark) {
  const payload = {
    chapter: mark.chapterIndex,
    outcome: mark.outcome,
    usedSquirrel: Boolean(S.usedTricks.squirrel),
    liar: /LIAR/.test(mark.scrawl || ''),
  };
  S.pendingMarks = S.pendingMarks.filter((p) => p.chapter !== payload.chapter);
  S.pendingMarks.push(payload);
  flushPendingMarks();
}

// ---------- Prompt Helper ----------
function hidePrompt() {
  promptEl.hidden = true;
  promptA.onclick = null;
  promptB.onclick = null;
}

function showPrompt({ title, text, aLabel, onA, bLabel = '', onB = null }) {
  promptTitle.textContent = title;
  promptText.textContent = text;
  promptA.textContent = aLabel;
  promptA.onclick = () => { hidePrompt(); onA?.(); };
  if (bLabel && onB) {
    promptB.textContent = bLabel;
    promptB.hidden = false;
    promptB.onclick = () => { hidePrompt(); onB?.(); };
  } else {
    promptB.hidden = true;
    promptB.onclick = null;
  }
  promptEl.hidden = false;
  announce(`${title}. ${text}`);
}

// ---------- Gaze Management ----------
function pickNextGaze(forceAvoidCurrent = true) {
  const ch = CHAPTERS[S.chapterIndex];
  const candidates = buildGazeCandidates(S.board, ch.age);
  const filtered = forceAvoidCurrent && candidates.length > 1
    ? candidates.filter((c) => !(c.mode === S.gaze.mode && c.r === S.gaze.r && c.c === S.gaze.c))
    : candidates;
  const pool = filtered.length ? filtered : candidates;
  const total = pool.reduce((a, b) => a + b.weight, 0);
  let pick = Math.random() * total;
  for (const c of pool) {
    pick -= c.weight;
    if (pick <= 0) { S.gaze = c; break; }
  }
  S.gazeTimer = ch.gazeInterval * (0.78 + Math.random() * 0.45);
}

// ---------- Match Lifecycle ----------
function startChildhood(gp) {
  sound.unlock();
  S.gp = gp;
  S.marks = [null, null, null, null, null];
  S.squirrelUsedInEarlierMatch = false;
  S.rewards = { vote: false, proposal: false };
  S.pendingMarks = [];
  S.variant = (S.variant + 1) % 2;
  S.runKey = '';
  S.memory = createMemory(Math.floor(Math.random() * 1e9));
  S.grownUp = null;
  link.send({ t: 'start' });
  titleEl.hidden = true;
  doorModal.hidden = true;
  galleryModal.hidden = true;
  startMatch(0, false);
}

function startMatch(chapterIndex, keepCaught = false) {
  const ch = CHAPTERS[chapterIndex];
  S.mode = 'match';
  S.phase = 'play';
  S.chapterIndex = chapterIndex;
  S.board = dealBoard(chapterIndex, S.variant);
  S.turn = 1;
  S.quietHalfMoves = 0;
  S.suspicion = 0;
  S.mood = 'think';
  S.speech = ch.intro(S.gp);
  S.tip = ch.goalHint;
  S.squirrelTimer = 0;
  S.squirrelIgnored = false;
  S.biscuitDistract = 0;
  S.humDistract = false;
  S.usedTricks = { hum: false, sigh: false, biscuits: false, squirrel: false };
  S.squirrelBackfired = false;
  S.teaDone = false;
  S.teaMoment = false;
  S.pendingCheat = null;
  S.boardBeforeCheat = null;
  S.letHerCheat = false;
  S.caughtHerCheat = false;
  S.ruleDone = false;
  S.acceptedRule = false;
  if (!keepCaught) S.caughtBefore = false;
  S.hum22Triggered = false;
  S.hum22Seen = false;
  S.hum22SkippedJump = null;
  S.hum22Move = null;
  S.hum22Timer = 0;
  S.drag = null;
  S.selected = null;
  S.legalTargets = [];
  S.chainPiece = null;
  S.hoverDecoy = null;
  S.anim = null;
  S.girlTimer = 0;
  S.talk = null;
  S.faceTimer = 0;
  hidePrompt();
  doorModal.hidden = true;
  S.written = ch.playForReal ? null : { ch: chapterIndex, gp: S.gp, board: boardText(S.board), ev: [], at: S.clock };

  // Set up conversations for this age (without repeating questions if she made you reset the board)
  if (!keepCaught) {
    if (ch.age === 22) {
      S.grownUp = resolveGrownUp(S.memory);
      S.speech = S.grownUp.intro22(S.gp);
      S.talkQueue = [buildAge22Talk(S.memory, S.gp)];
      S.talkReserve = null;
      S.talkTriggerTurn = 2;
      S.talkDelay = 0;
    } else {
      const { queue, reserve } = pickMatchTalks(S.memory, ch.age, loadRecentTalks());
      S.talkQueue = queue;
      S.talkReserve = reserve;
      S.talkTriggerTurn = 1;
      S.talkDelay = queue.length ? 0.55 : 0;
      if (ch.age === 17 && S.memory.isQuiet) {
        S.speech = '“Let’s just play.”';
        S.tip = 'She’s quieter after being brushed off. One good answer opens her up again.';
      } else if (ch.age === 13 && S.memory.isQuiet) {
        S.speech = '“Your move.”';
      }
    }
  } else {
    S.talkDelay = S.talkQueue.length && ch.age < 22 ? 1.1 : 0;
  }

  // Start her eyes on an interesting square
  pickNextGaze(false);
  announce(`${ch.title}. ${ch.subtitle} ${S.speech}`);
}

// ---------- Conversations While You Play ----------
function openNextTalk() {
  if (S.mode !== 'match' || S.phase !== 'play' || !S.talkQueue.length || S.talk?.status === 'asking') return false;
  const ch = CHAPTERS[S.chapterIndex];
  const question = S.talkQueue.shift();
  rememberRecentTalk(question.id);
  const askText = fillGP(question.ask, S.gp);
  const replies = question.replies.map((rp) => ({ ...rp, label: fillGP(rp.label, S.gp) }));
  S.talk = {
    question,
    askText,
    replies,
    status: 'asking',
    reactTimer: 0,
    openedAt: S.clock,
  };
  S.talkDelay = 0;
  S.mood = 'talk';
  S.speech = '';
  S.gaze = { mode: 'you', r: -1, c: -1, isJump: false, jumpMove: null };
  S.tip = ch.playForReal
    ? (ch.age === 22 ? 'She’s asking you something from years ago. Answer her, or make your move.' : 'Tap a reply, or just make your move.')
    : 'Her eyes are on you, not the board. Answer her — or move while she isn’t looking.';
  sound.talkAsk();
  announce(`${askText} Replies: ${replies.map((rp, i) => `${i + 1}: ${rp.label}`).join('. ')}`);
  return true;
}

function answerTalk(replyIndex) {
  if (S.mode !== 'match' || S.phase !== 'play' || S.talk?.status !== 'asking') return false;
  const ch = CHAPTERS[S.chapterIndex];
  const question = S.talk.question;
  const idx = Math.max(0, Math.min(question.replies.length - 1, replyIndex));
  const res = recordReply(S.memory, ch.age, question, idx, S.gp);

  // Anonymous chat pause for Her Chair — never stores what was said!
  if (!ch.playForReal) jot('chat');

  S.mood = res.face || 'nod';
  S.faceTimer = 2.8;
  if (res.face === 'snort') sound.snort();
  else sound.nod();
  if (res.pinnedArt) sound.fridgePin();

  S.speech = res.reactText;
  S.talk = {
    ...S.talk,
    status: 'reacted',
    reactTimer: 2.8,
    reactText: res.reactText,
    pinnedArt: res.pinnedArt,
  };

  if (res.justReopened && S.talkReserve) {
    S.talkQueue.push(S.talkReserve);
    S.talkReserve = null;
    S.tip = 'Her shoulders drop a little. One good answer opened her right back up.';
  } else if (res.pinnedArt) {
    S.tip = 'A new crayon drawing went up on the fridge.';
  } else if (question.isEcho22) {
    S.tip = 'Your own words, all these years later.';
  } else {
    S.tip = ch.goalHint;
  }

  S.talkTriggerTurn = Math.max(S.turn + 2, 3);
  pickNextGaze(false);
  announce(S.speech);
  return true;
}

// Writes down what the grandparent just did, and how long they took over it.
function jot(k, more = {}) {
  const w = S.written;
  if (!w) return;
  w.ev.push({ k, d: Math.round(Math.max(0, Math.min(6, S.clock - w.at)) * 10), ...more });
  w.at = S.clock;
}
const flat = (move) => [...move.from, ...move.to];

// ---------- Cover-Up Tricks (Matches 1–3) ----------
function useTrick(id) {
  const ch = CHAPTERS[S.chapterIndex];
  if (S.mode !== 'match' || S.phase !== 'play' || ch.playForReal) return;
  if (S.usedTricks[id]) return;

  if (id === 'hum') {
    S.usedTricks.hum = true;
    S.humDistract = true;
    sound.hum(false);
    // Pull her eyes onto a non-jump square
    const { steps } = allMoves(S.board, 'p');
    const decoy = steps[0]?.from || [4, 3];
    jot('hum', { m: decoy.slice() });
    S.gaze = { mode: 'board', r: decoy[0], c: decoy[1], isJump: false, jumpMove: null };
    S.gazeTimer = 6.0;
    S.mood = 'think';
    S.speech = ch.age === 6 ? '“Ooh, are you gonna move THAT one?”' : ch.age === 9 ? '“Hmm? What are you plotting over there?”' : '“Wait, what are you looking at?”';
    S.tip = 'Her eyes followed your hum. Skip the jump while she’s looking there!';
    announce(S.speech);
  } else if (id === 'sigh') {
    S.usedTricks.sigh = true;
    jot('sigh');
    sound.sigh();
    if (S.suspicion > 0) S.suspicion = Math.max(0, S.suspicion - 1);
    S.mood = 'happy';
    S.speech = ch.age === 6
      ? '“Hehe, I trapped you!”'
      : ch.age === 9
        ? '“Wait — did I actually do a good move?!”'
        : '“Okay yeah, I DID box you in pretty hard.”';
    S.tip = 'A theatrical sigh melts her suspicion right away.';
    announce(S.speech);
  } else if (id === 'biscuits') {
    S.usedTricks.biscuits = true;
    jot('biscuits');
    S.biscuitDistract = 5.5;
    sound.biscuits();
    S.mood = 'happy';
    S.speech = ch.age === 6
      ? '“Ooh! Dibs on the chocolate one!”'
      : ch.age === 9
        ? '“Five-second rule! Grab the ginger ones!”'
        : '“Whoa — save the chocolate digestive!”';
    S.tip = 'She’s watching the spilled biscuits. Make your move unobserved!';
    announce(S.speech);
  } else if (id === 'squirrel') {
    S.usedTricks.squirrel = true;
    jot('squirrel');
    sound.squirrel();
    if (!S.squirrelUsedInEarlierMatch) {
      // First time ever! Works like magic!
      S.squirrelTimer = 5.5;
      S.squirrelIgnored = false;
      S.mood = 'happy';
      S.speech = ch.age === 13
        ? '“Wait, really? Oh — wow, that actually IS a huge squirrel.”'
        : '“WHERE?! Oh!! Look at its fluffy tail!”';
      S.tip = 'She’s staring out the window. Move now before she looks back!';
    } else {
      // She remembers the squirrel!
      S.squirrelBackfired = true;
      if (ch.age === 9) {
        S.squirrelTimer = 1.6;
        S.squirrelIgnored = false;
        S.mood = 'glare';
        S.speech = '“You said squirrel when I was six! Wait— hey, there isn’t even one!”';
        S.tip = 'She remembers the squirrel! Only bought you a second!';
      } else {
        S.squirrelTimer = 1.5;
        S.squirrelIgnored = true;
        S.suspicion = Math.min(ch.suspicionMax, S.suspicion + 1);
        S.mood = 'glare';
        sound.glare();
        S.speech = `“The squirrel again, ${S.gp}? Really?”`;
        S.tip = 'She did NOT fall for the squirrel again.';
        if (S.suspicion >= ch.suspicionMax) {
          triggerCaught();
          return;
        }
      }
    }
    announce(S.speech);
  }
}

// ---------- Player Move Execution ----------
function executePlayerMove(move) {
  const ch = CHAPTERS[S.chapterIndex];
  const boardBefore = S.board;
  jot('p', { m: flat(move) });

  // The delicious dilemma: if you move while she's talking, her eyes were on you (no Doubt!),
  // but she stops mid-sentence ("...never mind.") and won't ask that question again.
  const missedTalk = S.talk?.status === 'asking' ? S.talk.question : null;
  if (missedTalk) {
    recordNeverMind(S.memory, ch.age, missedTalk);
    S.talk = null;
    S.talkDelay = 0;
    S.talkTriggerTurn = Math.max(S.turn + 2, 3);
    sound.neverMind();
  } else if (S.talk?.status === 'reacted') {
    S.talk = null;
  }

  const distracted = Boolean(missedTalk)
    || (S.squirrelTimer > 0 && !S.squirrelIgnored)
    || S.biscuitDistract > 0
    || S.humDistract;

  const evalRes = analyzePlayerMove(boardBefore, move, {
    age: ch.age,
    playForReal: ch.playForReal,
    gaze: S.gaze,
    distracted,
    forcedChain: Boolean(S.chainPiece),
  });

  const { board: nextBoard, captured, crowned, moreJumps } = applyMove(boardBefore, move);
  const movingPiece = boardBefore[move.from[0]][move.from[1]];

  S.drag = null;
  S.selected = null;
  S.legalTargets = [];
  S.hoverDecoy = null;
  S.humDistract = false;
  if (S.biscuitDistract > 0) S.biscuitDistract = Math.min(S.biscuitDistract, 0.4);
  if (S.squirrelTimer > 0 && !S.squirrelIgnored) S.squirrelTimer = Math.min(S.squirrelTimer, 0.4);

  S.phase = 'anim';
  S.board = nextBoard;
  S.quietHalfMoves = captured ? 0 : S.quietHalfMoves + 1;

  if (crowned) sound.crown();
  else if (captured) sound.capture(false);
  else sound.clack();

  S.anim = {
    from: move.from,
    to: move.to,
    piece: nextBoard[move.to[0]][move.to[1]] || movingPiece,
    hop: Boolean(move.jump),
    hideTo: true,
    t: 0,
    dur: move.jump ? 0.28 : 0.2,
    onDone: () => onPlayerMoveLanded(evalRes, moreJumps, move.to, missedTalk),
  };
}

function onPlayerMoveLanded(evalRes, moreJumps, landedAt, missedTalk = null) {
  const ch = CHAPTERS[S.chapterIndex];

  if (missedTalk) {
    S.mood = ch.age === 22 ? 'warm' : 'quiet';
    S.faceTimer = 2.6;
    S.speech = ch.age === 22 ? '“Same old focus on the board.”' : '“…never mind.”';
    S.tip = ch.playForReal
      ? 'She lets the question go.'
      : 'No Doubt added — you slipped past it, and she won’t ask that one again.';
    announce(S.speech);
  } else if (!ch.playForReal) {
    // Apply suspicion reaction in Matches 1–3
    if (evalRes.delta > 0) {
      S.suspicion = Math.min(ch.suspicionMax, S.suspicion + evalRes.delta);
      sound.glare();
      S.mood = 'glare';
      if (evalRes.cornerMiss && ch.age === 9) {
        S.speech = `“${S.gp}. Why do you ALWAYS miss the corner?”`;
      } else if (evalRes.kind === 'blatant_feed') {
        S.speech = `“${S.gp}… you just put that right in front of me.”`;
      } else {
        S.speech = ch.glareLine(S.gp);
      }
      S.tip = ch.glareSub;
      announce(S.speech);

      if (S.suspicion >= ch.suspicionMax) {
        triggerCaught();
        return;
      }
    } else if (evalRes.delta < 0) {
      if (S.suspicion > 0) S.suspicion = Math.max(0, S.suspicion + evalRes.delta);
      S.mood = 'think';
      S.speech = ch.age === 6 ? '“Whoa! Hey!”' : ch.age === 9 ? '“Ooh, nice move.”' : '“Okay, fair play.”';
    } else if (evalRes.kind === 'safe_skip' || evalRes.kind === 'distracted_skip') {
      sound.safeSkip();
      S.mood = 'think';
      S.tip = 'Smooth. She didn’t notice a thing.';
    }
  }

  // Check if player just won!
  const winner = checkWinner(S.board, 'g');
  if (winner === 'p') {
    handleMatchEnd('p');
    return;
  }

  // Multi-jump opportunity?
  if (moreJumps.length > 0) {
    S.chainPiece = landedAt;
    S.selected = { r: landedAt[0], c: landedAt[1] };
    S.legalTargets = moreJumps;
    S.phase = 'play';
    S.tip = ch.playForReal
      ? 'Double jump! Keep going or stop here.'
      : 'Another jump is open — take it, or tap “Stop here” while she isn’t looking.';
    return;
  }

  finishPlayerTurn();
}

function skipChainJump() {
  const ch = CHAPTERS[S.chapterIndex];
  if (!S.chainPiece || S.phase !== 'play') return;
  const [r, c] = S.chainPiece;
  jot('stop');
  const distracted = (S.squirrelTimer > 0 && !S.squirrelIgnored) || S.biscuitDistract > 0 || S.humDistract;
  if (!ch.playForReal && !distracted && S.gaze.mode === 'board' && Math.abs(S.gaze.r - r) <= 1 && Math.abs(S.gaze.c - c) <= 1) {
    S.suspicion = Math.min(ch.suspicionMax, S.suspicion + 1);
    sound.glare();
    S.mood = 'glare';
    S.speech = `“${S.gp}. You could’ve jumped again.”`;
    if (S.suspicion >= ch.suspicionMax) {
      S.chainPiece = null;
      S.selected = null;
      S.legalTargets = [];
      triggerCaught();
      return;
    }
  } else if (!ch.playForReal) {
    sound.safeSkip();
  }
  S.chainPiece = null;
  S.selected = null;
  S.legalTargets = [];
  finishPlayerTurn();
}

function finishPlayerTurn() {
  const ch = CHAPTERS[S.chapterIndex];
  S.chainPiece = null;
  S.selected = null;
  S.legalTargets = [];

  // Check if Tea-Pouring Cheat moment should trigger (Matches 1–3, after turn 2)!
  if (!ch.playForReal && !S.teaDone && S.turn >= 2 && countPieces(S.board).p >= 2 && countPieces(S.board).g >= 1) {
    const cheat = findTeaCheat(S.board, ch.age);
    if (cheat) {
      triggerTeaCheat(cheat);
      return;
    }
  }

  S.phase = 'girl_think';
  S.girlTimer = ch.age === 6 ? 0.72 : ch.age === 22 ? 0.85 : 0.62;
}

// ---------- Tea Cheat Beat (Matches 1–3) ----------
function triggerTeaCheat(cheat) {
  const ch = CHAPTERS[S.chapterIndex];
  S.teaDone = true;
  S.teaMoment = true;
  S.phase = 'tea';
  S.boardBeforeCheat = S.board.map((r) => r.slice());
  S.pendingCheat = cheat;
  S.board = applyTeaCheat(S.board, cheat);
  sound.teaPour();
  S.mood = 'blush';
  S.speech = '“...la la la...”';

  S.anim = {
    from: cheat.from,
    to: cheat.to,
    piece: cheat.piece,
    hop: cheat.kind === 'flip_king',
    hideTo: true,
    t: 0,
    dur: 0.42,
    onDone: () => {
      showPrompt({
        title: 'While you pour the tea…',
        text: `${ch.teaWhisper} She ${cheat.label}.`,
        aLabel: 'Take a very long time with the milk',
        onA: () => {
          S.teaMoment = false;
          S.letHerCheat = true;
          jot('tea', { m: flat(cheat), kind: cheat.kind, ok: true });
          sound.milkSpoon();
          S.mood = 'happy';
          S.speech = ch.age === 6 ? '“Is my tea ready?”' : '“Thanks for the tea!”';
          S.tip = ch.teaMilk;
          // Check if cheat changed winner (unlikely)
          S.phase = 'girl_think';
          S.girlTimer = 0.65;
        },
        bLabel: 'Catch her (“Hey!”)',
        onB: () => {
          S.teaMoment = false;
          S.caughtHerCheat = true;
          jot('tea', { m: flat(cheat), kind: cheat.kind, ok: false });
          S.board = S.boardBeforeCheat;
          sound.clack();
          S.mood = 'blush';
          S.speech = ch.teaCaught;
          S.tip = 'She giggles and puts it back — and watches you a bit closer.';
          S.phase = 'girl_think';
          S.girlTimer = 0.75;
        },
      });
    },
  };
}

// ---------- Granddaughter Turn ----------
function runGranddaughterTurn(chainFrom = null) {
  const ch = CHAPTERS[S.chapterIndex];

  // Check for her playful Invented Rule (Age 6 & 9, once on turn 2 when no regular jump)
  if (!chainFrom && !ch.playForReal && !S.ruleDone && S.turn >= 2 && allMoves(S.board, 'g').jumps.length === 0) {
    const inv = findInventedMove(S.board, ch.age);
    if (inv) {
      S.ruleDone = true;
      const move = inv.move;
      const next = S.board.map((r) => r.slice());
      let piece = next[move.from[0]][move.from[1]];
      next[move.from[0]][move.from[1]] = '';
      if (move.crown) piece = 'G';
      next[move.to[0]][move.to[1]] = piece;
      S.board = next;
      S.phase = 'anim';
      sound.capture(true);
      S.mood = 'happy';
      S.speech = ch.inventedRules[inv.kind] || '“That’s in the rules!”';
      S.anim = {
        from: move.from,
        to: move.to,
        piece,
        hop: true,
        hideTo: true,
        t: 0,
        dur: 0.36,
        onDone: () => {
          S.phase = 'rule';
          showPrompt({
            title: 'A brand-new rule',
            text: S.speech,
            aLabel: '“Oh right, of course.”',
            onA: () => {
              S.acceptedRule = true;
              jot('rule', { m: flat(move), kind: inv.kind, ok: true });
              sound.safeSkip();
              S.mood = 'happy';
              S.speech = '“See? I told you!”';
              startNextPlayerTurn();
            },
            bLabel: '“Is that in the box?”',
            onB: () => {
              jot('rule', { m: flat(move), kind: inv.kind, ok: false });
              S.mood = 'happy';
              S.speech = '“Uh-huh, on the back!”';
              startNextPlayerTurn();
            },
          });
        },
      };
      return;
    }
  }

  const choice = chooseGranddaughterMove(S.board, {
    age: ch.age,
    turn: S.turn,
    humTriggered: S.hum22Triggered,
    chainFrom,
  });

  if (!choice) {
    if (chainFrom) {
      startNextPlayerTurn();
    } else {
      handleMatchEnd('p');
    }
    return;
  }

  // ---------- AGE 22 PIVOTAL MOMENT: She spots a jump, hums, and moves something else! ----------
  if (choice.type === 'hum_throw') {
    S.hum22Triggered = true;
    S.hum22SkippedJump = choice.skippedJump;
    S.hum22Move = choice.move;
    S.phase = 'hum22_beat';
    S.hum22Timer = 0;
    S.mood = 'hum22';
    S.gaze = {
      mode: 'board',
      r: choice.skippedJump.cap[0],
      c: choice.skippedJump.cap[1],
      isJump: true,
      jumpMove: choice.skippedJump,
    };
    S.speech = '';
    S.tip = 'Wait — look at her eyes. She’s staring right at a jump she could take.';
    announce('Her eyes rest on a jump she could take.');
    return;
  }

  executeGranddaughterMove(choice.move);
}

function executeGranddaughterMove(move) {
  const boardBefore = S.board;
  jot('g', { m: flat(move) });
  const { board: nextBoard, captured, crowned, moreJumps } = applyMove(boardBefore, move);
  S.board = nextBoard;
  S.phase = 'anim';
  S.quietHalfMoves = captured ? 0 : S.quietHalfMoves + 1;

  if (crowned) sound.crown();
  else if (captured) sound.capture(true);
  else sound.clack();

  if (captured && !CHAPTERS[S.chapterIndex].playForReal) {
    S.mood = 'happy';
    S.speech = S.chapterIndex === 0
      ? '“Gotcha!!”'
      : S.chapterIndex === 1
        ? '“Yes! Right into my trap!”'
        : '“Boom. Taken.”';
  }

  S.anim = {
    from: move.from,
    to: move.to,
    piece: nextBoard[move.to[0]][move.to[1]],
    hop: Boolean(move.jump),
    hideTo: true,
    t: 0,
    dur: move.jump ? 0.34 : 0.25,
    onDone: () => {
      const winner = checkWinner(S.board, 'p');
      if (winner === 'g') {
        handleMatchEnd('g');
        return;
      }
      if (moreJumps.length > 0 && !(CHAPTERS[S.chapterIndex].age === 22 && S.hum22Triggered)) {
        S.phase = 'girl_think';
        S.girlTimer = 0.42;
        S.girlChainFrom = move.to;
        return;
      }
      S.girlChainFrom = null;
      startNextPlayerTurn();
    },
  };
}

function startNextPlayerTurn() {
  const ch = CHAPTERS[S.chapterIndex];
  const winner = checkWinner(S.board, 'p');
  if (winner) {
    handleMatchEnd(winner);
    return;
  }
  // Repetition / long-quiet guard so no match ever stalls
  if (S.quietHalfMoves >= 18) {
    const c = countPieces(S.board);
    if (!ch.playForReal) handleMatchEnd('g');
    else if (c.p > c.g) handleMatchEnd('p');
    else if (c.g > c.p) handleMatchEnd('g');
    else handleMatchEnd('draw');
    return;
  }

  S.turn++;
  S.phase = 'play';
  if (S.mood !== 'glare') S.mood = 'think';
  if (ch.age === 22 && S.hum22Seen) {
    S.tip = 'You can call her out — or take the win. Both are good.';
  }
  pickNextGaze(true);

  // Trigger the next queued conversation when the turn settles (including Age 22 returning question!)
  if (S.talkQueue.length > 0 && !S.talk && promptEl.hidden) {
    const cp = countPieces(S.board);
    const shortBoard = ch.age < 22 && S.turn >= 2 && (cp.p <= 2 || cp.g <= 2);
    if (S.turn >= S.talkTriggerTurn || shortBoard) {
      S.talkDelay = 0.35;
    }
  }
}

// ---------- Match Outcomes ----------
function triggerCaught() {
  const ch = CHAPTERS[S.chapterIndex];
  S.phase = 'caught';
  S.mood = 'caught';
  S.caughtBefore = true;
  S.speech = ch.caughtLine(S.gp);
  sound.glare();
  showPrompt({
    title: 'Caught losing!',
    text: `${S.speech} She folds her arms and waits for you to reset the pieces.`,
    aLabel: 'Play it again properly',
    onA: () => startMatch(S.chapterIndex, true),
  });
}

function handleMatchEnd(winner) {
  const ch = CHAPTERS[S.chapterIndex];

  // Matches 1–3: Target is to lose gracefully!
  if (!ch.playForReal) {
    if (winner === 'p') {
      // Accidental win — the worst sound in the world!
      S.phase = 'accidental';
      S.mood = 'sad';
      S.speech = ch.accidentalWinLine();
      sound.sadGoodGame();
      showPrompt({
        title: 'Oh no. You won.',
        text: `She pushes her last checker toward the box. In a tiny voice: ${S.speech}`,
        aLabel: '“Wait — best two out of three!”',
        onA: () => startMatch(S.chapterIndex, S.caughtBefore),
        bLabel: 'Mark the door frame anyway',
        onB: () => recordChapterMark('accidental_win'),
      });
      return;
    }

    // She won!
    S.mood = 'happy';
    sound.herWin();
    const outcome = S.suspicion >= 2 ? 'suspicious_loss' : 'graceful';
    if (S.usedTricks.squirrel) S.squirrelUsedInEarlierMatch = true;
    recordChapterMark(outcome);
    return;
  }

  // Match 4 (Age 17): Play for real!
  if (ch.index === 3) {
    if (winner === 'p') {
      sound.herWin();
      S.mood = 'happy';
      recordChapterMark('real_win');
    } else if (winner === 'draw') {
      sound.warmEnding();
      S.mood = 'happy';
      recordChapterMark('real_draw');
    } else {
      sound.herWin();
      S.mood = 'happy';
      recordChapterMark('real_loss');
    }
    return;
  }

  // Match 5 (Age 22): Both endings are good ones!
  if (winner === 'p') {
    finishMatch22('take_win');
  } else {
    // Player somehow threw back to her after she hummed — warm laughter!
    finishMatch22('call_out', true);
  }
}

function callHerOut22() {
  if (S.mode !== 'match' || S.chapterIndex !== 4 || !S.hum22Seen || S.phase !== 'play') return;
  finishMatch22('call_out', false);
}

function finishMatch22(ending, doubleThrow = false) {
  S.phase = 'ending22';
  S.mood = 'warm';
  S.talk = null;
  S.talkDelay = 0;
  sound.warmEnding();
  const grown = S.grownUp || resolveGrownUp(S.memory);
  if (ending === 'call_out') {
    S.speech = grown.callOut22(S.gp, doubleThrow);
    showPrompt({
      title: 'You called her out',
      text: `She freezes for a heartbeat, just like she did at six — then laughs so warmly the whole kitchen lights up. ${S.speech}`,
      aLabel: 'Mark the door frame',
      onA: () => recordChapterMark('call_out'),
    });
  } else {
    S.speech = grown.takeWin22(S.gp);
    showPrompt({
      title: 'You took the win',
      text: `Neither of you says a word about the jump she left behind. Her eyes crinkle at the corners. ${S.speech} (And this time, it’s the warmest sound in the world.)`,
      aLabel: 'Mark the door frame',
      onA: () => recordChapterMark('take_win'),
    });
  }
}

// ---------- Door Frame Recording & Export ----------
function recordChapterMark(outcome) {
  const ch = CHAPTERS[S.chapterIndex];
  const grown = S.chapterIndex === 4 ? (S.grownUp || resolveGrownUp(S.memory)) : null;
  const mark = makeDoorMark({
    chapterIndex: S.chapterIndex,
    gp: S.gp,
    outcome,
    caughtBefore: S.caughtBefore,
    usedSquirrel: S.usedTricks.squirrel,
    usedBiscuits: S.usedTricks.biscuits,
    usedHum: S.usedTricks.hum,
    usedSigh: S.usedTricks.sigh,
    letHerCheat: S.letHerCheat,
    caughtHerCheat: S.caughtHerCheat,
    acceptedRule: S.acceptedRule,
    squirrelBackfired: S.squirrelBackfired,
    talkLine: doorTalkLineForAge(S.memory, ch.age),
    grownUp: grown,
  });

  S.talk = null;
  S.talkDelay = 0;
  shareMatch(mark);
  S.marks[S.chapterIndex] = mark;
  if (S.usedTricks.squirrel) S.squirrelUsedInEarlierMatch = true;
  sound.pencil();
  reportMarkToServer(mark);

  const isFinal = S.chapterIndex === 4;
  if (isFinal) {
    saveToGallery({
      date: new Date().toISOString().slice(0, 10),
      gp: S.gp,
      marks: S.marks.slice(),
      ending: outcome,
      grownUp: grown?.id || '',
      grownUpTitle: grown?.shortTitle || '',
    });
    openDoorModal('final', mark);
  } else {
    openDoorModal('mark', mark);
  }
}

function renderPosterCanvas(marksOverride = null, gpOverride = null) {
  const pctx = posterCanvas.getContext('2d');
  drawDoorFramePoster(pctx, posterCanvas.width, posterCanvas.height, {
    marks: starred(marksOverride || S.marks),
    gp: gpOverride || S.gp,
    stats: S.stats,
  });
}

function openDoorModal(kind, latestMark = null, customEntry = null) {
  S.peekingDoor = kind === 'peek';
  copyNote.textContent = '';
  updateRewardLine();
  doorChairBtn.hidden = kind !== 'mark' && kind !== 'final';
  shareLine.hidden = kind !== 'mark' || !latestMark?.shareId;
  shareLine.textContent = 'This match goes across the table. Somebody will sit in her chair and watch your face.';

  if (kind === 'mark') {
    S.mode = 'mark';
    doorHeading.textContent = `Age ${latestMark.age} · ${latestMark.heightCm} cm`;
    doorSub.textContent = `${latestMark.quote}${latestMark.scrawl ? ' — ' + latestMark.scrawl : ''}`;
    doorNextBtn.hidden = false;
    doorNextBtn.textContent = S.chapterIndex === 3 ? 'Five years later →' : 'A few years later →';
    doorSaveBtn.hidden = true;
    doorCopyBtn.hidden = true;
    doorAgainBtn.hidden = true;
    doorCloseBtn.hidden = true;
    renderPosterCanvas();
  } else if (kind === 'final') {
    S.mode = 'final';
    doorHeading.textContent = 'One Childhood, Five Pencil Marks';
    const grown = S.grownUp || resolveGrownUp(S.memory);
    doorSub.textContent = grown
      ? `${grown.shortTitle}. ${latestMark?.outcome === 'call_out' ? 'She learned every trick from the best.' : 'Good game, all the way to the top of the frame.'}`
      : latestMark?.outcome === 'call_out'
        ? 'She learned every trick from the best.'
        : 'Good game, all the way to the top of the frame.';
    doorNextBtn.hidden = true;
    doorSaveBtn.hidden = false;
    doorCopyBtn.hidden = false;
    doorAgainBtn.hidden = false;
    doorCloseBtn.hidden = true;
    renderPosterCanvas();
  } else if (kind === 'peek') {
    doorHeading.textContent = 'The Kitchen Door Frame';
    doorSub.textContent = `${S.marks.filter(Boolean).length} of 5 pencil marks so far.`;
    doorNextBtn.hidden = true;
    doorSaveBtn.hidden = S.marks.filter(Boolean).length === 0;
    doorCopyBtn.hidden = true;
    doorAgainBtn.hidden = true;
    doorCloseBtn.hidden = false;
    renderPosterCanvas();
  } else if (kind === 'gallery_view' && customEntry) {
    doorHeading.textContent = `${customEntry.gp}’s Door Frame (${customEntry.date})`;
    doorSub.textContent = 'One childhood in five pencil marks.';
    doorNextBtn.hidden = true;
    doorSaveBtn.hidden = false;
    doorCopyBtn.hidden = false;
    doorAgainBtn.hidden = true;
    doorCloseBtn.hidden = false;
    renderPosterCanvas(customEntry.marks, customEntry.gp);
    doorSaveBtn.onclick = () => downloadPoster(customEntry.marks, customEntry.gp);
    doorCopyBtn.onclick = () => copySummary(customEntry.marks, customEntry.gp);
    doorModal.hidden = false;
    return;
  }

  doorSaveBtn.onclick = () => downloadPoster(S.marks, S.gp);
  doorCopyBtn.onclick = () => copySummary(S.marks, S.gp);
  doorModal.hidden = false;
  announce(`${doorHeading.textContent}. ${doorSub.textContent}`);
}

function downloadPoster(marks, gp) {
  try {
    const url = renderDoorFrameDataURL({ marks: starred(marks), gp, stats: S.stats });
    if (!url) {
      copyNote.textContent = 'Door frame rendered!';
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `dont-you-dare-${gp.toLowerCase()}-door-frame.png`;
    document.body.append?.(a);
    a.click?.();
    a.remove?.();
    copyNote.textContent = 'Saved door frame picture!';
  } catch {
    copyNote.textContent = 'Could not save PNG in this browser.';
  }
}

function buildTextSummary(marks, gp) {
  const lines = [`Don't You Dare — ${gp}'s Kitchen Door Frame`];
  for (const m of marks) {
    if (!m) continue;
    const talk = m.talkLine ? ` — “${m.talkLine}”` : '';
    lines.push(`• Age ${m.age} (${m.heightCm} cm): ${m.quote}${talk}${m.scrawl ? ` [${m.scrawl}]` : ''}`);
  }
  const last = marks[4];
  if (last?.grownUpLabel) lines.push(`Grew up: ${last.grownUpLabel}`);
  return lines.join('\n');
}

async function copySummary(marks, gp) {
  const text = buildTextSummary(marks, gp);
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copyNote.textContent = 'Copied door frame summary to clipboard!';
      return;
    }
  } catch {}
  copyNote.textContent = text.split('\n').slice(1).join(' | ');
}

function openGallery() {
  const list = loadGallery();
  galleryList.replaceChildren();
  for (const entry of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gal-item';
    const b = document.createElement('b');
    b.textContent = `${entry.gp}’s Door Frame · ${entry.date}`;
    const sm = document.createElement('small');
    const last = entry.marks?.[4];
    const who = entry.grownUpTitle ? `${entry.grownUpTitle} · ` : '';
    sm.textContent = last ? `${who}Age 22: ${last.quote}` : 'Completed childhood';
    btn.append(b, sm);
    btn.onclick = () => {
      galleryModal.hidden = true;
      openDoorModal('gallery_view', null, entry);
    };
    galleryList.append(btn);
  }
  galleryModal.hidden = false;
}

// ---------- Her Chair ----------
// What this browser remembers about the other side of the table.
const CHAIR_KEY = 'dontyoudare_chair';
const cellar = { out: false, sat: 0, tin: 0, mine: [], seen: [], outbox: [], verdicts: [], read: {}, stars: [] };
try {
  const kept = JSON.parse(window.localStorage.getItem(CHAIR_KEY) || '{}') || {};
  for (const k of Object.keys(cellar)) if (typeof kept[k] === typeof cellar[k] && Array.isArray(kept[k]) === Array.isArray(cellar[k])) cellar[k] = kept[k];
} catch {}

function keepChair(change) {
  Object.assign(cellar, change);
  try { window.localStorage.setItem(CHAIR_KEY, JSON.stringify(cellar)); } catch {}
}

function starred(marks) {
  return marks.map((m) => (m?.shareId && cellar.stars.includes(m.shareId) ? { ...m, star: true } : m));
}

function newShareId() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_');
}

// A match she won, with at least one fib in it, goes across the table. Only board, moves and tricks.
function shareMatch(mark) {
  keepChair({ out: true });
  if (!S.written || mark.outcome === 'accidental_win') return;
  const { ch, gp, board, ev } = S.written;
  const match = { ch, gp, board, ev };
  S.written = null;
  try { if (!replay(match, { strict: true }).fibs.length) return; } catch { return; }
  mark.shareId = newShareId();
  keepChair({ mine: [mark.shareId, ...cellar.mine].slice(0, 80), outbox: [...cellar.outbox, { id: mark.shareId, match }].slice(-4) });
  flushChair();
}

function flushChair() {
  if (!link.live || !known) return;
  for (const m of cellar.outbox) link.send({ t: 'share', ...m });
  for (const v of cellar.verdicts) link.send({ t: 'verdict', ...v });
  if (cellar.verdicts.length) keepChair({ verdicts: [] });
  askForNotes();
}

function askForNotes() { link.send({ t: 'notes', ids: cellar.mine }); }

function pinNotes(notes) {
  S.notes = [];
  for (const n of Array.isArray(notes) ? notes : []) {
    try { S.notes.push({ ...n, game: replay(n.match) }); } catch {}
  }
  const won = S.notes.filter((n) => starFib(n.sat, n.game.fibs.length) >= 0 && !cellar.stars.includes(n.id)).map((n) => n.id);
  if (won.length) keepChair({ stars: [...won, ...cellar.stars].slice(0, 200) });
  const fresh = (n) => n.sat.length > (cellar.read[n.id] || 0);
  S.notes.sort((a, b) => fresh(b) - fresh(a));
  S.freshNotes = S.notes.filter(fresh).length;
  refreshTitle();
}

function refreshTitle() {
  refreshGalleryButton();
  S.chairOut = cellar.out || loadGallery().length > 0;
  sitBtn.hidden = !S.chairOut;
  noteBtn.hidden = !S.notes.length;
  noteBtn.className = S.freshNotes ? 'fresh' : '';
  noteBtn.textContent = S.freshNotes > 1 ? `${S.freshNotes} new notes on the fridge` : S.freshNotes ? 'A new note on the fridge' : 'Notes on the fridge';
}

function backToTitle() {
  S.mode = 'title';
  titleEl.hidden = false;
  if (link.live) askForNotes();
  refreshTitle();
}

// Asks for the match fewest people have seen; the tin is there when there is none.
function sitDown() {
  sound.unlock();
  if (S.mode !== 'chair') seat = { from: S.mode };
  const wanted = seat = { from: seat.from };
  S.mode = 'chair';
  titleEl.hidden = true;
  doorModal.hidden = true;
  hidePrompt();
  if (!link.send({ t: 'sit', mine: cellar.mine, seen: cellar.seen })) return takeSeat({ none: true });
  setTimeout(() => { if (seat === wanted) takeSeat({ none: true }); }, 1500);
}

function takeSeat(msg) {
  if (!seat || seat.match || S.mode !== 'chair') return;
  seat.real = Boolean(msg.match);
  seat.match = msg.match || TIN[cellar.tin % TIN.length];
  if (msg.match) { seat.ticket = msg.ticket; keepChair({ seen: [msg.tag, ...cellar.seen].slice(0, 150) }); }
  else keepChair({ tin: (cellar.tin + 1) % TIN.length });
  try { watch({ teach: cellar.sat === 0, onOver: showSeatResult }); } catch (err) {
    console.error('Could not play that match:', err);
    if (msg.match) { seat = { from: seat.from }; takeSeat({ none: true }); } else chairLeft();
  }
}

function watch(options) {
  const arriving = !chair;
  chair = new Chair(seat.match, { sound, announce, ...options });
  HL = herLayout(L.w, L.h, chair.age);
  lookBar.hidden = false;
  lookBtn.hidden = Boolean(chair.review);
  if (arriving) { swing = { t: 0, way: 1 }; sound.swing(); }
}

function leaveChair() {
  lookBar.hidden = true;
  seatModal.hidden = true;
  hidePrompt();
  sound.swing();
  swing = { t: 0, way: -1 };
}

function chairLeft() {
  const from = seat?.from;
  chair = null;
  seat = null;
  swing = null;
  if (from === 'mark' || from === 'final') {
    S.mode = from;
    doorModal.hidden = false;
  } else backToTitle();
}

function showSeatResult(result) {
  seat.result = result;
  lookBar.hidden = true;
  const { gp } = seat.match, caught = result.rows.filter((r) => r.fate === 'caught').length, fibs = chair.game.fibs.length;
  seatHeading.textContent = 'You won!';
  seatSub.textContent = (caught === 0 ? `And ${gp} let you, ${fibs === 1 ? 'once' : fibs + ' times'}. You caught none of it.`
    : `${gp} fibbed ${fibs === 1 ? 'once' : fibs + ' times'}. You caught ${caught === fibs ? (fibs === 1 ? 'it' : 'every one') : caught}.`)
    + (seat.real ? ' Somebody really played this match.' : ' This match came out of the biscuit tin.');
  seatRows.replaceChildren();
  const FATES = { caught: 'You caught it', past: 'Got past you', spent: 'No looks left', wrong: 'You doubted them' };
  for (const r of result.rows) {
    const li = document.createElement('li'), what = document.createElement('span'), fate = document.createElement('b');
    li.className = r.fate;
    what.textContent = `Move ${r.n}: ${r.kind === 'honest' ? 'an honest move' : FIB_PAST[r.kind].toLowerCase()}`;
    fate.textContent = FATES[r.fate];
    li.append(what, fate);
    seatRows.append(li);
  }
  seatAsk.textContent = `${gp} is waiting. What do you do?`;
  seatTell.textContent = caught ? '“I saw that.”' : '“Did you let me win?”';
  seatKeep.textContent = 'Hug them: “I won!”';
  seatTell.onclick = () => endSeat('tell');
  seatKeep.onclick = () => endSeat('keep');
  seatModal.hidden = false;
  announce(`${seatHeading.textContent} ${seatSub.textContent}`);
}

function endSeat(ending) {
  seatModal.hidden = true;
  chair.end(ending);
  keepChair({ sat: cellar.sat + 1 });
  if (seat.ticket) {
    const v = { ticket: seat.ticket, looks: seat.result.looks, ending };
    if (!link.send({ t: 'verdict', ...v })) keepChair({ verdicts: [...cellar.verdicts, v].slice(-5) });
  }
  if (ending === 'tell' && !seat.result.caught) chair.view.mine = '“Did you let me win?”';
  const { gp } = seat.match;
  showPrompt({
    title: ending === 'keep' ? 'You kept the secret' : 'You told them',
    text: ending === 'keep'
      ? `${gp} holds on a moment longer than usual. At twenty-two you’ll hum, look at the wrong piece, and keep it again.`
      : `${gp} laughs until the teacups rattle. Next time, they’ll have to lie better.`,
    aLabel: 'Sit here again',
    onA: () => sitDown(),
    bLabel: 'Get down',
    onB: () => leaveChair(),
  });
  seat.ended = promptText.textContent;
  showTally();
}

function showTally() {
  const t = seat?.tally;
  if (!t || !seat.ended || promptEl.hidden || t.sits < 2) return;
  promptText.textContent = `${seat.ended} ${t.sits} people have watched this match. ${t.caught} caught a fib.`;
}

// ---------- Notes on the Fridge ----------
let noteAt = 0;
function openNote(at = 0) {
  if (!S.notes.length) return;
  noteAt = at % S.notes.length;
  const n = S.notes[noteAt], star = starFib(n.sat, n.game.fibs.length);
  sound.paper();
  noteTextEl.textContent = noteText(n.sat, n.game.fibs);
  noteStar.textContent = star >= 0 ? `★ Nobody caught move ${n.game.fibs[star].n}. Gold star on your door frame.` : `You were ${n.match.gp}. She was ${n.game.age}.`;
  noteNext.hidden = S.notes.length < 2;
  noteModal.hidden = false;
  if (n.sat.length > (cellar.read[n.id] || 0)) {
    S.freshNotes = Math.max(0, S.freshNotes - 1);
    const ids = new Set([...S.notes.map((x) => x.id), ...cellar.mine]);
    keepChair({ read: Object.fromEntries(Object.entries({ ...cellar.read, [n.id]: n.sat.length }).filter(([id]) => ids.has(id))) });
  }
  refreshTitle();
  announce(noteTextEl.textContent);
}

function showFib(n, index) {
  noteModal.hidden = true;
  titleEl.hidden = true;
  S.mode = 'chair';
  seat = { from: 'title', match: n.match };
  watch({
    review: index,
    onReviewed: (turn) => {
      const seen = n.sat.filter((s) => s[0] & (1 << turn.fibIndex)).length, next = n.game.fibs[index + 1];
      showPrompt({
        title: `Move ${turn.n}: ${FIB_PAST[turn.fib.kind].toLowerCase().replace('your', 'her')}`,
        text: seen ? `${seen} of ${n.sat.length} saw this. Look at that face. Who would believe it?` : 'Nobody caught this one. Look at that face. Beautifully done.',
        aLabel: 'Back to the kitchen',
        onA: () => leaveChair(),
        bLabel: next ? `Show me move ${next.n}` : '',
        onB: next ? () => showFib(n, index + 1) : null,
      });
    },
  });
}

sitBtn.onclick = () => sitDown();
doorChairBtn.onclick = () => sitDown();
noteBtn.onclick = () => openNote(0);
noteNext.onclick = () => openNote(noteAt + 1);
noteClose.onclick = () => { noteModal.hidden = true; };
noteShow.onclick = () => { const n = S.notes[noteAt]; showFib(n, talkedAbout(n.sat, n.game.fibs.length).index); };
lookBtn.onclick = () => { chair?.look(); };
leaveBtn.onclick = () => leaveChair();
setInterval(() => { if (S.mode === 'title' && link.live) askForNotes(); }, 45_000).unref?.();

// ---------- Pointer / Touch Controls ----------
function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function findSnapMove(px, py) {
  if (!S.legalTargets.length) return null;
  let best = null;
  let bestDist = L.sq * 0.72;
  for (const m of S.legalTargets) {
    const c = squareCenter(L, m.to[0], m.to[1]);
    const d = Math.hypot(px - c.x, py - c.y);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  return best;
}

canvas.addEventListener('pointerdown', (e) => {
  const at = getCanvasPoint(e);
  if (S.mode === 'chair' && chair && !swing && Math.hypot(at.x - HL.face.x, at.y - HL.face.y) <= HL.face.r * 1.12) {
    chair.look();
    return;
  }
  if (S.mode === 'title') {
    if (S.notes.length && inRect(at.x, at.y, L.noteRect)) openNote(0);
    else if (S.chairOut && L.chairRect && inRect(at.x, at.y, L.chairRect)) sitDown();
    return;
  }
  if (S.mode !== 'match' || S.phase !== 'play') return;
  sound.unlock();
  const { x, y } = getCanvasPoint(e);
  const ch = CHAPTERS[S.chapterIndex];

  // 0. Conversation reply chips (board remains playable underneath/beside!)
  if (S.talk?.status === 'asking' && L.talkReplies?.length) {
    for (let i = 0; i < Math.min(S.talk.replies.length, L.talkReplies.length); i++) {
      if (inRect(x, y, L.talkReplies[i])) {
        answerTalk(i);
        return;
      }
    }
  }

  // 1. Door frame peek click
  if (inRect(x, y, L.doorRect) && S.marks.some(Boolean)) {
    openDoorModal('peek');
    return;
  }

  // 2. Multi-jump "Stop here" button
  if (S.chainPiece && inRect(x, y, L.stayRect)) {
    skipChainJump();
    return;
  }

  // 3. Match 5 "Call her out" button
  if (ch.age === 22 && S.hum22Seen && inRect(x, y, L.callOutRect)) {
    callHerOut22();
    return;
  }

  // 4. Cover-up tricks & physical table props (Matches 1–3)
  if (!ch.playForReal) {
    const portraitTalking = L.portrait && S.talk?.status === 'asking';
    if (!portraitTalking) {
      for (const btn of L.tricks) {
        if (inRect(x, y, btn)) {
          useTrick(btn.id);
          return;
        }
      }
    }
    if (!S.usedTricks.squirrel && inRect(x, y, L.windowRect)) {
      useTrick('squirrel');
      return;
    }
    if (!S.usedTricks.biscuits && Math.hypot(x - L.biscuitsPos.x, y - L.biscuitsPos.y) <= L.biscuitsPos.r * 1.25) {
      useTrick('biscuits');
      return;
    }
  }

  // 5. Board interaction: tap destination of selected piece, OR grab one of your pieces!
  const sq = pixelToSquare(L, x, y);
  if (!sq) {
    if (!S.chainPiece) { S.selected = null; S.legalTargets = []; }
    return;
  }

  // If tapping a highlighted legal target for an already-selected piece, move directly!
  if (S.selected) {
    const chosen = S.legalTargets.find((m) => m.to[0] === sq.r && m.to[1] === sq.c);
    if (chosen) {
      executePlayerMove(chosen);
      return;
    }
  }

  // Otherwise try picking up a player piece!
  if (owner(S.board[sq.r][sq.c]) === 'p') {
    if (S.chainPiece && (sq.r !== S.chainPiece[0] || sq.c !== S.chainPiece[1])) return;
    const moves = legalMovesForPiece(S.board, sq.r, sq.c, { chainOnly: Boolean(S.chainPiece) });
    if (!moves.length) return;
    S.selected = { r: sq.r, c: sq.c };
    S.legalTargets = moves;
    S.drag = {
      r: sq.r,
      c: sq.c,
      piece: S.board[sq.r][sq.c],
      x,
      y,
      startX: x,
      startY: y,
      moved: false,
    };
    sound.pickup();
    const lifts = S.written?.ev.filter((v) => v.k === 'lift').length || 0;
    if (lifts < 12 && S.written?.ev.at(-1)?.k !== 'lift') jot('lift', { m: [sq.r, sq.c] });
    canvas.setPointerCapture?.(e.pointerId);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  const { x, y } = getCanvasPoint(e);
  S.drag.x = x;
  S.drag.y = y;
  if (Math.hypot(x - S.drag.startX, y - S.drag.startY) > 6) S.drag.moved = true;

  // Natural Hover-Over-Wrong-Piece Hum detection!
  const ch = CHAPTERS[S.chapterIndex];
  if (!ch.playForReal && !S.usedTricks.hum) {
    const sq = pixelToSquare(L, x, y);
    if (sq && (sq.r !== S.drag.r || sq.c !== S.drag.c)) {
      const isJumpTarget = S.legalTargets.some((m) => m.jump && m.to[0] === sq.r && m.to[1] === sq.c);
      if (!isJumpTarget) {
        if (!S.hoverDecoy || S.hoverDecoy.r !== sq.r || S.hoverDecoy.c !== sq.c) {
          S.hoverDecoy = { r: sq.r, c: sq.c, time: 0 };
        }
      } else {
        S.hoverDecoy = null;
      }
    } else {
      S.hoverDecoy = null;
    }
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (!S.drag) return;
  const { x, y } = getCanvasPoint(e);
  const drag = S.drag;
  S.drag = null;
  S.hoverDecoy = null;

  const snap = findSnapMove(x, y);
  if (snap) {
    executePlayerMove(snap);
  } else if (drag.moved && !S.chainPiece) {
    // Dropped away from targets: keep selected so player can easily tap target
  }
});

// ---------- Button & Keyboard Wiring ----------
playGrandpaBtn.onclick = () => startChildhood('Grandpa');
playGrandmaBtn.onclick = () => startChildhood('Grandma');
openGalleryBtn.onclick = () => openGallery();
galCloseBtn.onclick = () => { galleryModal.hidden = true; };

doorNextBtn.onclick = () => {
  doorModal.hidden = true;
  startMatch(S.chapterIndex + 1, false);
};
doorAgainBtn.onclick = () => {
  doorModal.hidden = true;
  backToTitle();
};
doorCloseBtn.onclick = () => {
  doorModal.hidden = true;
  S.peekingDoor = false;
};

soundBtn.onclick = () => {
  const on = sound.toggle();
  soundBtn.textContent = on ? 'Sound on' : 'Sound off';
};

window.addEventListener('keydown', (e) => {
  if (e.key === ' ' && chair && !lookBar.hidden && e.target !== leaveBtn) { e.preventDefault?.(); if (!e.repeat) chair.look(); return; }
  if (S.mode === 'match' && S.phase === 'play' && S.talk?.status === 'asking' && (e.key === '1' || e.key === '2' || e.key === '3')) {
    answerTalk(Number(e.key) - 1);
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    soundBtn.click();
  } else if (e.key === 'Escape') {
    if (!galleryModal.hidden) galleryModal.hidden = true;
    else if (!noteModal.hidden) noteModal.hidden = true;
    else if (S.mode === 'chair' && chair && !swing && !lookBar.hidden) leaveChair();
    else if (S.peekingDoor) { doorModal.hidden = true; S.peekingDoor = false; }
  }
});

// ---------- Resize & Main Loop ----------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth || 1100;
  const h = window.innerHeight || 720;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  L = computeLayout(w, h);
  if (chair) HL = herLayout(w, h, chair.age);
}
window.addEventListener('resize', resize);
resize();
refreshTitle();

let lastT = performance.now();
export const probe = {
  S,
  get L() { return L; },
  sound,
  link,
  error: undefined,
  get chair() { return chair; },
  get HL() { return HL; },
  get swing() { return swing; },
  cellar,
  useTrick,
  callHerOut22,
  skipChainJump,
  answerTalk,
  openNextTalk,
  renderDoorFrameDataURL,
};

// The camera goes round the table: one side of the kitchen slides out as the other slides in.
function drawChairSide(dt) {
  if (swing) {
    swing.t += dt / 1.05;
    if (swing.t >= 1) {
      const back = swing.way < 0;
      swing = null;
      if (back) { chairLeft(); return false; }
    }
  } else chair.step(dt, HL);
  chair.view.swinging = Boolean(swing);
  lookBtn.disabled = !chair.canLook;
  lookBtn.textContent = chair.canLook ? '“You did that on purpose.”' : chair.looks ? `Look up (${chair.looks} of ${LOOKS} left)` : 'No looks left';
  if (!swing) { drawHerSide(ctx, HL, chair.match.gp, chair.view); return true; }
  const t = swing.way > 0 ? swing.t : 1 - swing.t, e = t * t * (3 - 2 * t), x = Math.round(e * L.w);
  ctx.save();
  ctx.translate(-x, 0);
  renderScene(ctx, L, CHAPTERS[S.chapterIndex], S);
  ctx.restore();
  ctx.save();
  ctx.translate(L.w - x, 0);
  drawHerSide(ctx, HL, chair.match.gp, chair.view);
  ctx.restore();
  return true;
}

function step(dt) {
  S.clock += dt;
  const ch = CHAPTERS[S.chapterIndex];

  // Distraction timers
  if (S.squirrelTimer > 0) {
    S.squirrelTimer = Math.max(0, S.squirrelTimer - dt);
    if (S.squirrelTimer === 0) S.squirrelIgnored = false;
  }
  if (S.biscuitDistract > 0) {
    S.biscuitDistract = Math.max(0, S.biscuitDistract - dt);
  }

  // Conversation timing & reaction fade
  if (S.mode === 'match' && S.phase === 'play' && promptEl.hidden && !S.talk && S.talkQueue.length > 0 && S.talkDelay > 0 && !S.drag && !S.chainPiece) {
    S.talkDelay -= dt;
    if (S.talkDelay <= 0) openNextTalk();
  }
  if (S.talk?.status === 'reacted') {
    S.talk.reactTimer -= dt;
    if (S.talk.reactTimer <= 0) S.talk = null;
  }
  if (S.faceTimer > 0) {
    S.faceTimer -= dt;
    if (S.faceTimer <= 0 && ['snort', 'look', 'nod', 'quiet'].includes(S.mood)) {
      S.mood = 'think';
    }
  }

  // Natural hover-over-decoy hum timer!
  if (S.hoverDecoy && S.drag && !S.usedTricks.hum && !ch.playForReal) {
    S.hoverDecoy.time += dt;
    if (S.hoverDecoy.time >= 0.85) {
      const hr = S.hoverDecoy.r, hc = S.hoverDecoy.c;
      S.usedTricks.hum = true;
      jot('hum', { m: [hr, hc] });
      S.humDistract = true;
      S.hoverDecoy = null;
      sound.hum(false);
      S.gaze = { mode: 'board', r: hr, c: hc, isJump: false, jumpMove: null };
      S.gazeTimer = 6.0;
      S.speech = '“Hmm? Are you going there?”';
      S.tip = 'Your hum pulled her eyes right onto that decoy square!';
    }
  }

  // Piece move animation
  if (S.anim) {
    S.anim.t += dt / S.anim.dur;
    if (S.anim.t >= 1) {
      const done = S.anim.onDone;
      S.anim = null;
      done?.();
    }
  }

  // Granddaughter thinking timer
  if (S.mode === 'match' && S.phase === 'girl_think') {
    S.girlTimer -= dt;
    if (S.girlTimer <= 0) {
      const cf = S.girlChainFrom || null;
      S.girlChainFrom = null;
      runGranddaughterTurn(cf);
    }
  }

  // Age 22 Pivotal Beat: eyes rest on her jump -> soft hum -> moves something else!
  if (S.mode === 'match' && S.phase === 'hum22_beat') {
    const prev = S.hum22Timer;
    S.hum22Timer += dt;
    if (prev < 1.1 && S.hum22Timer >= 1.1) {
      sound.hum(true);
      S.speech = '“Hmm…”';
      announce('She looks at the jump she could take, hums softly, and moves something else.');
    }
    if (S.hum22Timer >= 2.15) {
      S.hum22Seen = true;
      const mv = S.hum22Move;
      S.hum22Move = null;
      executeGranddaughterMove(mv);
    }
  }

  // Wandering eye gaze during player turn (and on title screen!)
  const talkingNow = S.talk?.status === 'asking';
  const canWander = (S.mode === 'title') || (S.mode === 'match' && S.phase === 'play' && !talkingNow && S.squirrelTimer === 0 && S.biscuitDistract === 0 && !S.humDistract);
  if (canWander) {
    S.gazeTimer -= dt;
    if (S.gazeTimer <= 0) {
      pickNextGaze(true);
    }
  }
}

function frame(now) {
  try {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    step(dt);
    if (S.mode === 'chair' && chair && drawChairSide(dt)) return;
    const ch = CHAPTERS[S.chapterIndex];
    renderScene(ctx, L, ch, S);
  } catch (err) {
    probe.error = err;
    console.error('Frame failed:', err);
  } finally {
    requestAnimationFrame(frame);
  }
}

requestAnimationFrame(frame);
