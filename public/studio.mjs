// Dawn Curator Studio: Barnaby the tortoise's back-room wave-through and
// the thick-stroke + word-tile exhibit creator.
import {
  FEEL_TILES,
  KINDS,
  PALETTE,
  REMARK_TILES,
  ROOMS,
  ROOM_BY_ID,
  WHERE_TILES,
  formatLabel,
} from './catalog.mjs';
import { drawExhibitPortrait, drawTortoise } from './art.mjs';

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'onclick') node.onclick = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'disabled') node.disabled = Boolean(v);
    else node.setAttribute(k, String(v));
  }
  node.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
  return node;
}

export function barnabyBanner(title, line) {
  const cvs = el('canvas', { width: 120, height: 84, className: 'barnaby-art' });
  const ctx = cvs.getContext('2d');
  drawTortoise(ctx, 56, 46, 0.85, 0);
  return el(
    'div',
    { className: 'barnaby-head' },
    cvs,
    el('div', { className: 'barnaby-copy' }, el('h1', { text: title }), el('p', { text: line })),
  );
}

export function renderBackRoom(sheet, queue, { onReview, onDone }) {
  sheet.className = 'wide';
  const item = queue[0];
  if (!item) return onDone();

  const preview = el('canvas', { width: 220, height: 184, className: 'case-preview' });
  drawExhibitPortrait(preview.getContext('2d'), item, 220, 184);

  const roomMeta = ROOM_BY_ID[item.room] || ROOMS[0];
  const plaque = el(
    'div',
    { className: 'plaque-box' },
    el('div', { className: 'plaque-meta', text: `Case ${item.caseNum} · ${roomMeta.name}` }),
    el('div', { className: 'plaque-title', text: item.title }),
    el('p', { className: 'plaque-quote', text: `“${item.label}”` }),
    el('div', { className: 'plaque-by', text: `Left by ${item.ownerName} · Waiting in the back room` }),
  );

  sheet.replaceChildren(
    barnabyBanner(
      'Barnaby’s Back Room',
      `“Before you draw yours, guard—would you wave this parcel through to the gallery? (${queue.length} waiting)”`,
    ),
    el('div', { className: 'inspect-grid' }, preview, plaque),
    el(
      'div',
      { className: 'acts' },
      el('button', { className: 'main', text: 'Wave it through ✓', onclick: () => onReview(item.id, true) }),
      el('button', { text: 'Keep in back room', onclick: () => onReview(item.id, false) }),
      el('button', { text: 'Skip to my exhibit', onclick: () => onDone() }),
    ),
  );
}

