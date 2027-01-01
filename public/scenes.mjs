// The eighteen properties, each on a 960 by 640 sheet. `crop` is what the agent
// photographed: [centre x, centre y, width, turn]. `live` is where the year happens.
// S: t seconds, cut 0..1 front removed, live, s season (-1 before moving in), p 0..1
// through the season, good when the season pays, you the buyer's clothes.
import { INK, sin, cos, PI, TAU, min, max, abs, clamp, mix, ease, hash, shape, line, box, dot, oval, at, fade, within, down, sky, glow, words, cloud, tree, pine, flowers, person, baby, ghost, house, coat } from './brush.mjs';
import { more } from './scenes2.mjs';

const hump = (p, a = .2, b = .85) => ease((p - a) / .15) * (1 - ease((p - b) / .12)); // in, hold, out
const grass = (g, d, c = '#8fc27a') => shape(g, c, d);

export const scenes = {
  grave: {
    crop: [204, 266, 300], live: [540, 400, 680], indoors: true,
    draw(g, S) {
      const { t, s, p } = S, c = coat(S.look, 'gable');
      g.fillStyle = down(g, '#dfe7cf', '#b9cdb4', 0, 420); g.fillRect(-10, -10, 980, 660);
      for (let x = 20; x < 960; x += 48) line(g, 'rgba(90,120,90,.16)', `M${x} 0 L${x} 430`, 3);
      // night comes in from the right, where the agent did not point the camera
      const n = g.createLinearGradient(330, 0, 620, 0); n.addColorStop(0, 'rgba(38,40,84,0)'); n.addColorStop(1, 'rgba(38,40,84,.72)'); g.fillStyle = n; g.fillRect(330, 0, 640, 640);
      box(g, '#fffaf0', 560, 60, 200, 170, 3, 4); box(g, '#1f2a5a', 572, 72, 176, 146, 0, 3); dot(g, '#fff4c9', 690, 112, 24, 0); glow(g, '255,244,201', 690, 112, 70, .5);
      line(g, '#fffaf0', 'M660 72 L660 218 M572 145 L748 145', 6);
      shape(g, INK, 'M590 218 L596 160 L588 148 M596 172 L612 156 M594 190 L580 176', 0); line(g, INK, 'M594 218 L598 160 L586 140 M597 176 L616 154 M595 192 L580 172', 4);
      // floor: tiles, then turf
      box(g, '#f2e3c6', -10, 430, 980, 220, 0, 0);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) if ((r + i) % 2) box(g, '#c96f56', -20 + i * 50, 430 + r * 54, 50, 54, 0, 0);
      shape(g, '#5f8f62', 'M400 650 L392 560 L430 548 L424 496 L470 486 L462 440 L520 430 L970 430 L970 650 Z', 4);
      for (let i = 0; i < 44; i++) { const x = 440 + hash(i) * 510, y = 460 + hash(i + 50) * 170; line(g, '#41754c', `M${x} ${y} L${x - 4} ${y - 10} M${x} ${y} L${x + 4} ${y - 11}`, 2.4); }
      // lovely half
      box(g, '#fffaf0', 58, 120, 150, 128, 3, 4); box(g, '#bfe6ef', 70, 132, 126, 104, 0, 3); shape(g, '#9fd08c', 'M70 236 L70 200 Q110 176 150 200 Q176 186 196 204 L196 236 Z', 2); dot(g, '#ffe27a', 168, 156, 12, 0);
      line(g, '#fffaf0', 'M133 132 L133 236', 5); shape(g, '#e8596a', 'M50 110 L216 110 L212 142 Q196 156 180 142 Q160 158 140 142 Q120 158 100 142 Q80 156 56 142 Z', 3); for (const x of [78, 120, 160, 196]) dot(g, '#fff', x, 126, 3.4, 0);
      line(g, INK, 'M232 150 L344 150', 5); for (let i = 0; i < 4; i++) { line(g, INK, `M${246 + i * 28} 150 L${246 + i * 28} 166`, 2.4); dot(g, ['#d98a4a', '#c8703a', '#e8a05a', '#c8703a'][i], 246 + i * 28, 178, 11 + (i % 2) * 2, 2.6); }
      box(g, c.door, 226, 274, 128, 156, 4, 4); box(g, '#2f3a44', 222, 264, 136, 14, 2, 3); box(g, '#3b2c38', 242, 320, 96, 64, 4, 3); box(g, '#ffb14a', 250, 340, 80, 36, 3, 2); for (const x of [248, 276, 304, 332]) dot(g, '#f3e6c8', x, 297, 6, 2.2);
      shape(g, '#e8596a', 'M262 262 L258 232 Q282 216 306 232 L302 262 Z', 3); line(g, INK, 'M266 232 Q282 198 298 232', 3.4);
      for (let i = 0; i < 2; i++) { const q = (t * .3 + i * .5) % 1; fade(g, .5 - q * .5, () => dot(g, '#fff', 282 + sin(q * 6) * 8, 216 - q * 40, 7 + q * 9, 0)); }
      box(g, '#c98d5a', 52, 362, 152, 13, 2, 3.4); line(g, INK, 'M66 376 L62 452 M190 376 L194 452', 7); line(g, '#c98d5a', 'M66 376 L62 452 M190 376 L194 452', 3);
      shape(g, '#6f8fd0', 'M106 360 L100 330 L138 330 L132 360 Z', 3); flowers(g, 92, 330, 56, c.bloom, 6); oval(g, '#fff6e6', 168, 356, 17, 5, 0, 2.4); dot(g, '#e2a14a', 164, 347, 8, 2); dot(g, '#e2a14a', 174, 348, 7, 2);
      // fridge and the other residents
      box(g, '#f4f7f4', 388, 236, 92, 232, 9, 4); line(g, INK, 'M388 314 L480 314 M466 276 L466 300 M466 334 L466 366', 3.6); box(g, '#ffe27a', 404, 262, 24, 20, 0, 2);
      const stone = (x, y, k, name, turn = 0, kind = 0) => at(g, x, y, () => {
        oval(g, 'rgba(30,50,50,.35)', 4, 2, 48, 9, 0, 0);
        if (kind === 1) shape(g, '#aab3c4', 'M-10 0 L-10 -62 L-32 -62 L-32 -82 L-10 -82 L-10 -110 L10 -110 L10 -82 L32 -82 L32 -62 L10 -62 L10 0 Z', 3.6);
        else { shape(g, '#aab3c4', 'M-36 0 L-36 -64 Q-34 -100 0 -100 Q34 -100 36 -64 L36 0 Z', 3.6); line(g, 'rgba(255,255,255,.5)', 'M-28 -50 Q-28 -88 -6 -92', 4); words(g, 'RIP', 0, -62, 19); words(g, name, 0, -42, 12, INK, '400'); }
        shape(g, '#4f8a58', 'M-44 4 Q-36 -12 -26 0 Q-16 -14 -6 0 Q6 -12 16 0 Q26 -14 44 4 Z', 2);
      }, turn, k);
      line(g, INK, 'M490 414 L960 414 M490 438 L960 438', 4); for (let x = 496; x < 960; x += 21) { line(g, INK, `M${x} 446 L${x} 398`, 4); shape(g, INK, `M${x - 5} 400 L${x} 388 L${x + 5} 400 Z`, 0); }
      stone(520, 500, .8, 'Edith', -.07); stone(900, 498, .85, '', .05, 1); stone(770, 488, .7, 'Bernard', .04); stone(640, 548, 1, 'Harold', .03); stone(848, 590, 1.1, 'Mum', -.05); stone(440, 604, .9, 'Cook', -.1);
      shape(g, '#7a5a44', 'M664 590 L672 566 L770 566 L784 590 Z', 2.6); flowers(g, 690, 568, 60, ['#fff', '#e8596a'], 5);
      at(g, 898, 405, () => { shape(g, INK, 'M-22 2 Q-10 -24 8 -18 L20 -12 L8 -8 Q6 6 -8 6 Z', 0); dot(g, '#fff', 6, -13, 2, 0); });
      for (let i = 0; i < 4; i++) oval(g, 'rgba(226,236,255,.2)', 520 + i * 130 + sin(t * .4 + i) * 30, 600 - (i % 2) * 90, 130, 18, 0, 0);
      const k = S.live ? 1 : .8;
      ghost(g, 560, 340, 1.1 * k, t, .85); ghost(g, 812, 350, 1.3 * k, t + 2, .8, -1);
      if (!S.live) return;
      const a = ease(p * 4);
      if (s === 0) { person(g, 330, 560, t, p < .25 ? 'walk' : 'hold', { s: 1.9, ...S.you }); for (let i = 0; i < 5; i++) fade(g, clamp(p * 9 - i - 1), () => flowers(g, 500 + i * 84, 560 + (i % 2) * 50, 60, ['#e8596a', '#fff', '#f6b73c'], 6)); ghost(g, 700, 420, 1.2, t, .9 * a); }
      if (s === 1) { person(g, 340, 566, t, 'hold', { s: 1.9, ...S.you }); person(g, 470, 566, t, 'cheer', { s: 2, coat: '#2c2230', hair: '#d8d2cc', flip: true }); box(g, '#dfe4ea', 250, 236, 46, 32, 6, 3); glow(g, '255,240,170', 273, 250, 90, .5 + sin(t * 6) * .2); }
      if (s === 2) { const q = (t * .5) % 2, x = q < 1 ? mix(560, 760, q) : mix(760, 560, q - 1), f = q % 1; baby(g, x, 420 - sin(f * PI) * 130, t, 2.2, true); ghost(g, 530, 430, 1.5, t, .95); ghost(g, 792, 430, 1.5, t + 1, .95, -1); ghost(g, 660, 520, 1.1, t + 2, .8); person(g, 330, 570, t, 'cheer', { s: 1.9, ...S.you }); }
      if (s === 3) { ghost(g, 560, 450, 1.5, t, .95); at(g, 610, 560 - a * 30, () => { box(g, '#8a5a3c', -40, -30, 80, 34, 3, 3); glow(g, '255,235,160', 0, -36, 80, a); for (let i = 0; i < 6; i++) line(g, '#dfe6f2', `M${-28 + i * 11} -28 L${-32 + i * 13} -62`, 5); }); person(g, 400, 570, t, 'cheer', { s: 1.9, ...S.you }); baby(g, 320, 580, t, 2, true); }
    },
  },

  fall: {
    crop: [478, 318, 208], live: [480, 356, 640],
    draw(g, S) {
      const { t, s, p } = S, ice = s === 3, run = ice ? 0 : t;
      sky(g, ice ? '#c9dcec' : '#9fd6ea', ice ? '#eaf2f7' : '#dff2e6');
      cloud(g, 120, 70, 1); cloud(g, 850, 54, .8);
      shape(g, ice ? '#a9b4bd' : '#8f8578', 'M-20 150 L210 120 L300 660 L-20 660 Z'); shape(g, ice ? '#a9b4bd' : '#8f8578', 'M980 140 L750 116 L660 660 L980 660 Z');
      shape(g, 'rgba(0,0,0,.14)', 'M40 200 L150 180 L190 330 L90 360 Z M20 430 L180 410 L210 520 L60 560 Z M800 190 L920 200 L900 330 L780 310 Z M760 430 L900 420 L930 560 L730 570 Z', 0);
      for (const [x, k] of [[40, 1], [110, 1.25], [180, .9], [790, .95], [862, 1.3], [930, 1]]) pine(g, x, 146, k, ice ? '#6f9a98' : '#3f7a66');
      shape(g, ice ? '#dcedf6' : '#6fc1dc', 'M196 122 Q480 84 764 118 L740 168 Q480 130 220 172 Z', 3);
      shape(g, ice ? '#e4f2fa' : '#8fd3e8', 'M214 150 Q480 112 746 150 L690 660 L262 660 Z', 3);
      for (let i = 0; i < 30; i++) {
        const x = 232 + i * 17, y = ((hash(i) * 600 + run * (260 + hash(i + 9) * 160)) % 620) + 130, e = (x - 480) * .0016;
        line(g, i % 3 ? 'rgba(255,255,255,.75)' : ice ? '#b6d6e8' : '#57b2d3', `M${x - e * (y - 130)} ${y} L${x - e * (y - 40)} ${min(660, y + 60 + hash(i + 3) * 60)}`, 4 + hash(i) * 4);
      }
      // the ledge, and the cottage on it
      shape(g, ice ? '#98a5b0' : '#7d7368', 'M322 408 Q480 392 640 410 L606 470 L548 452 L500 500 L440 458 L376 476 Z'); shape(g, ice ? '#f4fafd' : '#7fb56a', 'M318 410 Q480 388 644 410 Q600 426 560 416 Q480 428 400 416 Q350 426 318 410 Z', 2.6);
      house(g, 480, 410, .95, coat(S.look, 'gable', { nosmoke: ice }), S);
      if (S.cut < .5) { flowers(g, 352, 412, 36, ['#e8596a', '#fff'], 5); flowers(g, 582, 412, 36, ['#f6b73c', '#fff'], 5); }
      // water that has not noticed the house
      const spill = (x, w) => { shape(g, ice ? 'rgba(232,246,253,.92)' : 'rgba(150,218,238,.86)', `M${x} 270 Q${x + w / 2} 258 ${x + w} 270 L${x + w + 8} 660 L${x - 8} 660 Z`, 2.4, '#4a93b3'); for (let i = 0; i < 4; i++) { const y = ((run * 300 + i * 97) % 380) + 272; line(g, '#fff', `M${x + 6 + i * (w - 10) / 4} ${y} L${x + 5 + i * (w - 10) / 4} ${min(655, y + 40)}`, 4); } };
      spill(330, 34); spill(604, 36);
      for (let i = 0; i < 9; i++) dot(g, `rgba(255,255,255,${ice ? .9 : .8})`, 262 + i * 54, 636 + sin(run * 3 + i * 2) * 8, 34 + hash(i) * 20, 0);
      if (ice) for (let i = 0; i < 14; i++) shape(g, '#eaf7fd', `M${382 + i * 15} 268 L${390 + i * 15} 268 L${386 + i * 15} ${288 + hash(i) * 24} Z`, 1.6, '#6fa8c4');
      if (s === 0) { const q = hump(p, .15); at(g, mix(620, 470, ease((p - .15) * 3)), 398 - sin(clamp((p - .15) * 3) * PI) * 50, () => { shape(g, '#8fa3c8', 'M-26 0 Q0 -18 22 0 L36 -11 L36 11 L22 0 Q0 17 -26 0 Z', 2.6); dot(g, INK, -15, -3, 2.4, 0); dot(g, '#e8899a', 2, 2, 2.4, 0); }, sin(t * 16) * .2 * q, 1); }
      if (s === 1) at(g, 674, 346, () => { at(g, 0, 0, () => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(g, '#8a5a3c', `M0 0 L${cos(a) * 52} ${sin(a) * 52}`, 7); box(g, '#c98d5a', cos(a) * 52 - 9, sin(a) * 52 - 9, 18, 18, 2, 2.4); } g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.strokeStyle = '#8a5a3c'; g.lineWidth = 6; g.stroke(); }, t * 1.6); dot(g, '#f6b73c', 0, 0, 10, 3); if (p > .25) for (let i = 0; i < 4; i++) at(g, 50 + i * 30, -60 - i * 16 + sin(t * 4 + i) * 4, () => { glow(g, '255,230,120', 0, 0, 34, .9); dot(g, '#ffe27a', 0, 0, 9, 2.4); box(g, '#8a8f9c', -4, 8, 8, 6, 1, 1.6); }); });
      if (s === 2) for (let i = 0; i < 9; i++) { const u = clamp(p * 10 - i * .6); if (u > 0) at(g, 396 + (i % 5) * 42, 310 + floorOf(i, 5) * 74 - u * 8, () => { shape(g, ['#e8596a', '#f6b73c', '#6f8fd0', '#5f9a5b'][i % 4], 'M-18 0 Q-16 -18 0 -19 Q16 -18 18 0 Q9 -6 0 0 Q-9 -6 -18 0 Z', 2); line(g, INK, 'M0 -1 L0 15 Q0 20 5 18', 2); }, sin(t * 2 + i) * .15, u); }
      if (s === 3 && S.live) for (let i = 0; i < 5; i++) { const x = 690 + i * 42; if (!i) { box(g, '#c98d5a', 660, 540, 240, 14, 2, 3.4); line(g, INK, 'M690 554 L690 660 M870 554 L870 660', 7); } person(g, x, 540, t + i, 'cheer', { s: 1.1, coat: ['#6f8fd0', '#5f9a5b', '#f6b73c', '#c86aa8', '#e5533d'][i], skin: i % 3 }); if ((t * 2 + i * 3) % 5 < .2) glow(g, '255,255,255', x, 490, 60, 1); }
    },
  },

  tram: {
    crop: [481, 352, 218], live: [480, 380, 680],
    draw(g, S) {
      const { t, s, p } = S, c = coat(S.look, 'hip'), go = S.live ? t * 90 : t * 26, cut = S.cut || 0;
      sky(g, '#a9d9ea', '#f7e9cf', 420); cloud(g, 210, 76, .9); cloud(g, 760, 60, 1.1);
      const wrap = (x, w) => ((x % w) + w) % w - 190;
      for (let i = 0; i < 7; i++) { // the street goes by
        const w = 1330, x = wrap(i * 190 - go, w), h = 190 + hash(i) * 110;
        box(g, ['#e6a98a', '#d9c3a0', '#a9bfc9', '#e3c08a', '#c9a7b8', '#b7c9a8', '#dcae9e'][i], x, 470 - h, 182, h + 10, 0, 3);
        shape(g, '#8a5a50', `M${x - 6} ${470 - h} L${x + 22} ${440 - h} L${x + 160} ${440 - h} L${x + 188} ${470 - h} Z`);
        for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) box(g, b + a > 2 ? '#ffe7a0' : '#d9eef2', x + 20 + a * 54, 490 - h + b * 62, 32, 42, 1, 2.4);
        box(g, ['#c8573f', '#3f8f8a', '#5b6b8c'][i % 3], x + 14, 420, 152, 16, 0, 2.6);
      }
      box(g, '#9b9aa5', -20, 470, 1000, 190, 0, 3); box(g, '#c9c3bd', -20, 470, 1000, 22, 0, 2.6);
      line(g, '#5d5b69', 'M-10 556 L970 556 M-10 588 L970 588', 5); for (let i = 0; i < 24; i++) line(g, '#7e7c8a', `M${wrap(i * 50 - go * 1.3, 1200)} 560 L${wrap(i * 50 - go * 1.3, 1200) - 14} 586`, 4);
      line(g, INK, 'M-10 196 L970 196', 3);
      const car = (x, home) => {
        box(g, '#3b3a46', x + 12, 520, 276, 24, 4, 3); for (const w of [56, 96, 204, 244]) { dot(g, '#50505e', x + w, 544, 18, 3.4); at(g, x + w, 544, () => line(g, '#c9c9d4', 'M-11 0 L11 0 M0 -11 L0 11', 3), go * .06); }
        shape(g, '#d8483c', `M${x + 4} 524 L${x + 4} 278 Q${x + 6} 250 ${x + 32} 248 L${x + 268} 248 Q${x + 294} 250 ${x + 296} 278 L${x + 296} 524 Z`, 4);
        box(g, '#fff2d8', x + 4, 290, 292, 130, 0, 3); box(g, '#f3c64e', x + 4, 420, 292, 9, 0, 2);
        shape(g, '#8c2f2c', `M${x + 14} 250 Q${x + 20} 230 ${x + 44} 230 L${x + 256} 230 Q${x + 280} 230 ${x + 286} 250 Z`, 3);
        if (!home) {
          for (const w of [20, 88, 156, 224]) { box(g, '#bfe3ee', x + w, 304, 56, 78, 7, 3); const q = hash(x + w); if (q > .25) { shape(g, ['#6f8fd0', '#5f9a5b', '#c86aa8'][w % 3], `M${x + w + 12} 382 Q${x + w + 12} 356 ${x + w + 28} 354 Q${x + w + 44} 356 ${x + w + 44} 382 Z`, 2.4); dot(g, ['#f0c19a', '#8a5a3c', '#b97a56'][w % 3], x + w + 28, 344, 12, 2.6); shape(g, '#3b2c38', `M${x + w + 15} 344 Q${x + w + 16} 328 ${x + w + 29} 329 Q${x + w + 42} 330 ${x + w + 41} 343 Q${x + w + 28} 336 ${x + w + 15} 344 Z`, 0); } }
          words(g, 'CITY TRAMS', x + 150, 474, 25, '#fff2d8');
        }
      };
      box(g, '#50505e', 306, 500, 24, 12, 2, 3); box(g, '#50505e', 630, 500, 24, 12, 2, 3);
      car(8); car(652); car(330, true);
      line(g, INK, 'M480 230 L452 212 L480 196 L508 212 Z', 4);
      // number nine's middle carriage, with curtains
      if (cut > 0) {
        box(g, '#f3cfb0', 342, 262, 276, 250, 4, 3); box(g, '#9a6b48', 342, 500, 276, 14, 0, 3); line(g, INK, 'M342 286 L618 286', 3); for (const x of [380, 440, 500, 560]) { line(g, INK, `M${x + sin(t * 3 + x) * 5} 310 L${x} 286`, 2.4); dot(g, null, x + sin(t * 3 + x) * 5, 318, 8, 3.4, '#fff'); }
        box(g, '#8a5a3c', 352, 452, 8, 48, 1, 2.4); box(g, '#fff6e6', 356, 468, 88, 20, 4, 3); box(g, c.door, 384, 462, 62, 24, 4, 3); box(g, '#fff', 358, 460, 24, 13, 3, 2.4);
        box(g, '#7aa39a', 548, 448, 54, 52, 2, 3); box(g, '#ffb34d', 560, 462, 28, 22, 2, 2.4); box(g, '#8a8f9c', 560, 434, 26, 14, 3, 2.6); line(g, INK, 'M540 388 L606 388', 3); for (const x of [548, 566, 584]) box(g, '#e8596a', x, 374, 11, 14, 1, 2);
        box(g, '#bfe3ee', 372, 330, 52, 50, 4, 3);
      }
      if (cut < 1) {
        g.save(); g.beginPath(); g.rect(330 + 300 * cut, 200, 310, 330); g.clip();
        box(g, c.wall, 342, 290, 276, 222, 0, 3); for (let y = 430; y < 512; y += 18) line(g, 'rgba(70,40,40,.16)', `M344 ${y} L616 ${y}`, 2.4);
        for (const x of [362, 538]) { box(g, '#fffaf0', x - 6, 306, 70, 84, 4, 3); box(g, '#ffe9a8', x, 312, 58, 72, 2, 2.6); shape(g, '#fff', `M${x} 312 L${x + 27} 312 Q${x + 22} 352 ${x} 362 Z M${x + 58} 312 L${x + 31} 312 Q${x + 36} 352 ${x + 58} 362 Z`, 2.2); flowers(g, x - 6, 396, 70, c.bloom, 8); box(g, '#9a5b3c', x - 8, 394, 74, 14, 2, 3); }
        shape(g, '#fffaf0', 'M444 512 L444 334 Q480 300 516 334 L516 512 Z', 3.4); shape(g, c.door, 'M452 512 L452 342 Q480 316 508 342 L508 512 Z', 3); box(g, '#cfeaf0', 464, 348, 32, 38, 8, 3); dot(g, '#f3c64e', 499, 436, 4.5, 2); words(g, '9B', 480, 416, 20, '#fffaf0');
        for (let i = 0; i < 15; i++) { const a = PI + PI * i / 14; dot(g, i % 3 ? '#4f9152' : c.bloom[0], 480 + cos(a) * 47, 340 + sin(a) * 36, i % 3 ? 9 : 7, 2); }
        g.restore();
      }
      box(g, '#fff8e8', 430, 230, 100, 27, 3, 3); words(g, '9  TOWN', 480, 249, 16);
      if (!S.live) return;
      const rider = (x, i, act = 'stand') => person(g, x, 500, t + i, act, { s: 1.5, coat: ['#6f8fd0', '#5f9a5b', '#c86aa8', '#f6b73c', '#50505e'][i % 5], skin: i % 3, hair: ['#2c2230', '#c98d5a', '#d8d2cc'][i % 3], flip: i % 2 > 0 });
      if (s === 0) { person(g, p < .4 ? 428 : 390, p < .4 ? 462 : 464, t, p < .4 ? 'sleep' : 'panic', { s: 1.4, ...S.you }); rider(mix(640, 470, ease(p * 3)), 4, 'hold'); baby(g, 530, 502, t, 1.4); }
      if (s === 1) { person(g, 560, 500, t, 'cheer', { s: 1.5, ...S.you }); for (let i = 0; i < 4; i++) { rider(372 + i * 40, i, 'hold'); oval(g, '#fff', 386 + i * 40, 466, 11, 4, 0, 2); dot(g, '#f6b73c', 386 + i * 40, 463, 4, 1.4); } }
      if (s === 2) { person(g, 450, 500, t, 'panic', { s: 1.5, ...S.you }); baby(g, 400, 462, t, 1.3); at(g, 700 - p * 60, 500, () => { shape(g, '#fff', 'M-46 -34 L50 -34 Q46 0 20 0 L-18 0 Q-44 0 -46 -34 Z', 3.4); dot(g, '#dff4fb', -20, -42, 9, 2); dot(g, '#dff4fb', 4, -46, 12, 2); }); }
      if (s === 3) { person(g, 470, 500, t, 'cheer', { s: 1.5, ...S.you }); baby(g, 530, 500, t, 1.5, true); rider(370, 1); rider(410, 3); words(g, 'NO FARE', 480, 330, 18 + sin(t * 4) * 2, '#c8402f'); }
    },
  },

  doll: {
    crop: [400, 332, 196], live: [480, 330, 760], out: [3], indoors: true,
    draw(g, S) {
      const { t, s, p } = S, c = coat(S.look, 'mansard');
      g.fillStyle = down(g, '#e9d3e3', '#f6e3cf', 0, 430); g.fillRect(-20, -20, 1000, 680);
      for (let y = 20; y < 420; y += 58) for (let x = (y / 58 | 0) % 2 * 38; x < 960; x += 76) { dot(g, 'rgba(200,110,150,.24)', x, y, 8, 0); }
      box(g, '#c98d5a', -20, 424, 1000, 240, 0, 4); for (const y of [478, 540, 606]) line(g, 'rgba(90,50,30,.3)', `M-10 ${y} L970 ${y + 6}`, 3);
      shape(g, '#7fb0c8', 'M180 446 L640 440 L700 596 L110 604 Z', 3.4); shape(g, null, 'M206 458 L622 452 L668 580 L146 588 Z', 4, '#fff4dc');
      // pencil, cotton reel, teacup: the neighbours
      at(g, 236, 620, () => { box(g, '#f6b73c', -140, -12, 220, 22, 2, 3.4); shape(g, '#f3d9b0', 'M80 -12 L116 -1 L80 10 Z', 3); shape(g, INK, 'M104 -5 L116 -1 L104 3 Z', 0); box(g, '#e8899a', -160, -12, 24, 22, 6, 3); }, -.06);
      at(g, 130, 470, () => { box(g, '#e8596a', -34, -76, 68, 62, 4, 3); for (let y = -68; y < -18; y += 11) line(g, 'rgba(80,0,20,.3)', `M-33 ${y} L33 ${y + 4}`, 2.6); oval(g, '#e3b98a', 0, -78, 44, 12, 0, 3); oval(g, '#3b2c38', 0, -78, 11, 3.6, 0, 0); oval(g, '#e3b98a', 0, -12, 44, 13, 0, 3); });
      const wake = s === 0 ? ease((p - .15) * 4) * (1 - ease((p - .8) * 6)) : 0;
      const sit = s === 2;
      house(g, 400, 428 + (sit ? sin(t * 2) * 1 : 0), .92, { ...c, nosmoke: true, noroof: wake > .02 && S.cut < .5 }, S);
      if (wake > .02) at(g, 400 + wake * 30, 290 - wake * 90, () => shape(g, c.roof, 'M-112 0 L-88 -64 L88 -64 L112 0 Z', 3), wake * .3, .92);
      line(g, '#f3c64e', 'M308 380 L300 380 M308 320 L300 320', 7);
      // the cat
      const cat = (x, y, k, tip = 0) => at(g, x, y, () => {
        const fur = '#e79a4f', look = clamp(sin(t * .7) * 1.4, -1, 1) * 6, wink = (t % 4.2) < .14 ? .1 : 1;
        shape(g, fur, 'M-120 120 Q-170 330 -110 420 L210 420 Q260 260 150 110 Z', 5);
        for (const d of ['M150 190 Q190 200 206 232', 'M158 236 Q196 248 214 280', 'M160 286 Q196 298 216 326']) line(g, '#b8642c', d, 12);
        shape(g, fur, 'M-150 -60 L-142 -190 L-66 -128 Q0 -146 66 -128 L142 -190 L150 -60 Q176 120 0 132 Q-176 120 -150 -60 Z', 5);
        shape(g, '#f7b7b0', 'M-130 -112 L-127 -158 L-92 -128 Z M130 -112 L127 -158 L92 -128 Z', 2.4);
        line(g, '#b8642c', 'M-26 -128 L-20 -84 M0 -132 L0 -78 M26 -128 L20 -84 M-146 6 L-104 10 M-142 34 L-104 30 M146 6 L104 10 M142 34 L104 30', 11);
        for (const e of [-62, 62]) { oval(g, '#d9ef7a', e, -24, 34, 34 * wink, 0, 4.4); if (wink > .5) { oval(g, INK, e + look - 8, -20, 11, 27, 0, 0); dot(g, '#fff', e + look - 12, -32, 5, 0); } }
        shape(g, '#fff0dc', 'M-52 42 Q-58 96 0 102 Q58 96 52 42 Q26 22 0 40 Q-26 22 -52 42 Z', 3); shape(g, '#e8899a', 'M-14 30 L14 30 L0 46 Z', 3); line(g, INK, 'M0 46 L0 60 Q-16 78 -32 64 M0 60 Q16 78 32 64', 4);
        line(g, '#fffaf0', 'M-60 52 L-176 34 M-60 64 L-178 72 M60 52 L176 34 M60 64 L178 72', 3.4);
      }, tip, k);
      if (sit) { cat(410, 176, .56); shape(g, '#e79a4f', 'M500 340 Q640 330 640 440 Q630 470 606 452 Q606 380 500 392 Z', 4); } else cat(764, 300 - wake * 20, 1, -.05);
      if (!sit) { const q = wake, x = mix(590, 500, q), y = mix(500, 210, q); shape(g, '#e79a4f', `M800 560 Q700 ${y + 80} ${x + 40} ${y + 36} Q${x - 24} ${y + 42} ${x - 20} ${y} Q${x - 16} ${y - 34} ${x + 40} ${y - 26} Q760 ${mix(470, 300, q)} 860 480 Z`, 5); line(g, INK, `M${x - 8} ${y + 14} L${x + 8} ${y + 16} M${x - 6} ${y - 4} L${x + 10} ${y - 2}`, 4); }
      if (s === 1) fade(g, ease(p * 5), () => at(g, 250, 520, () => { box(g, '#fffdf2', -44, -30, 88, 54, 2, 3); words(g, 'TOTAL', 0, -8, 15); words(g, '4¢', 0, 16, 24, '#2f8a55'); }, -.08));
      if (s === 3) { const q = ease(p * 4); at(g, mix(-60, 236, q), 560, () => { dot(g, '#e0ad68', 0, -50, 58, 4); for (let i = 0; i < 9; i++) dot(g, '#8a5a3c', cos(i * 2.4) * (12 + i * 4), -50 + sin(i * 2.4) * (12 + i * 4), 4, 0); }, q * 6); person(g, 320, 590, t, 'cheer', { s: 1.1, ...S.you }); }
    },
  },

  plain: {
    crop: [468, 356, 236], live: [480, 380, 680], out: [0, 1],
    draw(g, S) {
      const { t, s, p } = S, c = coat(S.look, 'gable');
      sky(g, s === 3 ? '#c4d6e4' : '#a9dcef', '#eef7e8'); cloud(g, 150 + t * 3 % 200, 96, 1); cloud(g, 720 + t * 2 % 200, 74, 1.2);
      grass(g, 'M-20 420 Q240 360 480 410 Q720 360 980 412 L980 660 L-20 660 Z', s === 3 ? '#dfe9ec' : '#a5d08c');
      // neighbours, who are also fine
      house(g, 90, 440, .62, coat(S.look + 1, 'hip')); house(g, 868, 440, .62, coat(S.look + 2, 'hip'));
      grass(g, 'M-20 462 Q480 440 980 462 L980 660 L-20 660 Z', s === 3 ? '#f0f5f6' : '#8fc27a');
      for (let x = -10; x < 970; x += 34) if (x < 420 || x > 520) { box(g, '#fff', x, 514, 20, 44, 2, 2.6); } line(g, '#fff', 'M-10 528 L410 528 M530 528 L970 528', 6);
      shape(g, '#e3d2b4', 'M440 470 L500 470 L540 600 L400 600 Z', 3); box(g, '#9b9aa5', -20, 592, 1000, 60, 0, 3); line(g, '#fff', 'M20 622 L100 622 M180 622 L260 622 M340 622 L420 622 M500 622 L580 622 M660 622 L740 622 M820 622 L900 622', 5);
      tree(g, 262, 474, 1.15, s === 2 ? '#e0913f' : s === 3 ? '#cfdde0' : undefined);
      box(g, '#a9825c', 690, 396, 96, 78, 0, 3); shape(g, '#6b7a5c', 'M680 398 L738 362 L796 398 Z'); box(g, '#7a5a40', 722, 420, 32, 54, 0, 3);
      house(g, 470, 470, 1.05, c, S);
      if (S.cut < .5 && s < 0) { flowers(g, 350, 476, 60, c.bloom, 7); flowers(g, 530, 476, 60, c.bloom, 7); }
      box(g, '#c8402f', 560, 500, 30, 18, 6, 3); line(g, INK, 'M575 518 L575 556', 5);
      at(g, 642, 560, () => { shape(g, '#5d5b69', 'M-22 0 Q-26 -28 -6 -30 Q8 -32 14 -20 L22 0 Z', 2.6); dot(g, '#5d5b69', 20, -30, 11, 2.6); shape(g, '#5d5b69', 'M12 -38 L14 -50 L22 -41 L29 -49 L30 -36 Z', 2.4); line(g, '#5d5b69', `M-20 -6 Q-42 -8 ${-40 + sin(t * 2) * 5} -30`, 6); dot(g, '#f6d06a', 17, -31, 1.8, 0); dot(g, '#f6d06a', 25, -31, 1.8, 0); }); // a cat, ordinary size
      if (s === 0) { line(g, '#8a5a3c', 'M590 472 L574 300 M612 472 L592 300', 5); for (let y = 310; y < 470; y += 24) line(g, '#8a5a3c', `M${575 + (y - 300) * .1} ${y} L${593 + (y - 300) * .12} ${y}`, 4); person(g, 586, 352, t, 'hold', { s: 1, ...S.you }); }
      if (s === 1 || s < 0) at(g, s < 0 ? 250 : 180 + ((t * 60) % 560), 556, () => { box(g, '#d8483c', 16, -24, 44, 20, 5, 3); dot(g, INK, 24, -3, 7, 2); dot(g, INK, 52, -3, 7, 2); line(g, INK, 'M18 -18 L-4 -44', 4); person(g, -12, 0, t, 'walk', { s: 1.15, coat: s < 0 ? '#6f8fd0' : undefined, ...(s < 0 ? {} : S.you) }); });
      if (s === 2) fade(g, ease(p * 4), () => at(g, 700, 556, () => { person(g, 0, 0, t, 'cheer', { s: 1.2, coat: '#3f6fa8' }); words(g, 'FINE', 0, -74, 20, '#2f8a55'); }));
    },
  },

  flip: {
    crop: [480, 282, 226, PI], live: [480, 290, 760],
    draw(g, S) {
      const { t, s, p } = S, c = coat(S.look, 'hip', { nosmoke: true });
      sky(g, '#a4d8ec', '#f5ecd2'); cloud(g, 130, 120, 1); cloud(g, 820, 170, 1.1);
      grass(g, 'M-20 500 Q240 450 480 486 Q740 450 980 500 L980 660 L-20 660 Z'); tree(g, 110, 530, 1.3); tree(g, 856, 528, 1.5);
      // the cellar, now the roof garden
      shape(g, '#8a7a6a', 'M366 190 L356 118 L606 118 L594 190 Z'); for (let i = 0; i < 9; i++) box(g, i % 2 ? '#9c8c7a' : '#7d6d5e', 368 + (i % 5) * 46, 128 + floorOf(i, 5) * 28, 34, 20, 3, 2);
      shape(g, s === 3 ? '#f4fafd' : '#8fc27a', 'M340 120 Q400 100 480 104 Q560 100 622 120 Q600 134 560 126 Q480 138 410 126 Q370 134 340 120 Z');
      const k = 1.22;
      house(g, 480, 196, k, c, { ...S, away: true }, PI);
      line(g, INK, 'M400 436 L380 492 M560 436 L580 492', 8); line(g, '#c98d5a', 'M400 436 L380 492 M560 436 L580 492', 4);
      shape(g, '#7aae68', 'M380 492 Q440 470 480 484 Q530 472 590 494 L590 508 L380 508 Z', 2.6);
      box(g, '#c8402f', 556, 82, 28, 17, 6, 3); line(g, INK, 'M570 99 L570 116', 5); flowers(g, 352, 116, 70, c.bloom, 7);
      // a postman, thinking
      person(g, 760, 528, t, 'stand', { s: 1.5, coat: '#3f6fa8', flip: true }); box(g, '#9a5b3c', 768, 488, 22, 18, 3, 2.4); words(g, '?', 760, 442, 30 + sin(t * 2) * 2, INK);
      box(g, '#fffdf2', 234, 470, 104, 48, 3, 3); line(g, INK, 'M286 518 L286 556', 6); words(g, 'FOR SALE', 286, 500, 17);
      if (!S.live) return;
      // indoors they stand on what used to be the ceilings
      const a = p < .22 ? 'walk' : S.good ? 'cheer' : 'panic', o = { s: 1.15, ...S.you };
      if (s === 0) { person(g, 430, 376, t, 'panic', o); baby(g, 540, 378, t, 1.1); for (let i = 0; i < 3; i++) person(g, 620 + i * 42 + p * 90, 524, t + i, 'walk', { s: 1.3, coat: '#3a4a6b', hair: ['#c98d5a', '#2c2230', '#d8d2cc'][i] }); }
      if (s === 1) { for (let i = 0; i < 5; i++) person(g, 390 + i * 42, 106, t + i * .7, i % 2 ? 'cheer' : 'hold', { s: 1, coat: ['#e8596a', '#f6b73c', '#6f8fd0', '#c86aa8', '#5f9a5b'][i], skin: i % 3 }); line(g, INK, 'M360 64 Q480 90 606 62', 2); for (let i = 0; i < 8; i++) dot(g, ['#ffe27a', '#f08bb0', '#9fdcf2'][i % 3], 372 + i * 32, 70 + sin(i * .44) * 10, 6, 2); person(g, 430, 376, t, 'cheer', o); }
      if (s === 2) { const q = clamp((p - .25) * 4); person(g, mix(540, 560, q), mix(214, 284, q * q), t, q < .05 ? 'sleep' : q < 1 ? 'panic' : 'stand', o); baby(g, 430, 376, t, 1.1, q > .9); }
      if (s === 3) { person(g, 430, 376, t, a, o); baby(g, 520, 376, t, 1.1, true); }
    },
  },
  ...more,
};
function floorOf(i, n) { return Math.floor(i / n); }

