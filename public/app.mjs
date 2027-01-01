// Client entry point for Going Up!
// Drives Canvas 2D rendering, one-thumb passenger dragging, door tug-of-war,
// 1-minute floor builder, floor replays, and dynamic elevator audio.
import {
  CHARACTERS, FLOORS, ITEMS, LIGHTS, OBJECTS, ROOMS, SOUNDS, WORD_TILES,
  randomBlueprint, sanitizeBlueprint,
} from './catalog.mjs';
import { computeLayout, renderScene } from './art.mjs';
import { Link } from './link.mjs';
import { Sound } from './sound.mjs';

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const ctx = canvas.getContext('2d');
const sound = new Sound();

const BUILDER_TABS = [
  { id: 'room', label: 'Room' },
  { id: 'floorMat', label: 'Floor' },
  { id: 'light', label: 'Light' },
  { id: 'objects', label: 'Objects (3)' },
  { id: 'sound', label: 'Sound' },
  { id: 'char', label: 'Who' },
  { id: 'item', label: 'Carrying' },
  { id: 'tiles', label: 'Says' },
];

const state = {
  W: window.innerWidth || 1100,
  H: window.innerHeight || 720,
  mode: 'lobby', // 'lobby' | 'ride' | 'builder' | 'replay'
  connStatus: 'connecting',
  lobby: null,
  ride: null,
  layout: null,
  drag: null, // { pointerId, fromSlot, x, y, hoverSlot }
  toast: null, // { text, tone, until }
  lastEventSeq: 0,
  builder: randomBlueprint(),
  builderTab: 'room',
  replay: { moments: [], index: 0, startedAt: 0 },
  autoReplayShown: false,
};

function nowSec() { return performance.now() / 1000; }

