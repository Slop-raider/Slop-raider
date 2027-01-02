// The little things that have happened since the crossing. Keys are the
// traveller's names for things, so even three identical shapes get a voice.
import { PEOPLE } from './people.mjs';
import { KINDS } from './kinds.mjs';
import { resolved, verdict, weigh } from './shift.mjs';

const home = {
  finch: {
    tin: 'I’ve put a biscuit in the tin.',
    'Bowling trophy': 'The trophy makes a lovely vase.',
    'Rolled socks': 'The socks have taken to each other.',
    'His garden boots': 'There’s a garden for the boots.',
    'Alarm clock': 'I let the alarm ring till seven.',
    'Green cardigan': 'The green one fits me twice.',
    'Mustard cardigan': 'I did need that tissue in the mustard sleeve.',
    'Lilac cardigan': 'I wore the lilac one to a wedding for a change.',
  },
  aldous: {
    wand: 'I conduct the orchestra with the wand.',
    'Top hat': 'The spare hat takes the collection.',
    hanky: 'The silk reaches the back row.',
    'Star-spangled cape': 'I’ve sewn Orion back on my cape.',
    crystal: 'Clear skies in Leeds, says the crystal.',
    'Pack of cards': 'They all pick the right card.',
    Rabbit: 'The rabbit has his own dressing room.',
    anvil: 'The anvil holds the stage door open.',
    'Moustache wax': 'The wax got a laugh all by itself.',
  },
  twins: {
    'Teapot, mended': 'The pot pours enough for two.',
    photo: 'We’re both smiling in the photo.',
    'One good coat': 'The coat fits round both our knees.',
    dominoes: 'The double six turned up in the box.',
    'Shared mittens': 'We hold hands on the side without mittens.',
    brush: 'We take turns with the brush. Almost.',
    'Somebody’s boots': 'The boots are splendid for dancing left.',
  },
  bulstrode: {
    shears: 'The shears cut roses just as well.',
    'Boundary law, vol. 2': 'Volume two gets the birdbath level.',
    hotwater: 'I warm the bed with the bottle.',
    pills: 'The pill tin makes a nice little rattle.',
    'Dressing gown': 'I wave from the window in my gown.',
    slippers: 'Both slippers are home by the fire.',
  },
  brandt: {
    compass: 'The compass points home now.',
    anchor: 'I sleep soundly at anchor.',
    bottle: 'A reply came in the bottle.',
    fish: 'The fish swims alongside on watch.',
    Oilskin: 'I like the noise of rain on the oilskin.',
    'Sea boots': 'The boots still smell of the Atlantic.',
  },
  cordelia: {
    'Best Supporting Trophy': 'My trophy gets a seat of its own.',
    mirror: 'The mirror has been most kind.',
    wig: 'The wig is back by popular demand.',
    pearls: 'The pearls are real in this light.',
    'Her reviews': 'I read the reviews aloud for laughs.',
    'Greasepaint tin': 'Number nine takes years off me.',
  },
  loom: {
    honey: 'I opened the honey at last.',
    smoker: 'The smoker smells of autumn.',
    radio: 'They still read the forecast on the radio.',
    umbrella: 'There’s always company under the umbrella.',
    Wellingtons: 'A bee has moved into the left boot too.',
    'Thick socks': 'The socks keep the dew out.',
  },
  edie: {
    'The red one': 'I’ve underlined “however” in red too.',
    'The blue one': 'Somebody has the first half of the blue one!',
    'The yellow one': 'I can read the yellow one at dusk.',
    'Date stamp': 'It’s the fourteenth whenever I stamp it.',
    Mug: 'The mug keeps my tea hot for a chapter.',
    'Library cardigan': 'There was a pencil in my cardigan.',
    'Fines tin': 'The fines paid for a round of buns.',
  },
  dobbs: {
    typewriter: 'I type little poems at lunch.',
    'Long-service clock': 'The clock says it’s nearly Friday.',
    telephone: 'Mr Hobbs rang to thank me.',
    'HIS stapler': 'The stapler stays put these days.',
    Mug: 'The other Kenneth comes round for his mug.',
    lunchbox: 'Still cheese and pickle. Just right.',
  },
  quill: {
    'Dinosaur thigh': 'The bone makes a fine walking stick.',
    lantern: 'The lantern brings out the mica.',
    'Spare helmet': 'I’ve planted a fern in the helmet.',
    map: 'I’ve marked a good picnic spot on the map.',
    'Expedition boots': 'The boots know the way down.',
    'Excavation brush': 'The brush uncovered a little blue tile.',
  },
  umberto: {
    cheese: 'The cheese has ripened beautifully.',
    'The Golden Ladle': 'One ladleful still means two.',
    pepper: 'The pepper makes the whole street sneeze.',
    'His mother’s recipes': 'I found her thumbprint in the recipes.',
    'Flour tin': 'The flour lasted through six loaves.',
    'Kitchen socks': 'I’m wearing the socks well away from the soup.',
  },
};
const borrowed = {
  key: 'The little key fits my new front door.',
  mug: 'Someone left hot chocolate in that mug.',
  teapot: 'The extra teapot has made me a friend.',
  umbrella: 'Two strangers fit under that umbrella.',
  radio: 'That radio picks up the old dance hall.',
  button: 'That button was just the right size.',
  photo: 'I feel I know the people in that photo.',
  musicbox: 'I wind the music box before bed.',
  lantern: 'That lantern lit the last mile.',
  book: 'I’m halfway through the borrowed book.',
  mittens: 'Those mittens fit like they knew me.',
  plant: 'The little plant has a new leaf.',
};
const light = {
  finch: 'Travelling light left a hand free for his.',
  aldous: 'One saw. My lightest tour in years.',
  twins: 'We travelled light. We took a handle each.',
  dog: '(A very light case. A very long run.)',
  plinth: 'Travelling light is quite a relief to my arm.',
  bulstrode: 'I travelled light. The gnome rode up front.',
  brandt: 'Just the bell aboard. We barely drew a foot.',
  cordelia: 'One prop. I’ve never toured so light.',
  loom: 'Just the hive. They carried their own luggage.',
  edie: 'One book is quite enough if you read slowly.',
  dobbs: 'Just the plant and me on the bus.',
  quill: 'My lightest expedition. One rock, one pocket.',
  umberto: 'Just the pan. I carried it by the handle.',
  wren: 'Just the tape. I could carry it in my palm.',
  hadley: 'Just one sheet of paper carried us all.',
  bell: 'One mitten was all I needed.',
};

