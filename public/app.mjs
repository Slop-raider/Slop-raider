// Main client application for Wobbly Tower:
// - Tactile slide-to-swing & release-to-drop + tap-to-turn controls (+ keyboard + buttons)
// - Waiting gifts (GLUE, PLANK, GUST), crooked skyline switcher, Field of Plaques stroll,
//   returning player welcome-back postcard, audio & smooth 60fps rendering.

import { getItemSpec } from './items.mjs';
import { PEDESTAL_H } from './physics.mjs';
import { CABLE_LEN, CRANE_SPAN } from './tower.mjs';
import { GameLink } from './link.mjs';
import { SceneRenderer, altitudeZoneLabel } from './scene.mjs';
import { SoundEngine } from './sound.mjs';

const SEEN_PLAQUE_KEY = 'wobbly_seen_plaque_v1';
const SOUND_PREF_KEY = 'wobbly_sound_v1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// HUD elements
const elHeight = document.getElementById('hud-height');
const elCount = document.getElementById('hud-count');
const elZone = document.getElementById('hud-zone');
const elRecord = document.getElementById('hud-record');
const elOffline = document.getElementById('hud-offline');
const elQueue = document.getElementById('queue-strip');
const elTurnBanner = document.getElementById('turn-banner');
const elItemBadge = document.getElementById('item-badge');
const elTimerBar = document.getElementById('timer-fill');
const elControlsMyTurn = document.getElementById('controls-turn');
const elControlsWait = document.getElementById('controls-wait');
const elWaitHint = document.getElementById('wait-hint');
const elStrollBar = document.getElementById('stroll-bar');
const elToast = document.getElementById('toast');
const elWelcome = document.getElementById('welcome-card');
const elWelcomeText = document.getElementById('welcome-text');
const elWelcomeBtn = document.getElementById('welcome-action');
const elWelcomeClose = document.getElementById('welcome-close');
const elTaken = document.getElementById('taken-modal');
const elSkylineModal = document.getElementById('skyline-modal');
const elSkylineList = document.getElementById('skyline-list');

const btnPlaques = document.getElementById('btn-plaques');
const btnSkyline = document.getElementById('btn-skyline');
const btnSound = document.getElementById('btn-sound');
const btnTurn = document.getElementById('btn-turn');
const btnDrop = document.getElementById('btn-drop');
const btnBackTower = document.getElementById('btn-back-tower');
const btnStrollLeft = document.getElementById('btn-stroll-left');
const btnStrollRight = document.getElementById('btn-stroll-right');
const btnReconnect = document.getElementById('btn-reconnect');
const btnSkylineClose = document.getElementById('btn-skyline-close');
const giftBtns = {
  glue: document.getElementById('gift-glue'),
  plank: document.getElementById('gift-plank'),
  gust: document.getElementById('gift-gust'),
};

const soundPref = (() => {
  try {
    return window.localStorage.getItem(SOUND_PREF_KEY) !== 'off';
  } catch {
    return true;
  }
})();

const sound = new SoundEngine(soundPref);
const scene = new SceneRenderer();

const state = {
  towerId: 'tower-1',
  towerName: 'Tower #1',
  myKey: '',
  phase: 'idle',
  timer: 0,
  height: 0,
  recordHeight: 8.0,
  topY: PEDESTAL_H,
  topX: 0,
  stress: 0,
  leanDir: 0,
  bodies: [],
  bodyMap: new Map(),
  drop: null,
  turn: null,
  queue: [],
  lastPlaque: null,
  plaques: [],
  skyline: null,
  giftUsedTurnId: -1,
  strollMode: false,
  highlightBodyId: null,
  peekWorldY: null,
  peekUntil: 0,
  lastHoldTick: 4,
  offline: false,
  seenHint: false,
};

let toastTimer = null;
function showToast(text, tone = 'info', duration = 3200) {
  elToast.textContent = text;
  elToast.dataset.tone = tone;
  elToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove('show'), duration);
}

function isMyTurn() {
  return state.phase === 'aim' && state.turn && state.turn.builderKey === state.myKey;
}

function updateSoundButton() {
  btnSound.textContent = sound.enabled ? 'SFX ON' : 'SFX OFF';
  btnSound.setAttribute('aria-pressed', String(sound.enabled));
}
updateSoundButton();

