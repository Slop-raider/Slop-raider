// Everything anybody says, every terrible explanation, and every line that can turn up on the bill.

// A claim: what you say, how it reads on the bill, which parts of her it explains, when it suits
// what can be seen, and what the visitor does about it. 'still' means she must not move while it
// happens; 'shout' means you have to make the noise. `g` is the game.
const has = (...themes) => (g) => g.themes().some((t) => themes.includes(t));
const inPlace = (...p) => (g) => p.includes(g.place);
const any = (...f) => (g) => f.some((q) => q(g));
const ALL = ['head', 'ear', 'trunk', 'body', 'tail', 'feet'];

export const CLAIMS = {
  // ----- the whole of her
  sofa: { say: 'It’s a sofa.', still: 'It’s still a sofa.', covers: ['body', 'feet', 'tail'], fits: any(has('sofa'), inPlace('bed')), ask: 'Then I shall sit on it.', test: { kind: 'still', act: 'sit' }, win: 'Remarkably warm. Is it new?', lose: 'It stood up.' },
  lamp: { say: 'It’s a lamp.', still: 'It’s still a lamp.', covers: ['body', 'feet', 'trunk'], fits: has('lamp'), ask: 'How does one switch it on?', test: { kind: 'shout', word: 'Click!', act: 'tail' }, win: 'Oh. Very bright.', lose: 'It seems to be broken. Or alive.' },
  aunt: { say: 'That’s my aunt. She’s shy.', still: 'She’s still my aunt.', covers: ['body', 'ear', 'feet', 'head'], fits: any(has('guest'), inPlace('bed')), ask: 'Delighted. May I?', test: { kind: 'still', act: 'bow' }, win: 'Charming. Such large hands.', lose: 'Your aunt has wagged at me.' },
  statue: { say: 'It’s a statue. It’s modern.', still: 'It’s still modern.', covers: ['body', 'ear', 'trunk', 'feet', 'head'], fits: has('statue', 'picture'), ask: 'I shall look at it for some time.', test: { kind: 'still', act: 'peer' }, win: 'I don’t understand it. It must be good.', lose: 'It blinked.' },
  coats: { say: 'Winter coats. I feel the cold.', still: 'I still feel the cold.', covers: ['body', 'feet'], fits: any(has('coats'), inPlace('wardrobe')), ask: 'Room for one more, then.', test: { kind: 'still', act: 'hat' }, win: 'Thank you. It’s come back damp.', lose: 'Your coats sniffed me.' },
  lining: { say: 'The curtains are lined.', still: 'They’re very lined.', covers: ['body', 'feet'], fits: inPlace('window'), ask: 'Are they? Let me feel.', test: { kind: 'still', act: 'pat' }, win: 'Superb. I can’t feel the draught at all.', lose: 'The lining giggled.' },
  duck: { say: 'I like a very full bath.', still: 'It’s still quite full.', covers: ['body', 'trunk', 'head'], fits: inPlace('bath'), ask: 'Is there somebody in it?', test: { kind: 'shout', word: 'Quack!', act: 'peer' }, win: 'Ah. A duck. That’s different.', lose: 'That was not a duck.' },
  picture: { say: 'It’s a painting of an elephant.', still: 'Same painting.', covers: ALL, fits: has('picture'), ask: 'The eyes follow one about.', test: { kind: 'still', act: 'peer' }, win: 'You can almost smell it.', lose: 'The painting sat down.' },
  sign: { say: 'Read the sign. No pets.', still: 'The sign still says it.', covers: ALL, fits: has('sign'), ask: null, win: 'So it does. Then it can’t be one.', lose: 'The sign is not on anything.' },
  damp: { say: 'That’s the damp coming through.', still: 'The damp is worse.', covers: ['body', 'feet'], fits: (g) => !g.seen.head, ask: 'Damp drips.', test: { kind: 'shout', word: 'Drip!', act: 'peer' }, win: 'So it does. I’ll send up a bucket.', lose: 'That is very dry damp.' },
  what: { say: 'What elephant?', still: 'What elephant?', covers: [], fits: (g) => g.seen.grey < 0.6, ask: null, win: 'Quite. I don’t know why I said it.', lose: 'I hadn’t said elephant.' },
  // ----- one bit of her
  plant: { part: 'ear', say: 'It’s a rubber plant.', covers: ['ear'], fits: () => true, ask: 'It wants watering.', test: { kind: 'still', act: 'pour' }, win: 'There. It’s perked up already.', lose: 'It shook itself.' },
  fan: { part: 'ear', say: 'It’s the electric fan.', covers: ['ear'], fits: () => true, ask: 'Is it on?', test: { kind: 'shout', word: 'Whirr!', act: 'peer' }, win: 'Lovely. Very fresh.', lose: 'We don’t have fans.' },
  glove: { part: 'ear', say: 'That’s my other glove.', covers: ['ear'], fits: () => true, ask: 'I’ll shake it, if I may.', test: { kind: 'still', act: 'pat' }, win: 'A good firm glove.', lose: 'It flapped at me.' },
  bell: { part: 'tail', say: 'That’s the bell-pull.', covers: ['tail'], fits: () => true, ask: 'Then I shall ring it.', test: { kind: 'shout', word: 'Ding!', act: 'tail' }, win: 'Nobody came. Typical.', lose: 'It didn’t ring. It swished.' },
  brush: { part: 'tail', say: 'It’s a paintbrush.', covers: ['tail'], fits: () => true, ask: 'May I see the bristles?', test: { kind: 'still', act: 'peer' }, win: 'Finest badger, I should think.', lose: 'It’s painting by itself.' },
  tassel: { part: 'tail', say: 'It’s a draught, with a tassel.', covers: ['tail'], fits: () => true, ask: null, win: 'I’ve told them about those windows.', lose: '' },
  pipes: { part: 'trunk', say: 'That’s the plumbing.', covers: ['trunk'], fits: () => true, ask: 'Does it still run?', test: { kind: 'shout', word: 'Gurgle!', act: 'peer' }, win: 'Better than the others, then.', lose: 'It’s run off.' },
  snake: { part: 'trunk', say: 'It’s only a snake.', covers: ['trunk'], fits: () => true, ask: null, win: 'Oh, good. Snakes are allowed.', lose: '' },
  excluder: { part: 'trunk', say: 'It’s a draught excluder.', covers: ['trunk'], fits: () => true, ask: 'Does it work?', test: { kind: 'still', act: 'pat' }, win: 'I feel thoroughly excluded.', lose: 'It held my hand.' },
  tummy: { part: 'noise', say: 'That was my stomach.', covers: ['noise'], fits: () => true, ask: 'You poor thing. Have a mint.', test: { kind: 'shout', word: 'Mmm!', act: 'offer' }, win: 'There. All settled.', lose: 'You haven’t eaten the mint.' },
  knock: { part: 'noise', say: 'It’s the hot water pipes.', covers: ['noise'], fits: () => true, ask: 'They usually clank.', test: { kind: 'shout', word: 'Clank!', act: 'peer' }, win: 'There it goes.', lose: 'Silent pipes. How sinister.' },
  tuba: { part: 'noise', say: 'I’m learning the tuba.', covers: ['noise'], fits: () => true, ask: 'Oh, do go on.', test: { kind: 'shout', word: 'Parp!', act: 'offer' }, win: 'You have a great deal to learn.', lose: 'Where is the tuba?' },
  ate: { part: 'buns', say: 'I ate them.', covers: ['buns'], fits: () => true, ask: 'All of them? Were they nice?', test: { kind: 'shout', word: 'Burp!', act: 'offer' }, win: 'I’ll tell the kitchen. They’ll be so proud.', lose: 'You don’t look full.' },
  bird: { part: 'buns', say: 'A bird got in.', covers: ['buns'], fits: () => true, ask: 'What sort of bird?', test: { kind: 'shout', word: 'Tweet!', act: 'peer' }, win: 'A bun thrush. They’re back early.', lose: 'A quiet one, then.' },
  round: { part: 'buns', say: 'Forty is a round number.', covers: ['buns'], fits: () => true, ask: null, win: 'That’s true. I never was good at sums.', lose: '' },
};
export const WHOLE = Object.keys(CLAIMS).filter((k) => !CLAIMS[k].part);

