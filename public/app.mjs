// Main client loop for the Museum of Lost Things:
// connects to the server (with graceful offline fallback), drives the night round,
// handles case plaques, offerings, "me too" wings, "Found it!" bells, and Dawn studio.
import {
  BARNABY_EXHIBITS,
  FOUND_LABEL,
  KIND_BY_ID,
  ROOMS,
  ROOM_BY_ID,
  WING_THRESHOLD,
  formatLabel,
} from './catalog.mjs';
import { Link } from './link.mjs';
import { Sound } from './audio.mjs';
import { drawExhibitPortrait } from './art.mjs';
import { MuseumWorld } from './world.mjs';
import { barnabyBanner, openExhibitStudio, renderBackRoom } from './studio.mjs';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const card = document.getElementById('card');
const sheet = document.getElementById('sheet');
const toasts = document.getElementById('toasts');
const soundBtn = document.getElementById('sound');
const backroomBtn = document.getElementById('backroom-btn');
const mycaseBtn = document.getElementById('mycase-btn');
const roombar = document.getElementById('roombar');

const sound = new Sound();
const state = {
  auth: null,
  guest: false,
  rooms: defaultBarnabyRooms(),
  wings: defaultBarnabyWings(),
  backRoom: [],
  mine: [],
  news: null,
  online: 1,
  openCaseId: null,
  studio: null,
  bellNotice: null,
};

function defaultBarnabyRooms() {
  const byRoom = { small: [], flew: [], brother: [], unmissed: [] };
  const wings = defaultBarnabyWings();
  for (const b of BARNABY_EXHIBITS) {
    byRoom[b.room].push({
      ...b,
      label: formatLabel(b.tiles),
      isMine: false,
      status: 'approved',
      approvals: 2,
      approvalsNeeded: 2,
      offerings: b.initialOfferings ? { ...b.initialOfferings } : { candle: 0, flower: 0, biscuit: 0 },
      myOffering: '',
      meToo: 0,
      myMeToo: false,
      found: false,
    });
  }
  for (const r of ROOMS) {
    byRoom[r.id].sort((a, b) => {
      const aw = (wings[a.kind] || 0) >= WING_THRESHOLD ? 1 : 0;
      const bw = (wings[b.kind] || 0) >= WING_THRESHOLD ? 1 : 0;
      if (aw !== bw) return bw - aw;
      return a.caseNum - b.caseNum;
    });
  }
  return byRoom;
}

function defaultBarnabyWings() {
  const counts = {};
  for (const b of BARNABY_EXHIBITS) counts[b.kind] = (counts[b.kind] || 0) + 1;
  return counts;
}

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'onclick') node.onclick = v;
    else if (k === 'disabled') node.disabled = Boolean(v);
    else node.setAttribute(k, String(v));
  }
  node.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
  return node;
}

function toast(text, cls = '') {
  const div = el('div', { className: 'toast' + (cls ? ' ' + cls : ''), text });
  toasts.append(div);
  setTimeout(() => div.remove(), 4200);
}

function showCard() {
  card.hidden = false;
}

function hideCard() {
  card.hidden = true;
  state.openCaseId = null;
  state.studio = null;
}

function updateTopButtons() {
  const inPlay = world.mode === 'patrol' || world.mode === 'browse';
  roombar.hidden = !inPlay;
  backroomBtn.hidden = !inPlay || state.backRoom.length === 0;
  backroomBtn.textContent = `Back room (${state.backRoom.length})`;
  mycaseBtn.hidden = !inPlay || state.mine.length === 0;

  // Rebuild room switcher bar
  roombar.replaceChildren(
    ...ROOMS.map((r) =>
      el('button', {
        className: world.currentRoom === r.id ? 'active' : '',
        text: `${r.num}. ${r.short}`,
        onclick: () => {
          sound.unlock();
          world.enterRoom(r.id);
        },
      }),
    ),
  );
}

const world = new MuseumWorld({
  sound,
  onInteractCase: (ex) => openCasePlaque(ex.id),
  onCatchRunaway: (ex) => {
    toast(`Caught ${ex.title.toLowerCase()}! Read the empty cases’ labels to find its home.`, 'gold');
  },
  onRoomChange: () => updateTopButtons(),
});
world.setMuseumData(state.rooms, state.wings);