function showToast(text, tone = 'info', secs = 2.6) {
  state.toast = { text, tone, until: nowSec() + secs };
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  state.W = window.innerWidth || 1100;
  state.H = window.innerHeight || 720;
  canvas.width = Math.round(state.W * dpr);
  canvas.height = Math.round(state.H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

// ---------- Connection & Message Handling ----------
const link = new Link(onMessage, onStatus);

function onStatus(st) {
  state.connStatus = st;
  if (st === 'taken') showToast('Connected in another tab. Reload to take back.', 'bad', 10);
  syncUI();
}

function onMessage(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'lobby') {
    state.lobby = m;
    if (state.mode === 'ride') {
      state.mode = 'lobby';
      sound.stopMuzak();
    }
    // If returning with unseen visits on our floor, invite replay!
    if (state.mode === 'lobby' && !state.autoReplayShown && m.me?.unseenMoments?.length && m.me?.myFloor) {
      state.autoReplayShown = true;
      showToast(`${m.me.unseenMoments.length} stranger(s) stopped at your floor! Tap REPLAY!`, 'good', 4.5);
    }
    syncUI();
  } else if (m.t === 'ride') {
    const prevPhase = state.ride?.phase;
    state.ride = m;
    if (state.mode !== 'ride') {
      state.mode = 'ride';
      state.lastEventSeq = 0;
      $('summary-modal').hidden = true;
      sound.startMuzak();
    }
    // Dynamic muzak strain!
    const strain = Math.max(m.weight / m.maxWeight, m.awkward / m.maxAwkward);
    sound.setStrain(strain);
    if (m.phase === 'dropping' && prevPhase !== 'dropping') {
      sound.drop();
    }
    // Process new events once each
    for (const ev of m.events || []) {
      if (ev.seq <= state.lastEventSeq) continue;
      state.lastEventSeq = ev.seq;
      handleRideEvent(ev);
    }
    syncUI();
  } else if (m.t === 'ride_end') {
    state.ride = null;
    state.drag = null;
    state.mode = 'lobby';
    sound.stopMuzak();
    showSummaryModal(m);
    syncUI();
  } else if (m.t === 'floor_saved') {
    state.mode = 'lobby';
    sound.deliver();
    showToast(`Saved Floor ${m.floor.floorNum}! Strangers will stop here!`, 'good', 4);
    syncUI();
  } else if (m.t === 'reward') {
    if (m.granted) {
      sound.deliver();
      showToast(m.kind === 'idea' ? 'Floor 10 reached! +1 Ballot Idea earned!' : '3 deliveries! +1 Ballot Vote earned!', 'good', 4.5);
    }
  } else if (m.t === 'notice') {
    showToast(m.text, 'info', 3);
  }
}

function handleRideEvent(ev) {
  if (ev.kind === 'ding') {
    sound.ding();
    if (ev.sound) sound.floorSound(ev.sound);
  } else if (ev.kind === 'boarded') {
    sound.board();
    showToast(ev.text, 'info', 2.2);
  } else if (ev.kind === 'deliver') {
    sound.deliver();
    showToast(ev.text, ev.ruined ? 'bad' : 'good', 2.8);
  } else if (ev.kind === 'interact') {
    sound.sfx(ev.sfx);
    showToast(ev.text, ev.tone, 2.8);
  } else if (ev.kind === 'slam') {
    sound.slam();
    showToast(ev.text, 'bad', 2.4);
  } else if (ev.kind === 'overload') {
    sound.sfx('awkward');
    showToast(ev.text, 'bad', 2.6);
  } else if (ev.kind === 'swap') {
    sound.swap();
  } else if (ev.kind === 'exit') {
    showToast(ev.text, 'good', 2.4);
  }
}

function showSummaryModal(m) {
  const modal = $('summary-modal');
  const title = $('sum-title');
  const body = $('sum-body');
  const buildBtn = $('sum-build-btn');
  if (m.outcome === 'banked') {
    title.textContent = `Banked $${m.tips} at Floor ${m.floor}!`;
    body.textContent = m.unlockedFloor
      ? `Safe exit! You've unlocked your own permanent floor in the building. Build it in a minute!`
      : `Total banked tips: $${m.totalTips}. Ready for one more ride?`;
  } else {
    title.textContent = `Dropped from Floor ${m.floor}!`;
    const lost = m.lostTips ? ` Lost $${m.lostTips} in unbanked tips.` : '';
    body.textContent = `Ended by ${m.reason}.${lost}` + (m.unlockedFloor ? ` Good news: you unlocked your own permanent floor!` : '');
  }
  buildBtn.hidden = !(m.unlockedFloor || !state.lobby?.me?.floorNum);
  modal.hidden = false;
}

// ---------- UI Synchronization ----------
function syncUI() {
  const mode = state.mode;
  $('lobby-dock').hidden = mode !== 'lobby';
  $('ride-dock').hidden = mode !== 'ride';
  $('replay-dock').hidden = mode !== 'replay';
  $('builder-sheet').hidden = mode !== 'builder';

  // Top bar pills
  const me = state.lobby?.me;
  const connTag = state.connStatus === 'practice' ? 'SOLO' : state.connStatus === 'live' ? (me?.name || 'LIVE') : 'CONNECTING';
  $('status-pill').textContent = mode === 'ride' && state.ride ? `FLOOR ${state.ride.floor} · ${connTag}` : connTag;
  $('tips-pill').textContent = `$${me?.tips || 0}`;

  if (mode === 'lobby' && state.lobby) {
    const cab = state.lobby.building?.lobbyCab;
    const inCab = Boolean(cab?.inCab);
    const rideBtn = $('ride-btn');
    const departBtn = $('depart-btn');
    rideBtn.hidden = inCab;
    departBtn.hidden = !inCab;
    if (inCab) {
      departBtn.innerHTML = `GO NOW<small>Departing in ${Math.ceil(cab.departsIn || 0)}s</small>`;
    } else if (cab?.riders?.length) {
      rideBtn.innerHTML = `JOIN CAB (${cab.riders.length}/4)<small>${cab.riders.map((r) => r.name).join(', ')}</small>`;
    } else {
      rideBtn.innerHTML = `RIDE UP<small>Solo or with strangers</small>`;
    }

    const buildBtn = $('build-btn');
    if (me?.floorNum) {
      buildBtn.innerHTML = `FLOOR ${me.floorNum}<small>Edit your floor</small>`;
      buildBtn.classList.remove('muted-btn');
    } else if (me?.canBuild) {
      buildBtn.innerHTML = `BUILD YOUR FLOOR<small>Claim a permanent floor!</small>`;
      buildBtn.classList.remove('muted-btn');
    } else {
      buildBtn.innerHTML = `YOUR FLOOR<small>Ride once to unlock</small>`;
      buildBtn.classList.add('muted-btn');
    }

    const replayBtn = $('replay-btn');
    const totalM = me?.allMoments?.length || 0;
    const unseenM = me?.unseenMoments?.length || 0;
    replayBtn.hidden = !(me?.myFloor && totalM > 0);
    if (unseenM > 0) {
      replayBtn.className = 'btn primary';
      replayBtn.innerHTML = `REPLAY (${unseenM} NEW)<small>See who visited!</small>`;
    } else if (totalM > 0) {
      replayBtn.className = 'btn';
      replayBtn.innerHTML = `REPLAY (${totalM})<small>Floor highlights</small>`;
    }

    const hint = me?.floorNum
      ? `Your floor is F${me.floorNum}. Deliver 3 passengers for a Vote · Reach F10 for an Idea!`
      : `Hold Open to let strangers in, Slam Close to skip, drag inside to separate trouble!`;
    $('lobby-hint').textContent = hint;
  }

  if (mode === 'ride' && state.ride) {
    const r = state.ride;
    const openBtn = $('open-btn');
    const closeBtn = $('close-btn');
    const exitBtn = $('exit-btn');
    const isDoors = r.phase === 'doors_open';

    const openers = r.riders.filter((x) => x.doorCmd === 'open').map((x) => x.name);
    const closers = r.riders.filter((x) => x.doorCmd === 'close').map((x) => x.name);
    $('open-who').textContent = openers.length ? openers.join(', ') : isDoors ? 'Hold to let in' : 'Doors closed';
    $('close-who').textContent = closers.length ? closers.join(', ') : isDoors ? 'Tap to slam!' : 'Doors closed';
    openBtn.classList.toggle('muted-btn', !isDoors);
    closeBtn.classList.toggle('muted-btn', !isDoors);
    openBtn.classList.toggle('pressed', r.myDoorCmd === 'open');
    closeBtn.classList.toggle('pressed', r.myDoorCmd === 'close');

    if (r.myWantExit) {
      exitBtn.innerHTML = `EXIT QUEUED<small>Next floor ($${r.myTips})</small>`;
    } else if (isDoors && r.floor >= 1) {
      exitBtn.innerHTML = `GET OFF<small>Bank $${r.myTips}</small>`;
    } else {
      exitBtn.innerHTML = `STOP NEXT<small>Bank $${r.myTips}</small>`;
    }

    if (r.phase === 'dropping') {
      $('ride-hint').textContent = `DROPPING! ${r.dropInfo?.reason || ''}`;
    } else if (r.warnings?.length) {
      const bad = r.warnings.find((w) => w.kind === 'bad');
      $('ride-hint').textContent = bad ? `TROUBLE BREWING — drag passengers apart!` : `Nice pairing! Good vibes building!`;
    } else if (isDoors && r.waiting) {
      $('ride-hint').textContent = `F${r.floor} (${r.floorData?.ownerName}): Hold Open or Slam Close!`;
    } else {
      $('ride-hint').textContent = `Drag passengers in the cab to keep trouble apart! (${r.passengers.length}/6 aboard)`;
    }
  }
}

// ---------- Floor Builder UI ----------
function openBuilder() {
  const me = state.lobby?.me;
  if (!me?.canBuild && !me?.floorNum) {
    showToast('Take one quick ride first to claim your permanent floor!', 'info', 3);
    return;
  }
  state.builder = me?.myFloor ? sanitizeBlueprint(me.myFloor) : randomBlueprint();
  state.builderTab = 'room';
  state.mode = 'builder';
  $('summary-modal').hidden = true;
  renderBuilderControls();
  syncUI();
}

function renderBuilderControls() {
  const tabsEl = $('builder-tabs');
  tabsEl.replaceChildren();
  for (const tab of BUILDER_TABS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab' + (state.builderTab === tab.id ? ' active' : '');
    b.textContent = tab.label;
    b.onclick = () => {
      sound.click(true);
      state.builderTab = tab.id;
      renderBuilderControls();
    };
    tabsEl.append(b);
  }

  const listEl = $('builder-choices');
  listEl.replaceChildren();
  const tab = state.builderTab;
  const bp = state.builder;

  if (tab === 'tiles') {
    // Current sentence preview + clear chip
    const clearChip = document.createElement('button');
    clearChip.type = 'button';
    clearChip.className = 'chip';
    clearChip.textContent = `Clear (${bp.tiles.length}/4)`;
    clearChip.onclick = () => { sound.click(false); bp.tiles = []; renderBuilderControls(); };
    listEl.append(clearChip);

    for (const tile of WORD_TILES) {
      const b = document.createElement('button');
      b.type = 'button';
      const idx = bp.tiles.indexOf(tile);
      b.className = 'chip' + (idx >= 0 ? ' selected' : '');
      b.textContent = idx >= 0 ? `${idx + 1}. ${tile}` : tile;
      b.onclick = () => {
        sound.click(true);
        const i = bp.tiles.indexOf(tile);
        if (i >= 0) bp.tiles.splice(i, 1);
        else if (bp.tiles.length < 4) bp.tiles.push(tile);
        else { bp.tiles.shift(); bp.tiles.push(tile); }
        renderBuilderControls();
      };
      listEl.append(b);
    }
    return;
  }

  const map = {
    room: ROOMS, floorMat: FLOORS, light: LIGHTS, objects: OBJECTS,
    sound: SOUNDS, char: CHARACTERS, item: ITEMS,
  };
  const items = map[tab] || [];
  for (const it of items) {
    const b = document.createElement('button');
    b.type = 'button';
    const isSel = tab === 'objects' ? bp.objects.includes(it.id) : bp[tab] === it.id;
    b.className = 'chip' + (isSel ? ' selected' : '');
    b.textContent = tab === 'char' ? `${it.label} (${it.weight}kg)` : it.label;
    b.onclick = () => {
      if (tab === 'objects') {
        sound.click(true);
        const idx = bp.objects.indexOf(it.id);
        if (idx >= 0) bp.objects.splice(idx, 1);
        else if (bp.objects.length < 3) bp.objects.push(it.id);
        else { bp.objects.shift(); bp.objects.push(it.id); }
      } else {
        bp[tab] = it.id;
        if (tab === 'sound') sound.floorSound(it.id);
        else sound.click(true);
      }
      renderBuilderControls();
    };
    listEl.append(b);
  }
}

// ---------- Floor Replay ----------
function openReplay() {
  const me = state.lobby?.me;
  const moments = me?.unseenMoments?.length ? me.unseenMoments : (me?.allMoments || []);
  if (!moments.length || !me?.myFloor) return;
  state.replay = { moments: [...moments].reverse(), index: 0, startedAt: nowSec() };
  state.mode = 'replay';
  sound.ding();
  sound.floorSound(me.myFloor.sound);
  link.send({ t: 'seen_replay' });
  syncUI();
}

// ---------- Button Bindings ----------
$('mute-btn').onclick = () => {
  const muted = sound.toggleMute();
  $('mute-btn').textContent = muted ? 'SFX OFF' : 'SFX ON';
  if (!muted && state.mode === 'ride') sound.startMuzak();
};

$('ride-btn').onclick = () => {
  sound.ensure();
  sound.click(true);
  link.send({ t: 'board' });
};

$('depart-btn').onclick = () => {
  sound.click(true);
  link.send({ t: 'depart' });
};

$('build-btn').onclick = () => {
  sound.ensure();
  sound.click(true);
  openBuilder();
};

$('replay-btn').onclick = () => {
  sound.ensure();
  openReplay();
};

$('sum-ok-btn').onclick = () => {
  sound.click(true);
  $('summary-modal').hidden = true;
};

$('sum-build-btn').onclick = () => {
  sound.click(true);
  openBuilder();
};

$('builder-rand-btn').onclick = () => {
  sound.click(true);
  state.builder = randomBlueprint();
  sound.floorSound(state.builder.sound);
  renderBuilderControls();
};

$('builder-cancel-btn').onclick = () => {
  sound.click(false);
  state.mode = 'lobby';
  syncUI();
};

$('builder-save-btn').onclick = () => {
  sound.click(true);
  link.send({ t: 'save_floor', blueprint: sanitizeBlueprint(state.builder) });
};

$('replay-next-btn').onclick = () => {
  sound.ding();
  if (state.replay.index + 1 < state.replay.moments.length) {
    state.replay.index++;
    state.replay.startedAt = nowSec();
  } else {
    state.mode = 'lobby';
    syncUI();
  }
};

$('replay-done-btn').onclick = () => {
  sound.click(false);
  state.mode = 'lobby';
  syncUI();
};

// Door Open / Close Tug-of-War Controls (supports press-and-hold AND rapid tapping!)
function bindDoorButton(el, action) {
  let holding = false;
  const down = (e) => {
    e.preventDefault?.();
    sound.ensure();
    sound.click(action === 'open');
    holding = true;
    link.send({ t: 'door', action, held: true, tap: true });
  };
  const up = () => {
    if (!holding) return;
    holding = false;
    link.send({ t: 'door', action, held: false, tap: false });
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
  // Click fallback for headless/keyboard tests
  el.onclick = () => {
    if (holding) return;
    sound.ensure();
    sound.click(action === 'open');
    link.send({ t: 'door', action, held: false, tap: true });
  };
}

bindDoorButton($('open-btn'), 'open');
bindDoorButton($('close-btn'), 'close');

$('exit-btn').onclick = () => {
  sound.click(true);
  link.send({ t: 'get_off' });
};

// ---------- Canvas Passenger Drag-and-Drop ----------
function nearestSlot(x, y, maxDist = 72) {
  const slots = state.layout?.slots || [];
  let best = null, bestD = maxDist;
  for (const s of slots) {
    const d = Math.hypot(x - s.x, y - (s.y - 26));
    if (d < bestD) { bestD = d; best = s.i; }
  }
  return best;
}

canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  if (state.mode !== 'ride' || !state.ride || state.ride.phase === 'dropping') return;
  const x = e.clientX, y = e.clientY;
  const slot = nearestSlot(x, y, 64);
  if (slot === null) return;
  const hasPassenger = state.ride.passengers.some((p) => p.slot === slot);
  if (!hasPassenger) return;
  canvas.setPointerCapture?.(e.pointerId);
  state.drag = { pointerId: e.pointerId, fromSlot: slot, x, y, hoverSlot: slot };
  sound.click(true);
});

