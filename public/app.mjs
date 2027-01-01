// Browser controller for Snowmelt: leaning controls, fixed-step river sim,
// input tape recording, camera lift ending, river naming, and shared valley sync.

import { initialValley, clamp } from './valley.mjs';
import { DT, createRun, stepRun, quantizeLean, summarizeRun } from './sim.mjs';
import { computeCamera, drawScene } from './scene.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const btnSound = document.getElementById('btn-sound');
const btnValley = document.getElementById('btn-valley');
const endingEl = document.getElementById('ending');
const endTitleEl = document.getElementById('end-title');
const endSummaryEl = document.getElementById('end-summary');
const endRewardEl = document.getElementById('end-reward');
const riverNameInput = document.getElementById('river-name');
const saveRiverBtn = document.getElementById('save-river');
const playAgainBtn = document.getElementById('play-again');
const overlayEl = document.getElementById('overlay');
const sheetTitleEl = document.getElementById('sheet-title');
const sheetBodyEl = document.getElementById('sheet-body');
const sheetListEl = document.getElementById('sheet-list');
const sheetCloseBtn = document.getElementById('sheet-close');

const sound = new Sound();

const state = {
  valley: initialValley(),
  runRev: 1,
  runKey: '',
  sim: null,
  tape: [],          // Run-length encoded [[ticks, lean], ...]
  cam: null,
  viewW: 1100,
  viewH: 720,
  time: 0,
  accum: 0,
  lastFrame: 0,
  reveal: 0,         // 0 -> 1 over the ~7s aerial camera lift at the sea
  endedCardShown: false,
  submitted: false,
  savedResult: null,
  lastStageSent: 0,
  paused: false,
  particles: [],
  toast: null,
  // Input state
  pointer: null,     // { id, anchorX, x, downAt, dragged }
  keys: { left: false, right: false },
  currentLean: 0,
};

function makeRunKey() {
  return 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  state.viewW = Math.max(320, window.innerWidth || 1100);
  state.viewH = Math.max(320, window.innerHeight || 720);
  canvas.width = Math.round(state.viewW * dpr);
  canvas.height = Math.round(state.viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function showToast(text, duration = 2.6) {
  state.toast = { text, timer: duration, max: duration, alpha: 1 };
  statusEl.textContent = text;
}

function spawnParticles(x, y, count, color, spread = 40, size = 3.5) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.9) * spread;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: size * (0.65 + Math.random() * 0.7),
      color,
      life: 0.45 + Math.random() * 0.45,
      maxLife: 0.9,
    });
  }
  if (state.particles.length > 160) state.particles.splice(0, state.particles.length - 160);
}

function suggestRiverName(sim) {
  const sum = summarizeRun(sim);
  if (sum.flotsam.includes('barn')) return 'Barnstorm Run';
  if (sum.flotsam.includes('piano')) return 'Piano Bend';
  if (sum.flotsam.includes('goose')) return 'Silver Goose';
  if (sum.flotsam.includes('fisherman')) return 'Angler Brook';
  if (sum.landmarks.includes('waterfall')) return 'Rainbow Falls';
  if (sum.landmarks.includes('frogs')) return 'Frog Chorus';
  if (sum.landmarks.includes('mill')) return 'Old Mill Run';
  if (sum.landmarks.includes('field')) return 'Golden Furrow';
  const names = ['Snowmelt Creek', 'Pale Ribbon', 'High Thaw', 'Whisper Bend', 'Quiet Delta'];
  return names[(state.valley.runs || 0) % names.length];
}

function buildEndSummary(sim) {
  const sum = summarizeRun(sim);
  const bits = [];
  if (sum.landmarks.includes('field')) bits.push('bloomed the dry field');
  if (sum.landmarks.includes('mill')) bits.push('turned the watermill');
  if (sum.landmarks.includes('frogs')) bits.push('serenaded Frog Bend');
  if (sum.landmarks.includes('waterfall')) bits.push('thundered over the falls');
  if (sum.villageSpared) bits.push('spared the village');
  else if (sum.villageFlooded) bits.push('splashed straight through town');

  const boat = sum.flotsam.includes('fisherman');
  const names = { boot: 'boot', goose: 'furious goose', fisherman: 'fisherman', piano: 'piano', barn: 'red barn' };
  const carried = sum.flotsam.map((k) => names[k] || k);

  let line = bits.length ? 'Your river ' + bits.join(', ') + '.' : 'Green spread softly wherever your river ran.';
  if (boat) line += ' The fisherman drifts out onto the ocean, still fishing.';
  else if (carried.length) line += ' Carried to open water: ' + carried.join(', ') + '.';
  return line;
}