// ---------- Server Link ----------
const link = new Link((m) => {
  if (m.t === 'auth') {
    state.auth = m.auth;
    state.guest = false;
  } else if (m.t === 'guest') {
    state.guest = true;
  } else if (m.t === 'museum') {
    state.rooms = m.rooms || state.rooms;
    state.wings = m.wings || state.wings;
    state.backRoom = m.backRoom || [];
    state.mine = m.mine || [];
    state.online = m.online || 1;
    if (m.news) state.news = m.news;
    world.setMuseumData(state.rooms, state.wings);
    updateTopButtons();
    if (world.mode === 'lobby') showLobby();
  } else if (m.t === 'gallery_refresh') {
    if (m.rooms) state.rooms = m.rooms;
    if (m.wings) state.wings = m.wings;
    if (m.backRoom) state.backRoom = m.backRoom;
    if (m.mine) state.mine = m.mine;
    world.setMuseumData(state.rooms, state.wings);
    updateTopButtons();
  } else if (m.t === 'round') {
    hideCard();
    world.startRound(m.runaways || []);
    updateTopButtons();
    toast('Three exhibits have slipped out! Swing your torch and follow the noises.');
  } else if (m.t === 'round_done') {
    // Dawn transition triggered cleanly
  } else if (m.t === 'offered' && m.ok) {
    const ex = world.findExhibit(m.id);
    if (ex) {
      ex.offerings = m.offerings;
      ex.myOffering = m.item;
    }
    sound.offer(m.item);
    toast(`You left a tiny ${m.item} by Case ${ex?.caseNum || ''}.`, 'gold');
    if (state.openCaseId === m.id) openCasePlaque(m.id);
  } else if (m.t === 'me_too_ack' && m.ok) {
    const ex = world.findExhibit(m.id);
    if (ex) {
      ex.meToo = m.meToo;
      ex.myMeToo = true;
    }
    if (m.wings) {
      state.wings = m.wings;
      world.wings = m.wings;
    }
    if (ex) world.regroupRoom(ex.room);
    sound.slide();
    const meta = KIND_BY_ID[m.kind];
    const count = state.wings[m.kind] || 1;
    if (meta && count >= WING_THRESHOLD) {
      toast(`${meta.wing} now holds ${count} lost things!`, 'gold');
    } else {
      toast('“Me too.” The cases slide a little closer together.');
    }
    if (state.openCaseId === m.id) openCasePlaque(m.id);
  } else if (m.t === 'exhibit_update') {
    const ex = world.findExhibit(m.id);
    if (ex) {
      if (m.offerings) ex.offerings = m.offerings;
      if (typeof m.meToo === 'number') ex.meToo = m.meToo;
    }
    if (m.wings) {
      state.wings = m.wings;
      world.wings = m.wings;
    }
    if (ex) world.regroupRoom(ex.room);
    if (state.openCaseId === m.id) openCasePlaque(m.id);
  } else if (m.t === 'submitted') {
    if (m.ok) {
      if (m.rooms) state.rooms = m.rooms;
      if (m.wings) state.wings = m.wings;
      if (m.exhibit) state.mine = [...state.mine.filter((x) => x.id !== m.exhibit.id), m.exhibit];
      world.setMuseumData(state.rooms, state.wings);
      world.enterRoom(m.exhibit.room);
      world.mode = 'browse';
      updateTopButtons();
      showSubmittedCard(m.exhibit);
    } else {
      toast(m.reason === 'limit' ? 'You already have three exhibits on display.' : 'Could not save that exhibit just now.');
    }
  } else if (m.t === 'reviewed' && m.ok) {
    state.backRoom = m.backRoom || [];
    updateTopButtons();
    if (state.backRoom.length > 0 && !card.hidden) openBackRoomFlow();
    else if (world.mode === 'dawn') openDawnStudio();
    else hideCard();
    if (m.approved) toast('Barnaby wheeled that exhibit straight into the gallery!', 'gold');
  } else if (m.t === 'visitor_gift') {
    toast(`${m.from} left a tiny ${m.item} at your Case ${m.caseNum}!`, 'gold');
  } else if (m.t === 'visitor_metoo') {
    toast(`${m.from} pressed “me too” at your Case ${m.caseNum}.`, 'gold');
  } else if (m.t === 'exhibit_approved') {
    toast(`Your Case ${m.caseNum} (${m.title}) has been waved out of the back room!`, 'gold');
  } else if (m.t === 'museum_bell') {
    const ex = world.findExhibit(m.id);
    if (ex) {
      ex.found = true;
      ex.label = FOUND_LABEL;
    }
    world.triggerBell();
    state.bellNotice = m;
    toast(`🔔 The museum bell rings! ${m.ownerName} found their ${m.title.toLowerCase()} — “Found it. It was in my coat.”`, 'bell');
    if (state.openCaseId === m.id) openCasePlaque(m.id);
  } else if (m.t === 'reward') {
    if (m.kind === 'round' && m.granted) toast('Night round complete · +1 Vote earned!', 'gold');
    if (m.kind === 'loved' && m.granted) toast('Three guards loved your exhibit · +1 Idea earned!', 'gold');
  } else if (m.t === 'taken') {
    showTakenCard();
  }
});

