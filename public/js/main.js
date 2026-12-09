import { audio } from './audio.js';
import { VFXSystem } from './particles.js';
import { ArenaRenderer } from './renderer.js';
import { GameSocket, loadSavedAuth, openParentBallot } from './net.js';

const canvas = document.getElementById('game-canvas');
const vfx = new VFXSystem();
const renderer = new ArenaRenderer(canvas, vfx);

// DOM elements
const stageLabel = document.getElementById('stage-label');
const remainingBadge = document.getElementById('remaining-badge');
const ballotPill = document.getElementById('ballot-pill');
const votesCount = document.getElementById('votes-count');
const ideasCount = document.getElementById('ideas-count');
const autofireBtn = document.getElementById('autofire-btn');
const muteBtn = document.getElementById('mute-btn');
const renameBtn = document.getElementById('rename-btn');

const bossBarWrap = document.getElementById('boss-bar-wrap');
const bossTitle = document.getElementById('boss-title');
const bossStageTag = document.getElementById('boss-stage-tag');
const bossHpNum = document.getElementById('boss-hp-num');
const bossBarFill = document.getElementById('boss-bar-fill');

const onlineCountEl = document.getElementById('online-count');
const rosterList = document.getElementById('roster-list');

const centerBanner = document.getElementById('center-banner');
const bannerTitle = document.getElementById('banner-title');
const bannerSub = document.getElementById('banner-sub');

const rewardToast = document.getElementById('reward-toast');
const rewardBadge = document.getElementById('reward-badge');
const rewardTitle = document.getElementById('reward-title');
const rewardSub = document.getElementById('reward-sub');
const rewardOpenBtn = document.getElementById('reward-open-btn');

const upgradeDock = document.getElementById('upgrade-dock');
const upgradeQueueEl = document.getElementById('upgrade-queue');
const upgradeCardsEl = document.getElementById('upgrade-cards');

const hpText = document.getElementById('hp-text');
const hpFill = document.getElementById('hp-fill');
const ultText = document.getElementById('ult-text');
const ultFill = document.getElementById('ult-fill');
const lvlBadge = document.getElementById('lvl-badge');
const xpFill = document.getElementById('xp-fill');
const weaponNameEl = document.getElementById('weapon-name');
const scoreTextEl = document.getElementById('score-text');
const dashPill = document.getElementById('dash-pill');
const modsStrip = document.getElementById('mods-strip');

const startOverlay = document.getElementById('start-overlay');
const startNameInput = document.getElementById('start-name-input');
const deployBtn = document.getElementById('deploy-btn');
const startBossMeta = document.getElementById('start-boss-meta');

const renameModal = document.getElementById('rename-modal');
const renameInput = document.getElementById('rename-input');
const renameCancel = document.getElementById('rename-cancel');
const renameSave = document.getElementById('rename-save');

const touchControls = document.getElementById('touch-controls');

// Game state
let myId = null;
let myAuth = loadSavedAuth() || {};
let config = { arenaW: 2000, arenaH: 1300, pillars: [], weapons: {} };
let latestState = null;
let renderState = null; // smoothed entity positions
let deployed = false;
let currentChoices = null;
let bannerTimeout = null;
let rewardTimeout = null;

// Input state
const keys = new Set();
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let mouseDown = false;
let autoFire = false;
let pendingDash = false;
let pendingUlt = false;

// Touch joystick state
const touchMove = { active: false, id: null, mx: 0, my: 0 };
const touchAim = { active: false, id: null, aim: 0, firing: false };

const MOD_LABELS = {
  overclock: 'RoF',
  caliber: 'DMG',
  multishot: 'MULTI',
  thrusters: 'SPD',
  vampiric: 'VAMP',
  chain: 'ARC',
  novadash: 'NOVA',
  drone: 'DRONE',
  critcore: 'CRIT',
  weaponBonus: 'MK+',
};

// Pre-fill saved callsign
if (myAuth?.name) {
  startNameInput.value = myAuth.name;
}