// --- Network message handler ---
function onServerMessage(msg) {
  switch (msg.t) {
    case 'state': {
      state.towerId = msg.towerId || 'tower-1';
      state.towerName = msg.towerName || 'Tower #1';
      state.myKey = msg.myKey || '';
      state.phase = msg.phase;
      state.timer = msg.timer || 0;
      state.height = msg.height || 0;
      state.recordHeight = msg.recordHeight || 8.0;
      state.topY = msg.topY || PEDESTAL_H;
      state.topX = msg.topX || 0;
      state.stress = msg.stress || 0;
      state.leanDir = msg.leanDir || 0;
      state.bodies = (msg.bodies || []).map((b) => ({ ...b, tx: b.x, ty: b.y, ta: b.a }));
      state.bodyMap = new Map(state.bodies.map((b) => [b.id, b]));
      state.drop = msg.drop ? { ...msg.drop, tx: msg.drop.x, ty: msg.drop.y, ta: msg.drop.a } : null;
      state.turn = msg.turn || null;
      state.queue = msg.queue || [];
      state.lastPlaque = msg.lastPlaque || null;
      syncHud();
      break;
    }

    case 'f': {
      state.phase = msg.p;
      state.timer = msg.tm;
      state.stress = msg.st || 0;
      state.leanDir = msg.ld || 0;
      if (msg.tr && state.turn) {
        const [trolleyX, swingA, angle, gustTimer, gustDir] = msg.tr;
        state.turn.trolleyX = trolleyX;
        state.turn.swingA = swingA;
        state.turn.angle = angle;
        state.turn.gustTimer = gustTimer;
        state.turn.gustDir = gustDir;
        state.turn.hangX = trolleyX + Math.sin(swingA) * CABLE_LEN;
        state.turn.hangY = state.turn.pivotY - Math.cos(swingA) * CABLE_LEN;
      }
      if (Array.isArray(msg.m)) {
        for (const [id, x, y, a] of msg.m) {
          const b = state.bodyMap.get(id);
          if (b) {
            b.tx = x;
            b.ty = y;
            b.ta = a;
          }
        }
      }
      if (msg.d && state.drop && state.drop.id === msg.d[0]) {
        state.drop.tx = msg.d[1];
        state.drop.ty = msg.d[2];
        state.drop.ta = msg.d[3];
        state.drop.missed = Boolean(msg.d[4]);
      }
      if (state.phase === 'hold') {
        const sec = Math.ceil(state.timer);
        if (sec < state.lastHoldTick && sec >= 1) {
          state.lastHoldTick = sec;
          sound.play('tick', 4 - sec);
          if (state.stress > 0.5) sound.play('creak', state.stress);
        }
      }
      syncHud();
      break;
    }

    case 'turn': {
      state.phase = 'aim';
      state.timer = 10;
      state.drop = null;
      state.turn = msg.turn;
      state.queue = msg.queue || state.queue;
      state.height = msg.height ?? state.height;
      state.recordHeight = msg.recordHeight ?? state.recordHeight;
      state.topY = msg.topY ?? state.topY;
      state.topX = msg.topX ?? state.topX;
      state.stress = msg.stress ?? state.stress;
      state.leanDir = msg.leanDir ?? state.leanDir;
      state.lastHoldTick = 4;
      syncHud();
      break;
    }

    case 'rot': {
      if (state.turn && state.turn.id === msg.turnId) {
        state.turn.rotSteps = msg.rotSteps;
        sound.play('rotate');
      }
      break;
    }

    case 'gift': {
      if (state.turn && state.turn.id === msg.turnId) {
        state.turn.glued = msg.glued;
        state.turn.planked = msg.planked;
        if (msg.kind === 'gust') {
          state.turn.gustTimer = 0.7;
          state.turn.gustDir = msg.dir;
        }
        const label = msg.kind === 'glue' ? 'DAB OF GLUE!' : msg.kind === 'plank' ? 'A PLANK!' : 'GUST OF WIND!';
        const col = msg.kind === 'glue' ? '#ffe066' : msg.kind === 'plank' ? '#f5b97a' : '#bfefff';
        scene.addBanner(`${msg.fromName} tossed ${label}`, col, state.turn.hangY + 0.8);
        scene.spawnGiftPop(state.turn.hangX, state.turn.hangY, msg.kind);
        sound.play(msg.kind);
        syncHud();
      }
      break;
    }

    case 'released': {
      state.phase = 'drop';
      state.drop = { ...msg.drop, tx: msg.drop.x, ty: msg.drop.y, ta: msg.drop.a };
      sound.play('drop');
      syncHud();
      break;
    }

    case 'hold': {
      state.phase = 'hold';
      state.timer = msg.duration || 3.0;
      state.lastHoldTick = 4;
      syncHud();
      break;
    }

    case 'hit': {
      sound.playImpact(msg.type, msg.speed, { collapse: state.phase === 'collapse' });
      if (msg.speed > 3.2) scene.spawnDust(msg.x, msg.y, 7);
      break;
    }

    case 'outcome': {
      state.phase = 'miss';
      const spec = getItemSpec(msg.itemType);
      const text = msg.kind === 'miss'
        ? `${msg.builderName}'s ${spec.name} missed — BOING!`
        : `${msg.builderName}'s ${spec.name} slipped off! Tower held!`;
      scene.addBanner(text, '#ffd6a5', state.topY + 1.4);
      sound.play('miss');
      syncHud();
      break;
    }

    case 'placed': {
      state.phase = 'safe';
      state.drop = null;
      const b = { ...msg.body, tx: msg.body.x, ty: msg.body.y, ta: msg.body.a };
      state.bodies.push(b);
      state.bodyMap.set(b.id, b);
      state.height = msg.height;
      state.recordHeight = msg.recordHeight;
      state.topY = msg.topY;
      state.topX = msg.topX;
      state.stress = msg.stress;
      state.leanDir = msg.leanDir;
      scene.spawnConfetti(b.x, b.y + 0.4, msg.isRecord ? 56 : 24);
      if (msg.isRecord) {
        scene.addBanner(`NEW TOWER RECORD: ${msg.height.toFixed(1)}m!`, '#ffe14d', b.y + 1.5);
        sound.play('record');
      } else {
        scene.addBanner(`${b.ownerName}'s ${getItemSpec(b.type).name} STAYS!`, '#c7ffd8', b.y + 1.3);
        sound.play('safe');
      }
      syncHud();
      break;
    }

    case 'collapse': {
      state.phase = 'collapse';
      state.drop = null;
      state.lastPlaque = msg.plaque;
      if (Array.isArray(msg.items)) {
        state.bodies = msg.items.map((b) => ({ ...b, tx: b.x, ty: b.y, ta: b.a }));
        state.bodyMap = new Map(state.bodies.map((b) => [b.id, b]));
      }
      sound.play('collapse');
      // Immediately cue signature voices if cows or pianos are tumbling!
      const types = new Set(state.bodies.map((b) => b.type));
      if (types.has('cow')) setTimeout(() => sound.moo(0.45, true), 260);
      if (types.has('piano')) setTimeout(() => sound.pianoChord(true), 520);
      syncHud();
      break;
    }

    case 'plaque': {
      state.phase = 'plaque';
      state.lastPlaque = msg.plaque;
      state.bodies = [];
      state.bodyMap.clear();
      state.height = 0;
      state.topY = PEDESTAL_H;
      state.topX = 0;
      sound.play('plaque');
      syncHud();
      break;
    }

    case 'plaques': {
      state.plaques = msg.plaques || [];
      btnPlaques.textContent = `PLAQUES (${state.plaques.length})`;
      break;
    }

    case 'new_plaque': {
      if (msg.plaque && !state.plaques.some((p) => p.id === msg.plaque.id)) {
        state.plaques.unshift(msg.plaque);
        btnPlaques.textContent = `PLAQUES (${state.plaques.length})`;
      }
      break;
    }

    case 'queue': {
      state.queue = msg.queue || [];
      syncHud();
      break;
    }

    case 'rename': {
      for (const b of state.bodies) {
        if (b.ownerId === msg.playerId) b.ownerName = msg.name;
      }
      break;
    }

    case 'skyline': {
      state.skyline = msg;
      const count = msg.towers?.length || 1;
      btnSkyline.textContent = count > 1 ? `SKYLINE (${count})` : state.towerName.toUpperCase();
      renderSkylineList();
      break;
    }

    case 'welcome_back': {
      showWelcomeBack(msg);
      break;
    }

    case 'reward': {
      if (msg.rewards?.length) {
        sound.play('reward');
        const label = msg.rewards.map((r) => `+1 ${r.toUpperCase()}`).join(' & ');
        showToast(`${label} EARNED!`, 'reward', 4200);
      }
      break;
    }

    case 'taken': {
      elTaken.hidden = false;
      break;
    }

    case 'full': {
      showToast('All towers are packed right now! Trying again...', 'warn', 4000);
      break;
    }
  }
}