// ---------- Cards & Overlays ----------
function formatNews(news) {
  if (!news) return '';
  const bits = [];
  if (news.candle) bits.push(`${news.candle} candle${news.candle > 1 ? 's' : ''}`);
  if (news.flower) bits.push(`${news.flower} flower${news.flower > 1 ? 's' : ''}`);
  if (news.biscuit) bits.push(`${news.biscuit} biscuit${news.biscuit > 1 ? 's' : ''}`);
  if (news.meToo) bits.push(`${news.meToo} “me too”${news.meToo > 1 ? 's' : ''}`);
  if (news.approved) bits.push('your exhibit was waved into the gallery');
  return bits.length ? `While you were away: ${bits.join(', ')}.` : '';
}

function startLocalOrServerRound() {
  sound.unlock();
  if (link.live) {
    link.send({ t: 'start_round' });
  } else {
    // Offline fallback: pick 3 non-found exhibits locally
    const pool = world.allExhibits().filter((e) => !e.found);
    const chosen = [];
    const seenRooms = new Set();
    for (const ex of pool) {
      if (chosen.length >= 3) break;
      if (seenRooms.has(ex.room) && seenRooms.size < 3) continue;
      chosen.push(ex.id);
      seenRooms.add(ex.room);
    }
    hideCard();
    world.startRound(chosen);
    updateTopButtons();
    toast('Three exhibits have slipped out! Swing your torch and follow the noises.');
  }
}

function showLobby() {
  sheet.className = '';
  const newsText = formatNews(state.news);
  const myActive = state.mine.find((e) => !e.found) || state.mine[0];

  sheet.replaceChildren(
    barnabyBanner(
      'Museum of Lost Things',
      '“Good evening, guard. Take the torch and keys—three exhibits have slipped their cases again.”',
    ),
    el('p', {
      text: 'Drag or move to swing your torch through four dark wooden rooms. Exhibits freeze the instant your light hits them. Catch all three runaways and read the brass labels to carry each one home.',
    }),
    newsText && el('div', { className: 'news-box', text: newsText }),
    el(
      'div',
      { className: 'acts' },
      el('button', { className: 'main', text: 'Start your round', onclick: () => startLocalOrServerRound() }),
      myActive && el('button', {
        className: 'brass',
        text: `Visit my Case ${myActive.caseNum}`,
        onclick: () => {
          sound.unlock();
          world.mode = 'browse';
          world.enterRoom(myActive.room);
          hideCard();
          updateTopButtons();
          openCasePlaque(myActive.id);
        },
      }),
      el('button', {
        text: 'Wander quietly',
        onclick: () => {
          sound.unlock();
          world.mode = 'browse';
          hideCard();
          updateTopButtons();
        },
      }),
    ),
    el('p', {
      className: 'small',
      text: state.mine.length
        ? `You have ${state.mine.length} exhibit${state.mine.length > 1 ? 's' : ''} in the collection.`
        : 'At dawn, Barnaby will ask what you have lost.',
    }),
  );
  showCard();
}

function showTakenCard() {
  sheet.className = '';
  sheet.replaceChildren(
    barnabyBanner('Another tab holds the keys', '“Only one guard may carry the torch at a time.”'),
    el('div', { className: 'acts' }, el('button', { className: 'main', text: 'Take the keys back', onclick: () => { link.takeBack(); hideCard(); } })),
  );
  showCard();
}