const socket = new GameSocket({
  onConnect() {
    stageLabel.textContent = 'SYNCING...';
  },
  onDisconnect() {
    stageLabel.textContent = 'RECONNECTING...';
  },
  onMessage(msg) {
    switch (msg.type) {
      case 'welcome':
        myId = msg.id;
        myAuth = msg.auth || myAuth;
        if (msg.config) config = msg.config;
        if (myAuth.name && !startNameInput.value) startNameInput.value = myAuth.name;
        startBossMeta.textContent = `Active World Boss: Rank ${msg.bossRank || 1} · Total Defeats: ${msg.bossDefeats || 0}`;
        if (msg.progress) updateProgressUI(msg.progress);
        break;
      case 'auth_update':
        myAuth = msg.auth || myAuth;
        break;
      case 'progress':
        updateProgressUI(msg.progress);
        break;
      case 'reward':
        if (msg.progress) updateProgressUI(msg.progress);
        showRewardToast(msg);
        break;
      case 'upgrade_offer':
        renderUpgradeOffer(msg.choices, msg.queued || 0);
        break;
      case 'state':
        handleStateSnapshot(msg);
        break;
    }
  },
});

socket.connect();

function handleStateSnapshot(snap) {
  // Process instant VFX / SFX events
  if (snap.events && snap.events.length > 0) {
    for (const ev of snap.events) {
      handleEvent(ev);
    }
  }
  latestState = snap;
  if (!renderState) {
    renderState = structuredClone(snap);
  } else {
    // Sync non-interpolated arrays directly, smooth players/enemies/boss in RAF
    renderState.phase = snap.phase;
    renderState.wave = snap.wave;
    renderState.cycle = snap.cycle;
    renderState.remaining = snap.remaining;
    renderState.bossRank = snap.bossRank;
    renderState.bossDefeats = snap.bossDefeats;
    renderState.bullets = snap.bullets;
    renderState.eBullets = snap.eBullets;
    renderState.drops = snap.drops;
    renderState.hazards = snap.hazards;
  }

  updateHUD(snap);
}