// Shows part of a property in a rectangle of the page, filling it edge to edge.
export function show(g, key, S, cam, x, y, w, h) {
  const sc = scenes[key], [cx, cy, cw, turn = 0, tall = 1] = cam, k = max(w / cw, h / (cw / 1.5) * tall);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x + w / 2, y + h / 2); if (turn) g.rotate(turn); g.scale(k, k); g.translate(-cx, -cy);
  sc.draw(g, { t: 0, cut: 0, s: -1, p: 0, look: 1, out: sc.out?.includes(S.s), ...S });
  g.restore();
}
// Like show, but never looks past the edge of the sheet.
export function inside(cam, w, h) {
  const r = w / h, [cx, cy, cw] = cam;
  let vh = min(640, cw / 1.5 * (r < 1.2 ? 1.16 : 1)), vw = vh * r;
  if (vw > 960) { vw = 960; vh = vw / r; }
  return [clamp(cx, vw / 2, 960 - vw / 2), clamp(cy, vh / 2, 640 - vh / 2), vw, 0, r / 1.5];
}
// The flattering light in which every estate agent lives.
export function flatter(g, x, y, w, h, a = 1) {
  fade(g, a, () => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const f = g.createLinearGradient(x, y, x + w * .3, y + h); f.addColorStop(0, 'rgba(255,222,140,.42)'); f.addColorStop(.6, 'rgba(255,190,140,.10)'); f.addColorStop(1, 'rgba(255,140,120,.16)');
    g.fillStyle = f; g.fillRect(x, y, w, h); glow(g, '255,248,214', x + w * .1, y + h * .06, h * .8, .7);
    g.restore();
  });
}
