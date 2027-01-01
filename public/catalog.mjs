// Shared building catalog: rooms, floors, lights, objects, sounds, passengers,
// carried items, safe word tiles, founding floors, and passenger interaction rules.

export const MAX_SLOTS = 6;
export const MAX_WEIGHT = 480;
export const MAX_AWKWARD = 100;
export const MAX_RIDERS = 4;

export const ROOMS = [
  { id: 'swamp', label: 'Swamp', bg1: '#233b2e', bg2: '#182b20', accent: '#6fa86f' },
  { id: 'office', label: 'Office', bg1: '#d8d4c5', bg2: '#b8b3a2', accent: '#6c7c8c' },
  { id: 'beach', label: 'Beach', bg1: '#70c5e8', bg2: '#3f96c4', accent: '#f6d57a' },
  { id: 'disco', label: 'Silent Disco', bg1: '#1d1035', bg2: '#0f071f', accent: '#ff4fd8' },
  { id: 'corridor', label: 'Corridor', bg1: '#3c3633', bg2: '#1e1a18', accent: '#c9a66b' },
  { id: 'ballroom', label: 'Ballroom', bg1: '#5a1b27', bg2: '#350d15', accent: '#e5bc65' },
  { id: 'greenhouse', label: 'Greenhouse', bg1: '#9ad0b8', bg2: '#5d9b82', accent: '#2f6d4a' },
  { id: 'aquarium', label: 'Aquarium', bg1: '#0c4f78', bg2: '#062c47', accent: '#5be6ff' },
  { id: 'laundromat', label: 'Laundromat', bg1: '#cbe0e6', bg2: '#9cbcc7', accent: '#f2785c' },
  { id: 'rooftop', label: 'Cloud Roof', bg1: '#8db9ea', bg2: '#e9b897', accent: '#ffffff' },
];

export const FLOORS = [
  { id: 'carpet', label: 'Office Carpet', c1: '#516273', c2: '#435261' },
  { id: 'mud', label: 'Swamp Mud', c1: '#3c4a2e', c2: '#29341e' },
  { id: 'sand', label: 'Beach Sand', c1: '#e4c788', c2: '#cfa963' },
  { id: 'disco_tile', label: 'Disco Tiles', c1: '#23163d', c2: '#ff4fd8' },
  { id: 'checker', label: 'Checker Tile', c1: '#ede9df', c2: '#2b2d30' },
  { id: 'velvet', label: 'Red Carpet', c1: '#8f1d2c', c2: '#6b121e' },
  { id: 'grass', label: 'Park Grass', c1: '#548c42', c2: '#3e6e30' },
  { id: 'concrete', label: 'Wet Concrete', c1: '#7c8085', c2: '#5d6166' },
];

export const LIGHTS = [
  { id: 'fluorescent', label: 'Fluorescent', tint: 'rgba(225,245,255,0.12)' },
  { id: 'sunset', label: 'Warm Sunset', tint: 'rgba(255,158,72,0.20)' },
  { id: 'strobe', label: 'Disco Strobe', tint: 'rgba(255,70,220,0.18)' },
  { id: 'eerie', label: 'Eerie Lamp', tint: 'rgba(10,12,18,0.42)' },
  { id: 'moonlight', label: 'Moonlight', tint: 'rgba(85,120,215,0.22)' },
  { id: 'aquarium', label: 'Underwater', tint: 'rgba(40,215,235,0.18)' },
  { id: 'candle', label: 'Candlelight', tint: 'rgba(255,180,70,0.22)' },
];

export const OBJECTS = [
  { id: 'photocopier', label: 'Photocopier' },
  { id: 'mystery_door', label: 'Breathing Door' },
  { id: 'disco_ball', label: 'Disco Ball' },
  { id: 'water_cooler', label: 'Water Cooler' },
  { id: 'palm_tree', label: 'Palm Tree' },
  { id: 'vending', label: 'Vending Machine' },
  { id: 'grill', label: 'BBQ Grill' },
  { id: 'cactus', label: 'Potted Cactus' },
  { id: 'duck_pond', label: 'Duck Pond' },
  { id: 'piano', label: 'Grand Piano' },
  { id: 'cone', label: 'Traffic Cone' },
  { id: 'flamingo', label: 'Pink Flamingo' },
  { id: 'neon_sign', label: 'Neon Sign' },
  { id: 'cabinet', label: 'Filing Cabinet' },
  { id: 'beanbag', label: 'Beanbag Chair' },
  { id: 'fern', label: 'Office Fern' },
];

