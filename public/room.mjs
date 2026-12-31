// Shared bedroom geometry, 24 surreal blink mutations, deck pacing and hit-testing.
// Used identically by the browser client and the validating server.

export const ROOM_W = 1200;
export const ROOM_H = 750;
// Core safe rectangle containing every interactive object (fits both landscape and portrait phones).
export const CORE = Object.freeze({ x: 110, y: 40, w: 980, h: 665 });

export const NIGHT_LENGTH = 12;
export const MAX_MISTAKES = 3;
export const VOTE_BLINKS = 5;
export const IDEA_BLINKS = NIGHT_LENGTH;

export const WATER_START_S = 5.2;
export const MAX_HOLD_S = 8.2;
export const BLINK_MS = 420;

// Each mutation changes exactly one thing in the bedroom and persists for the rest of the night.
// Hitboxes are [x, y, w, h] in ROOM_W x ROOM_H coordinates, generously padded for touch accuracy.
export const MUTATIONS = Object.freeze([
  {
    id: 'two_doors',
    title: 'Second door',
    caption: 'There are now two doors.',
    requires: [],
    group: 'door2',
    focus: [228, 305],
    boxes: [[176, 154, 108, 296]],
  },
  {
    id: 'nose_handle',
    title: 'Nose doorknob',
    caption: 'The brass handle on the second door is a nose.',
    requires: ['two_doors'],
    group: 'door2_knob',
    focus: [256, 312],
    boxes: [[212, 268, 86, 86]],
  },
  {
    id: 'door_ajar',
    title: 'Door cracked open',
    caption: 'The first door is ajar. Something is peeking in.',
    requires: [],
    group: 'door1',
    focus: [152, 302],
    boxes: [[102, 146, 94, 312]],
  },
  {
    id: 'sea_cart',
    title: 'Drained sea & cart',
    caption: 'The sea went out and left a shopping cart on the sand.',
    requires: [],
    group: 'painting',
    focus: [392, 198],
    boxes: [[290, 118, 206, 162]],
  },
  {
    id: 'sea_puddle',
    title: 'Leaking painting',
    caption: 'Seawater dripped out of the painting onto the dresser.',
    requires: ['sea_cart'],
    group: 'painting_drip',
    focus: [420, 298],
    boxes: [[358, 252, 142, 96]],
  },
  {
    id: 'man_gone',
    title: 'Empty family photo',
    caption: 'The man climbed out of the family photo.',
    requires: [],
    group: 'photo',
    focus: [338, 318],
    boxes: [[292, 272, 92, 86]],
  },
  {
    id: 'man_sill',
    title: 'Man on the sill',
    caption: 'The man from the photo is sitting on the windowsill.',
    requires: ['man_gone'],
    group: 'man_stage2',
    focus: [586, 302],
    boxes: [[542, 252, 92, 96]],
  },
  {
    id: 'man_cart',
    title: 'Man in the painting',
    caption: 'He climbed into the painting and took the shopping cart.',
    requires: ['man_sill', 'sea_cart'],
    group: 'man_stage3',
    focus: [414, 212],
    // Fair hit-testing: accept tapping him in the painting OR the sill he just hopped off.
    boxes: [[304, 128, 186, 144], [548, 258, 82, 86]],
  },
  {
    id: 'moon_egg',
    title: 'Fried-egg moon',
    caption: 'The moon is a sunny-side-up egg.',
    requires: [],
    group: 'sky_moon',
    focus: [614, 160],
    boxes: [[560, 108, 112, 104]],
  },
  {
    id: 'window_giraffe',
    title: 'Window giraffe',
    caption: 'A giraffe is looking in through the window.',
    requires: [],
    group: 'sky_right',
    focus: [698, 198],
    boxes: [[642, 120, 110, 174]],
  },
  {
    id: 'curtain_vines',
    title: 'Vine curtains',
    caption: 'The curtains turned into hanging jungle vines.',
    requires: [],
    group: 'curtains',
    focus: [534, 214],
    boxes: [[496, 94, 78, 244], [712, 94, 78, 244]],
  },
  {
    id: 'clock_melt',
    title: 'Melting alarm clock',
    caption: 'The alarm clock melted over the edge of the dresser.',
    requires: [],
    group: 'clock',
    focus: [454, 344],
    boxes: [[406, 286, 98, 112]],
  },
  {
    id: 'books_bread',
    title: 'Bread on the shelf',
    caption: 'All the books turned into loaves of bread.',
    requires: [],
    group: 'books',
    focus: [856, 254],
    boxes: [[786, 186, 140, 138]],
  },
  {
    id: 'plant_sunflower',
    title: 'Watching sunflower',
    caption: 'The houseplant grew a giant sunflower with an eye.',
    requires: [],
    group: 'plant',
    focus: [856, 114],
    boxes: [[794, 48, 128, 132]],
  },
  {
    id: 'cat_giant',
    title: 'Staring black cat',
    caption: 'The tiny ceramic cat is now a real cat, staring at you.',
    requires: [],
    group: 'cat',
    focus: [848, 396],
    boxes: [[786, 326, 136, 142]],
  },
  {
    id: 'mirror_dog',
    title: 'Golden retriever reflection',
    caption: 'There is a golden retriever in the mirror instead of you.',
    requires: [],
    group: 'mirror',
    focus: [1016, 198],
    boxes: [[952, 128, 128, 142]],
  },
  {
    id: 'lamp_jellyfish',
    title: 'Jellyfish lamp',
    caption: 'The bedside lampshade is a glowing jellyfish.',
    requires: [],
    group: 'lamp',
    focus: [1024, 336],
    boxes: [[956, 270, 136, 146]],
  },
  {
    id: 'water_goldfish',
    title: 'Goldfish in the glass',
    caption: 'There is a goldfish swimming in your water glass.',
    requires: [],
    group: 'glass',
    focus: [956, 404],
    boxes: [[912, 356, 88, 96]],
  },
  {
    id: 'ceiling_slippers',
    title: 'Ceiling slippers',
    caption: 'A pair of pink slippers is stuck upside-down to the ceiling.',
    requires: [],
    group: 'ceiling_left',
    focus: [378, 72],
    boxes: [[298, 36, 168, 76]],
  },
  {
    id: 'ceiling_disco',
    title: 'Disco ball',
    caption: 'The ceiling lamp is a spinning disco ball.',
    requires: [],
    group: 'ceiling_lamp',
    focus: [642, 74],
    boxes: [[578, 32, 128, 86]],
  },
  {
    id: 'rug_pond',
    title: 'Koi pond rug',
    caption: 'The bedroom rug is now a koi pond.',
    requires: [],
    group: 'rug',
    focus: [612, 514],
    boxes: [[432, 462, 364, 108]],
  },
  {
    id: 'slippers_ducks',
    title: 'Duck slippers',
    caption: 'Your slippers turned into two polite ducks.',
    requires: [],
    group: 'slippers',
    focus: [336, 516],
    boxes: [[262, 466, 152, 98]],
  },
  {
    id: 'bed_fox',
    title: 'Fox on the bed',
    caption: 'A sleeping fox curled up at the foot of your bed.',
    requires: [],
    group: 'foot_bed',
    focus: [792, 608],
    boxes: [[692, 550, 198, 118]],
  },
  {
    id: 'duvet_checker',
    title: 'Picnic tablecloth duvet',
    caption: 'Your blanket turned into a red gingham picnic cloth.',
    requires: [],
    group: 'duvet',
    focus: [600, 652],
    boxes: [[132, 578, 936, 134]],
  },
]);