export const QUESTIONS = {
  manager: { body: ['What, precisely, is that?', 'And what is that meant to be?', 'I don’t remember that being on the inventory.'], elephant: ['Is that an elephant?'], ear: ['Is that an ear?'], tail: ['What is that, and why is it wagging?'], trunk: ['What is that coming towards me?'], noise: ['What was that noise?'] },
  maid: { body: ['What have you got here, an elephant?', 'This wasn’t here on Tuesday.'], elephant: ['That’s an elephant, that is. Isn’t it?'], ear: ['Whose is that ear?'], tail: ['Am I dusting that, or is it dusting me?'], trunk: ['Something’s got hold of my apron.'], noise: ['Was that you or the drains?'] },
  waiter: { body: ['Is that on the menu?', 'What am I looking at, please?'], elephant: ['Did somebody order an elephant?'], ear: ['Is that a very large napkin?'], tail: ['There is a tail in this room.'], trunk: ['Who is holding that?'], noise: ['Was that the soup?'], buns: ['There were forty buns.', 'I count fewer buns.', 'The buns are going down.'] },
  guest: { body: ['What an unusual coat stand. What is it?'], elephant: ['Is the coat stand an elephant?'], ear: ['Is this hook an ear?'], tail: ['The coat stand is wagging. Why?'], trunk: ['The coat stand has taken my drink. Why?'], noise: ['Did the coat stand say something?'] },
};
// Said to the place she is hiding in, the first night and the nights after.
export const DOUBT = { window: ['The curtains are breathing. Why?', 'Why do the curtains have a figure?'], bath: ['Is your bath looking at me?', 'Who is the bath for?'], wardrobe: ['What’s in the wardrobe? It sighed.', 'This wardrobe is leaning. What’s in it?'] };
export const AGAIN = { window: ['Those curtains again. What is behind them?'], bath: ['Another bath. Who is in it?'], wardrobe: ['That wardrobe again. What do you keep in it?'] };
export const SILENCE = 'You say nothing. It is not convincing.';

