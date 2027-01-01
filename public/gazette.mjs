// The Little Fibbing Gazette: what is for sale, what it really is, and the rules
// of one Saturday. Shared by the page and the server. Prices are in thousands.
export const BUDGET = 120, LOOKS = 3, OFFERS = 3, BACK = 60;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

// worth: what a level-headed surveyor says, in thousands.
// year: one thing per season, [what happens, dollars].
export const homes = {
  grave: {
    titles: ['Friendly kitchen, established neighbours', 'Family home in a close community'],
    lines: [
      ['The previous owners are still very much part of the community.', 'Generous storage beneath the kitchen floor, mostly in use.', 'All twelve former residents have chosen to stay.'],
      ['You will never be short of a babysitter.', 'Very quiet at night, apart from Thursdays.', 'A kitchen people come back to.'],
    ],
    truth: 'There is a graveyard in the kitchen.', noun: 'kitchen graveyard', headline: 'graveyard, gets kitchen free',
    bad: 'The headstone by the fridge is staying.', good: 'The dead are good with children.',
    worth: 77, year: [['Flowers. Every Sunday. It is expected.', -1200], ['The vicar sends an invoice for blessing the toaster.', -2400], ['The ghosts are wonderful with the baby. No nursery fees.', 9600], ['Great-Aunt Edith remembers where she hid the silver.', 1500]],
  },
  fall: {
    titles: ['Charming waterfront cottage', 'Riverside cottage with character'],
    lines: [
      ['The river passes remarkably close to the property.', 'Running water in every room.', 'Recently arrived from further upriver.'],
      ['Energetic setting, in the strict sense.', 'You will fall for the sound of water.', 'Viewers may like to hold on to something.'],
    ],
    truth: 'It is halfway down a waterfall.', noun: 'stretch of waterfall', headline: 'waterfall, most of it indoors',
    bad: 'Nothing in it has ever been dry.', good: 'There is enough water to run a turbine.',
    worth: 62, year: [['The snow melts. A trout comes through the letterbox.', -3800], ['You fix a wheel to the bath and sell the village its electricity.', 5900], ['Umbrellas, indoor. Nine.', -2100], ['It freezes solid. Tourists pay to look at you.', 2700]],
  },
  tram: {
    titles: ['Studio with excellent transport links', 'Bright city studio, well connected'],
    lines: [
      ['Every part of the city within easy reach, in order.', 'Lively between 8.15 and 9.00.', 'Your stop is always the next one.'],
      ['New neighbours every four minutes.', 'You could be at work without leaving home.', 'Hanging rails in the living area.'],
    ],
    truth: 'It is the middle carriage of the Number 9 tram.', noun: 'tram carriage', headline: 'tram, still has to change at Market Street',
    bad: 'Strangers ring the bell all day.', good: 'Commuters are hungry at 8.15.',
    worth: 78, year: [['You are fined for travelling in bed without a ticket.', -1900], ['You sell breakfast to commuters. Sold out by Market Street.', 7400], ['Leaves on the line. Your bathroom is running late.', -1600], ['A whole year without buying a fare.', 2300]],
  },
  doll: {
    titles: ['Compact period townhouse', 'Immaculate townhouse for a smaller buyer'],
    lines: [
      ['Compact.', 'Furnished throughout by a previous owner, aged seven.', 'The whole front opens for easy cleaning.'],
      ['Pets welcome. One is already very interested.', 'Extremely low bills.', 'Everything is within reach. Everything.'],
    ],
    truth: 'It is a doll’s house. There is a cat.', noun: 'doll’s house', headline: 'doll’s house, meets cat',
    bad: 'The cat has been waiting for a tenant.', good: 'One biscuit lasts until March.',
    worth: 51, year: [['The cat takes the roof off to see what you are having.', -2700], ['Your electricity bill arrives. It is four cents.', 4800], ['The cat sits on the house. No daylight until November.', -2300], ['You find one biscuit. That is food until March.', 3900]],
  },
  plain: {
    titles: ['House', 'A house'],
    lines: [
      ['It is a house.', 'It has a kitchen.', 'There is a shed.'],
      ['Nothing has ever happened here.', 'The agent has been asked to add something. This is it.', 'You can see all of it from the road.'],
    ],
    truth: 'It is a house. It is fine.', noun: 'completely normal house', headline: 'house',
    bad: 'The gutter drips a bit.', good: 'It is a house.',
    worth: 101, year: [['You fix the gutter.', -900], ['You mow the lawn. It grows. You mow the lawn.', -600], ['The boiler is serviced. The boiler is fine.', -1200], ['You find some money behind a radiator. Steady on.', 300]],
  },
  flip: {
    titles: ['Immaculate home, superb ceilings', 'Much-loved home with unusual headroom'],
    lines: [
      ['Solid foundations, clearly visible.', 'Ceilings you could eat off.', 'Photograph printed the right way up, at our insistence.'],
      ['Generous roof terrace, once a cellar.', 'The chimney has been very supportive.', 'Viewers should take care getting up to the floor.'],
    ],
    truth: 'The whole house is upside down.', noun: 'upside-down house', headline: 'house, other way up',
    bad: 'The stairs only work in theory.', good: 'The cellar has a marvellous view.',
    worth: 82, year: [['Three plumbers look at the bath. Three plumbers leave.', -2900], ['You rent out the cellar as a rooftop bar.', 6100], ['You get out of bed and fall for some time.', -1800], ['The snow lands on the cellar. The attic stays cosy.', 1400]],
  },
  moon: {
    titles: ['Peaceful detached home, wonderful night skies', 'Secluded home for a quiet buyer'],
    lines: [
      ['The nearest neighbour is some distance away.', 'To be honest with you, it lacks atmosphere.', 'Dark skies every night, and every day.'],
      ['Said to be very good for the knees.', 'One small step from the front door.', 'Ample parking, used twice.'],
    ],
    truth: 'It is on the moon.', noun: 'plot on the moon', headline: 'bungalow, 238,900 miles from shops',
    bad: 'Milk takes three days and a rocket.', good: 'There is plenty of space to rent out.',
    worth: 75, year: [['You have a pint of milk delivered.', -6900], ['You weigh a sixth of what you did. Your bad back is cured.', 3100], ['You hang out the washing. It is now in orbit.', -2200], ['A space agency rents your drive for its rover.', 8800]],
  },
  tort: {
    titles: ['Detached home, flexible location', 'Country home with an old soul'],
    lines: [
      ['We can give directions, though not in advance.', 'The garden has matured beautifully, over about 140 years.', 'The address is correct at time of printing.'],
      ['Slow pace of life.', 'Different views, if you are patient.', 'Warm underfoot.'],
    ],
    truth: 'It is on the back of a giant tortoise.', noun: 'tortoise', headline: 'tortoise, direction to be confirmed',
    bad: 'It eats its own weight in lettuce.', good: 'It is walking towards the sea.',
    worth: 86, year: [['Your post is delivered to where you were on Tuesday.', -1600], ['You wake up beside the sea and let the spare room.', 7200], ['Lettuce. Eleven thousand lettuces.', -5400], ['The tortoise hibernates. It is lovely and warm up here.', 1800]],
  },
  film: {
    titles: ['Grand villa with stunning frontage', 'Magnificent villa, star quality'],
    lines: [
      ['The front of the property is perfect.', 'Very open plan from the hallway onwards.', 'Best appreciated from the road.'],
      ['Has appeared in several pictures.', 'Natural light in every room.', 'The door is real.'],
    ],
    truth: 'It is only a front. There is nothing behind it.', noun: 'front door with nothing behind it', headline: 'front door, looks for rest of house',
    bad: 'Behind the door there is a field.', good: 'Film crews love that door.',
    worth: 36, year: [['It rains in the living room. The living room is a field.', -4900], ['A film crew rents your front door for six weeks.', 9500], ['It is windy. You hold the house up.', -2800], ['You turn the heating on and heat the county.', -3600]],
  },
  volc: {
    titles: ['Hillside home, underfloor heating', 'Warm and welcoming hilltop home'],
    lines: [
      ['Underfloor heating in every room, at all times.', 'Dramatic setting. Quiet since March.', 'The hill has recently been making an effort.'],
      ['Marvellous soil.', 'You will save a fortune on coal.', 'Guests always leave glowing.'],
    ],
    truth: 'It is on the edge of a volcano.', noun: 'bit of volcano', headline: 'volcano, calls it “toasty”',
    bad: 'The hill is not finished.', good: 'Anything grows up here, quickly.',
    worth: 69, year: [['Your fourth pair of slippers melts.', -1200], ['A small eruption. The shed is now a rock.', -5600], ['Your pumpkins are the size of cars. You win everything.', 6800], ['No heating bill, and the village pays to use your bath.', 5400]],
  },
  nest: {
    titles: ['Elevated family home, superb views', 'Airy home in a leafy position'],
    lines: [
      ['Breakfast is brought to the door. We cannot say what it will be.', 'You will wake to birdsong. You will not have a choice.', 'Natural materials, freshly collected.'],
      ['You will soon be treated as one of the family.', 'The children next door are growing up fast.', 'A great place to leave from.'],
    ],
    truth: 'It is in a nest. You have been adopted.', noun: 'branch', headline: 'nest, accepts worm',
    bad: 'Worms, daily, and she watches you eat.', good: 'Your new brother will be able to fly.',
    worth: 73, year: [['Worms for breakfast. You start eating out.', -1400], ['Your new brother hatches and eats the porch.', -3100], ['Your brother learns to fly and takes you to work. You sell the car.', 9700], ['Everyone goes south. She leaves you a very large scarf.', -700]],
  },
  round: {
    titles: ['Well-connected home, circular garden', 'Convenient home with excellent road links'],
    lines: [
      ['Excellent road links, on all sides.', 'Visitors often take a while to find the exit.', 'Every car in the county passes the door.'],
      ['Unusual circular garden with lots of passing interest.', 'You will meet people who cannot leave.', 'Ideal spot for a small business.'],
    ],
    truth: 'It is in the middle of a roundabout.', noun: 'roundabout', headline: 'roundabout, has right of way',
    bad: 'Crossing to the shops takes nerve.', good: 'Thousands of thirsty drivers.',
    worth: 72, year: [['Your pizza circles the house for three hours. You tip.', -2000], ['Heatwave. Traffic jam. Lemonade, nine dollars.', 8300], ['A caravan comes in through the hedge and stays for dinner.', -3700], ['You put up lights. Everyone sees them. Twice.', 1600]],
  },
  whale: {
    titles: ['Marine residence, soft interior', 'Sheltered home for ocean lovers'],
    lines: [
      ['Ocean living, fully sheltered from the weather.', 'Interiors in blush pink throughout.', 'The ceiling moves, but gently.'],
      ['Travel is included.', 'Seafood arrives daily, in some quantity.', 'Good ventilation, every ninety minutes.'],
    ],
    truth: 'It is inside a whale.', noun: 'whale', headline: 'whale, from within',
    bad: 'The sea comes in at mealtimes.', good: 'It travels, and you do not pay.',
    worth: 66, year: [['You find krill in the carpets. All the carpets.', -2400], ['You wake up in Norway, then Fiji. Holidays are free.', 4400], ['The whale has hiccups. You had plates.', -3300], ['There is ambergris in the utility room. A perfumer pays cash.', 5900]],
  },
  castle: {
    titles: ['Impressive castle, soft furnishings', 'Historic-style castle, newly raised'],
    lines: [
      ['Walls with a little give.', 'The price has been inflated slightly.', 'Please take your shoes off for viewings.'],
      ['Popular with families, especially from two until five.', 'A castle with real bounce.', 'Goes up in about ten minutes.'],
    ],
    truth: 'It is a bouncy castle.', noun: 'bouncy castle', headline: 'castle, asks guests to remove shoes',
    bad: 'It must be plugged in at all times.', good: 'Birthdays happen every weekend.',
    worth: 50, year: [['Someone visits in heels. They were very sorry.', -4300], ['Forty-one birthday parties. You live in the left turret and take the money.', 11800], ['Hedgehog.', -2600], ['The fan runs all night. So does the meter.', -2100]],
  },
  giant: {
    titles: ['Solid home, one sitting tenant', 'Shady home with long-term tenant'],
    lines: [
      ['Sold with one sitting tenant.', 'The tenant is no trouble if nobody mentions the roof.', 'Ceilings have been reinforced. Twice.'],
      ['You will always feel looked after.', 'Well protected from the wind.', 'Cool in summer. Somebody is in the way of the sun.'],
    ],
    truth: 'The tenant is a giant. He is sitting on it.', noun: 'house under a giant', headline: 'house, and what is on it',
    bad: 'He shuffles.', good: 'No storm is moving that roof.',
    worth: 83, year: [['You buy a new roof. He preferred the old one.', -3900], ['Heatwave. You rent out the only shade in town.', 3200], ['A huge storm takes every roof but yours. He held on.', 5600], ['You knit him a sock. It takes all the wool there is.', -2700]],
  },
  globe: {
    titles: ['Fully glazed home, festive outlook', 'Picture-perfect home under glass'],
    lines: [
      ['Glazing on all sides, including above.', 'A settled community, once it has settled.', 'Fragile. We mean charming.'],
      ['A white Christmas is guaranteed. So is a white August.', 'People pick this one up again and again.', 'On display in a popular spot every December.'],
    ],
    truth: 'It is inside a snow globe.', noun: 'snow globe', headline: 'snow globe, asks to be put down',
    bad: 'Someone shakes it when they are bored.', good: 'It is very popular in December.',
    worth: 72, year: [['You are picked up and shaken. You had crockery.', -3500], ['Snow in August. You sell snowballs.', 2900], ['The window cleaner charges for the entire sky.', -3000], ['December. You are moved to the front of the shelf. Visitors queue.', 8200]],
  },
  cliff: {
    titles: ['Clifftop home, improving sea views', 'Coastal home, closer to the sea every day'],
    lines: [
      ['The sea views get better every year.', 'The garden was larger when this was written.', 'A short drop to the beach.'],
      ['Interesting things turn up in the garden. Or what was the garden.', 'Two reception rooms, for now.', 'Would suit a buyer who lives for the moment.'],
    ],
    truth: 'The cliff is leaving, a bit at a time.', noun: 'remaining cliff', headline: 'cliff, hurry',
    bad: 'It has lost a shed since breakfast.', good: 'There are fossils in what falls off.',
    worth: 42, year: [['Goodbye, shed.', -1800], ['A dinosaur falls out of your garden. A museum pays for it.', 6100], ['Goodbye, conservatory.', -7200], ['Your insurers send a card. It says “with sympathy”.', -2600]],
  },
  clock: {
    titles: ['Alpine chalet, a true period piece', 'Carved timber chalet, full of movement'],
    lines: [
      ['The gentleman upstairs keeps very regular hours.', 'Carved wood throughout, some of it moving.', 'Home to one family and one bird.'],
      ['You will always know what time it is.', 'Hung in an excellent position.', 'Nobody living here has ever been late.'],
    ],
    truth: 'It is a cuckoo clock.', noun: 'cuckoo clock', headline: 'cuckoo clock, regrets it hourly',
    bad: 'Cuckoo. Every hour. All night.', good: 'You will never be late again.',
    worth: 63, year: [['Earplugs. A crate of them.', -2100], ['You have not been late once. You are promoted.', 5600], ['The clocks go back. You have to do Tuesday again.', -900], ['The cuckoo works New Year’s Eve. People throw coins.', 3400]],
  },
};
export const keys = Object.keys(homes);