function handleEvent(ev) {
  switch (ev.kind) {
    case 'shoot':
      vfx.muzzle(ev.x, ev.y, ev.angle, ev.color);
      audio.shoot(ev.weapon, ev.ownerId === myId);
      break;
    case 'hit':
      vfx.burst(ev.x, ev.y, ev.color, ev.crit ? 10 : 5, 60, 210, 2, 4, 0.25);
      vfx.damageText(ev.x, ev.y, ev.crit ? `${ev.dmg}!` : ev.dmg, ev.crit ? '#ffe066' : '#ffffff', ev.crit);
      audio.hit(ev.crit);
      if (ev.crit) vfx.addShake(2.2);
      break;
    case 'spark':
      vfx.burst(ev.x, ev.y, ev.color, 6, 40, 150, 1.5, 3.5, 0.22);
      break;
    case 'splat':
      vfx.splat(ev.x, ev.y, ev.r * 1.15, ev.color);
      vfx.burst(ev.x, ev.y, ev.color, 16, 70, 290, 2.5, 6, 0.45);
      vfx.ring(ev.x, ev.y, ev.r * 2.1, ev.color, 0.25, 3);
      vfx.addShake(3.2);
      audio.splat();
      break;
    case 'dash':
      vfx.burst(ev.x, ev.y, ev.color, 12, 80, 240, 2, 4.5, 0.3);
      vfx.ring(ev.x, ev.y, 44, ev.color, 0.24, 3);
      audio.dash();
      break;
    case 'overdrive':
      vfx.ring(ev.x, ev.y, ev.r, ev.color, 0.45, 7);
      vfx.burst(ev.x, ev.y, ev.color, 34, 140, 460, 3, 7, 0.65);
      vfx.addShake(11);
      audio.overdrive();
      break;
    case 'shockwave':
      vfx.ring(ev.x, ev.y, ev.r, ev.color, 0.4, 5);
      vfx.addShake(6);
      break;
    case 'arc':
      vfx.arc(ev.x1, ev.y1, ev.x2, ev.y2, ev.color);
      break;
    case 'blink':
      vfx.arc(ev.x1, ev.y1, ev.x2, ev.y2, ev.color);
      vfx.burst(ev.x2, ev.y2, ev.color, 10, 60, 200, 2, 4, 0.28);
      break;
    case 'meteor':
      vfx.ring(ev.x, ev.y, ev.r * 1.25, ev.color, 0.35, 6);
      vfx.burst(ev.x, ev.y, ev.color, 20, 90, 320, 3, 6.5, 0.48);
      vfx.splat(ev.x, ev.y, ev.r * 0.7, ev.color);
      vfx.addShake(7);
      audio.splat();
      break;
    case 'player_hit':
      vfx.burst(ev.x, ev.y, '#ff4d6d', 14, 90, 280, 2.5, 5, 0.35);
      vfx.damageText(ev.x, ev.y, `-${ev.dmg}`, '#ff4d6d', true);
      if (ev.id === myId) {
        vfx.addShake(10);
        audio.playerHit();
      }
      break;
    case 'player_down':
      vfx.ring(ev.x, ev.y, 85, '#ff4d6d', 0.5, 5);
      showBanner(`${ev.name} DOWN!`, 'STAND NEAR TO REBOOT FASTER', '#ff5e7e', 2400);
      break;
    case 'revive':
      vfx.ring(ev.x, ev.y, 85, '#6bff95', 0.45, 5);
      vfx.burst(ev.x, ev.y, '#6bff95', 22, 80, 260, 2.5, 5, 0.5);
      audio.pickupHeal();
      break;
    case 'pickup_xp':
      if (ev.ownerId === myId) audio.pickupXp();
      vfx.burst(ev.x, ev.y, '#38f8ff', 4, 40, 120, 1.5, 3, 0.2);
      break;
    case 'pickup_heal':
      if (ev.ownerId === myId) audio.pickupHeal();
      vfx.damageText(ev.x, ev.y, '+34 HP', '#6bff95', true);
      vfx.ring(ev.x, ev.y, 48, '#6bff95', 0.3, 3);
      break;
    case 'levelup':
      vfx.ring(ev.x, ev.y, 110, '#ffe066', 0.5, 5);
      vfx.burst(ev.x, ev.y, '#ffe066', 24, 90, 320, 2.5, 6, 0.55);
      if (ev.ownerId === myId) audio.levelUp();
      break;
    case 'upgrade_picked':
      vfx.ring(ev.x, ev.y, 70, ev.color || '#38f8ff', 0.32, 4);
      if (ev.ownerId === myId) {
        vfx.damageText(ev.x, ev.y - 22, ev.title, ev.color || '#38f8ff', true);
        audio.pickupHeal();
      }
      break;
    case 'boss_alarm':
      showBanner(ev.title, ev.sub, ev.color, 3400);
      vfx.addShake(9);
      audio.bossAlarm();
      break;
    case 'boss_death':
      vfx.ring(ev.x, ev.y, 380, ev.color, 0.85, 10);
      vfx.ring(ev.x, ev.y, 240, '#ffe066', 0.65, 8);
      vfx.burst(ev.x, ev.y, ev.color, 55, 120, 560, 4, 9, 0.95);
      vfx.burst(ev.x, ev.y, '#ffe066', 35, 100, 480, 3, 7, 0.85);
      vfx.addShake(20);
      audio.bossDeath();
      break;
    case 'banner':
      showBanner(ev.text, ev.sub, ev.color, ev.subtle ? 1800 : 2800);
      break;
    case 'spawn':
      vfx.ring(ev.x, ev.y, ev.r * 1.6, ev.color, 0.25, 2.5);
      break;
  }
}

function showBanner(title, sub = '', color = '#38f8ff', durationMs = 2600) {
  bannerTitle.textContent = title;
  bannerTitle.style.color = color;
  bannerSub.textContent = sub;
  centerBanner.classList.remove('hidden');
  clearTimeout(bannerTimeout);
  bannerTimeout = setTimeout(() => {
    centerBanner.classList.add('hidden');
  }, durationMs);
}

function showRewardToast(msg) {
  const isProposal = msg.rewardType === 'proposal';
  if (msg.granted) {
    rewardBadge.textContent = isProposal ? '+1 IDEA' : '+1 VOTE';
    rewardBadge.style.background = isProposal ? '#ffe066' : '#7cff6b';
    rewardTitle.textContent = isProposal ? 'IDEA PROPOSAL UNLOCKED!' : 'BALLOT VOTE EARNED!';
    rewardSub.textContent = msg.reason || 'Spend it now in the Daily Ballot';
    audio.reward();
  } else {
    rewardBadge.textContent = isProposal ? 'IDEA CD' : 'VOTE CD';
    rewardBadge.style.background = '#38f8ff';
    rewardTitle.textContent = `${msg.reason || 'Milestone Cleared!'}`;
    rewardSub.textContent = isProposal
      ? 'Proposal reward on 60m cooldown — great kill!'
      : 'Vote reward on 2m cooldown — keep raiding for the Boss!';
  }
  rewardToast.classList.remove('hidden');
  clearTimeout(rewardTimeout);
  rewardTimeout = setTimeout(() => {
    rewardToast.classList.add('hidden');
  }, 6500);
}