export const SCRIPT = {
  manager: {
    hello: ['Good evening. Only a quick look.', 'We have had complaints about the ceiling.'],
    bed: 'I see the bed has retired.', bedOk: 'And the bed is… lower.', window: 'Curtains. Good.', windowOpen: 'A pleasant view.', wardrobe: 'Wardrobe. Yes.', bath: 'A bath. Naturally.', vase: 'The vase is untouched, at least.', again: 'Hm.', last: 'Everything seems to be… I don’t like it. Good night.',
  },
  maid: { hello: ['Don’t mind me. I only move everything.'], window: 'I’ll have those curtains open next.', wardrobe: 'I’ll do the wardrobe next.', swap: 'That bath’s in the way. I’ll swap it with the bed.', dust: 'I’ll just dust that… thing.', turn: 'Now then.', last: 'There. Much better. Sleep well.' },
  waiter: { hello: ['Room service. Forty buns, as nobody ordered.'], count: ['One, two, three, four…', 'I’ll just count them again.', 'Thirty-eight, thirty-nine…'], chat: ['This one is cinnamon. This one is also cinnamon.', 'The chef cried over these.', 'I had a bun once. I think of it often.'], last: 'I’ll leave you the lid. Good night.' },
  guest: { lines: ['Is this the cloakroom? Marvellous.', 'Hang these somewhere, would you?', 'Mind the fur one, it bites.', 'What a sturdy hook.', 'Forty coats, and not one hanger.', 'Lovely service. So quiet.', 'Mine’s the brown one. And that brown one.', 'Is there a ticket? No? How trusting.'], uncle: 'I love this coat stand. It listens.', last: 'Back for them later!' },
  you: { open: ['Good evening. What elephant?', 'Good evening. I am alone.', 'Good evening. Nothing has sat on anything.', 'Good evening. Do come in. Not that far.'], casual: ['Lovely weather, for indoors.', 'I often stand here.', 'Don’t look at me. Or do. Do.', 'I’m just leaning.'], cough: ['Ahem!', 'Hrrm!', 'Cough, cough!', 'A-HEM!'] },
};
export const LOZENGE = 'That cough. Do have a lozenge.';
export const CAUGHT = ['Elephant, 1.', 'Elephant, the same one.', 'Elephant, again.', 'Elephant. I have stopped counting.'];