function startFreshRun() {
  state.runRev = state.valley.rev || 1;
  state.runKey = makeRunKey();
  state.sim = createRun(state.valley);
  state.tape = [];
  state.reveal = 0;
  state.endedCardShown = false;
  state.submitted = false;
  state.savedResult = null;
  state.lastStageSent = 0;
  state.particles.length = 0;
  state.toast = null;
  state.cam = computeCamera(state.sim, state.viewW, state.viewH, 0, null);
  endingEl.hidden = true;
  playAgainBtn.hidden = true;
  saveRiverBtn.hidden = false;
  saveRiverBtn.disabled = false;
  riverNameInput.disabled = false;
  endRewardEl.textContent = '';
}

function recordLean(lean) {
  const q = quantizeLean(lean);
  const last = state.tape[state.tape.length - 1];
  if (last && last[1] === q) last[0] += 1;
  else state.tape.push([1, q]);
  return q;
}

function computeLeanInput() {
  let kb = 0;
  if (state.keys.left) kb -= 1;
  if (state.keys.right) kb += 1;
  if (kb !== 0) return kb;

  if (state.pointer) {
    const dx = state.pointer.x - state.pointer.anchorX;
    if (Math.abs(dx) > 8 || state.pointer.dragged) {
      state.pointer.dragged = true;
      return clamp(dx / 78, -1, 1);
    }
    // Gentle tap-and-hold steering if held still without dragging
    if (performance.now() - state.pointer.downAt > 150) {
      const mid = state.viewW * 0.5;
      return clamp((state.pointer.x - mid) / (state.viewW * 0.28), -1, 1);
    }
  }
  return 0;
}

function handleSimEvents(events) {
  for (const ev of events) {
    sound.onEvent(ev);
    switch (ev.type) {
      case 'melt':
        spawnParticles(ev.x, ev.y, 14, '#eaffff', 48, 3.2);
        break;
      case 'trickle':
        spawnParticles(ev.x, ev.y, 16, '#8ff6ff', 58, 3.8);
        break;
      case 'spill':
        spawnParticles(ev.x, ev.y, 20, '#d8fbff', 72, 4.2);
        showToast('Spilled over the rock!', 2.0);
        break;
      case 'sheep_block':
        spawnParticles(ev.x, ev.y, 8, '#f8f4ea', 30, 3.4);
        showToast('Blocked by a sleeping sheep!', 2.2);
        break;
      case 'sheep_nudge':
        spawnParticles(ev.x, ev.y, 10, '#f8f4ea', 38, 3.6);
        showToast('Nudged the sheep aside!', 1.8);
        break;
      case 'pickup':
        spawnParticles(ev.x, ev.y, 14, '#fff8dc', 46, 3.6);
        showToast('Floating along: ' + ev.label, 2.3);
        break;
      case 'beach':
        spawnParticles(ev.x, ev.y, 10, '#c8b28c', 36, 3.2);
        showToast('Lost on the bank: ' + ev.label, 2.4);
        break;
      case 'landmark':
        spawnParticles(ev.x, ev.y, 24, '#a6e68a', 68, 4.5);
        if (ev.id === 'field') showToast("Green blooms across the farmer's field!", 2.8);
        else if (ev.id === 'mill') showToast('The old mill wheel turns!', 2.8);
        else if (ev.id === 'frogs') showToast('The frogs rejoice at the bend!', 2.8);
        break;
      case 'village_flood':
        spawnParticles(ev.x, ev.y, 22, '#b6f6ff', 65, 4.2);
        showToast('Splashed right through the village!', 2.5);
        break;
      case 'village_spare':
        showToast('Spared the valley village!', 2.4);
        break;
      case 'bridge':
        showToast('Passed under ' + ev.name + ' Bridge', 2.4);
        break;
      case 'waterfall':
        spawnParticles(ev.x, ev.y, 28, '#e8ffff', 90, 4.8);
        showToast(ev.mighty ? 'A thundering rainbow waterfall!' : 'A gentle silver cascade over the cliff', 2.8);
        break;
      case 'sea':
        spawnParticles(ev.x, ev.y, 26, '#d8fbff', 75, 4.5);
        showToast('You reached the open sea.', 3.2);
        break;
    }
  }
}