// How low each kind of seller will go, and what the agent lets slip about it.
const sellers = [
  { low: .57, high: .65, tells: ['The seller has already left, quite quickly.', 'Price reduced. Price reduced. Price reduced.', 'The seller would like to hear from anybody.'] },
  { low: .68, high: .76, tells: ['Sensible offers will be considered.', 'The seller is open to a conversation.', 'The price is a starting point.'] },
  { low: .81, high: .87, tells: ['The seller is in no great hurry.', 'A reluctant sale.', 'Serious buyers only, please.'] },
  { low: .93, high: .98, tells: ['The seller knows what they have.', 'The price is the price.', 'The seller is not good at haggling and will not learn.'] },
];
// What the seller wants, compared with what the place turns out to be worth.
const DEALS = [.7, .8, .9, 1.06, 1.2, 1.36];

export function dice(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(list, roll) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const FIRST = Date.UTC(2027, 0, 1) / 864e5;
const SEED = 336;
const OPENING = ['fall', 'grave', 'tram', 'doll', 'plain', 'moon'];
export const editionOn = (ms) => Math.floor(ms / 864e5) - FIRST + 1;
export const net = (k) => homes[k].year.reduce((s, [, d]) => s + d, 0);

const made = new Map();
// Three editions in a row share no houses, then the eighteen are shuffled again.
export function edition(n) {
  if (made.has(n)) return made.get(n);
  const cycle = Math.floor((n - 1) / 3), part = n - 1 - cycle * 3;
  const order = cycle ? shuffled(keys, dice(cycle * 7919 + 11)) : [...OPENING, ...shuffled(keys.filter((k) => !OPENING.includes(k)), dice(3))];
  const roll = dice(n * 104729 + SEED), one = (a) => a[Math.floor(roll() * a.length)];
  const six = order.slice(part * 6, part * 6 + 6);
  const deals = shuffled(DEALS, roll), moods = shuffled([0, 0, 1, 1, 2, 3], roll);
  // The ordinary house is never a swindle. That would be unkind.
  const p = six.indexOf('plain');
  if (p >= 0 && deals[p] > 1) { const j = deals.indexOf(.9); [deals[p], deals[j]] = [deals[j], deals[p]]; }
  const look = Math.floor(roll() * 600); // six neighbours never share a front
  const listings = six.map((k, i) => {
    const h = homes[k], s = sellers[moods[i]];
    const worth = Math.round(h.worth * (.94 + roll() * .12));
    const reserve = Math.min(117, Math.round((worth + net(k) / 1000) * deals[i]));
    const asking = Math.min(164, Math.max(reserve + 1, Math.round(reserve / (s.low + roll() * (s.high - s.low)))));
    return { k, title: one(h.titles), lines: h.lines.map(one), tell: one(s.tells), worth, reserve, asking, look: look + i };
  });
  const out = { n, listings };
  made.set(n, out);
  if (made.size > 200) made.delete(made.keys().next().value);
  return out;
}

// A Saturday is a list of moves: ['look', i], ['offer', i, price], ['year'].
// Returns where that leaves the buyer, or null if it could not have happened.
export function play(ed, log) {
  if (!Array.isArray(log) || log.length > 12) return null;
  const s = { looks: [], offers: [], home: null, done: false };
  for (const m of log) {
    if (!Array.isArray(m)) return null;
    const [what, i, price] = m, at = ed.listings[i];
    if (what === 'year') {
      if (m.length !== 1 || !s.home || s.done) return null;
      s.done = true;
    } else if (s.home || !Number.isInteger(i) || !at) return null;
    else if (what === 'look') {
      if (m.length !== 2 || s.looks.includes(i) || s.looks.length >= LOOKS) return null;
      s.looks.push(i);
    } else if (what === 'offer') {
      if (m.length !== 3 || !Number.isInteger(price) || price < 1 || price > Math.min(BUDGET, at.asking)) return null;
      // Out of offers, the asking price is the only thing left that works.
      if (s.offers.length >= OFFERS && price !== at.asking) return null;
      const r = price / at.reserve, yes = r >= 1;
      s.offers.push({ i, price, verdict: yes ? (r > 1.14 ? 'glee' : 'yes') : r >= .94 ? 'close' : r >= .8 ? 'no' : 'rude' });
      if (yes) s.home = { i, price };
    } else return null;
  }
  return s;
}
// How the first year adds up, in dollars.
export function sums(ed, home) {
  const at = ed.listings[home.i], year = homes[at.k].year;
  const bills = year.reduce((s, [, d]) => s + Math.min(0, d), 0), perks = year.reduce((s, [, d]) => s + Math.max(0, d), 0);
  const worth = at.worth * 1000, paid = home.price * 1000;
  return { paid, bills, perks, worth, line: worth + bills + perks - paid, spare: paid - at.reserve * 1000 };
}
export const cash = (d, sign) => (d < 0 ? '−' : sign && d ? '+' : '') + '$' + Math.abs(Math.round(d)).toLocaleString('en-US');
