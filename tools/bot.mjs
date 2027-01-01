// A cat that plays whole nights, to see how hard they are. react: ticks before it runs.
// node tools/bot.mjs [nights] [fresh|glued|plastic|bare|company]   (one room per process runs them side by side)
import { Night } from '../public/night.mjs';
import { HOUSE, routineOf, withGuest } from '../public/visitor.mjs';
import { SPOTS, freshMemory, layoutOf, SLOTS } from '../public/room.mjs';

export function playNight(layout, { react = 18, seed = 1, careful = 1, schemer = false } = {}) {
  let s = seed * 7919 + 13;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = new Night(layout), tape = [];
  const act = (k, x = 0, y = 0) => { x = Math.round(x); y = Math.round(y); tape.push(k === 'U' ? [n.tick, k] : [n.tick, k, x, y]); n.act(k, x, y); };
  let plan = 'pick', item = null, wait = 30, pull = null, tries = new Map(), seenTwitch = 0;
  const hide = () => {
    const safe = Object.entries(SPOTS).filter(([k, v]) => v.innocent && k !== n.cat.spot).map(([k, v]) => [k, Math.abs(v.x0 - n.cat.x) + (n.used[k] || 0) * 500 + rnd() * 150]).sort((a, b) => a[1] - b[1])[0][0];
    act('T', SPOTS[safe].x0, safe === 'foot' ? 700 : safe === 'basket' ? 775 : SPOTS[safe].y);
  };
  n.started = true;
  // A schemer starts with the marble and is asleep on the rug before it gets anywhere.
  const scheme = schemer ? [[1, 'T', 600, 210], [60, 'T', 670, 308], [110, 'T', 780, 870]] : [];
  if (schemer) wait = 420;
  while (!n.over && n.tick < 10000) {
    const state = n.human.state;
    if (scheme[0]?.[0] <= n.tick) act(...scheme.shift().slice(1));
    if (state === 'twitch') {
      if (++seenTwitch === react) { if (pull) { act('U'); pull = null; } if (!SPOTS[n.cat.spot].innocent && !n.cat.jump) hide(); }
      plan = 'wait';
    } else if (state === 'look') { seenTwitch = 0; plan = 'wait'; if (pull) { act('U'); pull = null; } } else if (plan === 'wait') { if (state === 'asleep') { plan = 'pick'; wait = 20 + rnd() * 40; } } else if (wait-- <= 0 && !n.cat.jump) {
      if (plan === 'pick') {
        const all = n.items.filter((b) => !b.gone && b.y < 700 && !['yarn', 'pillow', 'pencil', 'spray'].includes(b.item) && (tries.get(b) || 0) < 3);
        if (!all.length) { wait = 60; n.step(); n.events.length = 0; continue; }
        item = all[Math.floor(rnd() * all.length)];
        tries.set(item, (tries.get(item) || 0) + 1);
        if (!n.under(item.x, item.y)) act('T', item.x, item.y);
        plan = 'grab'; wait = 50;
      } else if (plan === 'grab') {
        if (item.gone || !n.under(item.x, item.y)) { plan = 'pick'; wait = 5; } else {
          const edges = { sill: [45, 335], shelf: [595, 1025], high: [1210, 1410], nightstand: [1060, 1200], dresser: [1258, 1472] }[item.home.on] || [0, 1650];
          const right = edges[1] - item.x < item.x - edges[0], way = item.home.on === 'nightstand' ? 1 : right ? 1 : -1;
          act('D', item.x, item.y); pull = { way, t: 0, x: item.x, y: item.y - 4 }; plan = 'pull';
        }
      } else if (plan === 'pull') {
        if (!pull || pull.t++ > 110 || item.gone || !n.paw.grab) { if (pull) act('U'); pull = null; if (rnd() < careful) hide(); plan = 'after'; wait = 110; } else if (pull.t % 2 === 0) { pull.x += pull.way * 4; act('M', pull.x, pull.y); }
      } else plan = 'pick';
    }
    n.step(); n.events.length = 0;
  }
  return { night: n, tape };
}

if (process.argv[1]?.endsWith('bot.mjs')) {
  const many = Number(process.argv[2]) || 60, set = (c) => Object.keys(SLOTS).map((k, i) => k + '=' + SLOTS[k].line[i % 2] + '.' + c).join(';');
  const rooms = { fresh: layoutOf(freshMemory()), glued: set(1) + ';tape=shelf;spray=dresser', plastic: set(2) + ';tape=dresser;spray=shelf', bare: set(3) + ';tape=shelf;spray=sill' };
  // Company: tonight's visitor is some other bot's earlier night, or the cat from across the road.
  const visitors = [...HOUSE];
  if (!process.argv[3] || process.argv[3] === 'company') for (let i = 0; i < 9; i++) { const routine = routineOf(playNight(rooms.fresh, { react: 15 + (i % 3) * 13, careful: [1, 0.5, 0.15][i % 3], seed: 500 + i }).night); if (routine) visitors.push({ vid: 'b' + i, routine }); }
  rooms.company = rooms.fresh;
  const players = { quick: { react: 15, careful: 1 }, usual: { react: 27, careful: 0.5 }, clumsy: { react: 42, careful: 0.15 } };
  for (const [room, layout] of Object.entries(rooms).filter(([r]) => !process.argv[3] || r === process.argv[3])) for (const [who, how] of Object.entries(players)) {
    const t = {}; let secs = 0, alibi = 0, strikes = 0, their = 0, yours = 0, framed = 0;
    for (let i = 1; i <= many; i++) { const { night: n } = playNight(room === 'company' ? withGuest(layout, visitors[i % visitors.length]) : layout, { ...how, seed: i }); their += n.guest ? n.looks.filter((l) => l.who === 'guest').length : 0; yours += n.looks.filter((l) => l.who === 'cat' && l.by === 'guest').length; framed += n.looks.filter((l) => l.who === 'guest' && l.by === 'me').length; t[n.over] = (t[n.over] || 0) + 1; secs += n.tick / 60; alibi += n.alibis > 0 && n.over === 'breakfast'; strikes += n.strikes; }
    console.log(room.padEnd(8), who.padEnd(7), JSON.stringify(t).padEnd(50), 'secs', (secs / many).toFixed(0), 'ideas', alibi, 'strikes', (strikes / many).toFixed(1), room === 'company' ? `visitor blamed ${(their / many).toFixed(2)} (framed ${(framed / many).toFixed(2)}), blamed for its work ${(yours / many).toFixed(2)}` : '');
  }
}
