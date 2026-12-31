// Every Blink — client controller, tactile eyelid hold/release loop,
// spot-the-change hit testing, and the interactive Morning Flipbook.
import {
  ROOM_W, ROOM_H, CORE, NIGHT_LENGTH, MAX_MISTAKES,
  WATER_START_S, MAX_HOLD_S, BLINK_MS,
  buildNightDeck, clockLabel, getMutation, hitMutation, inRoom, houseNights,
} from './room.mjs';
import { drawRoom, drawEyelids, drawFlipbookCard, rrect } from './art.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const actionsEl = document.getElementById('actions');
const statusEl = document.getElementById('status');

const sound = new Sound();
let W = 1280, H = 800, DPR = 1;
let roomTransform = { ox: 0, oy: 0, scale: 1 };

// Interactive UI hit rects rebuilt each frame (also mirrored as accessible buttons in #actions)
let buttons = [];
let scrubRect = null;
let draggingScrub = false;
let lastAccessKey = '';

// Game state
const state = {
  mode: 'title', // 'title' | 'study' | 'blink' | 'spot' | 'asleep' | 'dawn' | 'flipbook' | 'gallery'
  nightNum: 1,
  deck: buildNightDeck(Math.random, 1),
  applied: 0, // how many mutations from deck[0..applied-1] are currently visible in the room
  spotted: 0, // how many changes have been spotted
  mistakes: 0,
  missedId: null, // if fell asleep, which mutation defeated the player

  // Eyelid & watering physics
  holding: false,
  holdTime: 0,
  lidClose: 0,
  water: 0,
  blinkStart: 0,
  blinkSwapped: false,

  // Feedback / transitions
  phaseStart: 0,
  toast: '',
  toastUntil: 0,
  highlightId: null,
  highlightUntil: 0,
  wrongRipples: [], // { x, y, at }
  banner: '',
  bannerUntil: 0,

  // Keyboard reticle (shown only when using arrow keys in spot mode)
  gaze: { active: false, x: ROOM_W * 0.5, y: ROOM_H * 0.45 },
  keys: new Set(),

  // Morning Flipbook state
  flip: {
    owner: 'Your Night',
    deck: [],
    maxPage: 0,
    survived: false,
    mistakes: 0,
    missedId: null,
    page: 0,
    playing: false,
    lastStepAt: 0,
    showRing: true,
    viewingOther: false,
  },

  // Multiplayer Tonight's Sleepers list
  sleepers: houseNights(),
  taken: false,
  guest: false,
  myName: 'Sleeper',
  lastFrameAt: 0,
};

function announce(msg) {
  if (statusEl && statusEl.textContent !== msg) statusEl.textContent = msg;
}

function showBanner(text, ms = 3200) {
  state.banner = text;
  state.bannerUntil = performance.now() + ms;
}

const link = new Link((m) => {
  if (m.t === 'auth') {
    state.guest = false;
    state.taken = false;
    state.myName = m.auth?.name || 'Sleeper';
  } else if (m.t === 'guest') {
    state.guest = true;
  } else if (m.t === 'taken') {
    state.taken = true;
  } else if (m.t === 'sleepers' && Array.isArray(m.rows)) {
    state.sleepers = m.rows.length ? m.rows : houseNights();
  } else if (m.t === 'reward') {
    if (m.granted && m.kind === 'vote') showBanner('Vote earned for staying awake!', 3800);
    if (m.granted && m.kind === 'proposal') showBanner('New Idea earned for reaching Dawn!', 4200);
  }
});

function resize() {
  W = Math.max(320, window.innerWidth || 1280);
  H = Math.max(320, window.innerHeight || 800);
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  computeRoomTransform();
}

function computeRoomTransform() {
  const portrait = H > W * 1.08;
  if (portrait) {
    // Fit CORE width nicely across mobile portrait with headroom for top bar & lower hold pad
    const availW = W * 0.98;
    const availH = H * 0.66;
    const scale = Math.min(availW / CORE.w, availH / CORE.h);
    const ox = W * 0.5 - (CORE.x + CORE.w * 0.5) * scale;
    const oy = H * 0.45 - (CORE.y + CORE.h * 0.5) * scale;
    roomTransform = { ox, oy, scale };
  } else {
    // Landscape: cover/fit smoothly so the whole core bedroom fills the viewport cleanly
    const scale = Math.min(W / CORE.w, (H - 12) / CORE.h);
    const ox = W * 0.5 - ROOM_W * 0.5 * scale;
    const oy = H * 0.5 - ROOM_H * 0.5 * scale;
    roomTransform = { ox, oy, scale };
  }
}

function screenToRoom(sx, sy) {
  return [
    (sx - roomTransform.ox) / roomTransform.scale,
    (sy - roomTransform.oy) / roomTransform.scale,
  ];
}