export const SOUNDS = [
  { id: 'frogs', label: 'Swamp Frogs' },
  { id: 'copier', label: 'Photocopier' },
  { id: 'disco_bass', label: 'Silent Disco' },
  { id: 'breathing', label: 'Breathing' },
  { id: 'waves', label: 'Ocean Waves' },
  { id: 'phone', label: 'Office Phone' },
  { id: 'organ', label: 'Dramatic Organ' },
  { id: 'jazz', label: 'Smooth Jazz' },
  { id: 'ducks', label: 'Duck Quacks' },
  { id: 'crickets', label: 'Night Crickets' },
];

export const CHARACTERS = [
  { id: 'walrus', label: 'Walrus', weight: 165, tip: 28, color: '#7b685d', blurb: 'Heavy & tender. Cries if a baby cries.' },
  { id: 'goat', label: 'Goat', weight: 45, tip: 18, color: '#d8d0c0', blurb: 'Eats bouquets, cake, and tax forms nearby.' },
  { id: 'bride', label: 'Bride', weight: 60, tip: 24, color: '#f7f3eb', blurb: 'Guards her bouquet. Hates BBQ smoke.' },
  { id: 'tuba', label: 'Tuba Player', weight: 95, tip: 22, color: '#455a7c', blurb: 'Honks loudly. Makes babies cry.' },
  { id: 'baby', label: 'Baby', weight: 18, tip: 20, color: '#f8d2c4', blurb: 'Tiny, loud. Loves clowns & goldfish.' },
  { id: 'bbq', label: 'BBQ Dad', weight: 105, tip: 22, color: '#d45a3b', blurb: 'Sizzling grill. Melts ice sculptures.' },
  { id: 'ice', label: 'Ice Sculpture', weight: 120, tip: 30, color: '#9de5f8', blurb: 'Fancy & chilly. Melts near heat.' },
  { id: 'accountant', label: 'Accountant', weight: 70, tip: 18, color: '#586575', blurb: 'Fears clowns & goats. Loves coffee.' },
  { id: 'mime', label: 'Mime', weight: 55, tip: 22, color: '#2b2b30', blurb: 'Stares silently. Creeps out neighbors.' },
  { id: 'clown', label: 'Clown', weight: 65, tip: 20, color: '#e5484d', blurb: 'Cheers up babies. Terrifies accountants.' },
];

export const ITEMS = [
  { id: 'tie', label: 'Red Tie', tags: ['dapper'] },
  { id: 'bouquet', label: 'Bouquet', tags: ['edible', 'floral'] },
  { id: 'grill_pan', label: 'Hot Grill', tags: ['hot', 'smoky'] },
  { id: 'tuba_horn', label: 'Brass Tuba', tags: ['loud'] },
  { id: 'cake', label: 'Birthday Cake', tags: ['edible', 'sweet'] },
  { id: 'goldfish', label: 'Goldfish Bowl', tags: ['cute'] },
  { id: 'coffee', label: 'Hot Coffee', tags: ['coffee', 'warm'] },
  { id: 'doll', label: 'Cursed Doll', tags: ['creepy'] },
  { id: 'sax', label: 'Saxophone', tags: ['jazzy'] },
  { id: 'taxes', label: 'Tax Forms', tags: ['edible', 'paper'] },
];

export const WORD_TILES = [
  // Openers
  'Hold the door!', 'Going up?', 'Excuse me,', 'Don\'t look,', 'Quick!', 'Wait for me,',
  'No eye contact.', 'I promise', 'Is this going up?', 'Make room,', 'Sorry,', 'Press nine,',
  // Subjects / Middle
  'my walrus', 'this goat', 'my bouquet', 'the baby', 'my barbecue', 'this ice',
  'my briefcase', 'the tuba', 'my soup', 'something', 'everybody', 'the floor',
  'my cheese', 'my fish', 'this meeting', 'my hat',
  // Twists / Endings
  'is melting.', 'is very heavy.', 'is late.', 'is breathing.', 'bites.', 'cries easily.',
  'smells weird.', 'costs extra.', 'cannot wait.', 'is haunted.', 'loves jazz.', 'ate my keys.',
  'belongs upstairs.', 'is completely fine.',
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((x) => [x.id, x]));
export const FLOOR_BY_ID = Object.fromEntries(FLOORS.map((x) => [x.id, x]));
export const LIGHT_BY_ID = Object.fromEntries(LIGHTS.map((x) => [x.id, x]));
export const OBJECT_BY_ID = Object.fromEntries(OBJECTS.map((x) => [x.id, x]));
export const SOUND_BY_ID = Object.fromEntries(SOUNDS.map((x) => [x.id, x]));
export const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map((x) => [x.id, x]));
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((x) => [x.id, x]));
export const TILE_SET = new Set(WORD_TILES);

