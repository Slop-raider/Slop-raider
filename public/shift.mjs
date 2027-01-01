// One night shift, dealt from a short description that the server and the browser both read,
// and the judgement at dawn. Nothing here draws or makes a sound.
import { dice } from './ink.mjs';
import { KINDS, SHELF } from './kinds.mjs';
import { PEOPLE, HOUSE, FIRST, LASTS, REGULARS } from './people.mjs';

export const LIMIT = 7;
export const FULL = LIMIT - 0.5;
export const fullCase = kg => kg >= FULL && kg <= LIMIT;
export const EARS = 3;
const tidy = (kg) => Math.round(kg * 10) / 10;

// Picks tonight's five: nobody twice in a while, one quick visitor at most, and the quiet one last.
export function cast(met, roll = Math.random) {
  if (!met.length) return [...FIRST];
  const age = (id) => { const at = met.lastIndexOf(id); return at < 0 ? met.length + 40 + roll() * 20 : met.length - at + roll() * 2; };
  const line = [...REGULARS].sort((a, b) => age(b) - age(a)), four = [];
  for (const id of line) { if (four.length === 4) break; if (PEOPLE[id].easy && four.some((o) => PEOPLE[o].easy)) continue; four.push(id); }
  const quick = four.findIndex((id) => PEOPLE[id].easy);
  if (quick >= 0) { const [id] = four.splice(quick, 1); four.splice(1 + Math.floor(roll() * 2), 0, id); }
  return [...four, [...LASTS].sort((a, b) => age(b) - age(a))[0]];
}
// A night's description. left: [{tag, kind, line}] from other officers; lost: kinds lying on the mountain.
export function plan({ met = [], left = [], lost = [], roll = Math.random }) {
  const who = cast(met, roll), seed = Math.floor(roll() * 2 ** 31) + 1, room = [0, 1, 2, 3].filter((i) => !PEOPLE[who[i]].easy);
  const guests = [];
  // The first night is for learning, so its stranger comes late.
  const seats = met.length ? [...room].sort(() => roll() - 0.5) : [3];
  const found = [...left];
  while (found.length < Math.min(2, seats.length)) { const [kind, line] = HOUSE[Math.floor(roll() * HOUSE.length)]; if (!found.some((f) => f.line === line) && !(seats.length === 1 && PEOPLE[who[seats[0]]].things.some((o) => o[0] === kind))) found.push({ tag: '', kind, line }); }
  // A stranger's thing goes where there isn't one just like it already.
  for (const f of found.slice(0, 2)) { const free = seats.filter((slot) => !guests.some((g) => g.slot === slot)), slot = free.find((s) => !PEOPLE[who[s]].things.some(([kind]) => kind === f.kind)) ?? free[0]; if (slot != null) guests.push({ slot, tag: f.tag, kind: f.kind, line: f.line }); }
  const mine = lost.filter((k) => KINDS[k] && !KINDS[k].ban && KINDS[k].kg <= 2.7 && k !== 'ball');
  const free = room.filter((i) => i > 0 && !guests.some((g) => g.slot === i));
  return { seed, who, guests, mine: mine.length && free.length ? { slot: free[Math.floor(roll() * free.length)], kind: mine[Math.floor(roll() * mine.length)] } : null };
}