function updateProgressUI(progress) {
  if (!progress) return;
  const votes = Number(progress.votes_available ?? 0);
  const ideas = Number(progress.proposals_available ?? 0);
  votesCount.textContent = `Votes: ${votes}`;
  ideasCount.textContent = `Ideas: ${ideas}`;
  ballotPill.classList.toggle('has-reward', votes > 0 || ideas > 0);
}

function renderUpgradeOffer(choices, queued) {
  currentChoices = choices && choices.length ? choices : null;
  if (!currentChoices) {
    upgradeDock.classList.add('hidden');
    return;
  }
  upgradeQueueEl.textContent = queued > 1 ? `+${queued - 1} MORE QUEUED` : '';
  upgradeCardsEl.innerHTML = '';
  currentChoices.forEach((c, idx) => {
    const btn = document.createElement('button');
    btn.className = 'upgrade-card';
    btn.style.setProperty('--card-color', c.color || '#38f8ff');
    btn.innerHTML = `
      <div class="upgrade-top">
        <span class="upgrade-tag">${c.tag}</span>
        <span class="upgrade-key">${idx + 1}</span>
      </div>
      <div class="upgrade-title">${c.title}</div>
      <div class="upgrade-desc">${c.desc}</div>
    `;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      chooseUpgrade(idx);
    });
    upgradeCardsEl.appendChild(btn);
  });
  upgradeDock.classList.remove('hidden');
}

function chooseUpgrade(idx) {
  if (!currentChoices || !currentChoices[idx]) return;
  const chosen = currentChoices[idx];
  currentChoices = null;
  upgradeDock.classList.add('hidden');
  socket.send({ type: 'choose_upgrade', id: chosen.id });
}