export function formatTiles(tiles) {
  if (!Array.isArray(tiles) || !tiles.length) return 'Going up?';
  return tiles.filter((t) => TILE_SET.has(t)).slice(0, 4).join(' ') || 'Going up?';
}

export function sanitizeBlueprint(raw = {}) {
  const pick = (id, map, list) => (typeof id === 'string' && map[id] ? id : list[0].id);
  const rawObjs = Array.isArray(raw.objects) ? raw.objects : [];
  const objects = [];
  for (const o of rawObjs) {
    if (typeof o === 'string' && OBJECT_BY_ID[o] && !objects.includes(o)) objects.push(o);
    if (objects.length >= 3) break;
  }
  const rawTiles = Array.isArray(raw.tiles) ? raw.tiles : [];
  const tiles = rawTiles.filter((t) => typeof t === 'string' && TILE_SET.has(t)).slice(0, 4);
  if (!tiles.length) tiles.push('Going up?');
  return {
    room: pick(raw.room, ROOM_BY_ID, ROOMS),
    floorMat: pick(raw.floorMat, FLOOR_BY_ID, FLOORS),
    light: pick(raw.light, LIGHT_BY_ID, LIGHTS),
    objects,
    sound: pick(raw.sound, SOUND_BY_ID, SOUNDS),
    char: pick(raw.char, CHAR_BY_ID, CHARACTERS),
    item: pick(raw.item, ITEM_BY_ID, ITEMS),
    tiles,
  };
}

export function randomBlueprint(rng = Math.random) {
  const one = (arr) => arr[Math.floor(rng() * arr.length)];
  const objs = [];
  while (objs.length < 2 + Math.floor(rng() * 2)) {
    const o = one(OBJECTS).id;
    if (!objs.includes(o)) objs.push(o);
  }
  const t1 = WORD_TILES[Math.floor(rng() * 12)];
  const t2 = WORD_TILES[12 + Math.floor(rng() * 16)];
  const t3 = WORD_TILES[28 + Math.floor(rng() * (WORD_TILES.length - 28))];
  return sanitizeBlueprint({
    room: one(ROOMS).id,
    floorMat: one(FLOORS).id,
    light: one(LIGHTS).id,
    objects: objs,
    sound: one(SOUNDS).id,
    char: one(CHARACTERS).id,
    item: one(ITEMS).id,
    tiles: [t1, t2, t3],
  });
}

// Ten founding tenant floors so the building feels rich and funny from the very first ride.
// As real players build floors, player floors take permanent numbers 1, 2, 3... while founding
// floors stay alive right above them (or fill in early floors until claimed).
export const FOUNDING_FLOORS = [
  {
    ownerId: 'founder:swamp', ownerName: 'BUILDING SUPER',
    room: 'swamp', floorMat: 'carpet', light: 'fluorescent',
    objects: ['water_cooler', 'photocopier', 'fern'], sound: 'frogs',
    char: 'walrus', item: 'tie', tiles: ['Going up?', 'Excuse me,', 'this meeting', 'is late.'],
  },
  {
    ownerId: 'founder:bride', ownerName: 'CHAPEL DESK',
    room: 'ballroom', floorMat: 'velvet', light: 'candle',
    objects: ['piano', 'fern'], sound: 'organ',
    char: 'bride', item: 'bouquet', tiles: ['Hold the door!', 'my bouquet', 'cannot wait.'],
  },
  {
    ownerId: 'founder:corridor', ownerName: 'ROOM 404',
    room: 'corridor', floorMat: 'concrete', light: 'eerie',
    objects: ['mystery_door', 'cone'], sound: 'breathing',
    char: 'goat', item: 'taxes', tiles: ['Quick!', 'this goat', 'ate my keys.'],
  },
  {
    ownerId: 'founder:tuba', ownerName: 'BRASS DEPT',
    room: 'office', floorMat: 'checker', light: 'fluorescent',
    objects: ['vending', 'cabinet'], sound: 'jazz',
    char: 'tuba', item: 'tuba_horn', tiles: ['Make room,', 'the tuba', 'belongs upstairs.'],
  },
  {
    ownerId: 'founder:nursery', ownerName: 'SPIN CYCLE',
    room: 'laundromat', floorMat: 'checker', light: 'moonlight',
    objects: ['duck_pond', 'beanbag'], sound: 'ducks',
    char: 'baby', item: 'cake', tiles: ['Sorry,', 'the baby', 'cries easily.'],
  },
  {
    ownerId: 'founder:ice', ownerName: 'DEEP FREEZE',
    room: 'aquarium', floorMat: 'concrete', light: 'aquarium',
    objects: ['neon_sign', 'beanbag'], sound: 'waves',
    char: 'ice', item: 'goldfish', tiles: ['Press nine,', 'this ice', 'is melting.'],
  },
  {
    ownerId: 'founder:bbq', ownerName: 'SKY PATIO',
    room: 'rooftop', floorMat: 'grass', light: 'sunset',
    objects: ['grill', 'flamingo', 'palm_tree'], sound: 'crickets',
    char: 'bbq', item: 'grill_pan', tiles: ['Wait for me,', 'my barbecue', 'is completely fine.'],
  },
  {
    ownerId: 'founder:beach', ownerName: 'HR BEACH',
    room: 'beach', floorMat: 'sand', light: 'sunset',
    objects: ['photocopier', 'palm_tree', 'flamingo'], sound: 'copier',
    char: 'accountant', item: 'coffee', tiles: ['No eye contact.', 'my briefcase', 'is very heavy.'],
  },
  {
    ownerId: 'founder:disco', ownerName: 'CLUB HUSH',
    room: 'disco', floorMat: 'disco_tile', light: 'strobe',
    objects: ['disco_ball', 'neon_sign'], sound: 'disco_bass',
    char: 'mime', item: 'doll', tiles: ['Don\'t look,', 'something', 'is haunted.'],
  },
  {
    ownerId: 'founder:clown', ownerName: 'BOTANY DEPT',
    room: 'greenhouse', floorMat: 'grass', light: 'sunset',
    objects: ['cactus', 'palm_tree', 'duck_pond'], sound: 'phone',
    char: 'clown', item: 'sax', tiles: ['I promise', 'everybody', 'loves jazz.'],
  },
].map((f) => ({ ...f, ...sanitizeBlueprint(f) }));