export function openExhibitStudio(sheet, { onSubmit, onCancel }) {
  const state = {
    step: 'draw', // draw | label | room
    color: 0,
    width: 0.085,
    strokes: [],
    activeStroke: null,
    kind: KINDS[0].id,
    tiles: { where: 0, feel: 0, remark: 0 },
    room: 'small',
  };

  function drawPad(canvas) {
    const ctx = canvas.getContext('2d');
    const previewEx = { room: state.room, strokes: state.strokes };
    drawExhibitPortrait(ctx, previewEx, canvas.width, canvas.height);
  }

  function render() {
    sheet.className = 'wide';
    if (state.step === 'draw') {
      const pad = el('canvas', { width: 280, height: 240, className: 'draw-pad' });
      drawPad(pad);

      let drawing = false;
      const toNorm = (e) => {
        const rect = pad.getBoundingClientRect ? pad.getBoundingClientRect() : { left: 0, top: 0, width: 280, height: 240 };
        const w = rect.width || 280;
        const h = rect.height || 240;
        const sx = (e.clientX - rect.left) / w;
        const sy = (e.clientY - rect.top) / h;
        // Map inside cushion inner square
        return [
          Math.max(0.05, Math.min(0.95, (sx - 0.14) / 0.72)),
          Math.max(0.05, Math.min(0.95, (sy - 0.12) / 0.76)),
        ];
      };

      const start = (e) => {
        e.preventDefault?.();
        if (state.strokes.length >= 22) return;
        drawing = true;
        pad.setPointerCapture?.(e.pointerId);
        const pt = toNorm(e);
        state.activeStroke = { c: state.color, w: state.width, pts: [pt] };
        state.strokes.push(state.activeStroke);
        drawPad(pad);
      };
      const move = (e) => {
        if (!drawing || !state.activeStroke) return;
        e.preventDefault?.();
        const pt = toNorm(e);
        const last = state.activeStroke.pts[state.activeStroke.pts.length - 1];
        if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.025 && state.activeStroke.pts.length < 75) {
          state.activeStroke.pts.push(pt);
          drawPad(pad);
        }
      };
      const end = () => {
        drawing = false;
        state.activeStroke = null;
      };

      pad.addEventListener('pointerdown', start);
      pad.addEventListener('pointermove', move);
      pad.addEventListener('pointerup', end);
      pad.addEventListener('pointercancel', end);

      const swatches = el(
        'div',
        { className: 'swatches' },
        ...PALETTE.map((p, idx) =>
          el('button', {
            className: 'swatch' + (state.color === idx ? ' active' : ''),
            title: p.name,
            style: { background: p.hex },
            onclick: () => { state.color = idx; render(); },
          }),
        ),
      );

      const tools = el(
        'div',
        { className: 'draw-tools' },
        swatches,
        el(
          'div',
          { className: 'mini-acts' },
          el('button', { text: 'Undo', onclick: () => { state.strokes.pop(); drawPad(pad); } }),
          el('button', { text: 'Clear', onclick: () => { state.strokes.length = 0; drawPad(pad); } }),
        ),
      );

      sheet.replaceChildren(
        barnabyBanner(
          'What have you lost?',
          '“Draw it in a few thick strokes. The velvet cushion and lighting will make it look terribly important.”',
        ),
        el('div', { className: 'draw-wrap' }, pad, tools),
        el(
          'div',
          { className: 'acts' },
          el('button', {
            className: 'main',
            text: 'Next: Build the label →',
            onclick: () => {
              if (!state.strokes.length) {
                // Give a friendly nudge by adding nothing; require at least 1 stroke.
                return;
              }
              state.step = 'label';
              render();
            },
          }),
          el('button', { text: 'Not tonight', onclick: () => onCancel() }),
        ),
      );
      return;
    }

    if (state.step === 'label') {
      const kindObj = KINDS.find((k) => k.id === state.kind) || KINDS[0];
      const livePlaque = el(
        'div',
        { className: 'plaque-box' },
        el('div', { className: 'plaque-title', text: kindObj.label }),
        el('p', { className: 'plaque-quote', text: `“${formatLabel(state.tiles)}”` }),
      );

      const cycleTile = (slot, list, dir) => {
        state.tiles[slot] = (state.tiles[slot] + dir + list.length) % list.length;
        render();
      };

      const kindBar = el(
        'div',
        { className: 'tile-row' },
        el('div', { className: 'tile-label', text: 'What sort of thing is it?' }),
        el(
          'div',
          { className: 'tile-chips' },
          ...KINDS.slice(0, 14).map((k) =>
            el('button', {
              className: 'chip' + (state.kind === k.id ? ' active' : ''),
              text: k.label,
              onclick: () => { state.kind = k.id; render(); },
            }),
          ),
          el('button', {
            className: 'chip',
            text: 'More things…',
            onclick: () => {
              const cur = KINDS.findIndex((k) => k.id === state.kind);
              state.kind = KINDS[(cur + 1) % KINDS.length].id;
              render();
            },
          }),
        ),
      );

      const tilePicker = (heading, slot, list) =>
        el(
          'div',
          { className: 'tile-stepper' },
          el('span', { className: 'tile-label', text: heading }),
          el(
            'div',
            { className: 'stepper-bar' },
            el('button', { className: 'step-btn', text: '‹', onclick: () => cycleTile(slot, list, -1) }),
            el('div', { className: 'step-val', text: list[state.tiles[slot]] }),
            el('button', { className: 'step-btn', text: '›', onclick: () => cycleTile(slot, list, 1) }),
          ),
        );

      sheet.replaceChildren(
        barnabyBanner('Build the brass label', '“No typing here—just pick the tiles that fit best.”'),
        livePlaque,
        kindBar,
        tilePicker('1. Where it went', 'where', WHERE_TILES),
        tilePicker('2. How you feel about it', 'feel', FEEL_TILES),
        tilePicker('3. One last remark', 'remark', REMARK_TILES),
        el(
          'div',
          { className: 'acts' },
          el('button', { className: 'main', text: 'Next: Choose the room →', onclick: () => { state.step = 'room'; render(); } }),
          el('button', {
            text: 'Shuffle tiles',
            onclick: () => {
              state.tiles.where = Math.floor(Math.random() * WHERE_TILES.length);
              state.tiles.feel = Math.floor(Math.random() * FEEL_TILES.length);
              state.tiles.remark = Math.floor(Math.random() * REMARK_TILES.length);
              render();
            },
          }),
          el('button', { text: '← Back to drawing', onclick: () => { state.step = 'draw'; render(); } }),
        ),
      );
      return;
    }

    // Step 3: Choose the room
    const preview = el('canvas', { width: 180, height: 150, className: 'case-preview' });
    drawExhibitPortrait(preview.getContext('2d'), { room: state.room, strokes: state.strokes }, 180, 150);

    const roomChoices = el(
      'div',
      { className: 'room-grid' },
      ...ROOMS.map((r) =>
        el(
          'button',
          {
            className: 'room-choice' + (state.room === r.id ? ' active' : ''),
            onclick: () => { state.room = r.id; render(); },
          },
          el('b', { text: `Hall ${r.num} · ${r.name}` }),
          el('span', { text: r.subtitle }),
        ),
      ),
    );

    sheet.replaceChildren(
      barnabyBanner('Which hall does it belong in?', '“Choose its room. New exhibits rest in my back room until two guards wave them through.”'),
      el('div', { className: 'room-step' }, preview, roomChoices),
      el(
        'div',
        { className: 'acts' },
        el('button', {
          className: 'main',
          text: 'Place in the museum',
          onclick: () => onSubmit({
            room: state.room,
            kind: state.kind,
            tiles: { ...state.tiles },
            strokes: state.strokes,
          }),
        }),
        el('button', { text: '← Back to label', onclick: () => { state.step = 'label'; render(); } }),
      ),
    );
  }

  render();
  return state;
}