function updateHUD(snap) {
  // Stage label
  if (snap.phase === 'boss' || snap.phase === 'boss_intro') {
    stageLabel.textContent = `BOSS RAID · RANK ${snap.bossRank}`;
    remainingBadge.textContent = snap.cycle > 1 ? `CYCLE ${snap.cycle}` : 'OVERLORD';
  } else if (snap.phase === 'victory') {
    stageLabel.textContent = 'OVERLORD PURGED!';
    remainingBadge.textContent = `NEXT: RANK ${snap.bossRank}`;
  } else if (snap.phase === 'wipe') {
    stageLabel.textContent = 'REBOOTING RAID...';
    remainingBadge.textContent = '';
  } else {
    stageLabel.textContent = `WAVE ${Math.min(3, snap.wave)} / 3` + (snap.cycle > 1 ? ` · C${snap.cycle}` : '');
    remainingBadge.textContent = snap.remaining > 0 ? `${snap.remaining} SLOP` : 'CLEAR';
  }

  // Boss HP bar
  if (snap.boss) {
    bossBarWrap.classList.remove('hidden');
    bossTitle.textContent = snap.boss.title;
    bossStageTag.textContent = snap.boss.stage === 3 ? 'CORE EXPOSED' : `PHASE ${snap.boss.stage}`;
    bossHpNum.textContent = `${snap.boss.hp} / ${snap.boss.maxHp}`;
    bossBarFill.style.width = `${Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100)}%`;
  } else {
    bossBarWrap.classList.add('hidden');
  }

  // Online roster
  const players = snap.players || [];
  onlineCountEl.textContent = String(players.length);
  const sorted = [...players].sort((a, b) => b.score - a.score);
  rosterList.innerHTML = sorted
    .slice(0, 8)
    .map(
      (p) => `
      <div class="roster-row ${p.downed ? 'downed' : ''}">
        <span class="roster-swatch" style="background:${p.color}"></span>
        <span class="roster-name">${escapeHtml(p.name)}${p.id === myId ? ' (You)' : ''}</span>
        <span class="roster-score">${p.score}</span>
      </div>`
    )
    .join('');

  // Local player bottom bar
  const me = players.find((p) => p.id === myId);
  if (!me) return;
  hpText.textContent = `${me.hp} / ${me.maxHp}`;
  hpFill.style.width = `${Math.max(0, (me.hp / me.maxHp) * 100)}%`;

  ultText.textContent = me.overdrive > 0 ? `ACTIVE ${me.overdrive}s` : me.ult >= 100 ? 'READY!' : `${me.ult}%`;
  ultFill.style.width = `${me.overdrive > 0 ? (me.overdrive / 5.5) * 100 : me.ult}%`;
  ultFill.classList.toggle('ready', me.ult >= 100 || me.overdrive > 0);

  lvlBadge.textContent = `LV ${me.level}`;
  xpFill.style.width = `${Math.min(100, (me.xp / Math.max(1, me.xpNext)) * 100)}%`;

  const wObj = config.weapons?.[me.weapon];
  weaponNameEl.textContent = wObj ? wObj.name : me.weapon;
  scoreTextEl.textContent = `${me.score} PTS`;
  dashPill.classList.toggle('cooling', me.dashCd > 0.05);

  // Mods chips
  const chips = [];
  if (me.mods) {
    for (const [k, v] of Object.entries(me.mods)) {
      if (v > 0 && MOD_LABELS[k]) {
        chips.push(`<span class="mod-chip">${MOD_LABELS[k]} ×${v}</span>`);
      }
    }
  }
  modsStrip.innerHTML = chips.join('');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Smooth entity interpolation for butter-smooth 60fps visuals
function interpolateState(dt) {
  if (!latestState || !renderState) return;
  const lerp = 1 - Math.exp(-18 * dt);

  const smoothList = (prevList, nextList) => {
    const prevMap = new Map(prevList.map((e) => [e.id, e]));
    return nextList.map((next) => {
      const prev = prevMap.get(next.id);
      if (!prev || Math.hypot(next.x - prev.x, next.y - prev.y) > 260) {
        return { ...next };
      }
      return {
        ...next,
        x: prev.x + (next.x - prev.x) * lerp,
        y: prev.y + (next.y - prev.y) * lerp,
      };
    });
  };

  renderState.players = smoothList(renderState.players || [], latestState.players || []);
  renderState.enemies = smoothList(renderState.enemies || [], latestState.enemies || []);

  if (latestState.boss) {
    if (renderState.boss && renderState.boss.id === latestState.boss.id) {
      renderState.boss = {
        ...latestState.boss,
        x: renderState.boss.x + (latestState.boss.x - renderState.boss.x) * lerp,
        y: renderState.boss.y + (latestState.boss.y - renderState.boss.y) * lerp,
      };
    } else {
      renderState.boss = { ...latestState.boss };
    }
  } else {
    renderState.boss = null;
  }
}

// Input sending loop (25Hz + instant on actions)
let lastInputSend = 0;
function sendInput(force = false) {
  if (!deployed || !socket.connected || !renameModal.classList.contains('hidden')) return;
  const now = performance.now();
  if (!force && now - lastInputSend < 38) return;
  lastInputSend = now;

  let mx = 0;
  let my = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

  if (touchMove.active) {
    mx = touchMove.mx;
    my = touchMove.my;
  }

  let aim = 0;
  const me = renderState?.players?.find((p) => p.id === myId);
  if (touchAim.active) {
    aim = touchAim.aim;
  } else if (me) {
    const worldMouse = renderer.screenToWorld(mouseX, mouseY);
    aim = Math.atan2(worldMouse.y - me.y, worldMouse.x - me.x);
  }

  const fire = mouseDown || autoFire || touchAim.firing;

  socket.send({
    type: 'input',
    mx,
    my,
    aim: Math.round(aim * 1000) / 1000,
    fire,
    dash: pendingDash,
    ult: pendingUlt,
  });
  pendingDash = false;
  pendingUlt = false;
}

// Deploy button & Start overlay
function deployGame() {
  audio.unlock();
  const desired = startNameInput.value.trim();
  if (desired && desired !== myAuth.name) {
    socket.send({ type: 'rename', name: desired });
  }
  deployed = true;
  startOverlay.classList.add('hidden');
}

deployBtn.addEventListener('click', deployGame);
startNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') deployGame();
});

// Top HUD buttons
ballotPill.addEventListener('click', () => {
  if (!openParentBallot()) {
    showBanner('DAILY BALLOT', 'AVAILABLE ON SLOPRAIDER.COM', '#7cff6b', 2000);
  }
});
rewardOpenBtn.addEventListener('click', () => {
  rewardToast.classList.add('hidden');
  openParentBallot();
});