function showWelcomeBack(info) {
  const spec = getItemSpec(info.itemType);
  if (info.status === 'standing') {
    const tiredLine = info.thingsAbove >= 5
      ? `${info.thingsAbove} things on top of it, looking tired!`
      : info.thingsAbove > 0
      ? `${info.thingsAbove} thing${info.thingsAbove === 1 ? '' : 's'} stacked on top of it.`
      : 'still perched proudly at the top!';
    elWelcomeText.textContent = `Welcome back! Your ${spec.name} is still standing on ${info.towerName} — ${tiredLine}`;
    elWelcomeBtn.textContent = 'SPOT MY THING';
    elWelcomeBtn.onclick = () => {
      elWelcome.hidden = true;
      state.strollMode = false;
      state.highlightBodyId = info.bodyId;
      state.peekWorldY = info.itemY;
      state.peekUntil = performance.now() + 4200;
      if (info.towerId && info.towerId !== state.towerId) {
        link.send({ t: 'switch', towerId: info.towerId });
      }
    };
    elWelcome.hidden = false;
  } else if (info.status === 'fallen' && info.plaque) {
    try {
      if (window.localStorage.getItem(SEEN_PLAQUE_KEY) === info.plaque.id) return;
      window.localStorage.setItem(SEEN_PLAQUE_KEY, info.plaque.id);
    } catch {}
    const breakerSpec = getItemSpec(info.plaque.breakerItem);
    elWelcomeText.textContent = `Your ${spec.name} went down in glory! Plaque: "Here stood ${info.plaque.count} things, ${Number(info.plaque.height).toFixed(1)} metres. Then ${info.plaque.breakerName} added ${breakerSpec.article}."`;
    elWelcomeBtn.textContent = 'STROLL PLAQUES';
    elWelcomeBtn.onclick = () => {
      elWelcome.hidden = true;
      setStrollMode(true);
    };
    elWelcome.hidden = false;
  }
}

