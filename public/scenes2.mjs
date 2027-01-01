// Twelve more properties. See scenes.mjs for what the numbers mean.
import { INK, sin, cos, PI, TAU, min, max, abs, clamp, mix, ease, hash, shape, line, box, dot, oval, at, fade, within, down, sky, glow, words, cloud, tree, pine, flowers, person, baby, house, household, coat } from './brush.mjs';

const lava = (g, x, y, r, t) => { glow(g, '255,150,50', x, y, r * 2, .8); dot(g, '#ff7a33', x, y, r, 2.6); dot(g, '#ffd25e', x - r * .2, y - r * .2, r * .5, 0); };
const crowd = ['#6f8fd0', '#5f9a5b', '#f6b73c', '#c86aa8', '#e5533d', '#50505e'];

export const more = {
  moon: {
    crop: [480, 332, 220], live: [480, 350, 700], out: [1], indoors: true,
    draw(g, S) {
      const { t, s, p } = S;
      sky(g, '#131233', '#2c2a63');
      for (let i = 0; i < 80; i++) dot(g, i % 7 ? '#fff' : '#ffe9a8', hash(i) * 960, hash(i + 90) * 430, 1.2 + hash(i + 5) * 1.8 + (sin(t * 2 + i) > .9 ? 1.4 : 0), 0);
      at(g, 170, 130, () => { glow(g, '120,190,255', 0, 0, 130, .6); dot(g, '#4f9fe0', 0, 0, 62, 4); shape(g, '#7cc07a', 'M-44 -28 Q-20 -50 0 -38 Q-4 -16 -22 -14 Q-20 4 -38 2 Q-54 -12 -44 -28 Z M10 -8 Q34 -24 50 -6 Q48 24 26 42 Q12 34 16 16 Q2 8 10 -8 Z', 2.4); line(g, 'rgba(255,255,255,.8)', 'M-30 24 Q-10 32 8 24 M14 -42 Q30 -42 40 -30', 7); });
      shape(g, '#b9b7cc', 'M-20 420 Q160 374 330 420 Q480 396 640 420 Q820 370 980 424 L980 660 L-20 660 Z', 4); shape(g, '#d8d6e6', 'M-20 470 Q240 410 480 428 Q740 410 980 476 L980 660 L-20 660 Z', 4);
      for (const [x, y, r] of [[150, 540, 54], [300, 604, 36], [760, 560, 64], [880, 500, 30], [610, 614, 28], [90, 458, 22]]) { oval(g, '#a9a7c0', x, y, r, r * .34, 0, 3); line(g, '#f1f0fa', `M${x - r * .8} ${y + r * .2} Q${x} ${y + r * .5} ${x + r * .8} ${y + r * .2}`, 4); }
      line(g, '#eee', 'M250 470 L250 384', 5); shape(g, '#e8596a', 'M250 384 L306 388 L306 420 L250 418 Z', 3); words(g, '1969', 278, 410, 15, '#fff');
      for (let i = 0; i < 7; i++) oval(g, '#a9a7c0', 300 + i * 20, 492 + (i % 2) * 11 + i * 2, 7, 4, 0, 1.6);
      house(g, 480, 430, 1, coat(S.look, 'hip', { lit: true }), S);
      if (S.cut < .5) for (const x of [352, 548]) { for (let i = 0; i < 5; i++) box(g, '#fff', x + i * 15, 412, 9, 26, 2, 2); line(g, '#fff', `M${x} 424 L${x + 70} 424`, 4); }
      box(g, '#c8402f', 620, 404, 28, 17, 6, 3); line(g, INK, 'M634 421 L634 450', 5);
      if (s === 0) { const q = ease(p * 2.6), y = mix(-80, 470, q); at(g, 740, y, () => { if (q < 1) lava(g, 0, 18, 16 + sin(t * 30) * 4, t); shape(g, '#f4f4fa', 'M-26 0 L-26 -74 Q-22 -112 0 -128 Q22 -112 26 -74 L26 0 Z', 4); shape(g, '#d8483c', 'M-26 -20 L-48 8 L-26 0 Z M26 -20 L48 8 L26 0 Z', 3); dot(g, '#9fdcf2', 0, -74, 12, 3); words(g, 'MILK', 0, -30, 15); }); }
      if (s === 1) { const q = (t * .45) % 1; person(g, 720 + sin(t) * 20, 486 - sin(q * PI) * 190, t, 'cheer', { s: 1.4, ...S.you }); oval(g, 'rgba(60,50,90,.35)', 720 + sin(t) * 20, 490, 24, 6, 0, 0); }
      if (s === 2) { line(g, '#eee', 'M640 440 L640 360 M830 450 L830 356', 5); for (let i = 0; i < 4; i++) { const q = clamp((p - .2) * 1.3 - i * .14); at(g, 666 + i * 44 - q * 150, 376 - q * (150 + i * 70), () => shape(g, crowd[i], i % 2 ? 'M-16 0 L16 0 L12 34 L4 34 L0 14 L-4 34 L-12 34 Z' : 'M-22 2 L-8 -4 L8 -4 L22 2 L17 12 L12 9 L12 32 L-12 32 L-12 9 L-17 12 Z', 2.4), q * 5 + sin(t + i) * .2); } }
      if (s === 3) at(g, mix(1000, 740, ease(p * 3)), 512, () => { box(g, '#f3c64e', -62, -44, 120, 24, 5, 4); for (const x of [-46, 0, 44]) dot(g, '#50505e', x, -10, 16, 4); line(g, INK, 'M-36 -44 L-36 -84', 5); box(g, '#dfe4ea', -56, -100, 40, 20, 4, 3); dot(g, '#9fdcf2', -44, -90, 6, 2.4); shape(g, '#5b86c8', 'M0 -44 L60 -78 L74 -54 L20 -44 Z', 3); });
    },
  },

  tort: {
    crop: [470, 210, 196], live: [500, 330, 820],
    draw(g, S) {
      const { t, s, p } = S, sea = s === 1, move = S.live && s !== 3 && !sea ? t * 26 : 0, step = s === 3 ? 0 : t * (S.live ? 2.2 : 1.1), lift = sin(step * 2) * 3;
      sky(g, '#a9dcef', sea ? '#fbe7c0' : '#eef3d2'); cloud(g, 150, 84, 1); cloud(g, 800, 104, 1.1);
      if (sea) { box(g, '#4fb0cf', -20, 380, 1000, 140, 0, 3); for (let i = 0; i < 9; i++) line(g, '#fff', `M${i * 120 + sin(t + i) * 20} ${406 + i % 3 * 30} q`.replace(' q', ` Q${i * 120 + 22 + sin(t + i) * 20} ${398 + i % 3 * 30} ${i * 120 + 44 + sin(t + i) * 20} ${406 + i % 3 * 30}`), 4); }
      else for (let i = 0; i < 5; i++) { const x = ((i * 260 - move) % 1300 + 1300) % 1300 - 160; shape(g, i % 2 ? '#b5d79a' : '#a5cc8c', `M${x - 200} 520 Q${x} ${300 + hash(i) * 60} ${x + 200} 520 Z`, 3); tree(g, x + 60, 470, .6); }
      box(g, sea ? '#f5dca4' : '#8fc27a', -20, 500, 1000, 160, 0, 4);
      if (!sea) for (let i = 0; i < 14; i++) { const x = ((i * 74 - move * 1.5) % 1036 + 1036) % 1036 - 40; line(g, '#5f9a5b', `M${x} 560 L${x - 5} 546 M${x} 560 L${x + 5} 545`, 3); }
      const green = '#94b06a', leg = (x, k) => { const q = s === 3 ? 0 : sin(step * 2 + k); shape(g, '#7d9a58', `M${x - 38} 420 L${x - 40 + q * 18} ${580 - max(0, q) * 12} Q${x + q * 18} ${598 - max(0, q) * 12} ${x + 42 + q * 18} ${580 - max(0, q) * 12} L${x + 38} 420 Z`, 5); for (const a of [-22, 0, 22]) line(g, INK, `M${x + a + q * 18} ${586 - max(0, q) * 12} L${x + a + q * 18} ${576 - max(0, q) * 12}`, 3); };
      const tuck = s === 3 ? ease(p * 4) : 0;
      if (tuck < .8) { leg(290, PI); leg(650, 0); leg(226, 0); leg(716, PI); }
      shape(g, green, 'M180 440 Q120 448 96 480 Q140 486 190 470 Z', 4);
      at(g, 790 - tuck * 110, 400 + lift, () => { // the landlord
        shape(g, green, 'M-60 60 Q10 50 30 -10 Q32 -80 90 -84 Q150 -80 150 -36 Q150 2 100 6 Q84 60 20 106 L-60 110 Z', 5);
        line(g, '#6d8748', 'M2 62 Q26 54 40 30 M-20 86 Q20 84 46 54', 4); const shut = s === 3 || (t % 5) < .2;
        if (shut) line(g, INK, 'M84 -48 Q96 -40 108 -48', 5); else { dot(g, '#fff', 96, -48, 13, 3.4); dot(g, INK, 100, -47, 6, 0); } line(g, '#6d8748', 'M78 -68 Q96 -76 112 -66', 5); line(g, INK, 'M148 -30 Q126 -14 100 -18', 4.4); dot(g, INK, 138, -48, 2.4, 0);
        if (s === 2) at(g, 146, -14, () => { for (let i = 0; i < 3; i++) oval(g, '#9fdc7a', i * 12, sin(t * 8) * 4, 18, 12, i, 2.6); });
      });
      if (s === 3) for (let i = 0; i < 3; i++) { const q = (t * .3 + i / 3) % 1; fade(g, 1 - q, () => words(g, 'z', 850 + q * 50, 300 - q * 80, 24 + q * 20, INK)); }
      at(g, 0, lift, () => {
        shape(g, '#a9744a', 'M170 458 Q180 300 360 282 Q480 264 600 284 Q770 304 784 458 Q480 496 170 458 Z', 5);
        shape(g, '#c48d58', 'M250 446 L282 346 L360 330 L396 400 L366 452 Z M420 456 L440 392 L516 392 L540 456 Z M560 400 L596 330 L676 346 L710 444 L590 452 Z M400 372 L380 322 L470 306 L570 322 L552 372 Z', 3.6);
        shape(g, s === 3 ? '#eef5f6' : '#8fc27a', 'M286 312 Q330 276 470 288 Q620 274 664 312 Q600 326 560 314 Q470 330 390 314 Q340 328 286 312 Z', 3.4);
        tree(g, 332, 304, .8, s === 2 ? '#e0913f' : undefined); tree(g, 622, 302, .66, s === 2 ? '#d9783a' : undefined);
        house(g, 470, 300, .82, coat(S.look, 'gable'), S); if (S.cut < .5) { flowers(g, 372, 304, 32, undefined, 4); flowers(g, 540, 304, 36, undefined, 5); }
      });
      if (s === 0) { const x = mix(-60, 150, p); at(g, x, 556, () => { dot(g, null, -26, -18, 20, 5); dot(g, null, 30, -18, 20, 5); line(g, '#d8483c', 'M-26 -18 L-4 -46 L26 -46 L30 -18 M-4 -46 L8 -18 L26 -46', 4); person(g, 0, -24, t, 'panic', { s: 1.1, coat: '#3f6fa8' }); box(g, '#fffdf2', 26, -74, 24, 16, 1, 2); }); }
      if (sea) { for (const x of [110, 250]) { line(g, INK, `M${x} 590 L${x + 8} 540`, 5); shape(g, x > 200 ? '#e8596a' : '#f6b73c', `M${x - 46} 552 Q${x} 496 ${x + 58} 546 Q${x + 8} 540 ${x - 46} 552 Z`, 3); } person(g, 180, 576, t, 'cheer', { s: 1.3, coat: '#c86aa8', skin: 1 }); }
      if (s === 2) for (let i = 0; i < 26 * clamp(p * 3); i++) at(g, 690 + hash(i) * 250, 580 - hash(i + 4) * 90, () => { oval(g, '#7cc060', 0, 0, 22, 16, 0, 2.6); line(g, '#dff5c0', 'M-10 2 Q0 -10 10 2', 3); });
    },
  },

  film: {
    crop: [456, 388, 280], live: [480, 360, 760],
    draw(g, S) {
      const { t, s, p } = S, c = coat(S.look, 'hip'), cut = S.cut || 0, wind = s === 2 ? sin(t * 5) * .025 : 0;
      sky(g, s === 0 ? '#9fb4c2' : '#a9dcef', '#f3ecd0'); cloud(g, 760, 80, 1.1, s === 0 ? '#d3dbe0' : '#fff'); cloud(g, 110, 110, .9, s === 0 ? '#d3dbe0' : '#fff');
      grass(g, 'M-20 440 Q200 410 480 430 Q760 404 980 440 L980 660 L-20 660 Z', s === 3 ? '#e9f1f2' : '#a5cc8c'); at(g, 860, 470, () => { shape(g, '#fffaf0', 'M-34 -14 Q-36 -44 0 -44 L26 -42 Q34 -20 24 -10 Z', 3); shape(g, '#fffaf0', 'M22 -44 L52 -50 L54 -28 L26 -28 Z', 3); dot(g, INK, 38, -42, 2, 0); line(g, INK, 'M-24 -12 L-24 4 M14 -12 L14 4', 5); shape(g, INK, 'M-18 -40 L-4 -42 L-8 -26 Z', 0); });
      // props holding up the truth
      for (const [a, b] of [[240, 130], [668, 790]]) { line(g, INK, `M${a} 200 L${b} 500 M${a} 340 L${(a + b) / 2} 420`, 15); line(g, '#d9a86a', `M${a} 200 L${b} 500 M${a} 340 L${(a + b) / 2} 420`, 9); shape(g, '#c9b088', `M${b - 34} 512 Q${b} 476 ${b + 34} 512 Z`, 3.4); }
      if (cut > 0) { // round the back
        box(g, '#c9a06a', 236, 168, 440, 322, 0, 4); for (let x = 290; x < 670; x += 66) line(g, '#9a7442', `M${x} 170 L${x} 488`, 5); line(g, '#9a7442', 'M238 270 L674 270 M238 380 L674 380', 5);
        shape(g, '#e59a4a', 'M276 498 L340 388 L452 388 L512 498 Z', 4); shape(g, '#7a4a2c', 'M360 498 L392 402 L424 498 Z', 3);
        shape(g, '#d9634f', 'M530 496 L530 450 Q532 440 544 442 L544 464 L620 464 L620 442 Q632 440 634 450 L634 496 Z', 3); line(g, INK, 'M660 500 L660 424', 4); shape(g, '#f6d06a', 'M642 428 L650 398 L670 398 L678 428 Z', 3);
      }
      if (cut < 1) {
        g.save(); g.beginPath(); g.rect(220 + 480 * cut, 90, 480, 430); g.clip();
        at(g, 456, 490, () => {
          box(g, c.wall, -222, -322, 444, 322, 0, 4); line(g, '#c9a06a', 'M-222 -322 L-222 0 M222 -322 L222 0', 7);
          box(g, c.trim, -234, -346, 468, 26, 2, 4); shape(g, c.trim, 'M-96 -346 L0 -398 L96 -346 Z', 4); dot(g, c.door, 0, -364, 11, 3);
          for (const x of [-196, -128, 76, 144]) { box(g, c.trim, x - 5, -292, 62, 100, 3, 3); box(g, '#bfe3ee', x, -286, 52, 88, 0, 2.6); line(g, c.trim, `M${x + 26} -286 L${x + 26} -198 M${x} -242 L${x + 52} -242`, 4); box(g, c.trim, x - 5, -150, 62, 112, 3, 3); box(g, '#bfe3ee', x, -144, 52, 100, 0, 2.6); line(g, c.trim, `M${x + 26} -144 L${x + 26} -44 M${x} -94 L${x + 52} -94`, 4); }
          for (const x of [-58, 36]) { box(g, c.trim, x, -200, 22, 200, 2, 3.4); box(g, c.trim, x - 5, -210, 32, 13, 2, 3); box(g, c.trim, x - 5, -12, 32, 13, 2, 3); line(g, 'rgba(80,60,80,.25)', `M${x + 7} -190 L${x + 7} -16 M${x + 15} -190 L${x + 15} -16`, 2.4); }
          shape(g, c.trim, 'M-70 -210 L0 -250 L70 -210 Z', 3.6); shape(g, c.door, 'M-30 0 L-30 -140 Q0 -176 30 -140 L30 0 Z', 3.6); line(g, INK, 'M0 -158 L0 0', 2.6); dot(g, '#f3c64e', -6, -72, 4, 2); dot(g, '#f3c64e', 6, -72, 4, 2);
          for (const x of [-92, 92]) { shape(g, '#c8704a', `M${x - 16} 0 L${x - 19} -30 L${x + 19} -30 L${x + 16} 0 Z`, 3); dot(g, '#4f9152', x, -50, 24, 3); dot(g, '#4f9152', x, -84, 15, 3); }
        }, wind, 1);
        g.restore();
      }
      // crew
      at(g, 190, 590, () => { line(g, INK, 'M0 -60 L-26 0 M0 -60 L26 0 M0 -60 L2 0', 6); box(g, '#50505e', -32, -104, 62, 44, 5, 4); box(g, '#50505e', 28, -94, 20, 24, 2, 3.4); dot(g, '#8a8f9c', -20, -116, 16, 3.6); dot(g, '#8a8f9c', 14, -118, 18, 3.6); });
      person(g, 124, 592, t, 'hold', { s: 1.7, coat: '#50505e', hair: '#c98d5a' });
      at(g, 790, 590, () => { line(g, INK, 'M0 0 L0 -170 M0 -20 L-24 0 M0 -20 L24 0', 6); shape(g, '#50505e', 'M-34 -206 L20 -190 L12 -150 L-40 -166 Z', 4); glow(g, '255,240,180', -50, -180, 110, .6); });
      box(g, '#3b5a8f', 676, 548, 52, 8, 2, 3); line(g, INK, 'M682 590 L722 552 M722 590 L682 552', 5); box(g, '#3b5a8f', 672, 502, 60, 18, 2, 3); line(g, INK, 'M676 502 L676 552 M728 502 L728 552', 4);
      if (!S.live) return;
      const o = { s: 1.6, ...S.you };
      if (s === 0) { for (let i = 0; i < 40; i++) { const x = hash(i) * 960, y = ((hash(i + 9) + t * 1.4) % 1) * 640; line(g, '#5f8fb5', `M${x} ${y} L${x - 5} ${y + 20}`, 3); } person(g, 582, 540, t, 'panic', o); baby(g, 480, 548, t, 1.5); }
      if (s === 1) { person(g, 560, 548, t, 'cheer', o); person(g, 410, 560, t, 'cheer', { s: 1.8, coat: '#c86aa8', hair: '#f3c64e' }); at(g, 300, 590, () => { box(g, '#2c2230', -30, -60, 60, 42, 2, 3); at(g, -30, -62, () => box(g, '#fff', 0, -9, 60, 9, 0, 2.4), -abs(sin(t * 2)) * .5); words(g, 'TAKE 9', 0, -34, 14, '#fff'); }); }
      if (s === 2) { person(g, 690, 566, t, 'panic', { ...o, s: 2 }); baby(g, 560, 556, t, 1.5); for (let i = 0; i < 7; i++) { const q = (t * .9 + hash(i)) % 1; line(g, 'rgba(255,255,255,.9)', `M${q * 1100 - 100} ${200 + i * 50} L${q * 1100 - 20} ${196 + i * 50}`, 4); } }
      if (s === 3) { person(g, 590, 548, t, 'hold', o); baby(g, 480, 548, t, 1.5); box(g, '#d8483c', 690, 496, 56, 52, 4, 3.4); for (let i = 0; i < 4; i++) { line(g, '#fff', `M${700 + i * 12} 504 L${700 + i * 12} 540`, 3); const q = (t * .5 + i / 4) % 1; fade(g, 1 - q, () => line(g, '#ff8a4c', `M${700 + i * 14} ${480 - q * 90} Q${708 + i * 14} ${470 - q * 90} ${700 + i * 14} ${458 - q * 90}`, 4)); } }
    },
  },

  volc: {
    crop: [470, 196, 196], live: [470, 330, 780],
    draw(g, S) {
      const { t, s, p } = S, boom = s === 1 ? ease((p - .15) * 5) * (1 - ease((p - .85) * 7)) : 0, j = boom * sin(t * 40) * 3;
      sky(g, '#6f5a8f', '#ffb27a'); glow(g, '255,190,90', 470, 250, 420, .8);
      for (let i = 0; i < 5; i++) { const q = (t * .05 + i / 5) % 1; dot(g, `rgba(74,58,80,${.55 * (1 - q)})`, 640 + sin(i * 3) * 30 + q * 170, 250 - q * 260, 34 + q * 60, 0); }
      shape(g, '#a58a78', 'M-20 560 Q120 470 260 540 L260 660 L-20 660 Z'); shape(g, '#a58a78', 'M980 540 Q860 460 720 530 L720 660 L980 660 Z');
      at(g, j, 0, () => {
        shape(g, '#6b4f55', 'M30 660 Q230 520 316 300 L380 282 L430 300 L530 288 L576 298 L640 262 Q740 540 930 660 Z', 5);
        shape(g, '#8a666a', 'M316 300 L380 282 L420 296 Q360 480 250 660 L30 660 Q230 520 316 300 Z', 0);
        shape(g, '#3b2430', 'M560 296 L640 262 L662 312 Q610 332 560 296 Z', 4); oval(g, '#ff8a3d', 614, 300, 38, 9, -.25, 0);
        shape(g, '#ff7a33', `M622 306 Q640 400 ${690 + sin(t) * 4} 470 Q716 560 700 660 L754 660 Q756 550 724 458 Q668 380 648 304 Z`, 4); line(g, '#ffd25e', 'M640 320 Q664 410 706 480 Q730 560 728 650', 8);
        shape(g, '#ff7a33', 'M250 660 Q262 560 318 500 Q318 590 296 660 Z', 3.4);
        shape(g, '#8fa85c', 'M352 292 Q400 272 470 280 Q540 270 584 294 Q540 308 500 298 Q440 312 352 292 Z', 3);
        house(g, 470, 286, .8, coat(S.look, 'hip'), S); if (S.cut < .5) { flowers(g, 366, 288, 30, undefined, 4); flowers(g, 536, 290, 32, undefined, 4); }
        if (s !== 1 || p < .3) { box(g, '#a9825c', 322, 262, 42, 36, 0, 3); shape(g, '#6b4a35', 'M316 264 L343 244 L370 264 Z', 3); } else { shape(g, '#5d5060', 'M312 300 L318 268 L340 252 L366 266 L374 300 Z', 4); line(g, '#ff8a3d', 'M330 290 L342 272 L352 288', 4); }
        pine(g, 300, 352, .5, '#55704f'); pine(g, 196, 520, .8, '#55704f'); pine(g, 808, 560, .8, '#55704f');
      });
      box(g, '#fffdf2', 92, 548, 128, 46, 3, 3); line(g, INK, 'M156 594 L156 636', 6); words(g, 'MIND THE HILL', 156, 576, 12.5);
      if (boom) for (let i = 0; i < 9; i++) { const q = (t * .6 + i / 9) % 1, a = (hash(i) - .5) * 520; lava(g, 614 + a * q, 290 - sin(q * PI) * (180 + hash(i + 3) * 110) + q * q * 200, 11 + hash(i) * 9, t); }
      if (s === 0) at(g, 660, 250, () => { shape(g, '#e8596a', 'M-30 0 Q-30 -22 -8 -20 L24 -10 Q34 0 26 4 L-30 4 Z', 3); shape(g, '#e8596a', 'M30 20 Q34 2 54 6 L78 18 Q80 26 70 26 L32 26 Z', 3); for (let i = 0; i < 3; i++) { const q = (t * .6 + i / 3) % 1; fade(g, 1 - q, () => dot(g, '#fff', i * 24, -20 - q * 40, 6 + q * 8, 0)); } }, 0, 1.1);
      if (s === 2) for (const [x, y, r] of [[250, 470, 64], [366, 372, 44], [800, 520, 80]]) at(g, x, y, () => { const k = ease(p * 4); g.scale(k || .01, k || .01); for (const d of [-.6, .6, 0]) oval(g, '#f08a35', d * r, 0, r * .62, r * .7, 0, 4); line(g, '#4f8a4c', `M0 ${-r * .65} Q6 ${-r} 20 ${-r * 1.05}`, 9); dot(g, '#f3c64e', r * .2, r * .1, 15, 3); words(g, '1st', r * .2, r * .1 + 5, 13); });
      if (s === 3) at(g, 250, 500, () => { oval(g, '#8a666a', 0, 0, 124, 42, 0, 5); oval(g, '#7fd6de', 0, -6, 106, 31, 0, 3); for (let i = 0; i < 4; i++) { at(g, -66 + i * 44, 2, () => { g.save(); g.beginPath(); g.rect(-30, -80, 60, 74); g.clip(); person(g, 0, 18, t + i, 'cheer', { s: 1.2, coat: ['#f0c19a', '#8a5a3c', '#b97a56', '#f0c19a'][i], skin: [0, 2, 1, 0][i], hair: crowd[i] }); g.restore(); }); const q = (t * .4 + i / 4) % 1; fade(g, .7 - q * .7, () => dot(g, '#fff', -60 + i * 42, -50 - q * 60, 14 + q * 12, 0)); } });
    },
  },

  nest: {
    crop: [440, 322, 196], live: [490, 330, 740], out: [2],
    draw(g, S) {
      const { t, s, p } = S, hatched = s >= 1, fly = s === 2;
      sky(g, '#8fd0ea', '#eaf6e2'); cloud(g, 130, 130, 1); cloud(g, 300, 560, 1.3, '#f6fbf4'); cloud(g, 860, 580, 1.1, '#f6fbf4');
      shape(g, '#8a5f44', 'M980 420 Q800 470 640 500 Q400 540 130 520 Q90 530 70 556 Q60 530 90 504 Q400 486 620 452 Q800 420 980 350 Z', 5); line(g, '#8a5f44', 'M250 512 Q190 560 150 604', 15); line(g, '#8a5f44', 'M800 440 Q840 530 910 560', 17);
      const leaf = s === 2 ? '#e0913f' : s === 3 ? '#dfeaec' : '#6fae5e'; for (let i = 0; i < 20; i++) { const a = i < 8 ? [110 + hash(i) * 130, 560 + hash(i + 3) * 60] : [790 + hash(i) * 160, 400 + hash(i + 7) * 190]; oval(g, leaf, a[0], a[1], 24, 11, hash(i) * 3 + sin(t + i) * .1, 2.6); }
      // mother
      if (s !== 3) { const nod = s === 0 ? sin(clamp((p - .2) * 4) * PI) * 70 : sin(t * 1.3) * 5; at(g, 760, 190 + nod * .4, () => {
        shape(g, '#5f8fd0', 'M-60 60 Q-90 260 30 300 Q190 300 210 90 L246 -10 Q170 40 90 30 Z', 5); shape(g, '#4a74b5', 'M70 90 Q190 100 196 210 Q110 250 60 180 Z', 4);
        shape(g, '#ffd9a8', 'M-58 100 Q-70 250 24 290 Q60 190 10 90 Z', 3); dot(g, '#5f8fd0', -10, 20, 84, 5); shape(g, '#5f8fd0', 'M-10 -62 Q-4 -100 18 -96 M4 -62 Q20 -92 38 -80', 5);
        dot(g, '#fff', -34, 6, 23, 4); dot(g, INK, -40, 8, 11, 0); dot(g, '#fff', -44, 3, 4, 0); dot(g, '#fff', 20, 4, 20, 4); dot(g, INK, 13, 7, 10, 0); shape(g, '#f6b73c', 'M-38 34 L-112 54 L-36 66 Z', 4); line(g, INK, 'M-100 54 L-40 50', 3);
        if (s === 0) line(g, '#e8899a', `M-104 56 Q-122 ${80 + sin(t * 6) * 6} -104 96 Q-90 110 -106 124`, 11);
      }, nod * .003); }
      shape(g, '#a9794e', 'M196 400 Q210 530 440 540 Q690 530 712 396 Q660 430 440 432 Q240 430 196 400 Z', 5);
      // eggs, then a brother
      const egg = (x, y, r, turn) => { oval(g, '#bfe6ea', x, y, r, r * 1.3, turn, 4); for (let i = 0; i < 5; i++) dot(g, '#7fb0b8', x + cos(i * 2.2) * r * .6, y + sin(i * 2.2) * r * .8, 4, 0); };
      egg(268, 392, 42, -.2); if (!hatched) egg(600, 386, 48, .2);
      house(g, 440, 420, .84, coat(S.look, 'gable'), S);
      if (hatched) { const x = fly ? mix(590, 250, clamp(p * 1.3)) : 606, y = fly ? 226 + sin(t * 3) * 16 : 380; at(g, x, y, () => {
        if (fly) for (const d of [-1, 1]) at(g, d * 34, -6, () => shape(g, '#7fa8e0', `M0 0 Q${d * 50} -50 ${d * 92} -18 Q${d * 54} 10 0 18 Z`, 4), d * sin(t * 12) * .5);
        dot(g, '#9fc0ee', 0, 0, 54, 5); oval(g, '#ffe6c4', 0, 18, 32, 30, 0, 0); line(g, '#9fc0ee', 'M-6 -52 Q-14 -76 2 -80 M4 -52 Q14 -74 20 -70', 6); dot(g, '#fff', -18, -12, 15, 3.4); dot(g, INK, -20, -11, 7, 0); dot(g, '#fff', 16, -12, 15, 3.4); dot(g, INK, 13, -11, 7, 0);
        const open = s === 1 ? 6 + abs(sin(t * 6)) * 12 : 4; shape(g, '#f6b73c', `M-14 6 L0 -2 L14 6 L0 ${10 + open} Z`, 3); if (s === 1) { box(g, '#9a5b3c', -22, 14 + open, 44, 9, 1, 2.4); }
        if (fly) person(g, 0, -48, t, 'cheer', { s: 1.1, ...S.you }); if (s === 3) { line(g, '#d8483c', 'M-44 30 Q0 54 46 28', 15); }
      }); }
      for (let i = 0; i < 46; i++) { const x = 200 + hash(i) * 490, y = 426 + hash(i + 40) * 92 - abs(x - 440) * .07, a = (hash(i + 9) - .5) * 1.1; line(g, ['#7d5636', '#c99a64', '#8f6740'][i % 3], `M${x - cos(a) * 42} ${y - sin(a) * 42} L${x + cos(a) * 42} ${y + sin(a) * 42}`, 5); }
      if (s === 3) { line(g, INK, 'M210 452 Q440 500 700 446 L690 560', 33); line(g, '#d8483c', 'M210 452 Q440 500 700 446 L690 560', 27); for (let i = 0; i < 11; i++) line(g, '#ffe6c4', `M${232 + i * 44} ${449 + sin(i * .3) * 24} L${238 + i * 44} ${474 + sin(i * .3) * 24}`, 6); for (let i = 0; i < 4; i++) line(g, INK, `M${100 + i * 60 - p * 60} ${90 + i % 2 * 34} q`.replace(' q', ` Q${112 + i * 60 - p * 60} ${76 + i % 2 * 34} ${122 + i * 60 - p * 60} ${90 + i % 2 * 34} Q${134 + i * 60 - p * 60} ${76 + i % 2 * 34} ${144 + i * 60 - p * 60} ${90 + i % 2 * 34}`), 4); }
      if (s === 0 && p > .35) at(g, 540, 404, () => line(g, '#e8899a', `M-20 0 Q-10 ${-14 + sin(t * 9) * 4} 0 0 Q10 ${12 + sin(t * 9) * 4} 22 -4`, 10));
    },
  },

  round: {
    crop: [480, 262, 206], live: [480, 330, 780], out: [1],
    draw(g, S) {
      const { t, s, p } = S, jam = s === 1, v = jam ? .06 : .45;
      box(g, s === 3 ? '#dfe9ec' : '#a5cc8c', -20, -20, 1000, 680, 0, 0); sky(g, '#a9dcef', '#dff0e4', 130); g.fillStyle = s === 3 ? '#e6eef0' : '#a5cc8c'; g.fillRect(-20, 120, 1000, 560);
      for (const [x, k] of [[60, .7], [150, .5], [820, .6], [906, .8]]) tree(g, x, 150, k);
      const road = '#77767f';
      shape(g, road, 'M418 640 L440 520 L524 520 L556 640 Z M-20 300 L120 318 L120 402 L-20 420 Z M980 300 L840 318 L840 402 L980 420 Z M440 120 L522 120 L530 220 L430 220 Z', 3);
      oval(g, road, 480, 360, 408, 206, 0, 4); oval(g, null, 480, 360, 330, 158, 0, 4, '#fff8dc');
      for (let i = 0; i < 26; i++) { const a = i * TAU / 26, b = a + .11; line(g, '#fff', `M${480 + cos(a) * 370} ${360 + sin(a) * 182} L${480 + cos(b) * 370} ${360 + sin(b) * 182}`, 4); }
      oval(g, '#fff', 480, 360, 276, 128, 0, 4); oval(g, s === 3 ? '#f4f9fa' : '#8fc27a', 480, 358, 264, 120, 0, 3);
      const cars = jam ? 20 : 9, list = []; for (let i = 0; i < cars; i++) { const a = i * TAU / cars + t * v * (jam ? .5 : 1); list.push([a, i]); } list.sort((a, b) => sin(a[0]) - sin(b[0]));
      const auto = ([a, i]) => { const x = 480 + cos(a) * 352, y = 362 + sin(a) * 172, d = sin(a) > 0 ? -1 : 1, face = abs(sin(a)) > .35 || true; at(g, x, y, () => {
        const col = i === 0 && s === 0 ? '#d8483c' : ['#e8596a', '#f6b73c', '#6f8fd0', '#5f9a5b', '#fff', '#c86aa8'][i % 6]; oval(g, 'rgba(40,40,60,.3)', 0, 4, 40, 8, 0, 0); shape(g, col, 'M-36 0 L-36 -14 Q-34 -20 -22 -20 L-12 -34 L14 -34 L24 -20 Q36 -18 36 -8 L36 0 Z', 3); shape(g, '#cfeaf0', 'M-15 -20 L-8 -30 L0 -30 L0 -20 Z M4 -20 L4 -30 L12 -30 L19 -20 Z', 2); dot(g, INK, -20, 0, 8, 2); dot(g, INK, 20, 0, 8, 2); dot(g, '#c9c9d4', -20, 0, 3, 0); dot(g, '#c9c9d4', 20, 0, 3, 0);
        if (i === 0 && s === 0) { box(g, '#fff8dc', -14, -52, 30, 15, 2, 2.4); at(g, 1, -41, () => words(g, 'PIZZA', 0, 0, 8.6), 0, d, 1); }
      }, 0, face ? (d > 0 ? 1 : -1) * 1 : 1, 1); };
      for (const c of list) if (sin(c[0]) < .1) auto(c);
      // hedge, home, arrows
      for (let i = 0; i < 9; i++) dot(g, '#5f9a5b', 288 + i * 13, 338 - sin(i) * 3, 14, 2.6); for (let i = 0; i < 9; i++) dot(g, '#5f9a5b', 570 + i * 13, 338 - cos(i) * 3, 14, 2.6);
      house(g, 480, 346, .84, coat(S.look, 'gable'), S); if (S.cut < .5) { flowers(g, 384, 352, 46, undefined, 6); flowers(g, 526, 352, 46, undefined, 6); }
      for (const x of [290, 480, 670]) at(g, x, 436 - abs(x - 480) * .18, () => { box(g, '#3b5a8f', -40, -32, 80, 30, 3, 3.4); for (const d of [-20, 4]) shape(g, '#fff', `M${d + 16} -27 L${d} -17 L${d + 16} -7 L${d + 9} -17 Z`, 0); line(g, INK, 'M-28 -2 L-28 10 M28 -2 L28 10', 5); });
      if (s === 2) { const q = ease(p * 3); at(g, mix(860, 628, q), mix(420, 366, q), () => { box(g, '#fff8ec', -58, -70, 116, 62, 12, 4); box(g, '#9fdcf2', -40, -58, 34, 24, 3, 3); box(g, '#9fdcf2', 8, -58, 34, 24, 3, 3); line(g, '#e8596a', 'M-56 -22 L56 -22', 6); dot(g, INK, 0, -6, 13, 3); line(g, INK, 'M-58 -12 L-82 -8', 5); }, -.06 * (1 - q)); if (q > .9) for (let i = 0; i < 3; i++) person(g, 330 + i * 34, 372, t + i, 'hold', { s: .95, coat: crowd[i], skin: i }); }
      if (s === 1) at(g, 620, 410, () => { glow(g, '255,230,120', 220, -350, 200, .7); box(g, '#f6d06a', -44, -32, 88, 32, 2, 3.4); line(g, INK, 'M-42 -32 L-42 -74 M42 -32 L42 -74', 4); shape(g, '#e8596a', 'M-52 -74 L52 -74 L44 -94 L-44 -94 Z', 3); words(g, '$9', 0, -8, 24); for (const x of [-26, 0, 26]) box(g, '#fff6a8', x - 5, -46, 10, 14, 1, 2); person(g, 70, 0, t, 'cheer', { s: 1.1, ...S.you }); });
      for (const c of list) if (sin(c[0]) >= .1) auto(c);
      if (s === 3) for (let i = 0; i < 26; i++) { const x = 384 + i * 7.6, y = 266 - (96 - abs(x - 480)) * .78; if (y < 268) dot(g, ['#ff6a5e', '#ffe27a', '#8fe08a', '#8fc8ff'][(i + (t * 4 | 0)) % 4], x, y + 2, 5, 1.6); }
    },
  },

  whale: {
    crop: [466, 342, 196], live: [490, 340, 780], indoors: true,
    draw(g, S) {
      const { t, s, p } = S, hic = s === 2 ? max(0, sin(t * 5)) ** 8 * 16 : 0, y0 = sin(t * .8) * 6 - hic;
      sky(g, '#7fd0e4', '#1f5f8f'); for (let i = 0; i < 5; i++) fade(g, .14, () => shape(g, '#fff', `M${100 + i * 190} -10 L${160 + i * 190} -10 L${60 + i * 190} 660 L${-60 + i * 190} 660 Z`, 0));
      for (let i = 0; i < 16; i++) { const q = (t * .1 + hash(i)) % 1; dot(g, null, hash(i + 20) * 960, 640 - q * 640, 4 + hash(i) * 7, 2.4, 'rgba(255,255,255,.7)'); }
      for (let i = 0; i < 9; i++) at(g, ((hash(i) * 1100 - t * 30) % 1100 + 1100) % 1100 - 60, 40 + hash(i + 5) * 90 + (i % 2) * 460, () => shape(g, ['#f6b73c', '#e8899a', '#c9f0a0'][i % 3], 'M-16 0 Q0 -14 14 0 L26 -9 L26 9 L14 0 Q0 14 -16 0 Z', 2.4));
      shape(g, '#c9b27a', 'M-20 620 Q240 590 480 616 Q740 592 980 620 L980 660 L-20 660 Z', 3); line(g, '#4f9a6a', `M70 620 Q${50 + sin(t) * 10} 570 74 530 M860 620 Q${884 + sin(t) * 10} 560 856 520`, 9);
      at(g, 0, y0, () => {
        shape(g, '#3f5f96', 'M840 330 Q900 300 890 210 Q930 190 950 224 Q960 262 930 292 Q970 300 960 350 Q930 372 900 350 Q870 380 820 400 Z', 5);
        shape(g, '#4a6fae', 'M60 380 Q40 170 300 130 Q560 96 740 200 Q830 256 880 330 Q850 420 760 480 Q560 590 300 570 Q90 556 60 380 Z', 5);
        shape(g, '#dfeaf4', 'M70 430 Q100 556 300 570 Q560 590 760 480 Q560 530 320 520 Q150 510 70 430 Z', 4); for (let i = 0; i < 6; i++) line(g, '#9fb8d4', `M${130 + i * 50} ${504 + i * 4} Q${140 + i * 50} 534 ${156 + i * 50} ${552 + i * 3}`, 3);
        // come in
        within(g, 'M216 360 Q216 190 470 184 Q712 190 720 352 Q712 496 470 500 Q226 500 216 360 Z', () => {
          g.fillStyle = down(g, '#ffc4c0', '#e87f8d', 180, 500); g.fillRect(200, 170, 540, 340); for (let i = 0; i < 7; i++) { const x = 250 + i * 72; line(g, '#f7a0a4', `M${x} 170 Q${x - 20} 330 ${x} 510`, 22); line(g, '#fff0e4', `M${x + 30} 172 Q${x + 14} 260 ${x + 24} 300`, 10); }
          shape(g, '#d5687c', 'M200 450 Q330 424 470 436 Q620 424 740 452 L740 520 L200 520 Z', 3); shape(g, 'rgba(110,200,220,.75)', `M200 470 Q340 ${462 + sin(t * 2) * 5} 470 470 Q620 ${462 - sin(t * 2) * 5} 740 470 L740 520 L200 520 Z`, 2.4, '#4a93b3');
          house(g, 466, 438, .84, coat(S.look, 'hip'), S); if (S.cut < .5) { flowers(g, 352, 442, 34, undefined, 4); flowers(g, 546, 442, 34, undefined, 4); }
          at(g, 636, 462, () => { shape(g, '#a9744a', 'M-44 -12 L40 -12 L28 8 L-32 8 Z', 3); line(g, INK, 'M0 -12 L0 -60', 4); shape(g, '#fff8ec', 'M4 -58 L34 -22 L4 -20 Z', 2.6); });
          if (s === 0) for (let i = 0; i < 40; i++) { const x = 230 + hash(i) * 480, y = mix(160, 440 + hash(i + 3) * 40, clamp(p * 3 - hash(i + 6))); line(g, '#ff8a5e', `M${x} ${y} Q${x + 6} ${y - 7} ${x + 12} ${y + sin(t * 8 + i) * 3}`, 5); }
          if (s === 2) for (let i = 0; i < 7; i++) { const q = (t * .8 + i / 7) % 1; at(g, 260 + i * 66, 400 - sin(q * PI) * 110, () => oval(g, '#fff', 0, 0, 17, 9, 0, 2.6), q * 7); }
          if (s === 3) at(g, 640, 436, () => { glow(g, '255,236,160', 0, -14, 90, .9); shape(g, '#d8cdb8', 'M-34 0 Q-40 -30 -10 -36 Q22 -44 34 -14 Q38 2 20 2 Z', 3.4); person(g, -70, 10, t, 'cheer', { s: 1.1, coat: '#2c2230', hair: '#d8d2cc' }); });
        });
        shape(g, null, 'M216 360 Q216 190 470 184 Q712 190 720 352 Q712 496 470 500 Q226 500 216 360 Z', 7, '#2f4a7c');
        dot(g, '#fff', 140, 352, 19, 4); dot(g, INK, (t % 4) < .15 ? 140 : 135, 354, 9, 0); line(g, INK, 'M64 420 Q110 440 168 414', 5); shape(g, '#3f5f96', `M330 540 Q300 ${600 + sin(t * 1.5) * 12} 380 ${620 + sin(t * 1.5) * 12} Q420 590 420 548 Z`, 4);
        for (let i = 0; i < 5; i++) line(g, '#dff4fb', `M${300 + i * 3} 130 Q${270 + i * 16} ${70 - abs(i - 2) * -8} ${240 + i * 34} ${60 + abs(i - 2) * 16}`, 6);
      });
      if (s === 1) { const q = p < .5; fade(g, hump2(p), () => { g.translate(-60, 76); shape(g, q ? '#8fa3b8' : '#f5dca4', q ? 'M690 150 L760 20 L820 100 L870 10 L980 150 Z' : 'M680 150 Q820 90 980 150 Z', 4); if (q) shape(g, '#fff', 'M740 58 L760 20 L786 56 Z M850 48 L870 10 L900 52 Z', 2.4); else { line(g, '#8a5a3c', 'M830 116 Q840 70 826 40', 9); for (const a of [-50, -20, 20, 50]) line(g, '#5f9a5b', `M826 40 Q${826 + a * .6} ${20 + abs(a) * .1} ${826 + a} 52`, 8); } box(g, '#fffdf2', 730, 156, 180, 38, 3, 3); words(g, q ? 'NORWAY' : 'FIJI', 820, 183, 23); }); }
    },
  },

  castle: {
    crop: [480, 440, 244], live: [480, 340, 860],
    draw(g, S) {
      const { t, s, p } = S, party = s === 1, sag = s === 0 || s === 2 ? ease((p - .25) * 3) * (1 - ease((p - .78) * 6)) : 0, b = sin(t * (party ? 7 : 2.4)) * (party ? 6 : 2), cut = S.cut || 0;
      sky(g, '#9fdcf0', '#f6efd0'); cloud(g, 160, 90, 1); cloud(g, 840, 70, 1);
      // a field, a fair
      grass(g, 'M-20 430 Q300 400 600 426 Q800 404 980 430 L980 660 L-20 660 Z', s === 3 ? '#e4edf0' : '#9ccb80');
      at(g, 838, 300, () => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * .2; line(g, '#c9c9d4', `M0 0 L${cos(a) * 92} ${sin(a) * 92}`, 4); dot(g, crowd[i % 6], cos(a) * 92, sin(a) * 92 + 7, 13, 3); } dot(g, null, 0, 0, 92, 4, '#8a8f9c'); line(g, '#8a8f9c', 'M0 0 L-44 138 M0 0 L44 138', 8); });
      at(g, 118, 430, () => { shape(g, '#fff6e6', 'M-70 0 L-58 -60 L58 -60 L70 0 Z', 3.4); shape(g, '#e8596a', 'M-82 -56 L0 -124 L82 -56 Q62 -42 41 -56 Q20 -42 0 -56 Q-20 -42 -41 -56 Q-62 -42 -82 -56 Z', 3.4); });
      const r = '#f0605a', y = '#ffc94a', u = '#5b8fe0', k = 1 - sag * .42;
      oval(g, 'rgba(40,70,40,.25)', 480, 560, 300, 26, 0, 0);
      at(g, 480, 560, () => {
        const tower = (x, c) => { shape(g, c, `M${x - 52} 0 Q${x - 66} -130 ${x - 50} ${-262 - b} L${x + 50} ${-262 - b} Q${x + 66} -130 ${x + 52} 0 Z`, 4.4); for (let i = 0; i < 3; i++) shape(g, y, `M${x - 54 + i * 38} ${-258 - b} Q${x - 60 + i * 38} ${-300 - b} ${x - 38 + i * 38} ${-302 - b} Q${x - 16 + i * 38} ${-300 - b} ${x - 22 + i * 38} ${-258 - b} Z`, 3.6); for (const h of [-60, -128, -196]) line(g, 'rgba(60,20,50,.25)', `M${x - 54} ${h} Q${x} ${h + 16} ${x + 54} ${h}`, 4); line(g, 'rgba(255,255,255,.6)', `M${x - 40} -40 Q${x - 48} -130 ${x - 38} -230`, 8); };
        // back wall
        shape(g, u, `M-190 0 L-190 ${-206 - b} L190 ${-206 - b} L190 0 Z`, 4.4); for (let i = 0; i < 6; i++) shape(g, r, `M${-184 + i * 62} ${-202 - b} Q${-190 + i * 62} ${-240 - b} ${-158 + i * 62} ${-242 - b} Q${-128 + i * 62} ${-240 - b} ${-134 + i * 62} ${-202 - b} Z`, 3.6);
        if (cut > 0) fade(g, cut, () => { // furniture, carefully chosen to have no corners
          shape(g, '#e0edff', 'M-134 -20 L-134 -180 L134 -180 L134 -20 Z', 3); box(g, '#fff6e6', -120, -62, 90, 26, 12, 3); box(g, '#c86aa8', -80, -66, 52, 28, 12, 3); oval(g, '#fff', -106, -66, 15, 9, 0, 2.6); box(g, '#7aa39a', 50, -84, 52, 58, 12, 3); dot(g, '#ffb34d', 76, -54, 13, 2.6); oval(g, '#f6d06a', 0, -150, 20, 14, 0, 3); line(g, INK, 'M0 -180 L0 -164', 3);
        });
        if (cut < 1) fade(g, 1 - cut, () => { shape(g, y, `M-62 -18 L-62 -134 Q0 -206 62 -134 L62 -18 Z`, 4); shape(g, '#7a3f6a', 'M-44 -18 L-44 -126 Q0 -178 44 -126 L44 -18 Z', 3.4); line(g, 'rgba(255,255,255,.16)', 'M-20 -18 L-20 -150 M4 -18 L4 -156 M26 -18 L26 -146', 4); for (const x of [-102, 102]) { shape(g, y, `M${x - 21} -96 L${x - 21} -146 Q${x} -172 ${x + 21} -146 L${x + 21} -96 Z`, 3.4); shape(g, '#bfe3ee', `M${x - 13} -101 L${x - 13} -142 Q${x} -158 ${x + 13} -142 L${x + 13} -101 Z`, 2.6); } });
        tower(-214, r); tower(214, r);
        for (const x of [-214, 214]) { line(g, INK, `M${x} ${-300 - b} L${x} ${-366 - b}`, 4.4); shape(g, x < 0 ? u : y, `M${x} ${-366 - b} Q${x + 24} ${-372 - b + sin(t * 4) * 4} ${x + 50} ${-352 - b} Q${x + 24} ${-340 - b} ${x} ${-334 - b} Z`, 3); }
        shape(g, y, `M-286 6 Q-300 -42 -262 -44 Q0 ${-54 + b} 262 -44 Q300 -42 286 6 Q0 22 -286 6 Z`, 4.4); for (let i = 0; i < 9; i++) line(g, 'rgba(120,70,0,.3)', `M${-224 + i * 56} -42 Q${-218 + i * 56} -16 ${-224 + i * 56} 10`, 4);
      }, 0, 1, k);
      line(g, INK, 'M766 556 Q800 540 828 566', 24); line(g, '#5b8fe0', 'M766 556 Q800 540 828 566', 17); box(g, '#50505e', 820, 542, 66, 54, 8, 4); dot(g, '#c9c9d4', 852, 569, 18, 3); at(g, 852, 569, () => line(g, INK, 'M-14 0 L14 0 M0 -14 L0 14', 3), t * 9); line(g, INK, 'M886 580 Q930 566 970 590', 4);
      for (let i = 0; i < 3; i++) { box(g, crowd[i], 262 + i * 46, 596, 30, 12, 5, 2.6); }
      const kid = (x, i, h = 90) => person(g, x, 514 - abs(sin(t * 3.4 + i * 1.3)) * h, t, 'cheer', { s: 1.15, coat: crowd[i % 6], skin: i % 3, hair: ['#2c2230', '#c98d5a', '#8a4a2c'][i % 3] });
      if (s < 0) { kid(330, 1, 60); kid(620, 3, 76); }
      if (!S.live) return;
      const o = { s: 1.5, ...S.you };
      if (s === 0) { person(g, 420, 520, t, 'panic', o); at(g, 640, 524, () => { person(g, 0, 0, t, 'stand', { s: 1.7, coat: '#c86aa8', hair: '#8a4a2c' }); line(g, '#c8402f', 'M-12 0 L-8 9 M14 0 L16 9', 5); }); }
      if (s === 1) { for (let i = 0; i < 7; i++) kid(350 + i * 48, i, 120); box(g, y, 236, 372, 60, 72, 12, 3.4); box(g, '#3b2a50', 243, 379, 46, 58, 9, 2.6); within(g, 'M243 379 L289 379 L289 437 L243 437 Z', () => person(g, 266, 462, t, 'cheer', { s: 1.1, ...S.you })); for (let i = 0; i < 6; i++) { const x = 300 + i * 70, h = 150 + sin(t + i) * 12; line(g, INK, `M${x} ${h + 24} L${x + 4} ${h + 90}`, 2); oval(g, crowd[(i + 2) % 6], x, h, 19, 24, 0, 3); } }
      if (s === 2) { person(g, 400, 520, t, 'panic', o); baby(g, 480, 520, t, 1.4); at(g, 610, 522, () => { shape(g, '#8a6a50', 'M-34 0 Q-40 -34 -4 -38 Q28 -36 32 -10 L44 -4 L32 0 Z', 3); for (let i = 0; i < 9; i++) line(g, INK, `M${-28 + i * 6} ${-22 - sin(i * .4) * 12} L${-34 + i * 6.4} ${-36 - sin(i * .4) * 14}`, 3); dot(g, INK, 30, -12, 2.6, 0); dot(g, INK, 44, -4, 3, 0); }); }
      if (s === 3) { person(g, 420, 520, t, 'hold', o); baby(g, 500, 520, t, 1.5); at(g, 852, 520, () => { box(g, '#fffdf2', -44, -56, 88, 40, 4, 3); words(g, String(41000 + floor10(t)), 0, -28, 22, '#c8402f', '700', 'center', 'monospace'); }); }
    },
  },

  giant: {
    crop: [480, 440, 214], live: [480, 330, 940], out: [3],
    draw(g, S) {
      const { t, s, p } = S, storm = s === 2, shuf = s === 0 ? sin(t * 7) * 4 * clamp((p - .2) * 5) : 0;
      sky(g, storm ? '#5d6a86' : '#9fd6ec', storm ? '#aab4c0' : '#f0f3d6'); cloud(g, 130, 100, 1.1, storm ? '#7f8aa0' : '#fff'); cloud(g, 830, 76, 1.2, storm ? '#7f8aa0' : '#fff'); cloud(g, 350, 150, .7, storm ? '#7f8aa0' : '#fff');
      grass(g, 'M-20 480 Q240 440 480 470 Q740 440 980 480 L980 660 L-20 660 Z', s === 3 ? '#e6eff1' : '#9ccb80');
      for (const [x, i] of [[110, 1], [850, 2]]) house(g, x, 500, .5, coat(S.look + i, 'hip', { noroof: storm && p > .35 }));
      if (storm && p > .35) for (const [x, i] of [[110, 1], [850, 2]]) { const q = clamp((p - .35) * 1.8); at(g, x + q * 300, 410 - q * 260, () => shape(g, coat(S.look + i, 'hip').roof, 'M-61 0 L-31 -34 L31 -34 L61 0 Z', 3), q * 5); }
      const knit = '#d8674a', jean = '#5577a8';
      // tenant, back half
      at(g, shuf, 0, () => {
        shape(g, knit, 'M320 300 Q300 130 420 104 L548 104 Q664 130 642 300 Q480 352 320 300 Z', 5); for (let y = 140; y < 300; y += 30) line(g, 'rgba(90,20,20,.22)', `M${330 - y * .04} ${y} Q480 ${y + 26} ${634 + y * .02} ${y}`, 6);
        shape(g, '#f0c19a', 'M446 112 L446 70 L518 70 L518 112 Q480 128 446 112 Z', 4); dot(g, '#f0c19a', 480, 42, 62, 5); shape(g, '#f0c19a', 'M418 36 Q400 30 404 50 Q408 64 422 60 Z M542 36 Q560 30 556 50 Q552 64 538 60 Z', 4);
        shape(g, '#7a4a2c', 'M416 34 Q408 -40 480 -36 Q552 -40 544 34 Q520 2 480 8 Q440 2 416 34 Z', 4); const shut = (t % 4.4) < .16; for (const x of [456, 504]) { if (shut) line(g, INK, `M${x - 7} 40 L${x + 7} 40`, 4); else dot(g, INK, x, 40, 6, 0); } shape(g, '#e0a47c', 'M470 48 Q480 72 490 48 Z', 3); line(g, INK, storm ? 'M462 84 L498 84' : 'M454 76 Q480 98 506 76', 5); oval(g, '#f0957c', 440, 62, 10, 6, 0, 0); oval(g, '#f0957c', 520, 62, 10, 6, 0, 0);
      });
      house(g, 480, 522 + abs(shuf), .98, coat(S.look, 'mansard', { nosmoke: true }), S); if (S.cut < .5) { flowers(g, 392, 526, 38, undefined, 5); flowers(g, 530, 526, 38, undefined, 5); }
      at(g, shuf, 0, () => {
        shape(g, jean, 'M312 300 Q480 348 650 300 Q706 320 694 380 L676 560 L604 560 L606 372 Q480 396 356 372 L358 560 L286 560 L268 380 Q256 320 312 300 Z', 5);
        line(g, 'rgba(20,30,70,.35)', 'M480 330 L480 378 M300 420 L348 420 M612 420 L664 420', 5); line(g, '#dfe6f2', 'M288 538 L356 538 M606 538 L674 538', 7);
        const sock = s === 3 ? ease(p * 2.5) : 0; for (const [x, d] of [[322, -1], [640, 1]]) shape(g, sock > .3 && d < 0 ? '#e8596a' : '#6b4a35', `M${x - 40} 560 L${x + 40} 560 L${x + 40} 612 L${x - 40 + (d < 0 ? -40 : 0)} 612 ${d < 0 ? `Q${x - 90} 576 ${x - 40} 572` : ''} Z`, 5); shape(g, '#6b4a35', 'M640 572 Q724 574 722 612 L640 612 Z', 5);
        // hands, holding on
        shape(g, knit, 'M326 150 Q270 220 282 330 L322 338 Q322 240 366 190 Z M640 150 Q694 220 682 330 L642 338 Q642 240 598 190 Z', 5); dot(g, '#f0c19a', 304, 350, 25, 4.4); dot(g, '#f0c19a', 660, 350, 25, 4.4);
      });
      if (s === 0) { for (let i = 0; i < 8; i++) { const q = (t * .6 + i / 8) % 1; at(g, 380 + i * 28, 320 + q * 220, () => box(g, '#c8573f', -7, -5, 14, 10, 2, 2), q * 6); } }
      if (s === 1) { glow(g, '255,235,140', 860, 60, 190, .9); dot(g, '#ffdf6a', 860, 60, 44, 0); oval(g, 'rgba(40,70,60,.35)', 480, 604, 330, 36, 0, 0); for (let i = 0; i < 7; i++) { const x = 210 + i * 86; if (i > 1 && i < 5) continue; person(g, x, 618, t + i, 'sit', { s: 1.2, coat: crowd[i % 6], skin: i % 3 }); } for (let i = 0; i < 3; i++) { box(g, crowd[i], 400 + i * 64, 612, 48, 12, 3, 2.6); } }
      if (storm) for (let i = 0; i < 46; i++) { const q = (t * 1.6 + hash(i)) % 1; line(g, 'rgba(225,238,250,.75)', `M${hash(i + 4) * 1300 - q * 300} ${q * 680 - 20} L${hash(i + 4) * 1300 - q * 300 - 14} ${q * 680 + 14}`, 3); }
      if (s === 3) { person(g, 190, 600, t, 'hold', { s: 1.4, ...S.you }); dot(g, '#e8596a', 232, 588, 24, 3.4); line(g, 'rgba(90,0,30,.4)', 'M214 580 Q232 570 250 584 M212 592 Q232 582 252 594', 3); line(g, '#e8596a', 'M250 596 Q270 620 292 604', 4); }
    },
  },

  globe: {
    crop: [470, 336, 190], live: [480, 360, 780], indoors: true,
    draw(g, S) {
      const { t, s, p } = S, shake = s === 0 ? hump2(p) : 0, dx = shake * sin(t * 22) * 22, fast = 1 + shake * 9;
      g.fillStyle = down(g, '#3f6a68', '#2f5254', 0, 520); g.fillRect(-20, -20, 1000, 680); for (let x = 20; x < 960; x += 60) line(g, 'rgba(255,240,200,.1)', `M${x} 0 L${x} 520`, 14);
      box(g, '#8a5a3c', -20, 540, 1000, 120, 0, 5); box(g, '#a9744a', -20, 524, 1000, 24, 0, 4);
      // life-size things
      at(g, 96, 524, () => { box(g, '#f3c64e', -56, -190, 120, 190, 4, 5); box(g, '#fff6e6', -42, -176, 92, 162, 2, 3); dot(g, '#f0c19a', 4, -106, 27, 3); shape(g, '#5f9a5b', 'M-36 -16 Q-32 -76 4 -78 Q40 -76 44 -16 Z', 3); shape(g, '#d8d2cc', 'M-24 -106 Q-30 -146 4 -144 Q36 -146 32 -106 Q20 -126 4 -124 Q-14 -126 -24 -106 Z', 3); dot(g, INK, -4, -106, 2.4, 0); dot(g, INK, 13, -106, 2.4, 0); });
      box(g, '#fff6e6', 216, 436, 34, 90, 2, 4); shape(g, '#ffb34d', `M233 430 Q${216 + sin(t * 7) * 3} 404 234 ${380 + sin(t * 9) * 4} Q${252 + sin(t * 7) * 3} 406 233 430 Z`, 3); glow(g, '255,200,110', 233, 404, 90, .55);
      // a large child
      const hold = s === 0 ? 1 : 0;
      at(g, 806, 330 + sin(t) * 4, () => { shape(g, '#7a9ad0', 'M-110 330 Q-90 150 0 146 Q120 150 140 330 Z', 5); dot(g, '#f0c19a', 0, 20, 138, 5.4); shape(g, '#c8683a', 'M-138 20 Q-160 -140 0 -142 Q170 -140 140 40 Q120 -40 60 -66 Q-40 -50 -92 -62 Q-128 -30 -138 20 Z', 5); for (const x of [-62, 26]) { oval(g, '#fff', x, 20, 27, 31, 0, 4.4); dot(g, INK, x - 9, 22, 15, 0); dot(g, '#fff', x - 15, 14, 5.4, 0); } line(g, INK, 'M-44 78 Q-20 98 10 80', 6); oval(g, '#f0957c', -92, 62, 20, 13, 0, 0); oval(g, '#f0957c', 62, 64, 20, 13, 0, 0); });
      at(g, dx, -shake * 40, () => {
        shape(g, '#7a3f3a', 'M316 524 L340 452 L604 452 L628 524 Z', 5); box(g, '#8f4f46', 300, 508, 344, 26, 5, 5); box(g, '#f3c64e', 394, 478, 152, 24, 3, 3); words(g, 'Home Sweet Home', 470, 494, 12.5);
        dot(g, '#9fd0ea', 470, 296, 186, 5);
        within(g, 'M284 296 C284 193.3 367.3 110 470 110 C572.7 110 656 193.3 656 296 C656 398.7 572.7 482 470 482 C367.3 482 284 398.7 284 296 Z', () => {
          g.fillStyle = down(g, '#7fb4dd', '#d9edf5', 110, 440); g.fillRect(280, 100, 380, 400); shape(g, '#c5dde9', 'M270 430 Q350 330 430 410 Q540 320 670 420 L670 500 L270 500 Z', 2.6);
          pine(g, 336, 432, .8, '#4f8a78'); pine(g, 610, 432, .9, '#4f8a78'); shape(g, '#f6fbfd', 'M270 430 Q470 404 670 430 L670 500 L270 500 Z', 3);
          at(g, 0, 0, () => house(g, 470, 424, .78, coat(S.look, 'gable'), S), shake * sin(t * 22) * .02); if (S.cut < .5) at(g, 566, 434, () => { dot(g, '#fff', 0, -10, 14, 2.6); dot(g, '#fff', 0, -32, 10, 2.6); dot(g, INK, -3, -34, 1.6, 0); dot(g, INK, 3, -34, 1.6, 0); shape(g, '#f08a35', 'M0 -31 L10 -29 L0 -27 Z', 0); });
          for (let i = 0; i < 46; i++) { const q = (hash(i) + t * .07 * fast) % 1; dot(g, '#fff', 284 + ((hash(i + 60) * 380 + sin(t + i) * 12 + 380) % 380), 110 + q * 340, 2.4 + hash(i + 3) * 2.4, 0); }
          if (s === 1) at(g, 590, 444, () => { box(g, '#8a5a3c', -32, -24, 64, 24, 2, 3); dot(g, '#fff', -14, -32, 9, 2); dot(g, '#fff', 4, -32, 9, 2); dot(g, '#fff', -5, -46, 9, 2); words(g, '$2', 14, -6, 15, '#fff'); });
        });
        line(g, 'rgba(255,255,255,.75)', 'M326 250 Q344 168 414 140', 13); line(g, 'rgba(255,255,255,.5)', 'M322 300 L322 282', 11); dot(g, null, 470, 296, 186, 5);
        if (hold) { shape(g, '#f0c19a', 'M700 470 Q650 380 622 372 Q600 380 618 414 Q596 410 600 434 Q588 440 604 462 Q600 480 626 490 L700 540 Z', 5); }
      });
      if (s === 2) at(g, mix(330, 560, (sin(t * 1.6) + 1) / 2), 170, () => { person(g, 0, 60, t, 'hold', { s: 1.5, coat: '#3f6fa8', hair: '#2c2230' }); line(g, INK, 'M14 24 L46 -4', 5); box(g, '#f6b73c', 30, -18, 36, 12, 3, 3); line(g, '#8a8f9c', 'M0 64 L0 -200', 3); });
      if (s === 3) { for (let i = 0; i < 16; i++) { const x = i * 64; dot(g, ['#ff6a5e', '#ffe27a', '#8fe08a', '#8fc8ff'][(i + (t * 3 | 0)) % 4], x, 556 + sin(i * 1.3) * 7, 8, 2.4); } for (let i = 0; i < 8; i++) person(g, 290 + i * 46, 598, t + i, i % 2 ? 'cheer' : 'stand', { s: 1.2, coat: crowd[i % 6], skin: i % 3 }); }
    },
  },

  cliff: {
    crop: [404, 236, 206], live: [470, 310, 760], out: [1],
    draw(g, S) {
      const { t, s, p } = S, edge = s < 0 ? 640 : [620, 590, 548, 520][s], q = s < 0 ? (t * .35) % 1 : clamp((p - .2) * 2.2);
      sky(g, '#a5dcf0', '#fdf0d4'); cloud(g, 180, 80, 1.1); cloud(g, 760, 110, 1); for (let i = 0; i < 3; i++) line(g, INK, `M${690 + i * 70 + sin(t + i) * 14} ${180 + i * 26} Q${702 + i * 70 + sin(t + i) * 14} ${168 + i * 26} ${712 + i * 70 + sin(t + i) * 14} ${180 + i * 26} Q${724 + i * 70 + sin(t + i) * 14} ${168 + i * 26} ${734 + i * 70 + sin(t + i) * 14} ${180 + i * 26}`, 3.4);
      box(g, '#4fa8c8', -20, 430, 1000, 230, 0, 4); for (let i = 0; i < 14; i++) line(g, 'rgba(255,255,255,.8)', `M${i * 76 + sin(t * 1.3 + i) * 16} ${462 + i % 4 * 44} Q${i * 76 + 20 + sin(t * 1.3 + i) * 16} ${452 + i % 4 * 44} ${i * 76 + 40 + sin(t * 1.3 + i) * 16} ${462 + i % 4 * 44}`, 4.4);
      shape(g, '#e3c89a', `M-20 326 L${edge} 326 L${edge - 18} 372 L${edge + 6} 420 L${edge - 46} 470 L${edge - 26} 540 L${edge - 80} 600 L${edge - 70} 660 L-20 660 Z`, 5); for (let y = 366; y < 640; y += 48) line(g, '#c9a56f', `M-10 ${y} Q240 ${y + 16} ${edge - 50 - (y - 366) * .12} ${y}`, 5);
      shape(g, s === 3 ? '#f2f7f8' : '#8fc27a', `M-20 314 Q300 304 ${edge + 6} 318 L${edge + 2} 336 Q${edge - 20} 348 ${edge - 40} 334 Q300 346 -20 340 Z`, 4);
      line(g, INK, `M${edge - 60} 340 L${edge - 48} 372 L${edge - 62} 400 M${edge - 110} 342 L${edge - 100} 366`, 4);
      tree(g, 100, 320, 1.15); tree(g, 208, 320, .85); for (let x = 250; x < edge - 20; x += 24) if (x < 306 || x > 502) box(g, '#fff', x, 296, 13, 26, 2, 2.4);
      house(g, 404, 324, .88, coat(S.look, 'hip'), S); if (S.cut < .5) { flowers(g, 306, 326, 36, undefined, 5); flowers(g, 462, 326, 36, undefined, 5); }
      if (s === 2 || s < 0) { /* conservatory, for now */ const d = s === 2 ? q : 0; at(g, 534 + d * 90, 324 + d * d * 330, () => { box(g, 'rgba(200,236,244,.85)', -38, -62, 74, 62, 0, 3.4); shape(g, 'rgba(200,236,244,.85)', 'M-44 -62 L0 -94 L42 -62 Z', 3.4); line(g, '#fff', 'M-14 -60 L-14 -2 M12 -60 L12 -2 M-36 -32 L34 -32', 3.4); }, d * 1.9); }
      else if (s === 0 || s === 1) at(g, 534, 324, () => { box(g, 'rgba(200,236,244,.85)', -38, -62, 74, 62, 0, 3.4); shape(g, 'rgba(200,236,244,.85)', 'M-44 -62 L0 -94 L42 -62 Z', 3.4); line(g, '#fff', 'M-14 -60 L-14 -2 M12 -60 L12 -2 M-36 -32 L34 -32', 3.4); });
      if (s <= 0) { const d = s < 0 ? .46 + sin(t * 2) * .01 : q; at(g, 640 + d * 110, 318 + d * d * 300, () => { box(g, '#a9825c', -30, -48, 60, 48, 0, 3.4); shape(g, '#6b4a35', 'M-38 -48 L0 -74 L38 -48 Z', 3.4); box(g, '#6b4a35', -10, -32, 20, 32, 0, 2.6); }, d * 2.2); for (let i = 0; i < 6; i++) { const r = (t * .6 + i / 6) % 1; at(g, edge + 10 + hash(i) * 60, 350 + r * r * 280, () => shape(g, '#d9bb88', 'M-9 4 L-4 -8 L8 -6 L10 6 Z', 2.6), r * 7); } }
      if (s === 1) at(g, 720 + q * 20, 350 + q * 130, () => { shape(g, '#fff6e0', 'M-70 0 Q-60 -42 0 -42 Q60 -38 90 0 Q50 -14 0 -12 Q-40 -10 -70 0 Z', 4); for (let i = 0; i < 6; i++) line(g, '#fff6e0', `M${-44 + i * 20} -24 Q${-50 + i * 20} 10 ${-38 + i * 20} 26`, 7); shape(g, '#fff6e0', 'M-70 0 Q-130 -40 -148 -84 Q-196 -84 -192 -58 Q-170 -46 -146 -54 Q-120 -10 -74 22 Z', 4); dot(g, INK, -168, -70, 5, 0); }, -.1);
      if (s === 1 && S.live) person(g, 590, 322, t, 'cheer', { s: 1.2, ...S.you });
      if (s === 2 && p > .5) for (let i = 0; i < 8; i++) { const a = i * .5 + PI; line(g, '#fff', `M${640 + cos(a) * 30} ${620 + sin(a) * 20} L${640 + cos(a) * 64} ${612 + sin(a) * 80}`, 8); }
      if (s === 3) fade(g, ease(p * 4), () => at(g, 640, 210, () => { box(g, '#fffdf2', -78, -56, 156, 108, 4, 4); shape(g, '#e8596a', 'M0 -4 Q-26 -30 -12 -40 Q-2 -44 0 -32 Q2 -44 12 -40 Q26 -30 0 -4 Z', 3); words(g, 'With sympathy', 0, 24, 19, INK, 'italic 400'); }, .06 + sin(t) * .03));
    },
  },

  clock: {
    crop: [470, 246, 210], live: [500, 320, 760], indoors: true,
    draw(g, S) {
      const { t, s, p } = S, tock = sin(t * PI), out = s >= 0 ? max(0, sin(t * 2.4)) : .8;
      g.fillStyle = down(g, '#d9b9a8', '#c99f92', 0, 640); g.fillRect(-20, -20, 1000, 680); for (let x = 0; x < 980; x += 70) { box(g, 'rgba(160,80,80,.16)', x, -20, 34, 700, 0, 0); for (let y = 30; y < 640; y += 90) dot(g, 'rgba(255,240,220,.4)', x + 52, y + (x / 70 % 2) * 45, 6, 0); }
      // the other room
      box(g, '#f3c64e', 60, 70, 170, 126, 3, 5); box(g, '#9fd0ea', 76, 86, 138, 94, 0, 3); shape(g, '#5f8a6a', 'M76 180 L120 120 L150 156 L176 130 L214 180 Z', 3);
      at(g, 800, 640, () => { shape(g, '#4f7a8a', 'M-140 20 L-140 -150 Q-136 -196 -90 -190 L150 -190 L190 20 Z', 5); shape(g, '#5f8d9e', 'M-176 20 L-176 -94 Q-170 -124 -134 -116 L-126 -40 L190 -40 L190 20 Z', 5); });
      at(g, 812, 430, () => { shape(g, '#8a5a8f', 'M-90 120 Q-80 20 0 16 Q84 20 96 120 Z', 5); dot(g, '#f0c19a', 0, -40, 58, 5); shape(g, '#d8d2cc', 'M-58 -40 Q-70 -110 0 -110 Q70 -110 58 -36 Q40 -74 0 -74 Q-40 -74 -58 -40 Z', 4); dot(g, '#d8d2cc', 0, -112, 24, 4); const nap = s === 3 ? 0 : 1; if (nap) { line(g, INK, 'M-30 -36 Q-22 -30 -14 -36 M14 -36 Q22 -30 30 -36', 4.4); oval(g, INK, 0, -8, 7, 5 + tock * 2, 0, 0); } else { dot(g, INK, -22, -36, 5, 0); dot(g, INK, 22, -36, 5, 0); line(g, INK, 'M-16 -10 Q0 6 16 -10', 5); } });
      // weights and pendulum
      line(g, '#8a6a30', 'M410 380 L410 520 M520 380 L520 470', 4); for (const [x, y] of [[410, 520], [520, 470]]) { shape(g, '#7a4f34', `M${x - 16} ${y} Q${x - 24} ${y + 40} ${x} ${y + 66} Q${x + 24} ${y + 40} ${x + 16} ${y} Z`, 4); line(g, 'rgba(0,0,0,.3)', `M${x - 15} ${y + 16} L${x + 15} ${y + 24} M${x - 16} ${y + 34} L${x + 12} ${y + 42}`, 3); }
      at(g, 470, 360, () => { line(g, INK, 'M0 0 L0 170', 9); line(g, '#c98d5a', 'M0 0 L0 170', 5); shape(g, '#f3c64e', 'M0 150 Q34 160 28 196 Q20 224 0 232 Q-20 224 -28 196 Q-34 160 0 150 Z', 4); }, tock * .24);
      shape(g, '#5f8a4c', 'M330 360 Q300 300 330 260 Q300 220 340 190 Q366 230 344 262 Q370 300 348 350 Z M610 360 Q640 300 610 260 Q640 220 600 190 Q574 230 596 262 Q570 300 592 350 Z', 4); box(g, '#7a4f34', 344, 334, 252, 30, 5, 4.4);
      const c = { ...coat(S.look, 'chalet'), wall: '#c98d5a', trim: '#8a5a3c' }; house(g, 470, 336, .9, c, S);
      // the face, where a sensible house has a window
      if (S.cut < .5) at(g, 470, 236, () => { dot(g, '#fff6e6', 0, 0, 21, 3.6); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(g, INK, `M${cos(a) * 15} ${sin(a) * 15} L${cos(a) * 17.5} ${sin(a) * 17.5}`, 1.8); } line(g, INK, `M0 0 L${cos(t * .5) * 13} ${sin(t * .5) * 13} M0 0 L${cos(t * .05) * 8} ${sin(t * .05) * 8}`, 3); });
      shape(g, '#8a5a3c', 'M470 104 Q440 84 426 104 Q440 122 462 128 Q470 138 478 128 Q500 122 514 104 Q500 84 470 104 Z', 3.6);
      at(g, 470, 184, () => { box(g, '#3b2430', -17, -19, 34, 30, 3, 3); at(g, out * 4, out * 10 - 4, () => { dot(g, '#6fb0e0', 0, 0, 13, 3); shape(g, '#f6b73c', 'M-5 2 L0 14 L5 2 Z', 2.4); dot(g, INK, -5, -3, 2, 0); dot(g, INK, 5, -3, 2, 0); }, 0, .7 + out * .5); });
      if (out > .5 && s !== -1) words(g, 'CUCKOO', 560 + 24 * out, 150, 22 + out * 8, '#a83f4f');
      if (s === 0) for (let i = 0; i < 6; i++) fade(g, clamp(p * 8 - i), () => box(g, '#ffd25e', 636 + (i % 3) * 24, 350 - Math.floor(i / 3) * 18, 20, 13, 6, 2.4));
      if (s === 1) fade(g, ease(p * 4), () => at(g, 260, 330, () => { dot(g, '#f3c64e', 0, 0, 38, 4); dot(g, '#ffe9a8', 0, 0, 27, 3); words(g, 'BOSS', 0, 6, 17); shape(g, '#d8483c', 'M-20 34 L-30 84 L-10 70 L0 88 L10 70 L30 84 L20 34 Z', 3); }, sin(t * 2) * .08));
      if (s === 2) { at(g, 270, 320, () => { dot(g, '#fff6e6', 0, 0, 46, 4.4); line(g, INK, `M0 0 L${cos(-t * 5) * 34} ${sin(-t * 5) * 34} M0 0 L${cos(-t * .8) * 20} ${sin(-t * .8) * 20}`, 5); words(g, 'TUESDAY', 0, 78, 20); }); }
      if (s === 3) for (let i = 0; i < 18; i++) { const q = (t * .5 + hash(i)) % 1; dot(g, ['#f3c64e', '#e8596a', '#9fdcf2'][i % 3], 300 + hash(i + 8) * 340, 80 + q * 300, i % 3 ? 4.4 : 9, 2); }
    },
  },
};
function grass(g, d, c = '#8fc27a') { shape(g, c, d); }
function hump2(p) { return ease((p - .15) / .14) * (1 - ease((p - .85) / .12)); }
function floor10(t) { return Math.floor(t * 137); }