function openCasePlaque(exhibitId) {
  const ex = world.findExhibit(exhibitId);
  if (!ex) return;
  state.openCaseId = exhibitId;
  sheet.className = 'wide';

  const roomMeta = ROOM_BY_ID[ex.room] || ROOMS[0];
  const empty = world.isCaseEmpty(ex);
  const sulkingEx = world.sulking.get(ex.id) || null;
  const kindMeta = KIND_BY_ID[ex.kind];
  const wingCount = state.wings[ex.kind] || 0;
  const showWing = kindMeta && wingCount >= WING_THRESHOLD;

  const preview = el('canvas', { width: 200, height: 168, className: 'case-preview' });
  const shown = sulkingEx || (!empty && !ex.found ? ex : null);
  drawExhibitPortrait(preview.getContext('2d'), shown ? { ...shown, room: ex.room } : ex, 200, 168, {
    dented: !shown,
    showItem: Boolean(shown),
  });

  // Never spoil the runaway's title on an empty case during patrol!
  // ("Nobody tells you which case is whose. You have to read the labels.")
  const heading = ex.found
    ? `${ex.title} (Case standing open)`
    : (empty && !sulkingEx ? `Glass Case ${ex.caseNum} — Empty!` : (sulkingEx ? `Case ${ex.caseNum} — Sulking loudly!` : ex.title));

  const quote = ex.found ? FOUND_LABEL : ex.label;
  const byLine = ex.curator
    ? 'Curator Barnaby’s Collection (he has lost a surprising number of hats)'
    : (ex.status === 'pending'
      ? `Your exhibit · Waiting in Barnaby’s back room (${ex.approvals}/${ex.approvalsNeeded} waved through)`
      : `Left by ${ex.ownerName}`);

  const offerSummary = [];
  if (ex.offerings?.candle) offerSummary.push(`${ex.offerings.candle} candle${ex.offerings.candle > 1 ? 's' : ''}`);
  if (ex.offerings?.flower) offerSummary.push(`${ex.offerings.flower} flower${ex.offerings.flower > 1 ? 's' : ''}`);
  if (ex.offerings?.biscuit) offerSummary.push(`${ex.offerings.biscuit} biscuit${ex.offerings.biscuit > 1 ? 's' : ''}`);
  if (ex.meToo) offerSummary.push(`${ex.meToo} “me too”`);

  const plaque = el(
    'div',
    { className: 'plaque-box' },
    el('div', { className: 'plaque-meta', text: `Glass Case ${ex.caseNum} · Hall ${roomMeta.num} (${roomMeta.name})` }),
    showWing && el('div', { className: 'plaque-wing', text: `${kindMeta.wing} · ${wingCount} lost` }),
    el('div', { className: 'plaque-title', text: heading }),
    el('p', { className: 'plaque-quote', text: `“${quote}”` }),
    el('div', { className: 'plaque-by', text: byLine }),
    offerSummary.length > 0 && el('div', { className: 'plaque-by', text: `At this case: ${offerSummary.join(' · ')}` }),
  );

  const actions = [];

  // Patrol action: Place carried runaway into this empty case!
  if (world.mode === 'patrol' && empty && !ex.found && !sulkingEx && world.carrying) {
    const held = world.carrying;
    actions.push(
      el('button', {
        className: 'main',
        text: `Place ${held.title.toLowerCase()} in Case ${ex.caseNum}`,
        onclick: () => {
          const res = world.placeCarriedInCase(ex);
          if (!res.ok) return;
          if (res.match) {
            if (link.live) link.send({ t: 'return_runaway', id: ex.id });
            toast(`${ex.title} settles happily onto the velvet cushion.`, 'gold');
            if (res.allDone) {
              hideCard();
              triggerDawn();
            } else {
              openCasePlaque(ex.id);
            }
          } else {
            toast(`Wrong case! The ${held.title.toLowerCase()} is sulking loudly in Case ${ex.caseNum}!`);
            openCasePlaque(ex.id);
          }
        },
      }),
    );
  }

  // Patrol action: Pick a sulking runaway back up to fix it!
  if (sulkingEx && !world.carrying) {
    actions.push(
      el('button', {
        className: 'main',
        text: `Pick ${sulkingEx.title.toLowerCase()} back up`,
        onclick: () => {
          world.pickUpSulking(ex);
          toast(`You coax the sulking ${sulkingEx.title.toLowerCase()} out of Case ${ex.caseNum}.`);
          hideCard();
        },
      }),
    );
  }

  // Offerings & "Me too" for other visitors' or Barnaby's exhibits
  let offeringRow = null;
  if (!ex.isMine && !empty && !sulkingEx) {
    const sendOffer = (item) => {
      if (link.live) {
        link.send({ t: 'offer', id: ex.id, item });
      } else {
        ex.offerings[item] = (ex.offerings[item] || 0) + 1;
        ex.myOffering = item;
        sound.offer(item);
        toast(`You left a tiny ${item} by Case ${ex.caseNum}.`, 'gold');
        openCasePlaque(ex.id);
      }
    };
    const sendMeToo = () => {
      if (link.live) {
        link.send({ t: 'me_too', id: ex.id });
      } else {
        ex.meToo = (ex.meToo || 0) + 1;
        ex.myMeToo = true;
        state.wings[ex.kind] = (state.wings[ex.kind] || 1) + 1;
        world.wings = state.wings;
        world.regroupRoom(ex.room);
        sound.slide();
        toast('“Me too.” The cases slide a little closer together.');
        openCasePlaque(ex.id);
      }
    };

    offeringRow = el(
      'div',
      { className: 'offer-row' },
      el('button', {
        text: ex.myOffering === 'candle' ? 'Candle left ✓' : 'Leave a candle',
        disabled: Boolean(ex.myOffering),
        onclick: () => sendOffer('candle'),
      }),
      el('button', {
        text: ex.myOffering === 'flower' ? 'Flower left ✓' : 'Leave a flower',
        disabled: Boolean(ex.myOffering),
        onclick: () => sendOffer('flower'),
      }),
      el('button', {
        text: ex.myOffering === 'biscuit' ? 'Biscuit left ✓' : 'Leave a biscuit',
        disabled: Boolean(ex.myOffering),
        onclick: () => sendOffer('biscuit'),
      }),
      el('button', {
        className: 'brass',
        text: ex.myMeToo ? 'Me too ✓' : 'Me too',
        disabled: Boolean(ex.myMeToo),
        onclick: () => sendMeToo(),
      }),
    );
  }

  // Owner's special "Found it. It was in my coat." bell trigger!
  if (ex.isMine && !ex.found) {
    actions.push(
      el('button', {
        className: 'brass',
        text: 'I found it! (Ring the museum bell)',
        onclick: () => {
          if (link.live) {
            link.send({ t: 'found_it', id: ex.id });
          } else {
            ex.found = true;
            ex.label = FOUND_LABEL;
            world.triggerBell();
            toast(`🔔 The museum bell rings! “Found it. It was in my coat.”`, 'bell');
            openCasePlaque(ex.id);
          }
        },
      }),
    );
  }

  actions.push(el('button', { className: 'subtle', text: 'Step back', onclick: () => hideCard() }));

  sheet.replaceChildren(
    el('div', { className: 'inspect-grid' }, preview, el('div', {}, plaque, offeringRow)),
    el('div', { className: 'acts' }, ...actions),
  );
  showCard();
}