canvas.addEventListener('pointermove', (e) => {
  if (!state.drag || state.drag.pointerId !== e.pointerId) return;
  state.drag.x = e.clientX;
  state.drag.y = e.clientY;
  state.drag.hoverSlot = nearestSlot(e.clientX, e.clientY, 120);
});

function endDrag(e) {
  if (!state.drag || state.drag.pointerId !== e.pointerId) return;
  const { fromSlot, hoverSlot } = state.drag;
  state.drag = null;
  if (hoverSlot !== null && hoverSlot !== fromSlot) {
    link.send({ t: 'swap', a: fromSlot, b: hoverSlot });
  }
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// Keyboard support for desktop convenience
window.addEventListener('keydown', (e) => {
  if (state.mode === 'ride') {
    if (e.key === 'ArrowLeft' || e.key === 'o' || e.key === 'O') link.send({ t: 'door', action: 'open', held: true, tap: true });
    if (e.key === 'ArrowRight' || e.key === 'c' || e.key === 'C') link.send({ t: 'door', action: 'close', held: true, tap: true });
    if (e.key === 'g' || e.key === 'G') link.send({ t: 'get_off' });
  }
});
window.addEventListener('keyup', (e) => {
  if (state.mode === 'ride') {
    if (e.key === 'ArrowLeft' || e.key === 'o' || e.key === 'O') link.send({ t: 'door', action: 'open', held: false, tap: false });
    if (e.key === 'ArrowRight' || e.key === 'c' || e.key === 'C') link.send({ t: 'door', action: 'close', held: false, tap: false });
  }
});

// ---------- Main Frame Loop ----------
function frame(ts) {
  const t = ts / 1000;
  link.tick(ts);
  state.layout = renderScene(ctx, state, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