function submitRiver() {
  if (state.submitted || !state.sim?.finished) return;
  state.submitted = true;
  const chosen = (riverNameInput.value || suggestRiverName(state.sim)).trim();
  riverNameInput.value = chosen;
  riverNameInput.disabled = true;
  saveRiverBtn.disabled = true;
  endRewardEl.textContent = 'Carving your river into the shared valley...';

  const sent = link.send({
    t: 'finish',
    key: state.runKey,
    rev: state.runRev,
    riverName: chosen,
    tape: state.tape,
  });
  if (!sent) {
    // Offline/guest graceful fallback so players can always replay
    endRewardEl.textContent = 'Saved locally (reconnecting to valley...)';
    saveRiverBtn.hidden = true;
    playAgainBtn.hidden = false;
  }
}

function openValleySheet(taken = false) {
  state.paused = !state.sim?.finished;
  overlayEl.hidden = false;
  if (taken) {
    sheetTitleEl.textContent = 'Another tab is running';
    sheetBodyEl.textContent = 'Your valley session moved to a newer browser tab.';
    sheetListEl.textContent = '';
    sheetCloseBtn.textContent = 'Take Back Here';
    sheetCloseBtn.onclick = () => {
      overlayEl.hidden = true;
      state.paused = false;
      link.takeBack();
    };
    return;
  }
  sheetTitleEl.textContent = 'The Shared Valley';
  sheetBodyEl.textContent =
    'Drag left or right (or use Left/Right arrows) to lean downhill.\n' +
    'Swallow trickles to grow wider and heavier. Carry floating things gently round the bends, or lose them on the banks.\n' +
    'Past rivers dry into pale beds, deepen into canyons, spawn named bridges, and leave unused bends as duck lakes.';
  const rivers = state.valley.rivers || [];
  const bridges = state.valley.bridges || [];
  const lines = [];
  if (bridges.length) {
    lines.push('Named Bridges: ' + bridges.slice(0, 6).map((b) => b.riverName).join(' · '));
  }
  if (rivers.length) {
    lines.push('', 'Recent Rivers (' + state.valley.runs + ' total):');
    for (const r of rivers.slice(0, 10)) {
      const extras = [
        ...(r.landmarks || []),
        ...(r.flotsam || []),
      ].slice(0, 4).join(', ');
      lines.push(`#${r.num} ${r.riverName} — ${r.playerName}${extras ? ' (' + extras + ')' : ''}`);
    }
  } else {
    lines.push('', 'No rivers have dried yet. Yours will be the first.');
  }
  sheetListEl.textContent = lines.join('\n');
  sheetCloseBtn.textContent = 'Back to Valley';
  sheetCloseBtn.onclick = () => {
    overlayEl.hidden = true;
    state.paused = false;
  };
}

// ---------- WebSocket & Ballot bridge ----------
const link = new Link((m) => {
  if (m.t === 'valley') {
    state.valley = m;
    // If player hasn't melted off the peak yet, adopt the newest shared valley right away!
    if (state.sim && !state.sim.started) {
      startFreshRun();
    }
  } else if (m.t === 'saved') {
    state.savedResult = m;
    if (m.valley) state.valley = m.valley;
    saveRiverBtn.hidden = true;
    playAgainBtn.hidden = false;
    endTitleEl.textContent = (m.riverName || 'Your river') + ' has dried into the valley';
    if (!endRewardEl.textContent || endRewardEl.textContent.startsWith('Carving')) {
      endRewardEl.textContent = 'The next drop can ride your pale bed or cut a new canyon.';
    }
  } else if (m.t === 'reward') {
    if (m.granted && m.kind === 'grant-proposal') {
      endRewardEl.textContent = 'Earned +1 Proposal Idea for mastering the valley!';
    } else if (m.granted && m.kind === 'grant-vote') {
      if (!endRewardEl.textContent.includes('Proposal')) {
        endRewardEl.textContent = 'Earned +1 Ballot Vote for reaching the sea!';
      }
    }
  } else if (m.t === 'taken') {
    openValleySheet(true);
  }
});

// ---------- Input wiring ----------
canvas.addEventListener('pointerdown', (e) => {
  if (e.button && e.button !== 0) return;
  sound.wake();
  canvas.setPointerCapture?.(e.pointerId);
  state.pointer = {
    id: e.pointerId,
    anchorX: e.clientX,
    x: e.clientX,
    downAt: performance.now(),
    dragged: false,
  };
  if (state.sim && !state.sim.started) {
    stepRun(state.sim, recordLean(0));
    handleSimEvents(state.sim.events);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!state.pointer || state.pointer.id !== e.pointerId) return;
  state.pointer.x = e.clientX;
});

function releasePointer(e) {
  if (!state.pointer || state.pointer.id !== e.pointerId) return;
  state.pointer = null;
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);