export const NIGHTS = [
  { who: 'manager', day: 'Monday', title: 'The manager', note: 'He only wants a quick look.', prep: 42 },
  { who: 'maid', day: 'Tuesday', title: 'The maid', note: 'She moves the furniture while she cleans. Mabel can be moved while her back is turned.', prep: 36 },
  { who: 'waiter', day: 'Wednesday', title: 'Room service', note: 'Forty buns on a trolley. Mabel has noticed.', prep: 36 },
  { who: 'guest', day: 'Thursday', title: 'The wedding party', note: 'They think this is the cloakroom. They think Mabel is the coat stand.', prep: 32 },
  { who: 'lobby', day: 'Friday', title: 'Checkout', note: 'Dress her in whatever survived the week. Then walk her out through the lobby.', prep: 0 },
];

export const BILL = {
  bed1: 'Bed, four-poster, sat on once', bed2: 'Bed, remaining parts of', arch: 'Archway, widened', ceiling: 'Ceiling, moved', tiles: 'Bathroom tiles, surprised', flood: 'Bath water, used as carpet', rail: 'Curtain rail, leaned on', wdoor: 'Wardrobe door, left standing', buns: 'Buns', fruit: 'Fruit from the bowl', lozenge: 'Lozenge', coats: 'Coats, other people’s', lampshade: 'Lampshade, worn', sneeze: 'Sneeze, large', lobby: 'Revolving door, no longer', hatcoat: 'Hat, returned damp',
};
export const LOBBY = {
  waiter: 'Mind the buns, please.', maid: 'I know that bedspread.', uncle: 'It’s my friend! The coat stand!', bride: 'What a tall lady.',
  child: 'That lady is an elephant.', granny: 'Don’t be rude, darling.', child2: 'But she IS.',
  desk: ['Checking out. I see.', 'And who, may I ask, is this?'],
  after: 'I trust you both enjoyed your… I trust you enjoyed your stay.',
  door: 'She’s stuck in the revolving door. Push!',
};
export const DESK = [ // what you say at the front desk, and how it reads afterwards
  { id: 'aunt', say: 'My aunt. She’s been ill.', theme: 'guest', win: 'I do hope she gets smaller. Better. I said better.' },
  { id: 'duchess', say: 'The Duchess of somewhere.', theme: 'guest', win: 'Your Grace. We had no idea. Well. We had some idea.' },
  { id: 'luggage', say: 'Just my luggage.', theme: 'coats', win: 'You came with one small bag.' },
  { id: 'sofa', say: 'A sofa I’m fond of.', theme: 'sofa', win: 'Then it is probably our sofa.' },
  { id: 'lamp', say: 'My reading lamp.', theme: 'lamp', win: 'You must read enormous books.' },
  { id: 'art', say: 'A gift for a museum.', theme: 'statue', win: 'I thought I felt something.' },
  { id: 'pet', say: 'Not a pet, as you see.', theme: 'sign', win: 'The label is quite clear.' },
  { id: 'who', say: 'What elephant?', theme: '', win: 'Precisely what I shall be telling the owners.' },
];
// How she looked, for the caption under the photograph.
export function disguiseName(kinds) {
  const k = new Set(kinds), coats = kinds.filter((x) => x === 'coat').length;
  if (!kinds.length) return 'Mabel, as herself';
  if (k.has('sign') && k.size === 1) return 'Mabel, clearly labelled';
  if (k.has('lampshade') && (k.has('bedspread') || k.has('rug') || k.has('cushion') || k.has('cushion2'))) return 'Mabel, as a sitting room';
  if (k.has('lampshade')) return 'Mabel, as a lamp';
  if (k.has('cloche')) return 'Mabel, as dinner';
  if (k.has('veil') && k.has('bouquet')) return 'Mabel, as the bride';
  if (k.has('veil')) return 'Mabel, as somebody’s bride';
  if (k.has('frame')) return 'Mabel, as a portrait';
  if (k.has('tophat') && k.has('hat')) return 'Mabel, as two gentlemen';
  if (coats >= 4) return 'Mabel, as a cloakroom';
  if (k.has('tophat')) return 'Mabel, as a gentleman';
  if (k.has('cap') || k.has('towel')) return 'Mabel, as a lady just out of the bath';
  if (k.has('hat') || k.has('glasses')) return 'Mabel, as nobody you know';
  if (k.has('bedspread') || k.has('rug') || k.has('cushion')) return 'Mabel, as a sofa';
  return 'Mabel, as somebody else';
}