function startNight() {
  sound.enable();
  state.deck = buildNightDeck(Math.random, state.nightNum);
  state.applied = 0;
  state.spotted = 0;
  state.mistakes = 0;
  state.missedId = null;
  state.holding = false;
  state.holdTime = 0;
  state.lidClose = 0.16;
  state.water = 0;
  state.toast = 'Ordinary bedroom. Hold to study, release to blink.';
  state.toastUntil = performance.now() + 4500;
  state.highlightId = null;
  state.highlightUntil = 0;
  state.wrongRipples = [];
  state.mode = 'study';
  state.phaseStart = performance.now();
  link.send({ t: 'begin', deck: state.deck });
  announce('Ordinary bedroom. Hold to keep your eyes open, release to blink.');
}

function triggerBlink(now = performance.now()) {
  if (state.mode !== 'study') return;
  state.holding = false;
  state.holdTime = 0;
  state.water = 0;
  state.mode = 'blink';
  state.blinkStart = now;
  state.blinkSwapped = false;
  sound.blink();
}

function openFlipbook({ owner, deck, maxPage, survived, mistakes, missedId, viewingOther = false }) {
  state.mode = 'flipbook';
  state.holding = false;
  state.water = 0;
  state.lidClose = 0;
  state.flip = {
    owner,
    deck: deck.slice(),
    maxPage: Math.max(0, Math.min(deck.length, maxPage)),
    survived,
    mistakes,
    missedId: missedId || null,
    page: 0,
    playing: false,
    lastStepAt: performance.now(),
    showRing: true,
    viewingOther,
  };
  announce(`Morning Flipbook ready. ${survived ? 'You made it to 6:00 AM!' : `Fell asleep at ${clockLabel(maxPage - 1)}.`} Scrub pages 0 to ${state.flip.maxPage}.`);
}

function setFlipPage(nextPage, playSound = true) {
  const clamped = Math.max(0, Math.min(state.flip.maxPage, Math.round(nextPage)));
  if (clamped !== state.flip.page) {
    state.flip.page = clamped;
    if (playSound) sound.flip();
    const mut = clamped > 0 ? getMutation(state.flip.deck[clamped - 1]) : null;
    announce(mut ? `Blink ${clamped}: ${mut.caption}` : 'Blink 0: A perfectly ordinary bedroom.');
  }
}

function handleSpotTap(wx, wy, now = performance.now()) {
  if (state.mode !== 'spot') return;
  if (!inRoom(wx, wy)) return;
  const activeId = state.deck[state.applied - 1];
  const mut = getMutation(activeId);
  if (!mut) return;

  if (hitMutation(activeId, wx, wy)) {
    // Spotted the change! It stays permanently.
    state.spotted = state.applied;
    sound.spot(state.spotted);
    link.send({ t: 'spot', step: state.spotted - 1, x: Math.round(wx), y: Math.round(wy) });
    state.highlightId = activeId;
    state.highlightUntil = now + 1150;
    state.toast = mut.caption;
    state.toastUntil = now + 2600;
    announce(`Spotted! ${mut.caption}`);

    if (state.spotted >= NIGHT_LENGTH) {
      // Survived all 12 blinks until 6:00 AM Dawn!
      state.mode = 'dawn';
      state.phaseStart = now;
      sound.dawn();
      announce('6:00 AM! You survived the night. Opening your Morning Flipbook.');
    } else {
      state.mode = 'study';
      state.phaseStart = now;
      state.holding = false;
      state.holdTime = 0;
    }
  } else {
    // Wrong guess
    state.mistakes++;
    sound.wrong();
    link.send({ t: 'wrong', step: state.applied - 1 });
    state.wrongRipples.push({ x: wx, y: wy, at: now });
    const left = MAX_MISTAKES - state.mistakes;
    if (left <= 0) {
      state.missedId = activeId;
      state.mode = 'asleep';
      state.phaseStart = now;
      state.highlightId = activeId;
      state.highlightUntil = now + 3000;
      state.toast = `You fell asleep. Missed: ${mut.caption}`;
      state.toastUntil = now + 3000;
      sound.sleep();
      announce(`Three wrong guesses. You fell asleep. Missed: ${mut.caption}`);
    } else {
      state.toast = left === 1 ? 'Not that. 1 guess left before you fall asleep.' : `Not that. ${left} guesses left.`;
      state.toastUntil = now + 1600;
      announce(state.toast);
    }
  }
}

// ---- Pointer & Touch Controls ----
let activePointer = null;
let downPos = null;

function hitButton(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function scrubAt(x) {
  if (!scrubRect || state.flip.maxPage <= 0) return;
  const t = Math.max(0, Math.min(1, (x - scrubRect.x) / Math.max(1, scrubRect.w)));
  setFlipPage(t * state.flip.maxPage);
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button && e.button !== 0) return;
  e.preventDefault();
  canvas.focus();
  sound.enable();
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  // Check UI buttons first (never counts as a room guess or hold)
  const btn = hitButton(x, y);
  if (btn) {
    btn.action();
    return;
  }

  if (state.mode === 'flipbook' && scrubRect) {
    if (x >= scrubRect.x - 18 && x <= scrubRect.x + scrubRect.w + 18 && y >= scrubRect.y - 24 && y <= scrubRect.y + scrubRect.h + 24) {
      draggingScrub = true;
      state.flip.playing = false;
      activePointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      scrubAt(x);
      return;
    }
  }

  if (state.mode === 'title') {
    startNight();
    return;
  }

  if (state.mode === 'study') {
    activePointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    state.holding = true;
    state.holdTime = 0;
    state.water = 0;
    sound.openEyes();
    return;
  }

  if (state.mode === 'spot') {
    activePointer = e.pointerId;
    downPos = { x, y };
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!draggingScrub || e.pointerId !== activePointer) return;
  const rect = canvas.getBoundingClientRect();
  scrubAt(e.clientX - rect.left);
});