window.addEventListener('keydown', (e) => {
  if (e.target === riverNameInput) {
    if (e.key === 'Enter') { e.preventDefault(); submitRiver(); }
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    e.preventDefault?.();
    sound.wake();
    state.keys.left = true;
    if (state.sim && !state.sim.started) {
      stepRun(state.sim, recordLean(-1));
      handleSimEvents(state.sim.events);
    }
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    e.preventDefault?.();
    sound.wake();
    state.keys.right = true;
    if (state.sim && !state.sim.started) {
      stepRun(state.sim, recordLean(1));
      handleSimEvents(state.sim.events);
    }
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (state.sim && !state.sim.started) {
      e.preventDefault?.();
      sound.wake();
      stepRun(state.sim, recordLean(0));
      handleSimEvents(state.sim.events);
    }
  } else if (e.key === 'm' || e.key === 'M') {
    const muted = sound.toggleMute();
    btnSound.textContent = muted ? 'Sound: Off' : 'Sound: On';
  } else if (e.key === 'h' || e.key === 'H' || e.key === 'v' || e.key === 'V' || e.key === '?') {
    if (overlayEl.hidden) openValleySheet(false);
    else { overlayEl.hidden = true; state.paused = false; }
  } else if (e.key === 'Escape' && !overlayEl.hidden) {
    overlayEl.hidden = true;
    state.paused = false;
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
});

btnSound.onclick = () => {
  sound.wake();
  const muted = sound.toggleMute();
  btnSound.textContent = muted ? 'Sound: Off' : 'Sound: On';
};

btnValley.onclick = () => {
  if (overlayEl.hidden) openValleySheet(false);
  else { overlayEl.hidden = true; state.paused = false; }
};

saveRiverBtn.onclick = () => submitRiver();
playAgainBtn.onclick = () => startFreshRun();
window.addEventListener('resize', resize);

// ---------- Main Animation Loop ----------
function frame(ts) {
  requestAnimationFrame(frame);
  if (!state.lastFrame) state.lastFrame = ts;
  const dt = Math.min(0.1, Math.max(0, (ts - state.lastFrame) / 1000));
  state.lastFrame = ts;
  state.time += dt;

  const sim = state.sim;
  if (sim && !state.paused) {
    if (sim.started && !sim.finished) {
      state.accum += dt;
      while (state.accum >= DT && !sim.finished) {
        state.accum -= DT;
        const lean = recordLean(computeLeanInput());
        state.currentLean = lean;
        stepRun(sim, lean);
        handleSimEvents(sim.events);
        // Gentle splash droplets when fast or wide
        if (sim.tick % 4 === 0 && sim.speed > 55) {
          spawnParticles(sim.x, sim.y, 1, '#c8faff', 26, 2.4);
        }
      }
      // Report intermediate progress to platform Ballot bar
      const sum = summarizeRun(sim);
      if (sum.progressStage > state.lastStageSent && sum.progressStage < 3) {
        state.lastStageSent = sum.progressStage;
        link.send({ t: 'progress', stage: sum.progressStage });
      }
    } else if (sim.finished) {
      // Smooth 7-second camera lift from ocean shore up to the full-valley aerial panorama!
      state.reveal = Math.min(1, state.reveal + dt / 6.8);
      if (state.reveal >= 0.62 && !state.endedCardShown) {
        state.endedCardShown = true;
        endTitleEl.textContent = 'You reached the sea';
        endSummaryEl.textContent = buildEndSummary(sim);
        riverNameInput.value = suggestRiverName(sim);
        endingEl.hidden = false;
      }
    }
    sound.update(sim, dt);
  }

  // Update particles & toast
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  if (state.toast) {
    state.toast.timer -= dt;
    state.toast.alpha = clamp(state.toast.timer / 0.55, 0, 1);
    if (state.toast.timer <= 0) state.toast = null;
  }

  state.cam = computeCamera(sim, state.viewW, state.viewH, state.reveal, state.cam);
  drawScene(ctx, sim, state.valley, {
    w: state.viewW,
    h: state.viewH,
    time: state.time,
    reveal: state.reveal,
    cam: state.cam,
    particles: state.particles,
    toast: state.toast,
    muted: sound.muted,
    showHud: true,
  });
}

resize();
startFreshRun();
requestAnimationFrame(frame);

export const probe = {
  get state() { return state; },
  get sim() { return state.sim; },
  get valley() { return state.valley; },
  get link() { return link; },
  submitRiver,
  startFreshRun,
};