export const BY_ID = new Map(MUTATIONS.map((m) => [m.id, m]));

export function getMutation(id) {
  return BY_ID.get(id) || null;
}

export function clockLabel(step) {
  const totalMins = Math.max(0, Math.min(NIGHT_LENGTH, step)) * 30;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const hour12 = h === 0 ? 12 : h;
  return `${hour12}:${m === 0 ? '00' : String(m).padStart(2, '0')} AM`;
}

export function hitMutation(id, x, y) {
  const m = BY_ID.get(id);
  if (!m || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  for (const [bx, by, bw, bh] of m.boxes) {
    if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) return true;
  }
  return false;
}

// Check if a point lies inside the playable room viewport (excluding outside margins).
export function inRoom(x, y) {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 85 && x <= ROOM_W - 85 && y >= 24 && y <= ROOM_H - 18;
}

export function validDeck(ids) {
  if (!Array.isArray(ids) || ids.length !== NIGHT_LENGTH) return false;
  const seen = new Set();
  for (const id of ids) {
    const m = BY_ID.get(id);
    if (!m || seen.has(id)) return false;
    for (const req of m.requires) if (!seen.has(req)) return false;
    seen.add(id);
  }
  return true;
}

function pick(list, rng) {
  return list[Math.floor(rng() * list.length) % list.length];
}