function renderSkylineList() {
  if (!state.skyline?.towers) return;
  elSkylineList.innerHTML = '';
  for (const t of state.skyline.towers) {
    const row = document.createElement('button');
    row.className = 'sky-row' + (t.id === state.towerId ? ' current' : '');
    row.disabled = t.id === state.towerId || t.humans >= t.maxHumans;
    row.innerHTML = `
      <span class="sky-name">${t.name}${t.id === state.towerId ? ' (YOU)' : ''}</span>
      <span class="sky-stats">${t.height.toFixed(1)}m · ${t.count} things · REC ${t.recordHeight.toFixed(1)}m · ${t.humans}/${t.maxHumans} builders</span>
    `;
    row.onclick = () => {
      elSkylineModal.hidden = true;
      setStrollMode(false);
      link.send({ t: 'switch', towerId: t.id });
    };
    elSkylineList.appendChild(row);
  }
}

function setStrollMode(on) {
  state.strollMode = Boolean(on);
  elStrollBar.hidden = !state.strollMode;
  btnPlaques.classList.toggle('active', state.strollMode);
  if (state.strollMode) {
    scene.strollTargetX = 0;
  }
  syncHud();
}

function syncHud() {
  elHeight.textContent = `${state.height.toFixed(1)}m`;
  elCount.textContent = `${state.bodies.length} thing${state.bodies.length === 1 ? '' : 's'}`;
  elZone.textContent = altitudeZoneLabel(state.height);
  elRecord.textContent = `REC ${state.recordHeight.toFixed(1)}m`;
  elOffline.hidden = !state.offline;

  // Queue strip
  elQueue.innerHTML = '';
  state.queue.forEach((b, idx) => {
    const chip = document.createElement('span');
    chip.className = 'q-chip' + (idx === 0 ? ' active' : '') + (b.key === state.myKey ? ' me' : '') + (b.isBot ? ' bot' : '');
    chip.textContent = idx === 0 ? `▶ ${b.name}` : b.name;
    elQueue.appendChild(chip);
  });

  if (state.strollMode) {
    elControlsMyTurn.hidden = true;
    elControlsWait.hidden = true;
    elTurnBanner.hidden = true;
    return;
  }

  const mine = isMyTurn();
  elControlsMyTurn.hidden = !mine;
  elControlsWait.hidden = mine || state.phase !== 'aim';

  if (state.phase === 'aim' && state.turn) {
    const spec = getItemSpec(state.turn.itemType);
    const giftTags = [
      state.turn.glued ? 'GLUED' : '',
      state.turn.planked ? 'PLANKED' : '',
    ].filter(Boolean).join(' · ');

    elTurnBanner.hidden = false;
    elTurnBanner.className = mine ? 'turn-banner mine' : 'turn-banner';
    elItemBadge.textContent = `${spec.name.toUpperCase()} · ${spec.trait}${giftTags ? ' · ' + giftTags : ''}`;
    elTimerBar.style.width = `${Math.max(0, Math.min(100, (state.timer / 10) * 100))}%`;

    if (mine) {
      elTurnBanner.firstElementChild.textContent = state.turn.isFirstStone
        ? 'YOU START THE NEW TOWER! DROP THE FIRST STONE'
        : 'YOUR TURN — SLIDE & LET GO TO DROP · TAP TO TURN';
    } else {
      elTurnBanner.firstElementChild.textContent = `${state.turn.builderName}'S TURN`;
      const myPos = state.queue.findIndex((q) => q.key === state.myKey);
      const turnsAway = myPos > 0 ? myPos : 1;
      const used = state.giftUsedTurnId === state.turn.id;
      elWaitHint.textContent = used
        ? `Gift sent! Your turn in ${turnsAway} turn${turnsAway === 1 ? '' : 's'}.`
        : `Toss ${state.turn.builderName} 1 gift! (Your turn in ${turnsAway})`;
      for (const k of ['glue', 'plank', 'gust']) {
        giftBtns[k].disabled = used;
      }
    }
  } else {
    elTurnBanner.hidden = true;
  }
}