function onPointerEnd(e) {
  if (activePointer !== null && e.pointerId !== undefined && e.pointerId !== activePointer) return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX ?? 0) - rect.left;
  const y = (e.clientY ?? 0) - rect.top;
  activePointer = null;

  if (draggingScrub) {
    draggingScrub = false;
    return;
  }

  if (state.mode === 'study' && state.holding) {
    triggerBlink(performance.now());
    return;
  }

  if (state.mode === 'spot' && downPos) {
    const moved = Math.hypot(x - downPos.x, y - downPos.y);
    downPos = null;
    if (moved < 36) {
      const [wx, wy] = screenToRoom(x, y);
      handleSpotTap(wx, wy, performance.now());
    }
  }
}

canvas.addEventListener('pointerup', onPointerEnd);
canvas.addEventListener('pointercancel', () => {
  activePointer = null;
  draggingScrub = false;
  downPos = null;
  if (state.mode === 'study' && state.holding) triggerBlink(performance.now());
});

// ---- Keyboard Controls ----
window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'm' || k === 'M') {
    sound.toggle();
    return;
  }
  if (state.mode === 'title' && (k === 'Enter' || k === ' ')) {
    e.preventDefault();
    startNight();
    return;
  }
  if (state.mode === 'study' && k === ' ') {
    e.preventDefault();
    if (!state.holding) {
      sound.enable();
      state.holding = true;
      state.holdTime = 0;
      state.water = 0;
      sound.openEyes();
    }
    return;
  }
  if (state.mode === 'spot') {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(k)) {
      e.preventDefault();
      state.gaze.active = true;
      state.keys.add(k.toLowerCase());
      return;
    }
    if ((k === 'Enter' || k === ' ') && state.gaze.active) {
      e.preventDefault();
      handleSpotTap(state.gaze.x, state.gaze.y, performance.now());
      return;
    }
  }
  if (state.mode === 'flipbook') {
    if (k === 'ArrowLeft') { e.preventDefault(); state.flip.playing = false; setFlipPage(state.flip.page - 1); }
    else if (k === 'ArrowRight') { e.preventDefault(); state.flip.playing = false; setFlipPage(state.flip.page + 1); }
    else if (k === ' ') { e.preventDefault(); toggleFlipPlay(); }
    else if (k === 'Escape' && state.flip.viewingOther) { state.mode = 'gallery'; }
  } else if (state.mode === 'gallery' && k === 'Escape') {
    state.mode = 'flipbook';
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key;
  state.keys.delete(k.toLowerCase());
  if (state.mode === 'study' && k === ' ' && state.holding) {
    triggerBlink(performance.now());
  }
});

function toggleFlipPlay() {
  state.flip.playing = !state.flip.playing;
  if (state.flip.playing && state.flip.page >= state.flip.maxPage) {
    setFlipPage(0, false);
  }
  state.flip.lastStepAt = performance.now();
}