// Evaluates interaction between two passengers in slots a.slot and b.slot.
// Returns null or { kind: 'bad'|'good', key, awkward, tipBonus, label, sfx, effect }
export function evaluatePair(a, b) {
  const dist = Math.abs(a.slot - b.slot);
  if (dist === 0) return null;
  const itemA = ITEM_BY_ID[a.item];
  const itemB = ITEM_BY_ID[b.item];
  const hasTag = (p, item, tag) => !p.itemRuined && item?.tags?.includes(tag);

  // Helper to test ordered (actor, target)
  const checkOrdered = (x, ix, y, iy) => {
    const cx = CHAR_BY_ID[x.char]?.label || x.char;
    const cy = CHAR_BY_ID[y.char]?.label || y.char;

    // 1. Goat eats edible item of immediate neighbor
    if (x.char === 'goat' && dist === 1 && hasTag(y, iy, 'edible')) {
      return {
        kind: 'bad',
        key: `eat:${x.uid}:${y.uid}`,
        awkward: 22,
        sfx: 'chomp',
        actor: x.uid,
        target: y.uid,
        label: `The Goat ate the ${cy}'s ${iy.label}!`,
        culprit: `the Goat eating the ${cy}'s ${iy.label}`,
        effect: 'ruin_target_item',
      };
    }

    // 2. Tuba player or Brass Tuba makes Baby cry (within 2 slots!)
    if ((x.char === 'tuba' || hasTag(x, ix, 'loud')) && y.char === 'baby' && dist <= 2 && y.mood !== 'crying') {
      return {
        kind: 'bad',
        key: `tuba_baby:${x.uid}:${y.uid}`,
        awkward: 17,
        sfx: 'tuba',
        actor: x.uid,
        target: y.uid,
        label: `The ${cx} made the Baby cry!`,
        culprit: `the ${cx} making the Baby cry`,
        effect: 'cry_target',
      };
    }

    // 3. Crying Baby makes Walrus cry (within 2 slots!)
    if (x.char === 'baby' && x.mood === 'crying' && y.char === 'walrus' && dist <= 2 && y.mood !== 'crying') {
      return {
        kind: 'bad',
        key: `baby_walrus:${x.uid}:${y.uid}`,
        awkward: 18,
        sfx: 'cry',
        actor: x.uid,
        target: y.uid,
        label: `The crying Baby made the Walrus cry!`,
        culprit: `the Baby making the Walrus weep`,
        effect: 'cry_target',
      };
    }

    // 4. BBQ Dad or Hot Grill melts Ice Sculpture (within 2 slots!)
    if ((x.char === 'bbq' || hasTag(x, ix, 'hot')) && y.char === 'ice' && dist <= 2 && !y.melted) {
      return {
        kind: 'bad',
        key: `melt:${x.uid}:${y.uid}`,
        awkward: 20,
        sfx: 'sizzle',
        actor: x.uid,
        target: y.uid,
        label: `The ${cx} melted the Ice Sculpture!`,
        culprit: `the ${cx} melting the Ice Sculpture`,
        effect: 'melt_target',
      };
    }

    // 5. BBQ smoke ruins Bride's mood (adjacent)
    if ((x.char === 'bbq' || hasTag(x, ix, 'smoky')) && y.char === 'bride' && dist === 1 && y.mood !== 'angry') {
      return {
        kind: 'bad',
        key: `smoke_bride:${x.uid}:${y.uid}`,
        awkward: 15,
        sfx: 'sizzle',
        actor: x.uid,
        target: y.uid,
        label: `BBQ smoke got on the Bride's dress!`,
        culprit: `BBQ smoke ruining the Bride's dress`,
        effect: 'anger_target',
      };
    }

    // 6. Clown terrifies Accountant (adjacent)
    if (x.char === 'clown' && y.char === 'accountant' && dist === 1) {
      return {
        kind: 'bad',
        key: `clown_acc:${x.uid}:${y.uid}`,
        awkward: 15,
        sfx: 'honk',
        actor: x.uid,
        target: y.uid,
        label: `The Clown terrified the Accountant!`,
        culprit: `the Clown cornering the Accountant`,
        effect: 'sweat_target',
      };
    }

    // 7. Goat nibbles Accountant or Bride even without edible item (adjacent)
    if (x.char === 'goat' && (y.char === 'accountant' || y.char === 'bride') && dist === 1) {
      return {
        kind: 'bad',
        key: `nibble:${x.uid}:${y.uid}`,
        awkward: 13,
        sfx: 'chomp',
        actor: x.uid,
        target: y.uid,
        label: `The Goat chewed the ${cy}'s sleeve!`,
        culprit: `the Goat chewing the ${cy}'s sleeve`,
        effect: 'anger_target',
      };
    }

    // 8. Mime or Cursed Doll creeps out adjacent neighbor (except Baby or Clown)
    if ((x.char === 'mime' || hasTag(x, ix, 'creepy')) && y.char !== 'baby' && y.char !== 'clown' && y.char !== 'mime' && dist === 1) {
      return {
        kind: 'bad',
        key: `creep:${x.uid}:${y.uid}`,
        awkward: 12,
        sfx: 'awkward',
        actor: x.uid,
        target: y.uid,
        label: x.char === 'mime' ? `The Mime stared unblinkingly at the ${cy}!` : `The Cursed Doll blinked at the ${cy}!`,
        culprit: x.char === 'mime' ? `the Mime's unbroken eye contact` : `the Cursed Doll blinking`,
        effect: 'sweat_target',
      };
    }

    // --- POSITIVE / SOOTHING COMBOS (adjacent) ---
    // 9. Clown or Goldfish cheers up Baby
    if ((x.char === 'clown' || hasTag(x, ix, 'cute')) && y.char === 'baby' && dist === 1) {
      return {
        kind: 'good',
        key: `cheer_baby:${x.uid}:${y.uid}`,
        awkward: -10,
        tipBonus: 5,
        sfx: 'sparkle',
        actor: x.uid,
        target: y.uid,
        label: x.char === 'clown' ? `The Clown made the Baby giggle!` : `The Baby loved the Goldfish!`,
        effect: 'calm_target',
      };
    }

    // 10. Saxophone or Goldfish soothes Walrus
    if ((hasTag(x, ix, 'jazzy') || hasTag(x, ix, 'cute') || x.char === 'ice') && y.char === 'walrus' && dist === 1 && !x.melted) {
      return {
        kind: 'good',
        key: `soothe_walrus:${x.uid}:${y.uid}`,
        awkward: -9,
        tipBonus: 4,
        sfx: 'sparkle',
        actor: x.uid,
        target: y.uid,
        label: x.char === 'ice' ? `The Walrus loves the chilly Ice Sculpture!` : `The Walrus is vibing smoothly!`,
        effect: 'calm_target',
      };
    }

    // 11. Coffee calms Accountant
    if (hasTag(x, ix, 'coffee') && y.char === 'accountant' && dist === 1) {
      return {
        kind: 'good',
        key: `coffee_acc:${x.uid}:${y.uid}`,
        awkward: -8,
        tipBonus: 4,
        sfx: 'sparkle',
        actor: x.uid,
        target: y.uid,
        label: `Hot Coffee calmed the Accountant!`,
        effect: 'calm_target',
      };
    }

    return null;
  };

  return checkOrdered(a, itemA, b, itemB) || checkOrdered(b, itemB, a, itemA);
}