// --- Connection ---
const link = new GameLink(onServerMessage, ({ offline }) => {
  state.offline = Boolean(offline);
  syncHud();
});

// --- Controls (Touch / Mouse Slide-to-Swing, Let-Go-to-Drop, Tap-to-Turn, Stroll Drag, Keyboard) ---
const pointer = {
  active: false,
  id: -1,
  startX: 0,
  startY: 0,
  lastX: 0,
  downAt: 0,
  dragged: false,
  lastAimSent: 0,
};

function sendAim(worldX) {
  const clamped = Math.max(state.topX - CRANE_SPAN, Math.min(state.topX + CRANE_SPAN, worldX));
  // Local snappy preview while server confirms
  if (state.turn) {
    state.turn.trolleyX += (clamped - state.turn.trolleyX) * 0.45;
    state.turn.hangX = state.turn.trolleyX + Math.sin(state.turn.swingA) * CABLE_LEN;
  }
  const now = performance.now();
  if (now - pointer.lastAimSent >= 32) {
    pointer.lastAimSent = now;
    link.send({ t: 'aim', x: +clamped.toFixed(3) });
  }
}

canvas.addEventListener('pointerdown', (e) => {
  sound.wake();
  if (pointer.active) return;
  pointer.active = true;
  pointer.id = e.pointerId;
  pointer.startX = e.clientX;
  pointer.startY = e.clientY;
  pointer.lastX = e.clientX;
  pointer.downAt = performance.now();
  pointer.dragged = false;
  canvas.setPointerCapture?.(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointer.active || e.pointerId !== pointer.id) return;
  const dxTotal = e.clientX - pointer.startX;
  const dxStep = e.clientX - pointer.lastX;
  pointer.lastX = e.clientX;

  if (state.strollMode) {
    const maxStroll = Math.max(0, (state.plaques.length - 1) * 320);
    scene.strollTargetX = Math.max(-40, Math.min(maxStroll + 40, scene.strollTargetX - dxStep * 1.25));
    return;
  }

  if (!isMyTurn()) return;
  if (Math.abs(dxTotal) > 9) pointer.dragged = true;
  if (pointer.dragged) {
    const worldX = scene.screenToWorldX(e.clientX, canvas.clientWidth);
    sendAim(worldX);
  }
});