autofireBtn.addEventListener('click', () => {
  autoFire = !autoFire;
  autofireBtn.textContent = autoFire ? 'AUTO: ON' : 'AUTO: OFF';
  autofireBtn.classList.toggle('active', autoFire);
});

muteBtn.addEventListener('click', () => {
  audio.unlock();
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
});

renameBtn.addEventListener('click', () => {
  renameInput.value = myAuth.name || '';
  renameModal.classList.remove('hidden');
  setTimeout(() => renameInput.focus(), 20);
});
renameCancel.addEventListener('click', () => renameModal.classList.add('hidden'));
renameSave.addEventListener('click', () => {
  const name = renameInput.value.trim();
  if (name) socket.send({ type: 'rename', name });
  renameModal.classList.add('hidden');
});
renameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') renameSave.click();
  if (e.key === 'Escape') renameModal.classList.add('hidden');
});

// Keyboard controls
window.addEventListener('keydown', (e) => {
  if (document.activeElement === startNameInput || document.activeElement === renameInput) return;

  if (!deployed && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    deployGame();
    return;
  }

  audio.unlock();
  keys.add(e.code);

  if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    e.preventDefault();
    pendingDash = true;
    sendInput(true);
  } else if (e.code === 'KeyQ' || e.code === 'KeyE') {
    pendingUlt = true;
    sendInput(true);
  } else if (e.code === 'Digit1') {
    chooseUpgrade(0);
  } else if (e.code === 'Digit2') {
    chooseUpgrade(1);
  } else if (e.code === 'Digit3') {
    chooseUpgrade(2);
  } else if (e.code === 'KeyF') {
    autofireBtn.click();
  } else if (e.code === 'KeyM') {
    muteBtn.click();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => {
  keys.clear();
  mouseDown = false;
});

// Mouse controls
canvas.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

canvas.addEventListener('mousedown', (e) => {
  audio.unlock();
  if (!deployed) return;
  if (e.button === 0) {
    mouseDown = true;
    sendInput(true);
  } else if (e.button === 2) {
    pendingDash = true;
    sendInput(true);
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch joystick support for mobile players
function setupTouchStick(el, onUpdate, onEnd) {
  const knob = el.querySelector('.stick-knob');
  let activeId = null;

  const updateFromTouch = (touch) => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onUpdate(dx / maxR, dy / maxR);
  };

  el.addEventListener('touchstart', (e) => {
    e.preventDefault();
    audio.unlock();
    if (activeId !== null) return;
    const t = e.changedTouches[0];
    activeId = t.identifier;
    updateFromTouch(t);
  }, { passive: false });

  el.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === activeId) updateFromTouch(t);
    }
  }, { passive: false });

  const finish = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === activeId) {
        activeId = null;
        knob.style.transform = 'translate(0, 0)';
        onEnd();
      }
    }
  };
  el.addEventListener('touchend', finish);
  el.addEventListener('touchcancel', finish);
}

if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  window.addEventListener('touchstart', () => {
    touchControls.classList.remove('hidden');
  }, { once: true });

  setupTouchStick(
    document.getElementById('stick-left'),
    (nx, ny) => {
      touchMove.active = true;
      touchMove.mx = nx;
      touchMove.my = ny;
    },
    () => {
      touchMove.active = false;
      touchMove.mx = 0;
      touchMove.my = 0;
    }
  );

  setupTouchStick(
    document.getElementById('stick-right'),
    (nx, ny) => {
      touchAim.active = true;
      if (Math.hypot(nx, ny) > 0.15) {
        touchAim.aim = Math.atan2(ny, nx);
        touchAim.firing = true;
      }
    },
    () => {
      touchAim.active = false;
      touchAim.firing = false;
    }
  );

  document.getElementById('touch-dash').addEventListener('touchstart', (e) => {
    e.preventDefault();
    pendingDash = true;
    sendInput(true);
  }, { passive: false });

  document.getElementById('touch-ult').addEventListener('touchstart', (e) => {
    e.preventDefault();
    pendingUlt = true;
    sendInput(true);
  }, { passive: false });
}

// Main 60fps loop
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const time = now / 1000;

  sendInput(false);
  interpolateState(dt);
  vfx.update(dt);

  const me = renderState?.players?.find((p) => p.id === myId);
  if (me) {
    renderer.updateCamera(me.x, me.y, mouseX, mouseY, config.arenaW, config.arenaH, dt);
  }

  renderer.render(renderState, config, myId, time, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
