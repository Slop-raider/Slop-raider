// Shared catalog for the Museum of Lost Things: rooms, word tiles, drawing validation,
// and Curator Barnaby's own collection. Runs identically in browser and Node.

export const PALETTE = [
  { name: 'Cream', hex: '#ece2cf' },
  { name: 'Wool', hex: '#9ca3ad' },
  { name: 'Crimson', hex: '#c84b44' },
  { name: 'Ochre', hex: '#e0a846' },
  { name: 'Slate', hex: '#557fa8' },
  { name: 'Moss', hex: '#5e8f66' },
  { name: 'Umber', hex: '#3d2c24' },
];

export const ROOMS = [
  {
    id: 'small',
    num: 'I',
    name: 'Small Things',
    short: 'Small Things',
    subtitle: 'Pockets, mittens, teeth & favourite spoons',
    velvet: '#6f222c',
    velvetLight: '#8c313d',
    wall: '#261812',
    wainscot: '#372319',
    floor: '#3b261a',
    doors: { east: 'flew', south: 'brother' },
  },
  {
    id: 'flew',
    num: 'II',
    name: 'Things That Flew Away',
    short: 'Flew Away',
    subtitle: 'Kites, balloons & far too many of Barnaby’s hats',
    velvet: '#203854',
    velvetLight: '#2e4e73',
    wall: '#19212c',
    wainscot: '#28313e',
    floor: '#34241b',
    doors: { west: 'small', south: 'unmissed' },
  },
  {
    id: 'brother',
    num: 'III',
    name: 'Things I Blame My Brother For',
    short: 'Blame My Brother',
    subtitle: 'Missing halves, borrowed leads & suspicious losses',
    velvet: '#214732',
    velvetLight: '#2f6145',
    wall: '#1b241b',
    wainscot: '#2a3627',
    floor: '#382418',
    doors: { north: 'small', east: 'unmissed' },
  },
  {
    id: 'unmissed',
    num: 'IV',
    name: "Things I Don't Really Miss",
    short: "Don't Miss",
    subtitle: 'Broken umbrellas, old arguments & whole summers',
    velvet: '#4b2349',
    velvetLight: '#663464',
    wall: '#241925',
    wainscot: '#352536',
    floor: '#322119',
    doors: { north: 'flew', west: 'brother' },
  },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export const KINDS = [
  { id: 'mitten', label: 'A mitten', wing: 'The Mitten Wing', noise: 'thump' },
  { id: 'umbrella', label: 'An umbrella', wing: 'The Umbrella Wing', noise: 'rattle' },
  { id: 'hat', label: 'A hat', wing: 'The Hat Wing', noise: 'flutter' },
  { id: 'spoon', label: 'A spoon', wing: 'The Spoon Wing', noise: 'clink' },
  { id: 'compass', label: 'A compass', wing: 'The Compass Wing', noise: 'clink' },
  { id: 'kite', label: 'A kite', wing: 'The Kite Wing', noise: 'flutter' },
  { id: 'balloon', label: 'A balloon', wing: 'The Balloon Wing', noise: 'squeak' },
  { id: 'tooth', label: 'A tooth', wing: 'The Tooth Wing', noise: 'clink' },
  { id: 'sock', label: 'A sock', wing: 'The Sock Wing', noise: 'thump' },
  { id: 'dog_lead', label: 'A dog lead', wing: 'The Dog Lead Wing', noise: 'rattle' },
  { id: 'marble', label: 'A marble', wing: 'The Marble Wing', noise: 'clink' },
  { id: 'key', label: 'A key', wing: 'The Key Wing', noise: 'clink' },
  { id: 'scarf', label: 'A scarf', wing: 'The Scarf Wing', noise: 'flutter' },
  { id: 'watch', label: 'A watch', wing: 'The Watch Wing', noise: 'clink' },
  { id: 'ring', label: 'A ring', wing: 'The Ring Wing', noise: 'clink' },
  { id: 'letter', label: 'A letter', wing: 'The Letter Wing', noise: 'flutter' },
  { id: 'photo', label: 'A photograph', wing: 'The Photograph Wing', noise: 'flutter' },
  { id: 'toy', label: 'A toy', wing: 'The Toy Wing', noise: 'squeak' },
  { id: 'book', label: 'A book', wing: 'The Book Wing', noise: 'thump' },
  { id: 'glasses', label: 'A pair of glasses', wing: 'The Glasses Wing', noise: 'clink' },
  { id: 'button', label: 'A button', wing: 'The Button Wing', noise: 'clink' },
  { id: 'coin', label: 'A coin', wing: 'The Coin Wing', noise: 'clink' },
  { id: 'shoe', label: 'A shoe', wing: 'The Shoe Wing', noise: 'thump' },
  { id: 'summer', label: 'A whole summer', wing: 'The Summer Wing', noise: 'flutter' },
  { id: 'argument', label: 'An argument', wing: 'The Argument Wing', noise: 'rattle' },
  { id: 'promise', label: 'A promise', wing: 'The Promise Wing', noise: 'squeak' },
  { id: 'thing', label: 'Something small', wing: 'The Oddments Wing', noise: 'rattle' },
];

export const KIND_BY_ID = Object.fromEntries(KINDS.map((k) => [k.id, k]));

export const WHERE_TILES = [
  'Left on a bus in the rain.',
  'Dropped at the lighthouse.',
  'Swallowed by the sofa.',
  'Left in a hotel drawer.',
  'Taken by the wind.',
  'Left on a park bench.',
  'Left on a train to nowhere.',
  'Fell out of my coat pocket.',
  'Lent out and never returned.',
  'Disappeared in the wash.',
  'Slipped down a drain.',
  'Given away by mistake.',
  'Somewhere between here and home.',
  'Vanished on a Tuesday.',
  'Buried in the garden.',
  'Lost in a house move.',
  'Dropped in the sea.',
  'Left at a stranger’s house.',
];

export const FEEL_TILES = [
  'Quietly sad.',
  'A little bit silly, really.',
  'Cross, even now.',
  'Softly nostalgic.',
  'Wistful on rainy days.',
  'I still think about it.',
  'Still slightly baffled.',
  'I’ve mostly forgiven it.',
  'Strangely relieved.',
  'It makes me laugh now.',
  'Fond of it still.',
  'Not sure why it mattered.',
  'Surprisingly heavy.',
  'A tiny bit proud.',
];

export const REMARK_TILES = [
  'I still have the other one.',
  'It never once pointed north.',
  'It had a tiny dent on the left.',
  'Do not tell my mother.',
  'We had a very good run.',
  'She said she’d be right back.',
  'It had my name inside.',
  'Please keep it out of the rain.',
  'I hope someone warm found it.',
  'Best thing I ever owned.',
  'I bought a worse one after.',
  'It never once worked properly.',
  'Nothing since has quite fit.',
  'It was already slightly broken.',
  'It smelled faintly of peppermint.',
  'I looked under the bed twice.',
  'Fair play to whoever kept it.',
  'It was definitely haunted.',
];

export const OFFERINGS = ['candle', 'flower', 'biscuit'];
export const FOUND_LABEL = 'Found it. It was in my coat.';
export const WING_THRESHOLD = 3;

export function formatLabel(tiles) {
  if (!tiles) return '';
  const w = WHERE_TILES[tiles.where];
  const f = FEEL_TILES[tiles.feel];
  const r = REMARK_TILES[tiles.remark];
  if (!w || !f || !r) return '';
  return `${w} ${f} ${r}`;
}

export function validateTiles(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const where = Number(raw.where);
  const feel = Number(raw.feel);
  const remark = Number(raw.remark);
  if (!Number.isInteger(where) || where < 0 || where >= WHERE_TILES.length) return null;
  if (!Number.isInteger(feel) || feel < 0 || feel >= FEEL_TILES.length) return null;
  if (!Number.isInteger(remark) || remark < 0 || remark >= REMARK_TILES.length) return null;
  return { where, feel, remark };
}

export function validateStrokes(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 24) return null;
  const out = [];
  let totalPts = 0;
  for (const s of raw) {
    if (!s || typeof s !== 'object') return null;
    const c = Number(s.c);
    const w = Number(s.w);
    if (!Number.isInteger(c) || c < 0 || c >= PALETTE.length) return null;
    if (!Number.isFinite(w)) return null;
    if (!Array.isArray(s.pts) || s.pts.length < 1 || s.pts.length > 90) return null;
    const pts = [];
    for (const p of s.pts) {
      if (!Array.isArray(p) || p.length < 2) return null;
      const x = Number(p[0]);
      const y = Number(p[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      pts.push([
        Math.round(Math.max(0.03, Math.min(0.97, x)) * 1000) / 1000,
        Math.round(Math.max(0.03, Math.min(0.97, y)) * 1000) / 1000,
      ]);
      totalPts++;
      if (totalPts > 460) return null;
    }
    out.push({
      c,
      w: Math.round(Math.max(0.035, Math.min(0.16, w)) * 1000) / 1000,
      pts,
    });
  }
  return out.length > 0 ? out : null;
}

// Helper to create compact stroke objects for Curator Barnaby's own collection.
const st = (c, w, ...pts) => ({ c, w, pts });
const circlePts = (cx, cy, rx, ry, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [+(cx + Math.cos(a) * rx).toFixed(3), +(cy + Math.sin(a) * ry).toFixed(3)];
  });

export const BARNABY_EXHIBITS = [
  // ---- Room I: Small Things ----
  {
    id: 'barnaby-212',
    caseNum: 212,
    room: 'small',
    kind: 'mitten',
    title: 'One grey mitten',
    tiles: { where: 0, feel: 0, remark: 0 }, // Left on a bus in the rain. Quietly sad. I still have the other one.
    curator: true,
    ownerName: 'Curator Barnaby',
    initialOfferings: { candle: 1, flower: 0, biscuit: 0 },
    strokes: [
      st(1, 0.14, [0.46, 0.25], [0.42, 0.42], [0.44, 0.68]),
      st(1, 0.14, [0.56, 0.26], [0.6, 0.45], [0.58, 0.68]),
      st(1, 0.11, [0.38, 0.56], [0.27, 0.46], [0.26, 0.41]),
      st(0, 0.09, [0.39, 0.72], [0.5, 0.73], [0.62, 0.72]),
      st(2, 0.045, [0.42, 0.63], [0.59, 0.63]),
    ],
  },
  {
    id: 'barnaby-104',
    caseNum: 104,
    room: 'small',
    kind: 'compass',
    title: 'A brass compass',
    tiles: { where: 1, feel: 1, remark: 1 }, // Dropped at the lighthouse. A little bit silly, really. It never once pointed north.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(3, 0.09, ...circlePts(0.5, 0.54, 0.26, 0.26, 16)),
      st(0, 0.14, [0.5, 0.42], [0.5, 0.66]),
      st(0, 0.14, [0.38, 0.54], [0.62, 0.54]),
      st(3, 0.07, [0.5, 0.22], [0.5, 0.28]),
      st(2, 0.055, [0.5, 0.54], [0.67, 0.61]),
      st(6, 0.05, [0.5, 0.54], [0.34, 0.47]),
    ],
  },
  {
    id: 'barnaby-108',
    caseNum: 108,
    room: 'small',
    kind: 'spoon',
    title: 'A favourite spoon',
    tiles: { where: 2, feel: 2, remark: 2 }, // Swallowed by the sofa. Cross, even now. It had a tiny dent on the left.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(1, 0.075, [0.24, 0.76], [0.44, 0.56], [0.58, 0.42]),
      st(0, 0.12, [0.63, 0.34], [0.74, 0.24], [0.78, 0.32], [0.68, 0.42], [0.63, 0.34]),
      st(0, 0.05, [0.26, 0.74], [0.54, 0.46]),
    ],
  },
  {
    id: 'barnaby-115',
    caseNum: 115,
    room: 'small',
    kind: 'tooth',
    title: 'A milk tooth',
    tiles: { where: 3, feel: 3, remark: 3 }, // Left in a hotel drawer. Softly nostalgic. Do not tell my mother.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(0, 0.13, [0.36, 0.36], [0.5, 0.33], [0.64, 0.36], [0.62, 0.54], [0.38, 0.54], [0.36, 0.36]),
      st(0, 0.1, [0.41, 0.54], [0.38, 0.74]),
      st(0, 0.1, [0.59, 0.54], [0.62, 0.73]),
      st(1, 0.04, [0.44, 0.41], [0.56, 0.41]),
    ],
  },

  // ---- Room II: Things That Flew Away ----
  {
    id: 'barnaby-201',
    caseNum: 201,
    room: 'flew',
    kind: 'kite',
    title: 'A red diamond kite',
    tiles: { where: 4, feel: 4, remark: 4 }, // Taken by the wind. Wistful on rainy days. We had a very good run.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(2, 0.1, [0.46, 0.18], [0.68, 0.42], [0.46, 0.66], [0.24, 0.42], [0.46, 0.18]),
      st(2, 0.13, [0.46, 0.3], [0.46, 0.54]),
      st(3, 0.045, [0.46, 0.18], [0.46, 0.66]),
      st(3, 0.045, [0.24, 0.42], [0.68, 0.42]),
      st(0, 0.04, [0.46, 0.66], [0.56, 0.76], [0.68, 0.74], [0.76, 0.85]),
      st(3, 0.06, [0.57, 0.75], [0.6, 0.78]),
      st(4, 0.06, [0.7, 0.76], [0.73, 0.79]),
    ],
  },
  {
    id: 'barnaby-205',
    caseNum: 205,
    room: 'flew',
    kind: 'balloon',
    title: 'A blue balloon',
    tiles: { where: 5, feel: 0, remark: 5 }, // Left on a park bench. Quietly sad. She said she'd be right back.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(4, 0.14, ...circlePts(0.5, 0.39, 0.18, 0.21, 14)),
      st(4, 0.15, [0.5, 0.33], [0.5, 0.47]),
      st(0, 0.05, [0.42, 0.3], [0.45, 0.26]),
      st(4, 0.065, [0.47, 0.63], [0.53, 0.63]),
      st(0, 0.04, [0.5, 0.64], [0.45, 0.73], [0.54, 0.81], [0.49, 0.89]),
    ],
  },
  {
    id: 'barnaby-209',
    caseNum: 209,
    room: 'flew',
    kind: 'hat',
    title: 'Barnaby’s Sunday bowler',
    tiles: { where: 4, feel: 2, remark: 6 }, // Taken by the wind. Cross, even now. It had my name inside.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(6, 0.14, [0.33, 0.56], [0.38, 0.34], [0.5, 0.28], [0.62, 0.34], [0.67, 0.56]),
      st(6, 0.14, [0.42, 0.46], [0.58, 0.46]),
      st(6, 0.09, [0.18, 0.6], [0.5, 0.63], [0.82, 0.6]),
      st(2, 0.055, [0.33, 0.55], [0.5, 0.57], [0.67, 0.55]),
    ],
  },
  {
    id: 'barnaby-210',
    caseNum: 210,
    room: 'flew',
    kind: 'hat',
    title: 'Barnaby’s gardening sunhat',
    tiles: { where: 6, feel: 5, remark: 7 }, // Left on a train to nowhere. I still think about it. Please keep it out of the rain.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(3, 0.12, [0.16, 0.6], [0.5, 0.66], [0.84, 0.6]),
      st(3, 0.13, [0.36, 0.54], [0.4, 0.35], [0.6, 0.35], [0.64, 0.54]),
      st(5, 0.06, [0.34, 0.54], [0.5, 0.56], [0.66, 0.54]),
      st(2, 0.065, [0.66, 0.52], [0.71, 0.48]),
    ],
  },
  {
    id: 'barnaby-211',
    caseNum: 211,
    room: 'flew',
    kind: 'hat',
    title: 'Barnaby’s woollen cap',
    tiles: { where: 7, feel: 3, remark: 8 }, // Fell out of my coat pocket. Softly nostalgic. I hope someone warm found it.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(5, 0.14, [0.3, 0.64], [0.36, 0.4], [0.5, 0.32], [0.64, 0.4], [0.7, 0.64]),
      st(5, 0.13, [0.4, 0.52], [0.6, 0.52]),
      st(0, 0.1, [0.27, 0.67], [0.5, 0.69], [0.73, 0.67]),
      st(0, 0.11, [0.5, 0.23], [0.51, 0.23]),
    ],
  },

  // ---- Room III: Things I Blame My Brother For ----
  {
    id: 'barnaby-302',
    caseNum: 302,
    room: 'brother',
    kind: 'dog_lead',
    title: 'A coiled dog lead',
    tiles: { where: 8, feel: 0, remark: 5 }, // Lent out and never returned. Quietly sad. She said she'd be right back.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(2, 0.075, ...circlePts(0.47, 0.54, 0.22, 0.19, 14)),
      st(2, 0.07, [0.62, 0.4], [0.72, 0.28], [0.78, 0.33]),
      st(3, 0.07, [0.76, 0.36], [0.8, 0.43]),
      st(2, 0.06, [0.3, 0.65], [0.22, 0.76]),
    ],
  },
  {
    id: 'barnaby-306',
    caseNum: 306,
    room: 'brother',
    kind: 'sock',
    title: 'One striped sock',
    tiles: { where: 9, feel: 6, remark: 0 }, // Disappeared in the wash. Still slightly baffled. I still have the other one.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(0, 0.14, [0.42, 0.24], [0.44, 0.58], [0.66, 0.72]),
      st(2, 0.06, [0.37, 0.33], [0.49, 0.33]),
      st(4, 0.06, [0.38, 0.44], [0.5, 0.44]),
      st(2, 0.08, [0.65, 0.71], [0.7, 0.74]),
    ],
  },
  {
    id: 'barnaby-311',
    caseNum: 311,
    room: 'brother',
    kind: 'marble',
    title: 'A blue glass marble',
    tiles: { where: 10, feel: 2, remark: 9 }, // Slipped down a drain. Cross, even now. Best thing I ever owned.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(4, 0.15, ...circlePts(0.5, 0.52, 0.18, 0.18, 14)),
      st(4, 0.16, [0.5, 0.52], [0.51, 0.52]),
      st(0, 0.065, [0.36, 0.56], [0.48, 0.48], [0.64, 0.46]),
      st(5, 0.06, [0.4, 0.62], [0.54, 0.58], [0.63, 0.56]),
      st(0, 0.055, [0.41, 0.4], [0.44, 0.38]),
    ],
  },
  {
    id: 'barnaby-314',
    caseNum: 314,
    room: 'brother',
    kind: 'hat',
    title: 'Barnaby’s spare rain hat',
    tiles: { where: 11, feel: 7, remark: 10 }, // Given away by mistake. I've mostly forgiven it. I bought a worse one after.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(3, 0.13, [0.34, 0.54], [0.42, 0.3], [0.58, 0.3], [0.66, 0.54]),
      st(3, 0.1, [0.16, 0.58], [0.34, 0.54], [0.66, 0.54], [0.84, 0.62]),
      st(6, 0.045, [0.35, 0.54], [0.65, 0.54]),
    ],
  },

  // ---- Room IV: Things I Don't Really Miss ----
  {
    id: 'barnaby-403',
    caseNum: 403,
    room: 'unmissed',
    kind: 'umbrella',
    title: 'A black umbrella',
    tiles: { where: 0, feel: 8, remark: 11 }, // Left on a bus in the rain. Strangely relieved. It never once worked properly.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(6, 0.11, [0.2, 0.46], [0.34, 0.28], [0.5, 0.24], [0.66, 0.28], [0.8, 0.46]),
      st(6, 0.09, [0.24, 0.44], [0.5, 0.38], [0.76, 0.44]),
      st(3, 0.055, [0.5, 0.22], [0.5, 0.74], [0.56, 0.8], [0.62, 0.76]),
    ],
  },
  {
    id: 'barnaby-407',
    caseNum: 407,
    room: 'unmissed',
    kind: 'argument',
    title: 'An old argument',
    tiles: { where: 12, feel: 9, remark: 11 }, // Somewhere between here and home. It makes me laugh now. It never once worked properly.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(2, 0.075, [0.24, 0.42], [0.36, 0.26], [0.45, 0.39], [0.58, 0.24], [0.67, 0.38], [0.78, 0.34]),
      st(3, 0.07, [0.54, 0.44], [0.43, 0.56], [0.57, 0.58], [0.45, 0.76]),
      st(0, 0.06, [0.26, 0.62], [0.36, 0.66]),
      st(0, 0.06, [0.68, 0.6], [0.76, 0.66]),
    ],
  },
  {
    id: 'barnaby-412',
    caseNum: 412,
    room: 'unmissed',
    kind: 'summer',
    title: 'A whole summer',
    tiles: { where: 13, feel: 3, remark: 12 }, // Vanished on a Tuesday. Softly nostalgic. Nothing since has quite fit.
    curator: true,
    ownerName: 'Curator Barnaby',
    strokes: [
      st(3, 0.14, ...circlePts(0.5, 0.42, 0.13, 0.13, 12)),
      st(3, 0.14, [0.5, 0.42], [0.51, 0.42]),
      st(3, 0.045, [0.5, 0.18], [0.5, 0.24]),
      st(3, 0.045, [0.26, 0.42], [0.32, 0.42]),
      st(3, 0.045, [0.68, 0.42], [0.74, 0.42]),
      st(3, 0.045, [0.33, 0.25], [0.37, 0.29]),
      st(3, 0.045, [0.67, 0.25], [0.63, 0.29]),
      st(4, 0.075, [0.2, 0.7], [0.35, 0.66], [0.5, 0.72], [0.65, 0.66], [0.8, 0.7]),
      st(4, 0.065, [0.26, 0.8], [0.5, 0.78], [0.74, 0.8]),
    ],
  },
];