function endPointer(e) {
  if (!pointer.active || e.pointerId !== pointer.id) return;
  pointer.active = false;

  if (state.strollMode) return;
  if (!isMyTurn()) return;

  const elapsed = performance.now() - pointer.downAt;
  if (pointer.dragged) {
    // Slide & LET GO to DROP!
    const worldX = scene.screenToWorldX(e.clientX, canvas.clientWidth);
    link.send({ t: 'drop', x: +worldX.toFixed(3) });
  } else if (elapsed < 340) {
    // Quick TAP to TURN!
    link.send({ t: 'rotate', dir: 1 });
    sound.play('rotate');
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

// Button controls
btnTurn.addEventListener('click', () => {
  sound.wake();
  if (isMyTurn()) {
    link.send({ t: 'rotate', dir: 1 });
    sound.play('rotate');
  }
});

btnDrop.addEventListener('click', () => {
  sound.wake();
  if (isMyTurn()) link.send({ t: 'drop' });
});

for (const kind of ['glue', 'plank', 'gust']) {
  giftBtns[kind].addEventListener('click', () => {
    sound.wake();
    if (state.phase === 'aim' && state.turn && !isMyTurn() && state.giftUsedTurnId !== state.turn.id) {
      state.giftUsedTurnId = state.turn.id;
      link.send({ t: 'gift', kind });
      syncHud();
    }
  });
}

btnPlaques.addEventListener('click', () => {
  sound.wake();
  setStrollMode(!state.strollMode);
});
btnBackTower.addEventListener('click', () => setStrollMode(false));
btnStrollLeft.addEventListener('click', () => {
  scene.strollTargetX = Math.max(0, scene.strollTargetX - 300);
});
btnStrollRight.addEventListener('click', () => {
  const maxStroll = Math.max(0, (state.plaques.length - 1) * 320);
  scene.strollTargetX = Math.min(maxStroll, scene.strollTargetX + 300);
});

btnSkyline.addEventListener('click', () => {
  sound.wake();
  renderSkylineList();
  elSkylineModal.hidden = !elSkylineModal.hidden;
});
btnSkylineClose.addEventListener('click', () => {
  elSkylineModal.hidden = true;
});

btnSound.addEventListener('click', () => {
  sound.setEnabled(!sound.enabled);
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, sound.enabled ? 'on' : 'off');
  } catch {}
  updateSoundButton();
});

elWelcomeClose.addEventListener('click', () => {
  elWelcome.hidden = true;
});

btnReconnect.addEventListener('click', () => {
  elTaken.hidden = true;
  link.reconnectAfterTaken();
});

// Keyboard controls
const keys = { left: false, right: false };
window.addEventListener('keydown', (e) => {
  if (e.repeat && ['Space', 'ArrowUp', 'KeyW', 'KeyR', 'Enter'].includes(e.code)) return;
  sound.wake();

  if (state.strollMode) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') scene.strollTargetX = Math.max(0, scene.strollTargetX - 280);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      const maxStroll = Math.max(0, (state.plaques.length - 1) * 320);
      scene.strollTargetX = Math.min(maxStroll, scene.strollTargetX + 280);
    }
    if (e.code === 'Escape') setStrollMode(false);
    return;
  }

  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if (isMyTurn()) {
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyR') {
      e.preventDefault();
      link.send({ t: 'rotate', dir: 1 });
      sound.play('rotate');
    } else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
      e.preventDefault();
      link.send({ t: 'drop' });
    }
  } else if (state.phase === 'aim' && state.turn && state.giftUsedTurnId !== state.turn.id) {
    if (e.key === '1') giftBtns.glue.click();
    if (e.key === '2') giftBtns.plank.click();
    if (e.key === '3') giftBtns.gust.click();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});

// --- Main 60fps animation loop ---
let lastRaf = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastRaf) / 1000));
  lastRaf = now;

  link.tick(now);

  // Keyboard smooth aiming
  if (isMyTurn() && state.turn && (keys.left || keys.right)) {
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    sendAim(state.turn.trolleyX + dir * dt * 6.5);
  }

  // Smooth interpolation of 20Hz physics snapshots
  const k = Math.min(1, dt * 18);
  for (const b of state.bodies) {
    b.x += (b.tx - b.x) * k;
    b.y += (b.ty - b.y) * k;
    let da = b.ta - b.a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    b.a += da * k;
  }
  if (state.drop) {
    state.drop.x += (state.drop.tx - state.drop.x) * k;
    state.drop.y += (state.drop.ty - state.drop.y) * k;
    let da = state.drop.ta - state.drop.a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    state.drop.a += da * k;
  }

  if (state.peekUntil && now > state.peekUntil) {
    state.peekWorldY = null;
    state.highlightBodyId = null;
    state.peekUntil = 0;
  }

  // Crisp HiDPI canvas sizing
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene.render(ctx, w, h, state, {
    strollMode: state.strollMode,
    plaques: state.plaques,
    skyline: state.skyline,
    highlightBodyId: state.highlightBodyId,
    peekWorldY: state.peekWorldY,
    dt,
    onAmbientSound: (s) => sound.play(s),
  });

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