// ---- Simulation Step ----
function update(now) {
  const dt = Math.min(0.1, Math.max(0.001, (now - (state.lastFrameAt || now)) / 1000));
  state.lastFrameAt = now;

  // Keyboard reticle movement in spot mode
  if (state.mode === 'spot' && state.gaze.active) {
    const spd = 460 * dt;
    if (state.keys.has('arrowleft') || state.keys.has('a')) state.gaze.x -= spd;
    if (state.keys.has('arrowright') || state.keys.has('d')) state.gaze.x += spd;
    if (state.keys.has('arrowup') || state.keys.has('w')) state.gaze.y -= spd;
    if (state.keys.has('arrowdown') || state.keys.has('s')) state.gaze.y += spd;
    state.gaze.x = Math.max(105, Math.min(ROOM_W - 105, state.gaze.x));
    state.gaze.y = Math.max(36, Math.min(ROOM_H - 28, state.gaze.y));
  }

  if (state.mode === 'study') {
    if (state.holding) {
      state.holdTime += dt;
      // Eyes pry wide open when held; quiver slightly as watering nears limit
      const water = Math.max(0, Math.min(1, (state.holdTime - WATER_START_S) / (MAX_HOLD_S - WATER_START_S)));
      state.water = water;
      sound.strain(water);
      const twitch = water > 0.25 ? Math.max(0, Math.sin(now * 0.035) * 0.11 * water) : 0;
      state.lidClose = Math.max(0, state.lidClose - dt * 6) + twitch;
      if (state.holdTime >= MAX_HOLD_S) {
        triggerBlink(now);
      }
    } else {
      state.water = Math.max(0, state.water - dt * 3);
      sound.strain(0);
      // Heavy relaxed eyelids invite you to hold open
      const target = 0.16 + Math.sin(now * 0.0024) * 0.025;
      state.lidClose += (target - state.lidClose) * Math.min(1, dt * 6);
    }
  } else if (state.mode === 'blink') {
    const elapsed = now - state.blinkStart;
    const t = Math.min(1, elapsed / BLINK_MS);
    if (t < 0.38) {
      const k = t / 0.38;
      state.lidClose = k * k;
    } else if (t < 0.56) {
      state.lidClose = 1;
      if (!state.blinkSwapped) {
        state.blinkSwapped = true;
        if (state.applied < state.deck.length) state.applied++;
        state.highlightId = null;
        state.toast = '';
      }
    } else {
      const k = (t - 0.56) / 0.44;
      state.lidClose = Math.max(0, 1 - (1 - (1 - k) * (1 - k)));
    }
    if (t >= 1) {
      state.lidClose = 0;
      state.mode = 'spot';
      state.phaseStart = now;
      announce(`Blink ${state.applied}. Tap the one thing that changed.`);
    }
  } else if (state.mode === 'spot') {
    state.lidClose = Math.max(0, state.lidClose - dt * 5);
    state.water = 0;
  } else if (state.mode === 'asleep') {
    const elapsed = now - state.phaseStart;
    // Brief reveal of what you missed, then eyelids drift softly closed into sleep -> Morning!
    if (elapsed > 650) {
      state.lidClose = Math.min(1, (elapsed - 650) / 1450);
    }
    if (elapsed >= 2350) {
      openFlipbook({
        owner: 'Your Night',
        deck: state.deck,
        maxPage: state.applied,
        survived: false,
        mistakes: state.mistakes,
        missedId: state.missedId,
      });
    }
  } else if (state.mode === 'dawn') {
    const elapsed = now - state.phaseStart;
    if (elapsed >= 1550) {
      openFlipbook({
        owner: 'Your Night',
        deck: state.deck,
        maxPage: NIGHT_LENGTH,
        survived: true,
        mistakes: state.mistakes,
        missedId: null,
      });
    }
  } else if (state.mode === 'flipbook') {
    if (state.flip.playing && now - state.flip.lastStepAt >= 520) {
      state.flip.lastStepAt = now;
      if (state.flip.page < state.flip.maxPage) {
        setFlipPage(state.flip.page + 1);
      } else {
        state.flip.playing = false;
      }
    }
  }

  // Prune old wrong-tap ripples
  state.wrongRipples = state.wrongRipples.filter((r) => now - r.at < 750);
}

