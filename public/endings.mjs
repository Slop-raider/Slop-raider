// How a night ends: the kitchen, the hallway or the alarm, and then the whole night from the ceiling.
import { SPOTS, W, FLOOR, topAt } from './room.mjs';
import { ink, setLamp, round, oval, blob, shape, line, drawThing, bitOf } from './things.mjs';
import { cat, catHead, dog, head, COATS } from './scene.mjs';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fill = (c, color) => { c.fillStyle = color; c.fill(); };
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const SANS = 'ui-rounded, "Nunito", "Trebuchet MS", sans-serif';
const word = (c, s, x, y, size, col, weight = 800, align = 'center') => { c.font = `${weight} ${size}px ${SANS}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
const still = { look: [0, 0], wide: 0.5, shut: 0, ears: 0, vx: 0, vy: 0, lean: 0, feathers: false };

export const SCENE = { breakfast: 8.6, hallway: 6.5, alarm: 6, film: 0 }, REWIND = 10.5;

export class Ending {
  // guest: { name, coat } of the other cat. film: { from, to, title, host }, for a moment from somebody else's night.
  constructor(how, night, crimes = [], { guest = null, film = null } = {}) { Object.assign(this, { how, night, crimes, guest, film, t: 0, notes: [], cues: new Set(), sang: -9 }); }
  get part() { const s = SCENE[this.how]; return this.t < s ? 'scene' : this.t < s + REWIND ? 'rewind' : 'card'; }
  skip() { const s = SCENE[this.how]; if (this.t < s) this.t = s; else if (this.t < s + REWIND) this.t = s + REWIND; }
  // Sounds to play this frame, each only once.
  cue() {
    const list = { breakfast: [[0.2, 'shuffle'], [3.9, 'can'], [6.1, 'eat']], hallway: [[0.1, 'door'], [1.2, 'sing'], [3, 'sing'], [4.6, 'sing']], film: [], alarm: [[0.1, 'alarm'], [3, 'eat']] }[this.how];
    const out = [];
    for (const [at, name] of list) if (this.t > at && this.t < SCENE[this.how] && !this.cues.has(at)) { this.cues.add(at); out.push(name); }
    if (this.part === 'rewind' && !this.cues.has('r')) { this.cues.add('r'); out.push('rewind'); }
    return out;
  }
  sing(pitch = Math.random()) { this.sang = this.t; for (let i = 0; i < 2; i++) this.notes.push({ x: 20 + i * 26, y: 0, p: pitch, t: -i * 0.15 }); }

  update(dt) { this.t += dt; for (const n of this.notes) n.t += dt; this.notes = this.notes.filter((n) => n.t < 2.2); }
  draw(c, w, h, dpr) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.part === 'rewind') this.ceiling(c, w, h, this.t - SCENE[this.how]);
    else {
      const t = this.part === 'scene' ? this.t : 20 + this.t, s = Math.min(w / 760, h / 700);
      c.fillStyle = '#0b0d22'; c.fillRect(0, 0, w, h);
      c.save(); c.translate(w / 2, h / 2 + (h / s > 900 ? 20 * s : 0)); c.scale(s, s); c.translate(-600, -400);
      this[this.how](c, t, { x0: 600 - w / s / 2, x1: 600 + w / s / 2, y0: 400 - h / s / 2 - 40, y1: 400 + h / s / 2 });
      c.restore();
    }
    setLamp(0);
  }

  // ---------- The kitchen ----------
  kitchen(c, r, warm) {
    setLamp(warm);
    let g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, ink('#d9a45f')); g.addColorStop(1, ink('#f0cf8f'));
    c.fillStyle = g; c.fillRect(r.x0, r.y0, r.x1 - r.x0, 640 - r.y0);
    for (let y = 300, i = 0; y < 470; y += 42, i++) for (let x = Math.floor(r.x0 / 42) * 42; x < r.x1; x += 42) { round(c, x + 2, y + 2, 38, 38, 4); fill(c, ink((x / 42 + i) % 2 ? '#a9cfc0' : '#c6e0cf')); }
    c.fillStyle = ink('#a4573f'); c.fillRect(r.x0, 628, r.x1 - r.x0, r.y1 - 628);
    for (let i = 0, y = 628; y < r.y1; i++, y += 44) for (let x = Math.floor(r.x0 / 88) * 88 + (i % 2) * 44; x < r.x1; x += 88) { c.fillStyle = ink('#f1ddb8', 0.85); c.fillRect(x, y, 44, 44); }
    // Window: not quite morning.
    round(c, 400, 76, 190, 176, 10); fill(c, ink('#fff3dc')); g = c.createLinearGradient(0, 86, 0, 240); g.addColorStop(0, '#24346f'); g.addColorStop(1, '#e88f6a'); c.fillStyle = g; c.fillRect(412, 88, 166, 152); c.fillStyle = ink('#fff3dc'); c.fillRect(491, 88, 7, 152);
    round(c, r.x0 - 20, 462, 740 - r.x0, 22, 5); fill(c, ink('#fbe9cb')); c.fillStyle = ink('#4f8683'); c.fillRect(r.x0 - 20, 484, 732 - r.x0, 146);
    for (let x = 620; x > r.x0 - 120; x -= 116) { round(c, x, 500, 100, 112, 6); fill(c, ink('#6aa39b')); oval(c, x + 84, 552, 5); fill(c, ink('#f1cf7a')); }
    for (const [x, hgt, col] of [[352, 46, '#d9566b'], [386, 36, '#e7a65e'], [414, 28, '#5f9a62']]) { round(c, x, 462 - hgt, 28, hgt, 5); fill(c, ink(col)); }
    // The fridge, and the paperwork.
    round(c, 760, 170, 210, 462, 18); fill(c, ink('#f2f0e6')); round(c, 760, 170, 210, 462, 18); c.lineWidth = 4; c.strokeStyle = ink('#bdb9ab'); c.stroke(); line(c, [[762, 300], [968, 300]], 4, ink('#bdb9ab')); for (const y of [232, 340]) { round(c, 774, y, 9, 50, 4); fill(c, ink('#9a978c')); }
    c.save(); c.translate(874, 430); c.rotate(0.03); round(c, -70, -92, 140, 190, 3); fill(c, ink('#fffbe9')); oval(c, 0, -88, 7); fill(c, ink('#d4574a')); word(c, 'CRIMES', 0, -66, 19, ink('#a3382f'), 900);
    this.crimes.slice(0, 6).forEach((k, i) => { word(c, (k.cat || 'CAT').slice(0, 12), -60, -40 + i * 23, 11, ink('#3a2b36'), 800, 'left'); line(c, [[-60, -28 + i * 23], [12 + (i * 37) % 44, -28 + i * 23]], 1.6, ink('#9a8a8a')); });
    if (!this.crimes.length) word(c, '(none yet)', 0, -10, 14, ink('#8a7a7a')); c.restore();
  }
  walker(c, x, t, { walking, up = 0, can = 0 }) {
    const k = walking ? t * 6.4 : 0, bob = Math.abs(Math.sin(k)) * 5, skin = ink('#dca07c');
    c.save(); c.translate(x, 648 - bob);
    oval(c, 0, bob + 4, 62, 10); fill(c, ink('#3b1c20', 0.3));
    for (const s of [-1, 1]) { const f = walking ? Math.sin(k) * s * 22 : s * 15; line(c, [[s * 12, -120], [f, -12]], 32, ink('#7fa3c4')); if (s > 0) { blob(c, [[f - 20, 4], [f - 18, -14], [f + 8, -16], [f + 30, -4], [f + 28, 5]]); fill(c, ink('#8ea5d0')); oval(c, f + 16, -11, 4); fill(c, ink('#f4f1ea')); } else { oval(c, f + 7, -3, 18, 7); fill(c, skin); } }
    blob(c, [[-48, -100], [-46, -200], [-26, -248], [26, -248], [48, -198], [46, -100], [0, -88]]); fill(c, ink('#7fa3c4'));
    for (const X of [-28, -10, 8, 26]) line(c, [[X * 0.8, -236], [X, -104]], 3.5, ink('#dbe7ee', 0.7));
    const hx = 62 + up * 14, hy = -136 - up * 44;
    line(c, [[-34, -218], [-56, -160], [-44, -124]], 22, ink('#7fa3c4')); oval(c, -44, -118, 11); fill(c, skin);
    c.save(); c.translate(2, -278); c.scale(1.18, 1.18); c.rotate(walking ? Math.sin(k) * 0.05 : 0.06); head(c, { gaze: [0.8, 0.7], eyes: 0.42, cross: 0, mouth: 0, t }, {}, t, skin, ink('#4a2f3c'), false); c.restore();
    line(c, [[32, -216], [54, -170], [hx, hy]], 22, ink('#6f95b8')); oval(c, hx, hy, 12); fill(c, skin);
    if (can >= 0) { c.save(); c.translate(hx + 6, hy - 14); round(c, -21, -17, 42, 34, 4); fill(c, ink('#d9566b')); round(c, -21, -8, 42, 15, 0); fill(c, ink('#fff3dc')); word(c, 'TUNA', 0, 0, 11, ink('#3a2b36'), 900); oval(c, 0, -17, 21, 5); fill(c, ink('#dfe5e8')); if (can > 0) { c.save(); c.translate(-18, -18); c.rotate(-can * 1.7); oval(c, 20, 0, 20, 4.5); fill(c, ink('#f6fbff')); c.restore(); } c.restore(); }
    c.restore();
    return [x + hx + 6, 648 - bob + hy - 30];
  }
  bowl(c, x, full) {
    oval(c, x, 682, 58, 10); fill(c, ink('#3b1c20', 0.3)); if (full) { oval(c, x, 654, 36, 11 * full); fill(c, ink('#b0664a')); oval(c, x - 9, 650, 18, 7 * full); fill(c, ink('#c98262')); }
    shape(c, [[x - 42, 656], [x + 42, 656], [x + 54, 684], [x - 54, 684]]); fill(c, ink('#4b8fb0')); word(c, 'CAT', x, 671, 16, ink('#f4f7ee'), 900);
  }
  breakfast(c, t, r) {
    this.kitchen(c, r, 1);
    const walk = ease(t / 3.1), hx = 110 + walk * 440, walking = t < 3.1, open = ease((t - 4) / 0.5), full = ease((t - 5.3) / 0.5), kx = clamp(330 + t * 165, 0, 690), eating = t > 5.9;
    c.save(); c.translate(0, -178); dog(c, { x: clamp(-60 + t * 120, 0, 372), face: 1, state: t < 3.6 ? 'walk' : 'sit', feathers: false }, t); c.restore();
    const top = this.walker(c, hx, t, { walking, up: ease((t - 3.2) / 0.5) * (1 - full * 0.8), can: open });
    this.bowl(c, 784, full);
    c.save(); c.translate(kx, 682);
    if (kx < 690) {
      // Trotting ahead, tail straight up.
      const b = Math.abs(Math.sin(t * 9)) * 5; oval(c, 0, 2, 58, 8); fill(c, ink('#3b1c20', 0.3)); const fur = ink('#2a2233');
      c.lineWidth = 12; c.strokeStyle = fur; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, -50 - b); c.bezierCurveTo(-54, -80, -42, -106, -54 + Math.sin(t * 9) * 4, -128 - b); c.stroke();
      for (const [x, p] of [[-36, 0], [-24, 3.1], [26, 3.1], [38, 0]]) line(c, [[x, -34], [x + Math.sin(t * 13 + p) * 12, -3]], 12, fur);
      oval(c, 0, -46 - b, 52, 21); fill(c, fur); c.translate(48, -74 - b); catHead(c, { ...still, look: [-0.6, -0.5] });
    } else {
      cat(c, 0, 0, { ...still, pose: 'sit', face: 1, t, look: eating ? [0.3, 1] : [-0.5, -1], wide: 1, shut: eating ? 0.85 : 0, lean: eating ? 1 : 0, squash: eating ? 0.3 + Math.sin(t * 12) * 0.12 : 0 });
    }
    c.restore();
    if (t > 3.9 && t < 5.5) {
      const k = (t - 3.9) / 1.6; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = 34 + ease(k * 2) * 46; line(c, [[top[0] + Math.cos(a) * q, top[1] + Math.sin(a) * q], [top[0] + Math.cos(a) * (q + 20), top[1] + Math.sin(a) * (q + 20)]], 5 * (1 - k), '#fff6cf'); }
      c.globalAlpha = Math.min(1, (1 - k) * 3); c.lineJoin = 'round'; c.font = `900 52px ${SANS}`; c.textAlign = 'center'; c.lineWidth = 12; c.strokeStyle = '#6b2f3a'; const sx = top[0], sy = 262; c.strokeText('tsk–KRRRK', sx, sy); word(c, 'tsk–KRRRK', sx, sy, 52, '#fff6cf', 900); c.globalAlpha = 1;
    }
    if (eating) for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.save(); c.translate(700 + Math.sin(k * 6 + i) * 20, 560 - k * 110); c.scale(1 + k * 0.5, 1 + k * 0.5); blob(c, [[0, 13], [-15, -3], [-8, -15], [0, -5], [8, -15], [15, -3]]); fill(c, '#f2788d'); c.restore(); c.globalAlpha = 1; }
  }

  // ---------- Six o'clock, and nobody is grateful ----------
  alarm(c, t, r) {
    this.kitchen(c, r, 0.82);
    this.walker(c, 470, t, { walking: false, up: 0, can: -1 });
    this.bowl(c, 784, 0);
    c.save(); c.translate(0, -160); dog(c, { x: 876, face: -1, state: 'sniff', feathers: false }, t); c.restore();
    cat(c, 660, 684, { ...still, pose: 'sit', face: -1, t, look: [-0.7, -0.8], shut: 0.5, ears: 0.7 });
    c.save(); c.translate(300, 462); c.rotate(Math.sin(t * 50) * (t < 2.6 ? 0.14 : 0)); c.scale(1.3, 1.3); drawThing(c, 'clock', { minutes: 120 }); c.restore();
    round(c, 352, 258, 262, 52, 26); fill(c, '#fff8e8'); word(c, 'Breakfast is at eight.', 483, 285, 19, '#33202e');
  }

  // ---------- The hallway ----------
  hallway(c, t, r) {
    setLamp(0.06);
    let g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, ink('#7a4b52')); g.addColorStop(1, ink('#b3735f')); c.fillStyle = g; c.fillRect(r.x0, r.y0, r.x1 - r.x0, 640 - r.y0);
    for (let x = Math.floor(r.x0 / 90) * 90; x < r.x1; x += 90) { c.fillStyle = ink('#d79a74', 0.14); c.fillRect(x, r.y0, 44, 640 - r.y0); }
    c.fillStyle = ink('#8d5447'); c.fillRect(r.x0, 600, r.x1 - r.x0, 40); c.fillStyle = ink('#6b443a'); c.fillRect(r.x0, 640, r.x1 - r.x0, r.y1 - 640);
    round(c, 462, 90, 276, 552, 10); fill(c, ink('#5d3a36')); round(c, 480, 108, 240, 534, 6); fill(c, ink('#a46650'));
    for (const [y, hh] of [[134, 200], [364, 236]]) { round(c, 510, y, 180, hh, 8); fill(c, ink('#8f5646')); round(c, 518, y + 8, 164, hh - 16, 6); fill(c, ink('#9c604c')); }
    oval(c, 506, 396, 10); fill(c, ink('#efc04b'));
    // A line of light, and the smell of bed.
    c.fillStyle = '#ffd48a'; c.fillRect(484, 636, 232, 6); g = c.createLinearGradient(0, 640, 0, 760); g.addColorStop(0, 'rgba(255,205,120,.45)'); g.addColorStop(1, 'rgba(255,205,120,0)'); shape(c, [[484, 642], [716, 642], [820, 770], [380, 770]]); c.fillStyle = g; c.fill();
    for (let i = 0; i < 9; i++) { const X = 540 + (i * 47) % 120, Y = 560 + (i * 29) % 50; line(c, [[X, Y], [X + 3, Y + 22]], 1.6, ink('#e9b48b', 0.5)); }
    const open = clamp(1 - Math.abs(t - this.sang - 0.45) / 0.55, 0, 1);
    c.save(); c.translate(600, 704); c.scale(1.55, 1.55); cat(c, 0, 0, { ...still, pose: 'sit', face: 1, t, look: [0, -0.9], shut: open > 0.2 ? 0.9 : 0, sing: open, ears: open * 0.3 }); c.restore();
    for (const n of this.notes) if (n.t > 0) { const k = n.t / 2.2, x = 650 + n.x + Math.sin(k * 9) * 22 + k * 70, y = 520 - n.p * 60 - k * 230; c.globalAlpha = 1 - k; oval(c, x, y, 13, 10, -0.3); fill(c, '#d9ef6b'); line(c, [[x + 11, y - 3], [x + 11, y - 46], [x + 27, y - 36]], 4, '#d9ef6b'); c.globalAlpha = 1; }
  }

  // ---------- From the ceiling: the whole night in ten seconds ----------
  ceiling(c, w, h, t) {
    const n = this.night, from = this.film?.from || 0, now = from + clamp((t - 0.5) / 9, 0, 1) * ((this.film?.to || n.tick) - from), tall = w / h < 0.9;
    c.fillStyle = '#0a0e28'; c.fillRect(0, 0, w, h);
    const s = tall ? Math.min(h * 0.72 / W, w * 0.94 / 620) : Math.min(w * 0.95 / W, h * 0.74 / 620);
    c.save(); c.translate(w / 2, h / 2 + 12);
    if (tall) c.rotate(Math.PI / 2);
    c.scale(s, s); c.translate(-W / 2, -300);
    setLamp(0);
    const lit = n.looks.some((l) => now >= l.on && now <= l.off);
    setLamp(lit ? 0.9 : 0.12);
    this.plan(c);
    // z of a thing: it starts where it stood and drifts into the room as it falls.
    const zed = (b, x, y) => { const z0 = SPOTS[b.home.on].z; return z0 + clamp((y - b.home.y) / (FLOOR - b.home.y || 1), 0, 1) * (300 - z0); };
    const COLS = ['#ffe08a', '#9fe0ff', '#ffb1c0', '#bff0a8', '#e3c0ff', '#ffc890'];
    let i = 0;
    for (const [b, trail] of n.trails) {
      if (trail.length < 3) continue;
      const col = b.item === 'marble' ? '#ffe08a' : COLS[++i % COLS.length], pts = [];
      let [px, py] = [b.home.x, b.home.y], dots = 0, lx = px, lz = zed(b, px, py);
      c.fillStyle = col;
      for (const [at, x, y] of trail) {
        if (at > now) break;
        const z = zed(b, x, y), d = Math.hypot(x - lx, z - lz), steps = Math.floor((dots + d) / 15);
        for (let k = 1; k <= steps; k++) { const q = (k * 15 - dots) / (d || 1); c.globalAlpha = 0.9; oval(c, lx + (x - lx) * q, lz + (z - lz) * q, b.item === 'marble' ? 4.6 : 3.4); c.fill(); }
        dots = (dots + d) % 15; lx = x; lz = z; px = x; py = y;
      }
      c.globalAlpha = 1;
      const last = trail[trail.length - 1], done = b.broken && now >= last[0], high = clamp((FLOOR - py) / 700, 0, 1);
      if (done) { for (let k = 0; k < 9; k++) { const a = k * 0.7, q = 9 + (k * 13) % 17; shape(c, [[lx + Math.cos(a) * q, lz + Math.sin(a) * q], [lx + Math.cos(a + 0.5) * (q + 9), lz + Math.sin(a + 0.5) * (q + 7)], [lx + Math.cos(a + 0.9) * q, lz + Math.sin(a + 0.9) * q]]); fill(c, ink(bitOf(b.item))); } } else { oval(c, lx + 3, lz + 4 + high * 8, 13, 13); fill(c, 'rgba(0,0,0,.3)'); oval(c, lx, lz, (b.item === 'marble' ? 9 : 15) * (1 + high * 0.25)); fill(c, ink(b.item === 'marble' ? '#a9dbe6' : bitOf(b.item))); c.lineWidth = 2; c.strokeStyle = col; c.stroke(); }
    }
    const along = (trail) => { let a = trail[0], b = a; for (const p of trail) { if (p[0] <= now) { a = p; b = p; } else { b = p; break; } } const k = b[0] > a[0] ? (now - a[0]) / (b[0] - a[0]) : 0; return [a, b, clamp(k, 0, 1)]; };
    // The red yarn, from above.
    if (n.stringTrail?.length) {
      let cur = null;
      for (const e of n.stringTrail) { if (e[0] <= now) cur = e; else break; }
      if (cur && cur[1]?.length >= 2) {
        const toZ = (y) => (y < 360 ? 34 : y < 530 ? 75 : y < 680 ? 150 : 310);
        const mapped = cur[1].map(([x, y]) => [x, toZ(y)]);
        line(c, mapped, cur[2] ? 5 : 3.5, cur[2] ? '#ff524e' : '#d94048');
      }
    }
    // The dog, from above, still a good dog.
    { const [a, b, k] = along(n.dogTrail.map((p) => [p[0], p[1], 0])), x = b === a ? a[1] : b[0] - a[0] > 20 ? a[1] : a[1] + (b[1] - a[1]) * k, face = b[1] > a[1] ? 1 : -1; c.save(); c.translate(x, 300); c.scale(face, 1); oval(c, 0, 0, 52, 24); fill(c, ink('#cf9450')); oval(c, 50, 0, 23, 19); fill(c, ink('#cf9450')); oval(c, 72, 0, 7); fill(c, ink('#2b2530')); for (const q of [-1, 1]) { oval(c, 42, q * 18, 13, 7, q * 0.4); fill(c, ink('#93602f')); } line(c, [[-50, 0], [-80, Math.sin(t * 20) * 14]], 9, ink('#cf9450')); c.restore(); }
    // The cats, with paw prints.
    const big = Math.max(1, 0.56 / s);
    const label = (s, x, z, col) => { c.save(); c.translate(x, z); if (tall) c.rotate(-Math.PI / 2); c.scale(big, big); c.font = `900 22px ${SANS}`; const w0 = c.measureText(s).width + 18, y0 = -26 - 28 / big; round(c, -w0 / 2, y0 - 14, w0, 28, 8); fill(c, col); word(c, s, 0, y0 + 1, 22, '#2b2118', 900); c.restore(); };
    const fromAbove = (trail, fur, eyes, prints) => {
    const [a, b, k] = along(trail);
    c.fillStyle = prints;
    for (let q = 1; q < trail.length; q++) { const A = trail[q - 1], B = trail[q]; if (A[0] > now) break; const d = Math.hypot(B[1] - A[1], B[2] - A[2]), part = B[0] > now ? clamp((now - A[0]) / (B[0] - A[0] || 1), 0, 1) : 1; for (let u = 24; u < d * part; u += 42) { oval(c, A[1] + (B[1] - A[1]) * u / d, A[2] + (B[2] - A[2]) * u / d, 3.6); c.fill(); } }
    const kx = a[1] + (b[1] - a[1]) * k, kz = a[2] + (b[2] - a[2]) * k, turn = b === a || b[1] === a[1] && b[2] === a[2] ? 0.4 : Math.atan2(b[2] - a[2], b[1] - a[1]);
    c.save(); c.translate(kx, kz); c.rotate(turn); oval(c, 2, 5, 38, 20); fill(c, 'rgba(0,0,0,.3)'); line(c, [[-28, 0], [-52, 8], [-66, -4 + Math.sin(t * 9) * 6]], 8, fur); oval(c, 0, 0, 34, 17); fill(c, fur); oval(c, 32, 0, 17, 16); fill(c, fur); for (const q of [-1, 1]) { shape(c, [[24, q * 8], [26, q * 22], [38, q * 12]]); fill(c, fur); oval(c, 42, q * 6, 3.4, 3); fill(c, eyes); } c.restore();
    return [kx, kz];
    };
    const g = n.guest, coat = COATS[this.guest?.coat] || COATS[5];
    if (g?.trail.length && now >= g.trail[0][0]) {
      const [x, z] = fromAbove(g.trail, ink(coat.fur), ink(coat.stripe), 'rgba(255,226,190,.5)');
      label(this.guest?.name || 'VISITOR', x, z, '#f4c752');
    }
    const [mx, mz] = fromAbove(n.catTrail, '#15101e', '#d9ef6b', 'rgba(217,239,107,.5)');
    if (g) label(this.film?.host || 'YOU', mx, mz, '#dbe8ff');
    // Each crash blooms, and keeps its verdict.
    n.looks.forEach((l, q) => {
      if (now < l.on - 60) return;
      const age = (now - l.on + 60) / 60, x = l.x, z = l.y > FLOOR - 60 ? 300 : l.y > 600 ? 200 : 110, r = Math.min(1, age / 3);
      if (age < 9) { oval(c, x, z, 30 + r * 110); c.lineWidth = 5; c.strokeStyle = `rgba(255,236,170,${Math.max(0, 0.9 - age / 9)})`; c.stroke(); }
      c.save(); c.translate(x, z); if (tall) c.rotate(-Math.PI / 2); oval(c, 0, 0, 24); fill(c, '#fff3c4'); word(c, String(q + 1), 0, 1, 27, '#33202e', 900); c.restore();
    });
    c.restore();
    const mins = 240 + Math.floor(now / 60); word(c, this.film?.title || 'Your night, from the ceiling', w / 2, Math.max(30, h * 0.055), Math.min(24, w / 17), '#f4f7ff', 900); word(c, Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0') + ' AM', w / 2, Math.max(30, h * 0.055) + 27, 17, '#9fb6e8');
    const last = n.looks.filter((l) => now >= l.on && l.off > from).pop();
    if (last) caption(c, w, h, `${n.looks.indexOf(last) + 1}. ${(last.did || 'scratching around').replace(/^./, (x) => x.toUpperCase())}. Blamed: ${last.who === 'guest' ? this.guest?.name || 'the other cat' : last.who === 'cat' && this.film ? this.film.host : BLAMED[last.who]}`, last.who === 'cat' ? '#ffb39a' : '#ffe08a');
  }
  plan(c) {
    round(c, -14, -14, W + 28, 628, 12); fill(c, ink('#6b4034')); c.fillStyle = ink('#8c5742'); c.fillRect(0, 0, W, 600);
    for (let y = 50; y < 600; y += 50) { c.fillStyle = ink('#4f2f2f', 0.5); c.fillRect(0, y, W, 2.5); }
    oval(c, 790, 505, 190, 76); fill(c, ink('#a5404c')); oval(c, 790, 505, 160, 60); fill(c, ink('#eed2a0')); oval(c, 790, 505, 140, 51); fill(c, ink('#c0564f'));
    round(c, 50, 0, 280, 44, 5); fill(c, ink('#d9b48a')); round(c, 1500, 592, 130, 16, 3); fill(c, ink('#a46650'));
    oval(c, 1558, 300, 80, 56); fill(c, ink('#8a66a0')); oval(c, 225, 120, 56, 46); fill(c, ink('#b98a58')); oval(c, 225, 120, 42, 33); fill(c, ink('#e7d8dc')); oval(c, 404, 420, 36); fill(c, ink('#4b8fb0')); oval(c, 404, 420, 26); fill(c, ink('#c9dfe2'));
    round(c, 598, 40, 476, 372, 16); fill(c, ink('#7c4a34')); round(c, 608, 50, 448, 352, 12); fill(c, ink('#e9dfd2')); round(c, 946, 120, 96, 210, 26); fill(c, ink('#f7efe2')); oval(c, 992, 225, 33, 35); fill(c, ink('#4a2f3c')); oval(c, 984, 225, 25, 27); fill(c, ink('#dca07c'));
    round(c, 606, 50, 348, 352, 16); fill(c, ink('#4b7f87')); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) { round(c, 612 + i * 56, 58 + j * 57, 50, 50, 8); fill(c, ink(['#e3a85c', '#d0705a', '#87b9a8', '#e9d3a4'][(i * 3 + j) % 4], 0.45)); }
    oval(c, 786, 225, 150, 74); fill(c, ink('#ffffff', 0.08));
    round(c, 1066, 20, 130, 130, 7); fill(c, ink('#d09a65')); round(c, 1265, 20, 200, 140, 7); fill(c, ink('#8bbcb0'));
    round(c, 600, 6, 420, 56, 4); fill(c, ink('#e4b27c')); round(c, 1215, 6, 190, 56, 4); fill(c, ink('#e4b27c'));
  }
}
function caption(c, w, h, text, col) {
  const size = w < 520 ? 15 : 19, rows = [''];
  c.font = `800 ${size}px ${SANS}`;
  for (const bit of text.split(' ')) { const next = (rows[rows.length - 1] + ' ' + bit).trim(); if (c.measureText(next).width > w - 36 && rows[rows.length - 1]) rows.push(bit); else rows[rows.length - 1] = next; }
  rows.forEach((s, i) => word(c, s, w / 2, h - 28 - (rows.length - 1 - i) * size * 1.3, size, col));
}
export const BLAMED = { cat: 'the cat', dog: 'Biscuit', wind: 'the wind', house: 'this old house', guest: 'the other cat' };