function triggerDawn() {
  world.mode = 'dawn';
  sound.dawn();
  updateTopButtons();
  setTimeout(() => {
    if (world.mode !== 'dawn') return;
    if (state.backRoom.length > 0) openBackRoomFlow();
    else openDawnStudio();
  }, 650);
}

function openBackRoomFlow() {
  showCard();
  renderBackRoom(sheet, state.backRoom, {
    onReview: (id, approve) => {
      if (link.live) link.send({ t: 'review_exhibit', id, approve });
      else {
        state.backRoom = state.backRoom.filter((x) => x.id !== id);
        if (state.backRoom.length > 0) openBackRoomFlow();
        else if (world.mode === 'dawn') openDawnStudio();
        else hideCard();
      }
    },
    onDone: () => {
      if (world.mode === 'dawn') openDawnStudio();
      else hideCard();
    },
  });
}

function openDawnStudio() {
  showCard();
  state.studio = openExhibitStudio(sheet, {
    onSubmit: (payload) => {
      if (link.live) {
        link.send({ t: 'submit_exhibit', ...payload });
      } else {
        const localEx = {
          id: 'local-' + Date.now(),
          caseNum: 420 + state.mine.length,
          ...payload,
          title: KIND_BY_ID[payload.kind]?.label || 'Something small',
          label: formatLabel(payload.tiles),
          curator: false,
          ownerName: 'YOU',
          isMine: true,
          status: 'pending',
          approvals: 0,
          approvalsNeeded: 2,
          offerings: { candle: 0, flower: 0, biscuit: 0 },
          myOffering: '',
          meToo: 0,
          myMeToo: false,
          found: false,
        };
        state.rooms[localEx.room].unshift(localEx);
        state.mine.push(localEx);
        world.setMuseumData(state.rooms, state.wings);
        world.enterRoom(localEx.room);
        world.mode = 'browse';
        updateTopButtons();
        showSubmittedCard(localEx);
      }
    },
    onCancel: () => {
      world.mode = 'browse';
      hideCard();
      updateTopButtons();
    },
  });
}