export function comfort(id, o) {
  if (o.returned) return 'I never thought I’d see my ' + KINDS[o.kind].label.toLowerCase() + ' again.';
  if (o.stranger) return borrowed[o.kind];
  return home[id]?.[o.name] || home[id]?.[o.kind];
}

// Only the drawing, weight and the staff-written postscript go on the wall.
// A stranger's sentence and moderation tag stay at the desk.
export function letter(trip, keep) {
  const { id, person } = trip;
  const { all, mended } = resolved(trip, keep);
  const { how, text } = verdict(trip, keep);
  const items = all.filter(o => keep.has(o.id) && !o.ban && !o.mended && !(o.heart && how === 'good'));
  const props = items.map(({ kind, hue, word, stranger }) => ({ kind, hue, word, stranger }));
  const lines = items.filter(o => !o.heart).map(o => comfort(id, o));
  if (mended) lines.unshift(mended.mend.ps);
  const ps = lines.join(' ') || (how === 'good' ? light[id] || 'I travelled light. I had what I needed.' : '');
  return { id, person, how, text, props, ps, kg: weigh(all, keep), ...(mended ? { mended: true } : {}) };
}

export function snapshot({ id, how, text, props, ps, kg, mended }) {
  return mended ? { id, how, text, props, ps, kg, mended: true } : { id, how, text, props, ps, kg };
}

export function restore(pins) {
  if (!Array.isArray(pins)) return [];
  return pins.filter(v => v && Object.hasOwn(PEOPLE, v.id) && Number.isFinite(v.kg)
    && typeof v.text === 'string' && typeof v.ps === 'string'
    && (v.mended == null || typeof v.mended === 'boolean')
    && Array.isArray(v.props) && v.props.length <= 24
    && v.props.every(o => o && Object.hasOwn(KINDS, o.kind) && typeof o.hue === 'string'))
    .map(v => ({ ...snapshot(v), person: PEOPLE[v.id] }));
}