// Builds a 12-blink surreal deck.
// Night 1 highlights the iconic opening rhythm (two doors, nose handle, drained sea cart,
// and the escaping photo man's full 3-step journey) interleaved with fresh room changes.
// Later nights shuffle freely across all 24 mutations while always honoring prerequisites.
export function buildNightDeck(rng = Math.random, nightNumber = 1) {
  const chosen = [];
  const has = new Set();
  const add = (id) => {
    if (has.has(id) || !BY_ID.has(id)) return false;
    for (const req of BY_ID.get(id).requires) if (!has.has(req)) return false;
    chosen.push(id);
    has.add(id);
    return true;
  };
  const available = (exclude = new Set()) =>
    MUTATIONS.filter((m) => !has.has(m.id) && !exclude.has(m.id) && m.requires.every((r) => has.has(r)));

  if (nightNumber <= 1) {
    // Iconic opening: two doors, then nose handle & drained sea painting, then man escapes photo.
    add('two_doors');
    if (rng() < 0.5) {
      add('nose_handle');
      add('sea_cart');
    } else {
      add('sea_cart');
      add('nose_handle');
    }
    add('man_gone');

    const reserved = new Set(['man_sill', 'man_cart']);
    // Interleave the man's journey across the night so the morning flipbook tells a story.
    const stage2At = 6 + Math.floor(rng() * 2); // blink 7 or 8
    const stage3At = 9 + Math.floor(rng() * 2); // blink 10 or 11
    while (chosen.length < NIGHT_LENGTH) {
      const idx = chosen.length;
      if (idx === stage2At && !has.has('man_sill')) {
        add('man_sill');
        continue;
      }
      if (idx === stage3At && !has.has('man_cart')) {
        add('man_cart');
        continue;
      }
      const pool = available(reserved);
      add(pick(pool, rng).id);
    }
    return chosen;
  }

  // Subsequent nights: keep variety high while occasionally weaving chains!
  const starterPool = MUTATIONS.filter((m) => m.requires.length === 0);
  add(pick(starterPool, rng).id);
  while (chosen.length < NIGHT_LENGTH) {
    const pool = available();
    // Give follow-up chain mutations a pleasant boost so multi-stage stories still happen often.
    const chains = pool.filter((m) => m.requires.length > 0);
    if (chains.length && rng() < 0.42) {
      add(pick(chains, rng).id);
    } else {
      add(pick(pool, rng).id);
    }
  }
  return chosen;
}

// Seeded house flipbooks so the "Other sleepers" gallery always has delightful nights to scrub.
export function houseNights() {
  return [
    {
      id: 'house-1',
      name: 'House Guest',
      survived: true,
      spotted: 12,
      mistakes: 1,
      missed: null,
      deck: [
        'two_doors', 'nose_handle', 'sea_cart', 'man_gone',
        'moon_egg', 'lamp_jellyfish', 'man_sill', 'rug_pond',
        'books_bread', 'man_cart', 'ceiling_slippers', 'bed_fox',
      ],
    },
    {
      id: 'house-2',
      name: 'Night Owl',
      survived: false,
      spotted: 8,
      mistakes: 3,
      missed: 'duvet_checker',
      deck: [
        'door_ajar', 'sea_cart', 'mirror_dog', 'slippers_ducks',
        'man_gone', 'window_giraffe', 'man_sill', 'ceiling_disco',
        'duvet_checker', 'clock_melt', 'plant_sunflower', 'cat_giant',
      ],
    },
    {
      id: 'house-3',
      name: 'Insomniac',
      survived: true,
      spotted: 12,
      mistakes: 0,
      missed: null,
      deck: [
        'two_doors', 'curtain_vines', 'cat_giant', 'water_goldfish',
        'sea_cart', 'sea_puddle', 'nose_handle', 'clock_melt',
        'plant_sunflower', 'mirror_dog', 'slippers_ducks', 'ceiling_disco',
      ],
    },
  ];
}