// What each traveller really has in the case.
export function deal(night) {
  const roll = dice(night.seed);
  return night.who.map((id, slot) => {
    const p = PEOPLE[id], things = p.things.map(([kind, name, kg, line, react, more = {}], i) => ({ id: slot + '.' + i, kind, name: name || KINDS[kind].label, kg, line, react, hue: more.hue || KINDS[kind].hue, heart: !!more.heart, ban: more.ban || '', after: more.after || '', wave: more.wave || 0, word: more.word || '', within: '', nest: more.in || '' }));
    for (const t of things) if (t.nest) t.within = things.find((o) => o.kind === t.nest).id;
    const kinds = Object.keys(p.bans);
    // The very first case always holds a grudge, in the socks, as the sign on the wall says.
    const ban = kinds.length && (p.always || roll() < 0.8 || (id === 'finch')) ? roll.pick(kinds) : '';
    if (ban) {
      const [line, after] = p.bans[ban], spots = things.filter((t) => KINDS[t.kind].opens && !things.some((o) => o.within === t.id));
      const spot = p.belly ? 'belly' : id === 'finch' ? things.find((t) => t.kind === 'socks').id : spots.length ? roll.pick(spots).id : '';
      const host = things.find((t) => t.id === spot);
      things.unshift({ id: slot + '.ban', kind: ban, name: KINDS[ban].label, kg: KINDS[ban].kg, line, react: '', hue: KINDS[ban].hue, heart: false, ban, after, wave: host?.wave || 0, word: '', within: spot });
    }
    const guest = night.guests.find((g) => g.slot === slot);
    if (guest) things.splice(Math.min(3, things.length), 0, { id: slot + '.guest', kind: guest.kind, name: KINDS[guest.kind].label, kg: KINDS[guest.kind].kg, line: guest.line, react: '', hue: KINDS[guest.kind].hue, heart: false, ban: '', after: '', wave: 0, word: '', within: '', stranger: true, tag: guest.tag });
    const mine = night.mine?.slot === slot ? { id: slot + '.mine', kind: night.mine.kind, name: 'The ' + KINDS[night.mine.kind].label.toLowerCase() + ' from the mountain', kg: KINDS[night.mine.kind].kg, line: 'Taken from somebody in a hurry, and missed ever since without being mentioned.', react: 'Easy come.', hue: KINDS[night.mine.kind].hue, heart: false, ban: '', after: '', wave: 0, word: '', within: '', returned: true } : null;
    return { id, slot, person: p, things, mine };
  });
}
// Everything that travels: what is kept, and what is still hidden inside it.
export const weigh = (things, keep) => tidy(things.filter((t) => keep.has(t.id) && t.within !== 'belly').reduce((sum, t) => sum + t.kg, 0));
// fire, row, hush: something forbidden got through. good: they have what mattered. polite: they haven't.
export function verdict(t, keep) {
  const has = (test) => t.things.find((o) => keep.has(o.id) && test(o)), bad = ['grudge', 'argument', 'secret'].map((b) => has((o) => o.ban === b)).find(Boolean);
  if (bad) return { how: { grudge: 'fire', argument: 'row', secret: 'hush' }[bad.ban], text: bad.after };
  const heart = !!has((o) => o.heart);
  return { how: heart ? 'good' : 'polite', text: heart ? t.person.good : t.person.sad };
}
// Reads what an officer did tonight, or says what is wrong with it.
export function audit(night, bags) {
  const dealt = deal(night);
  if (!Array.isArray(bags) || bags.length !== dealt.length) throw Error('five travellers, please');
  let looks = 0;
  return dealt.map((t, i) => {
    const list = bags[i];
    if (!Array.isArray(list) || list.length > 24 || list.some((x) => typeof x !== 'string')) throw Error('unreadable suitcase');
    const all = t.mine ? [...t.things, t.mine] : t.things, keep = new Set(list);
    for (const id of keep) if (!all.some((o) => o.id === id)) throw Error('that was never in there');
    const kg = weigh(all, keep);
    if (kg > LIMIT && !t.person.last && ++looks > 1) throw Error('too heavy');
    return { ...verdict(t, keep), id: t.id, kg, over: kg > LIMIT, left: all.filter((o) => !keep.has(o.id) && o !== t.mine && !o.returned).map((o) => o.kind), stranger: t.things.filter((o) => o.stranger && o.tag).map((o) => ({ tag: o.tag, passed: keep.has(o.id) })), fetched: t.mine && keep.has(t.mine.id) ? t.mine.kind : '' };
  });
}
export { SHELF };