// ---- UI Helpers ----
function addButton(label, x, y, w, h, action, style = {}) {
  buttons.push({ label, x, y, w, h, action, style });
  ctx.save();
  const radius = style.r ?? Math.min(16, h * 0.45);
  ctx.fillStyle = style.bg || 'rgba(18, 25, 48, 0.86)';
  rrect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = style.border || 'rgba(220, 210, 188, 0.35)';
  ctx.lineWidth = style.lw || 1.6;
  ctx.stroke();

  ctx.fillStyle = style.color || '#f4ede0';
  ctx.font = style.font || `700 ${Math.round(Math.min(16, h * 0.42))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.52);
  ctx.restore();
}

function syncAccessButtons() {
  if (!actionsEl) return;
  const key = buttons.map((b) => b.label).join('|');
  if (key === lastAccessKey) return;
  lastAccessKey = key;
  const nodes = buttons.map((b) => {
    const el = document.createElement('button');
    el.textContent = b.label;
    el.onclick = () => b.action();
    return el;
  });
  actionsEl.replaceChildren(...nodes);
}

// ---- Main Draw ----
function drawRoomBackdrop(now, activeIds, extra = {}) {
  // Seamless ceiling-to-duvet atmospheric backdrop (especially cozy on tall portrait phones)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (extra.morning) {
    bg.addColorStop(0, '#2a3654');
    bg.addColorStop(0.5, '#3a4663');
    bg.addColorStop(1, '#263452');
  } else {
    bg.addColorStop(0, '#0f162b');
    bg.addColorStop(0.55, '#131b32');
    bg.addColorStop(1, '#1d2a45');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(roomTransform.ox, roomTransform.oy);
  ctx.scale(roomTransform.scale, roomTransform.scale);
  drawRoom(ctx, activeIds, extra);

  // Wrong guess subtle coral ripple
  for (const r of state.wrongRipples) {
    const t = (now - r.at) / 750;
    ctx.strokeStyle = `rgba(255, 118, 102, ${(1 - t).toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 12 + t * 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Keyboard gaze reticle (only if player used arrow keys)
  if (state.mode === 'spot' && state.gaze.active) {
    const { x, y } = state.gaze;
    ctx.strokeStyle = 'rgba(255, 232, 166, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 24, y); ctx.lineTo(x - 10, y);
    ctx.moveTo(x + 10, y); ctx.lineTo(x + 24, y);
    ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 10);
    ctx.moveTo(x, y + 10); ctx.lineTo(x, y + 24);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTopHUD(now) {
  const dim = state.mode === 'study' && state.holding ? 0.34 : 0.94;
  ctx.save();
  ctx.globalAlpha = dim;

  // Top-left night clock & blink progress pill
  const compact = W < 540;
  const pillW = compact ? 174 : 226;
  const pillH = 38;
  const px = 14, py = 12;
  ctx.fillStyle = 'rgba(11, 16, 34, 0.78)';
  rrect(ctx, px, py, pillW, pillH, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 210, 184, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#f5e7c4';
  ctx.font = `700 ${compact ? 13 : 14}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(clockLabel(state.spotted), px + 14, py + pillH * 0.52);

  ctx.fillStyle = '#a8b7d4';
  ctx.font = `600 ${compact ? 12 : 13}px sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText(`Blink ${state.applied}/${NIGHT_LENGTH}`, px + pillW - 14, py + pillH * 0.52);

  // Top-center / right awake-eye pips (3 guesses before you fall asleep)
  const pipW = 104, pipH = 38;
  const pipX = W - pipW - 62;
  ctx.fillStyle = 'rgba(11, 16, 34, 0.78)';
  rrect(ctx, pipX, py, pipW, pipH, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 210, 184, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const left = MAX_MISTAKES - state.mistakes;
  for (let i = 0; i < MAX_MISTAKES; i++) {
    const ex = pipX + 24 + i * 28;
    const ey = py + pipH * 0.5;
    const awake = i < left;
    if (awake) {
      // Open little glowing eye icon
      ctx.fillStyle = '#f7ebd0';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b2848';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Closed sleepy lash arc
      ctx.strokeStyle = '#6c7794';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey - 1, 7.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  ctx.restore();

  // Mute button top-right
  addButton(sound.muted ? 'Unmute' : 'Sound', W - 56, py, 44, 38, () => sound.toggle(), {
    r: 19,
    bg: 'rgba(11, 16, 34, 0.78)',
    border: 'rgba(220, 210, 184, 0.24)',
    color: sound.muted ? '#8a94ad' : '#f5e7c4',
    font: '700 11px sans-serif',
  });

  // Reward toast banner if any
  if (state.banner && now < state.bannerUntil) {
    const bw = Math.min(W - 36, 360);
    const bx = (W - bw) * 0.5;
    const by = 60;
    ctx.save();
    ctx.fillStyle = 'rgba(238, 198, 98, 0.94)';
    rrect(ctx, bx, by, bw, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#1a150b';
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, W * 0.5, by + 17);
    ctx.restore();
  }
}

function drawBottomPrompt(now) {
  const portrait = H > W * 1.08;
  const bottomY = portrait ? H - 56 : H - 40;

  // Discovery / miss toast floating gently above bottom pill
  if (state.toast && now < state.toastUntil) {
    const fontSize = W < 460 ? 11.5 : 14;
    const tw = Math.min(W - 24, Math.max(220, state.toast.length * (fontSize * 0.54) + 34));
    const tx = (W - tw) * 0.5;
    const ty = bottomY - 56;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 21, 42, 0.88)';
    rrect(ctx, tx, ty, tw, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 218, 122, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fff5dc';
    ctx.font = `600 ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.toast, W * 0.5, ty + 18);
    ctx.restore();
  }

  if (state.mode === 'study') {
    if (state.holding) {
      // Minimal unobstructed open-eye stamina bar while studying!
      const barW = Math.min(240, W - 64);
      const bx = (W - barW) * 0.5;
      const by = bottomY - 6;
      const frac = Math.max(0, 1 - state.holdTime / MAX_HOLD_S);
      ctx.save();
      ctx.fillStyle = 'rgba(10, 15, 32, 0.66)';
      rrect(ctx, bx - 12, by - 14, barW + 24, 34, 17);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      rrect(ctx, bx, by + 4, barW, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = state.water > 0.05 ? '#8fd4ff' : '#f4dfa6';
      rrect(ctx, bx, by + 4, Math.max(4, barW * frac), 7, 3.5);
      ctx.fill();

      ctx.fillStyle = state.water > 0.05 ? '#bce6ff' : '#ebe2cc';
      ctx.font = '600 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.water > 0.05 ? 'Eyes watering… let go to blink' : 'Studying room… release to blink', W * 0.5, by - 5);
      ctx.restore();
    } else {
      const label = state.applied === 0
        ? 'Hold screen to study · Release to blink'
        : 'Hold to keep eyes open · Release to blink';
      const pw = Math.min(W - 28, Math.max(290, label.length * 7.8 + 48));
      const px = (W - pw) * 0.5;
      const py = bottomY - 22;
      ctx.save();
      ctx.fillStyle = 'rgba(14, 21, 44, 0.88)';
      rrect(ctx, px, py, pw, 44, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(246, 218, 138, 0.68)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#fff5dc';
      ctx.font = `700 ${W < 460 ? 13 : 14}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, W * 0.5, py + 22);
      ctx.restore();
    }
  } else if (state.mode === 'spot') {
    const label = 'Tap the one thing that changed';
    const pw = Math.min(W - 36, 290);
    const px = (W - pw) * 0.5;
    const py = bottomY - 20;
    ctx.save();
    ctx.fillStyle = 'rgba(14, 21, 44, 0.82)';
    rrect(ctx, px, py, pw, 40, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(176, 206, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#eef4ff';
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W * 0.5, py + 20);
    ctx.restore();
  }
}

function drawTitleOverlay() {
  // Subtle twilight dim over the live ordinary bedroom
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 24, 0.48)';
  ctx.fillRect(0, 0, W, H);

  const cw = Math.min(W - 36, 460);
  const ch = 264;
  const cx = (W - cw) * 0.5;
  const cy = (H - ch) * 0.5;

  ctx.fillStyle = 'rgba(13, 19, 38, 0.92)';
  rrect(ctx, cx, cy, cw, ch, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 206, 146, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Drawn open eye emblem at top of card
  const ex = W * 0.5, ey = cy + 40;
  ctx.strokeStyle = '#f2d99b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ex - 26, ey);
  ctx.quadraticCurveTo(ex, ey - 18, ex + 26, ey);
  ctx.quadraticCurveTo(ex, ey + 18, ex - 26, ey);
  ctx.stroke();
  ctx.fillStyle = '#f2d99b';
  ctx.beginPath();
  ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fbf3df';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Every Blink', W * 0.5, cy + 84);

  ctx.fillStyle = '#cdd8ee';
  ctx.font = `500 ${W < 440 ? 13 : 15}px sans-serif`;
  ctx.fillText('Hold the screen to keep your eyes open.', W * 0.5, cy + 124);
  ctx.fillText('Let go to blink. Tap the one thing that changed.', W * 0.5, cy + 148);
  ctx.fillStyle = '#9aa9c7';
  ctx.font = '500 13px sans-serif';
  ctx.fillText('Three wrong guesses and you fall asleep.', W * 0.5, cy + 176);

  ctx.restore();

  addButton('Sit Up in Bed', cx + cw * 0.5 - 104, cy + 202, 208, 46, () => startNight(), {
    r: 23,
    bg: '#e8c474',
    border: '#fff1c7',
    color: '#18130a',
    font: '700 16px sans-serif',
  });
}

function drawFlipbookScreen() {
  const f = state.flip;
  // Warm sunlit linen morning backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f5e4c2');
  bg.addColorStop(0.55, '#ebd3a8');
  bg.addColorStop(1, '#dec090');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft diagonal morning sunbeam across the desk
  ctx.fillStyle = 'rgba(255, 250, 230, 0.28)';
  ctx.beginPath();
  ctx.moveTo(W * 0.12, 0);
  ctx.lineTo(W * 0.56, 0);
  ctx.lineTo(W * 0.85, H);
  ctx.lineTo(W * 0.34, H);
  ctx.closePath();
  ctx.fill();

  const compact = W < 540;

  // Header
  ctx.save();
  ctx.fillStyle = '#3b2b1a';
  ctx.font = `700 ${compact ? 19 : 26}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const titleText = f.viewingOther
    ? `${f.owner}'s Flipbook`
    : (f.survived ? (compact ? 'Good Morning · 6 AM' : 'Good Morning — 6:00 AM') : 'Morning Flipbook');
  ctx.fillText(titleText, 20, 30);

  ctx.fillStyle = '#71573b';
  ctx.font = `600 ${compact ? 11.5 : 13.5}px sans-serif`;
  const subText = f.survived
    ? `Survived all ${NIGHT_LENGTH} blinks (${f.mistakes} ${f.mistakes === 1 ? 'miss' : 'misses'}) · Scrub to replay`
    : `Fell asleep at ${clockLabel(Math.max(0, f.maxPage - 1))} · Spotted ${Math.max(0, f.maxPage - (f.missedId ? 1 : 0))}/${NIGHT_LENGTH}`;
  ctx.fillText(subText, 20, 54);
  ctx.restore();

  // Top-right mute button
  addButton(sound.muted ? 'Unmute' : 'Sound', W - 74, 14, 58, 34, () => sound.toggle(), {
    r: 17,
    bg: 'rgba(64, 46, 26, 0.12)',
    border: 'rgba(92, 66, 38, 0.35)',
    color: '#43311e',
    font: '700 11px sans-serif',
  });

  // Flipbook card layout (generous bottom space so both control rows always fit cleanly!)
  const topSpace = 72;
  const bottomSpace = compact ? 204 : 196;
  const availW = Math.min(W - 36, 920);
  const availH = Math.max(185, H - topSpace - bottomSpace);
  const aspect = (ROOM_W + 50) / (ROOM_H + 28);
  let cardW = availW;
  let cardH = cardW / aspect;
  if (cardH > availH) {
    cardH = availH;
    cardW = cardH * aspect;
  }
  const cardX = (W - cardW) * 0.5;
  const cardY = topSpace + (availH - cardH) * 0.5;

  const activeIds = f.deck.slice(0, f.page);
  const changedId = f.page > 0 ? f.deck[f.page - 1] : null;
  const isMissedPage = Boolean(f.missedId && f.page === f.maxPage && changedId === f.missedId);
  const isDawnPage = Boolean(f.survived && f.page === f.maxPage);

  drawFlipbookCard(ctx, { x: cardX, y: cardY, w: cardW, h: cardH }, {
    activeIds,
    page: f.page,
    totalPages: f.maxPage,
    highlightId: f.showRing ? changedId : null,
    missed: isMissedPage,
    isDawn: isDawnPage,
  });

  // Caption & page stamp right beneath the flipbook card
  const capY = cardY + cardH + 20;
  const mut = changedId ? getMutation(changedId) : null;
  const stamp = `BLINK ${f.page} / ${f.maxPage}  ·  ${clockLabel(f.page)}`;
  const caption = f.page === 0
    ? 'A perfectly ordinary bedroom.'
    : isMissedPage
      ? `Missed: ${mut?.caption || ''}`
      : (mut?.caption || '');

  ctx.save();
  ctx.fillStyle = isMissedPage ? '#a9342a' : '#7b5d3b';
  ctx.font = '700 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stamp + (isMissedPage ? '  ·  FELL ASLEEP HERE' : ''), W * 0.5, capY);

  ctx.fillStyle = '#2d2013';
  ctx.font = `700 ${compact ? 13 : 16}px Georgia, serif`;
  ctx.fillText(caption, W * 0.5, capY + 22);
  ctx.restore();

  // Tactile horizontal Scrub Bar
  const trackW = Math.min(W - 60, Math.max(240, cardW * 0.88));
  const trackX = (W - trackW) * 0.5;
  const trackY = capY + 46;
  scrubRect = { x: trackX, y: trackY, w: trackW, h: 10 };

  ctx.save();
  // Track trough
  ctx.fillStyle = 'rgba(92, 66, 38, 0.24)';
  rrect(ctx, trackX, trackY, trackW, 10, 5);
  ctx.fill();

  const progress = f.maxPage > 0 ? f.page / f.maxPage : 0;
  ctx.fillStyle = '#b46f2b';
  rrect(ctx, trackX, trackY, Math.max(10, trackW * progress), 10, 5);
  ctx.fill();

  // Page ticks along the scrubber
  for (let i = 0; i <= f.maxPage; i++) {
    const tx = trackX + (f.maxPage > 0 ? (i / f.maxPage) * trackW : 0);
    ctx.fillStyle = i <= f.page ? '#6c3e14' : 'rgba(92, 66, 38, 0.45)';
    ctx.beginPath();
    ctx.arc(tx, trackY + 5, i === f.page ? 5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draggable brass thumb knob
  const knobX = trackX + progress * trackW;
  ctx.fillStyle = '#fbf5e6';
  ctx.strokeStyle = '#734a20';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(knobX, trackY + 5, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Flipbook control buttons row
  const rowY = trackY + 26;
  const btnH = 38;
  const controls = [
    { label: 'Prev', w: compact ? 62 : 76, act: () => { state.flip.playing = false; setFlipPage(f.page - 1); } },
    { label: f.playing ? 'Pause' : 'Play Night', w: compact ? 92 : 112, act: () => toggleFlipPlay(), accent: true },
    { label: 'Next', w: compact ? 62 : 76, act: () => { state.flip.playing = false; setFlipPage(f.page + 1); } },
    { label: f.showRing ? 'Hide Ring' : 'Show Ring', w: compact ? 82 : 98, act: () => { state.flip.showRing = !state.flip.showRing; } },
  ];
  const gap = 8;
  const totalRowW = controls.reduce((s, c) => s + c.w, 0) + gap * (controls.length - 1);
  let rx = (W - totalRowW) * 0.5;
  for (const c of controls) {
    addButton(c.label, rx, rowY, c.w, btnH, c.act, {
      r: 19,
      bg: c.accent ? '#3b2b1a' : 'rgba(255, 249, 236, 0.84)',
      border: c.accent ? '#3b2b1a' : 'rgba(116, 86, 52, 0.4)',
      color: c.accent ? '#fbf4e2' : '#3b2b1a',
      font: '700 13px sans-serif',
    });
    rx += c.w + gap;
  }

  // Bottom action buttons: Another Night & Other Sleepers
  const botY = rowY + btnH + 10;
  const actW = compact ? 148 : 172;
  addButton('Another Night', W * 0.5 - actW - 6, botY, actW, 40, () => {
    state.nightNum++;
    startNight();
  }, {
    r: 20,
    bg: '#b46f2b',
    border: '#7c4816',
    color: '#fff8ec',
    font: '700 14px sans-serif',
  });

  addButton(f.viewingOther ? 'Back to Sleepers' : 'Other Sleepers', W * 0.5 + 6, botY, actW, 40, () => {
    link.send({ t: 'sleepers' });
    state.mode = 'gallery';
  }, {
    r: 20,
    bg: 'rgba(255, 249, 236, 0.9)',
    border: 'rgba(116, 86, 52, 0.42)',
    color: '#3b2b1a',
    font: '700 14px sans-serif',
  });
}

function drawGalleryScreen() {
  // Warm morning desk backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f5e4c2');
  bg.addColorStop(1, '#dec090');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.fillStyle = '#3b2b1a';
  ctx.font = '700 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText("Tonight's Sleepers", 24, 38);
  ctx.fillStyle = '#6f5539';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('Pick any night to scrub through their Morning Flipbook.', 24, 66);
  ctx.restore();

  addButton('Back', W - 102, 20, 78, 38, () => {
    state.mode = 'flipbook';
  }, {
    r: 19,
    bg: '#3b2b1a',
    border: '#3b2b1a',
    color: '#fbf4e2',
    font: '700 13px sans-serif',
  });

  const rows = state.sleepers.slice(0, 6);
  const cols = W >= 780 ? 2 : 1;
  const pad = 20;
  const gap = 14;
  const cardW = (Math.min(W, 960) - pad * 2 - gap * (cols - 1)) / cols;
  const cardH = 88;
  const startX = (W - (cardW * cols + gap * (cols - 1))) * 0.5;
  const startY = 96;

  rows.forEach((row, i) => {
    const col = i % cols;
    const r = Math.floor(i / cols);
    const x = startX + col * (cardW + gap);
    const y = startY + r * (cardH + gap);
    if (y + cardH > H - 20) return;

    const status = row.survived
      ? `Reached 6:00 AM · ${row.mistakes} ${row.mistakes === 1 ? 'miss' : 'misses'}`
      : `Fell asleep at ${clockLabel(row.spotted)} · ${row.spotted}/${NIGHT_LENGTH}`;

    addButton(`Open ${row.name}'s flipbook`, x, y, cardW, cardH, () => {
      openFlipbook({
        owner: row.name,
        deck: row.deck,
        maxPage: row.survived ? row.deck.length : Math.min(row.deck.length, row.spotted + (row.missed ? 1 : 0)),
        survived: row.survived,
        mistakes: row.mistakes,
        missedId: row.missed,
        viewingOther: true,
      });
    }, {
      r: 14,
      bg: '#fbf5e6',
      border: '#c7b28e',
      color: 'rgba(0,0,0,0)',
    });

    // Paint neat card copy on top of the hit button
    ctx.save();
    ctx.fillStyle = '#312315';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.name, x + 18, y + 30);

    ctx.fillStyle = row.survived ? '#3f7241' : '#964035';
    ctx.font = '700 13px sans-serif';
    ctx.fillText(status, x + 18, y + 58);

    ctx.fillStyle = '#8b6a44';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Scrub →', x + cardW - 18, y + 44);
    ctx.restore();
  });
}

function render(now) {
  buttons = [];
  scrubRect = null;

  ctx.save();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  if (state.mode === 'flipbook') {
    drawFlipbookScreen();
  } else if (state.mode === 'gallery') {
    drawGalleryScreen();
  } else {
    const activeIds = state.deck.slice(0, state.applied);
    const showHighlight = state.highlightId && now < state.highlightUntil;
    const isDawn = state.mode === 'dawn';

    drawRoomBackdrop(now, activeIds, {
      morning: isDawn,
      highlightId: showHighlight ? state.highlightId : null,
      highlightColor: state.mode === 'asleep' ? '#ff6f61' : '#ffd978',
      highlightDashed: state.mode === 'asleep',
    });

    // Warm golden sunrise wash during dawn transition
    if (isDawn) {
      const t = Math.min(1, (now - state.phaseStart) / 1450);
      ctx.fillStyle = `rgba(255, 232, 178, ${(t * 0.65).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Anatomical eyelids & watering eye blur
    drawEyelids(ctx, W, H, {
      close: state.lidClose,
      water: state.water,
      pulse: now * 0.001,
    });

    if (state.mode === 'title') {
      drawTitleOverlay();
    } else {
      drawTopHUD(now);
      drawBottomPrompt(now);
    }
  }

  // Reclaim-tab notice if another tab opened the desk
  if (state.taken) {
    addButton('Reconnect', 14, H - 52, 118, 36, () => link.takeBack(), {
      r: 18,
      bg: 'rgba(180, 68, 56, 0.92)',
      border: '#ffd6d0',
      color: '#ffffff',
      font: '700 13px sans-serif',
    });
  }

  ctx.restore();
  syncAccessButtons();
}

function loop(now) {
  update(now);
  render(now);
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(loop);

// Export tiny hook for deterministic visual inspection tools
export const _debug = { state, startNight, triggerBlink, openFlipbook, setFlipPage, handleSpotTap, screenToRoom };