function showSubmittedCard(ex) {
  sheet.className = '';
  const roomMeta = ROOM_BY_ID[ex.room] || ROOMS[0];
  const preview = el('canvas', { width: 180, height: 150, className: 'case-preview' });
  drawExhibitPortrait(preview.getContext('2d'), ex, 180, 150);

  sheet.replaceChildren(
    barnabyBanner(
      `Case ${ex.caseNum} is ready`,
      `“I’ve tucked your ${ex.title.toLowerCase()} onto velvet in ${roomMeta.name}. Once ${ex.approvalsNeeded} guards wave it through my back room, strangers will chase it at night.”`,
    ),
    el('div', { style: { display: 'flex', justifyContent: 'center', margin: '10px 0' } }, preview),
    el('p', { className: 'small', text: `“${ex.label}”` }),
    el(
      'div',
      { className: 'acts' },
      el('button', { className: 'main', text: 'Walk another round', onclick: () => startLocalOrServerRound() }),
      el('button', { text: 'Wander the museum', onclick: () => hideCard() }),
    ),
  );
  showCard();
}

// ---------- Input & Animation Loop ----------
soundBtn.onclick = () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  soundBtn.textContent = sound.muted ? 'Sound off' : 'Sound on';
};

backroomBtn.onclick = () => {
  sound.unlock();
  openBackRoomFlow();
};

mycaseBtn.onclick = () => {
  sound.unlock();
  const mine = state.mine.find((e) => !e.found) || state.mine[0];
  if (!mine) return;
  world.enterRoom(mine.room);
  openCasePlaque(mine.id);
};

let downPos = null;
let dragged = false;

function canvasRect() {
  return canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
}

canvas.addEventListener('pointerdown', (e) => {
  if (!card.hidden) return;
  sound.unlock();
  canvas.setPointerCapture?.(e.pointerId);
  const p = world.screenToWorld(e.clientX, e.clientY, canvasRect());
  downPos = p;
  dragged = false;
  world.pointer = { x: p.x, y: p.y, down: true, dragWalk: false };
  world.aimTorch(p.x, p.y);
});

canvas.addEventListener('pointermove', (e) => {
  if (!card.hidden) return;
  const p = world.screenToWorld(e.clientX, e.clientY, canvasRect());
  world.pointer.x = p.x;
  world.pointer.y = p.y;
  world.aimTorch(p.x, p.y);
  const hit = world.hitTest(p.x, p.y);
  world.hoveredCaseId = hit?.type === 'case' ? hit.exhibit.id : null;
  if (world.pointer.down && downPos) {
    if (Math.hypot(p.x - downPos.x, p.y - downPos.y) > 14) {
      dragged = true;
      world.pointer.dragWalk = true;
    }
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (!card.hidden) return;
  const p = world.screenToWorld(e.clientX, e.clientY, canvasRect());
  world.pointer.down = false;
  world.pointer.dragWalk = false;
  if (!dragged) world.handleTap(p.x, p.y);
  downPos = null;
});

canvas.addEventListener('pointercancel', () => {
  world.pointer.down = false;
  world.pointer.dragWalk = false;
  downPos = null;
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !card.hidden && world.mode !== 'lobby') {
    hideCard();
    return;
  }
  if (!card.hidden) return;
  if (e.code) world.keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  if (e.code) world.keys.delete(e.code);
});

let dpr = 1;
let cssW = 960;
let cssH = 600;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cssW = Math.max(320, window.innerWidth);
  cssH = Math.max(240, window.innerHeight);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  world.update(dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  world.render(ctx, cssW, cssH);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Show welcome card right away so players see the dark museum gleaming behind it.
showLobby();

// Test & snapshot probe
export const probe = {
  world,
  state,
  link,
  sound,
  openCasePlaque,
  openDawnStudio,
  triggerDawn,
  hideCard,
  showLobby,
};
