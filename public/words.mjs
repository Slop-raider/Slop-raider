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
  bed1: 'Bed, four-poster, sat on once', bed2: 'Bed, remaining parts of', arch: 'Archway, widened', ceiling: 'Ceiling, moved', tiles: 'Bathroom tiles, surprised', flood: 'Bath water, used as carpet', rail: 'Curtain rail, leaned on', wdoor: 'Wardrobe door, left standing', buns: 'Buns', fruit: 'Fruit from the bowl', lozenge: 'Lozenge', coats: 'Coats, other people’s', lampshade: 'Lampshade, worn', shawl: 'Shawl, lent to Belgian aunt', sneeze: 'Sneeze, large', lobby: 'Revolving door, no longer', hatcoat: 'Hat, returned damp',
};
export const LOBBY = {
  waiter: 'Mind the buns, please.', maid: 'I know that bedspread.', uncle: 'It’s my friend! The coat stand!', bride: 'What a tall lady.',
  child: 'That lady is an elephant.', granny: 'Don’t be rude, darling.', child2: 'But she IS.',
  porter: 'Mind the revolving door, sir.',
  desk: ['Checking out. I see.', 'And who, may I ask, is this?'],
  after: 'I trust you both enjoyed your… I trust you enjoyed your stay.',
  door: 'She’s stuck in the revolving door. Push!',
};
export const DESK = [ // what you say at the front desk, and how it reads afterwards
  { id: 'aunt', rumor: 'aunt', say: 'My aunt. She’s been ill.', theme: 'guest', win: 'I do hope she gets smaller. Better. I said better.' },
  { id: 'duchess', say: 'The Duchess of somewhere.', theme: 'guest', win: 'Your Grace. We had no idea. Well. We had some idea.' },
  { id: 'luggage', rumor: 'coats', say: 'Just my winter coats.', theme: 'coats', win: 'You came with one small bag. And now a wardrobe.' },
  { id: 'sofa', rumor: 'sofa', say: 'A sofa I’m fond of.', theme: 'sofa', win: 'Remarkably sturdy upholstery. Is it ours?' },
  { id: 'lamp', rumor: 'lamp', say: 'My reading lamp.', theme: 'lamp', win: 'You must read enormous books.' },
  { id: 'art', rumor: 'statue', say: 'A modern statue for a museum.', theme: 'statue', win: 'I thought I felt it breathe. Very avant-garde.' },
  { id: 'duck', rumor: 'duck', say: 'My duck. From the bath.', theme: 'duck', win: 'A remarkably dry duck. Do send us a postcard.' },
  { id: 'lining', rumor: 'lining', say: 'My custom curtain lining.', theme: 'lining', win: 'I hope it keeps the draught off on the train.' },
  { id: 'picture', rumor: 'picture', say: 'My painting of an elephant.', theme: 'picture', win: 'Unmistakably a painting. Walk carefully, painting.' },
  { id: 'pet', rumor: 'sign', say: 'Not a pet, as you see.', theme: 'sign', win: 'The label is quite clear. Farewell, non-pet.' },
  { id: 'damp', rumor: 'damp', say: 'I’m taking the damp with me.', theme: 'damp', win: 'Room 402 feels lighter already.' },
  { id: 'who', say: 'What elephant?', theme: '', win: 'Precisely what I shall be telling the owners.' },
];

// ---------- Hotel gossip: how a Monday lie follows you all week ----------
export function rumorFits(g, id) {
  if (!id || !CLAIMS[id]) return false;
  if (CLAIMS[id].fits(g)) return true;
  const worn = (k) => g.worn.some((i) => i.kind === k);
  const mobile = g.phase === 'dress' || g.phase === 'lobby';
  if (id === 'duck') return (mobile && (worn('cap') || worn('towel'))) || (worn('cap') && worn('towel'));
  if (id === 'lining') return mobile && (worn('bedspread') || worn('rug') || worn('curtain'));
  if (id === 'damp') return mobile && (g.worn.length > 0 || g.seen.grey < 1.2);
  return false;
}

export const RUMOR_DOUBT = {
  bath: { duck: ['Is the duck still in the bath?', 'Still giving that duck a soak?'] },
  window: { lining: ['Still that remarkably thick curtain lining?', 'Checking the lined curtains again?'] },
  wardrobe: { coats: ['Are the winter coats still breathing in there?', 'Still keeping all those winter coats in here?'] },
};

export const RUMORS = {
  sofa: {
    label: 'heirloom sofa', a: 'a sofa', the: 'the sofa', billHead: 'GUEST AND HEIRLOOM SOFA', deskId: 'sofa',
    dressTip: 'bedspread, rug, cushions, or bed',
    maid: {
      hello: 'The manager says you brought an heirloom sofa. I’ll give it a good fluffing.',
      act: 'fluff', say: 'Just going to fluff and vacuum the sofa.',
      fitWin: 'Lovely firm stuffing. Remarkably warm, too.',
      mismatch: 'Hold on. The manager swore there was a sofa in here. What is THAT?',
    },
    waiter: {
      hello: 'Room service. They said to set the tray right on your heirloom sofa.',
      act: 'tray', say: 'I’ll just pop a bun down on the sofa without looking.',
      fitWin: 'Flat as a sideboard. Superb upholstery.',
      mismatch: 'Excuse me—downstairs said you had a sofa. What am I looking at?',
    },
    guest: {
      ask: 'Oh! The staff told us about the heirloom sofa! Mind if we pile forty coats on it?',
      opts: ['Yes, right onto the sofa.', 'Only for very large coats.', 'It’s a bedroom, not a lounge.'],
      reply: ['What a generous sofa! Is it Danish?', 'Then you’ll love these forty.', 'How modern. We’ll still use the sofa.'],
      lines: ['What a marvellous sofa!', 'So roomy! Plenty of sofa left!', 'Mind the fur one on your sofa.', 'I must sit on this sofa later.', 'Best heirloom sofa in the hotel!'],
      uncle: 'I love this sofa. It breathes.',
    },
    lobby: {
      waiter: 'Taking the heirloom sofa with you, sir? Mind the buns.',
      maid: 'I fluffed that sofa myself on Tuesday!',
      uncle: 'There’s my favourite sofa! Best seats at the wedding!',
      bride: 'What a grand travelling sofa!',
      child: 'That sofa is an elephant.', granny: 'Don’t be rude, darling. It’s a Chesterfield.', child2: 'But it HAS A TRUNK.',
      porter: 'Shall I fetch the luggage cart for the sofa, sir?',
      desk: ['Checking out, I see.', 'And a fond farewell to the gentleman’s sofa?'],
      farewell: 'A fond farewell to the gentleman’s sofa. Do come again.',
    },
  },
  aunt: {
    label: 'aunt from Belgium', a: 'your aunt', the: 'your aunt', billHead: 'GUEST AND BELGIAN AUNT', deskId: 'aunt',
    dressTip: 'hat, glasses, shawl, towel, or veil',
    maid: {
      hello: 'I heard your aunt from Belgium is staying. I brought her an extra shawl.',
      act: 'shawl', say: 'Good evening, Madam! Do take this extra shawl—it gets draughty.',
      fitWin: 'Such a dignified lady. Very quiet, too.',
      mismatch: 'Wait a moment—they said your aunt from Belgium was in here!',
    },
    waiter: {
      hello: 'Room service. Kitchen sent extra cinnamon buns for your aunt from Belgium.',
      act: 'bun', say: 'A warm cinnamon bun for your aunt? Don’t be shy, Madam.',
      fitWin: 'My word, she does enjoy a bun. Good for her.',
      mismatch: 'Pardon me—the maid said your aunt was resting in here. Who is that?',
    },
    guest: {
      ask: 'Oh, you must be the aunt from Belgium! Everybody adores you. Could you hold our coats, darling?',
      opts: ['Auntie loves holding coats.', 'Only the very warm ones.', 'Please leave my aunt alone.'],
      reply: ['What a saint! Such strong shoulders.', 'How practical of her!', 'Of course, dear—just forty quick coats.'],
      lines: ['So lovely to meet the aunt!', 'Hold this velvet one, Auntie!', 'Is Belgium always this tall?', 'What a poised relative!', 'She barely even blinks!'],
      uncle: 'I love your aunt. She listens.',
    },
    lobby: {
      waiter: 'Goodbye, Madam! I packed two buns for your aunt!',
      maid: 'Safe travels, Auntie! Did the shawl keep you warm?',
      uncle: 'Farewell, Auntie! Best listener at the wedding!',
      bride: 'Goodbye, Auntie from Belgium! Do write!',
      child: 'That aunt is an elephant.', granny: 'Don’t be rude, darling. She’s Belgian.', child2: 'But she’s GREY.',
      porter: 'After you, Madam! Mind the revolving door, Auntie!',
      desk: ['Checking out, I see.', 'Everybody insists on saying goodbye to your aunt.'],
      farewell: 'Fondest regards to your aunt from Belgium. Safe journey.',
    },
  },
  lamp: {
    label: 'enormous lamp', a: 'a lamp', the: 'the lamp', billHead: 'GUEST AND ENORMOUS LAMP', deskId: 'lamp',
    dressTip: 'lampshade',
    maid: {
      hello: 'They said downstairs you’ve got an enormous reading lamp. I’ll polish the shade.',
      act: 'polish', say: 'Just a quick buff on the giant lamp.',
      fitWin: 'Gleaming. Lovely warm bulb in that one.',
      mismatch: 'Wait—the manager said there was a huge lamp in here. Where is it?',
    },
    waiter: {
      hello: 'Room service. Mind if I park the trolley by your famous lamp?',
      act: 'read', say: 'Let me just read the order slip under your lamp.',
      fitWin: 'Bit dim, but very atmospheric.',
      mismatch: 'Hold on—didn’t the maid say you had an enormous lamp?',
    },
    guest: {
      ask: 'Is this the room with the enormous lamp? Can we hang forty coats on it?',
      opts: ['Yes. Very sturdy lamp.', 'Only if you don’t switch it on.', 'It’s a bedroom, not a lamp shop.'],
      reply: ['Marvellous! Industrial chic!', 'We’ll leave it dimmed, promise.', 'How moody. Still hanging coats on it.'],
      lines: ['What a statement lamp!', 'Does it take a very large bulb?', 'Hang my cape on the lamp!', 'So tall! So grey! So modern!', 'Mind the fringe!'],
      uncle: 'I love this lamp. It’s warm.',
    },
    lobby: {
      waiter: 'Taking the reading lamp home, sir? Mind the buns.',
      maid: 'I polished that lamp myself! Not a speck of dust!',
      uncle: 'There’s that splendid lamp! Brightened the whole wedding!',
      bride: 'What a bold portable lamp!',
      child: 'That lamp is an elephant.', granny: 'Don’t be rude, darling. It’s Art Deco.', child2: 'It’s WALKING.',
      porter: 'Careful with the shade in the revolving door, sir!',
      desk: ['Checking out, I see.', 'Taking the enormous reading lamp with you?'],
      farewell: 'Safe travels to you and your remarkable lamp.',
    },
  },
  duck: {
    label: 'duck in the bath', a: 'a duck', the: 'the duck', billHead: 'GUEST AND ONE LARGE DUCK', deskId: 'duck',
    dressTip: 'bath, or shower cap & towel',
    maid: {
      hello: 'The manager mentioned a duck in the bath. I’ve brought fresh towels for it.',
      act: 'bath', say: 'Here, ducky! Just tidying up around the duck.',
      fitWin: 'Happy as a duck in… well, room 402.',
      mismatch: 'Hold on. The manager swore there was a duck in here. What is THAT?',
    },
    waiter: {
      hello: 'Room service. Kitchen wasn’t sure what ducks eat, so we sent forty buns.',
      act: 'crumb', say: 'Buns are basically bread. Here you go, ducky.',
      fitWin: 'Biggest appetite on a duck I’ve ever seen.',
      mismatch: 'Wait—they told the kitchen you had a duck. What am I looking at?',
    },
    guest: {
      ask: 'The porter says there’s a giant duck in 402! Can the duck mind our coats?',
      opts: ['Yes. Very reliable duck.', 'Only waterproof coats.', 'There is no duck. It’s a bedroom.'],
      reply: ['Splendid! Ducks are so trustworthy.', 'Sensible! It looks damp.', 'Modest as ever! Hold these, ducky!'],
      lines: ['Good duck! Hold my mink!', 'Biggest duck I’ve ever seen!', 'Not a single quack—so polite!', 'Where are its feathers? Underneath?', 'What a helpful waterfowl!'],
      uncle: 'I love this duck. Very dry.',
    },
    lobby: {
      waiter: 'Goodbye, ducky! Save a bun for the pond!',
      maid: 'Look at the duck, all dressed for travel!',
      uncle: 'Farewell, my feathered friend!',
      bride: 'What an enormous duck! Good luck at the wedding photos!',
      child: 'That duck is an elephant.', granny: 'Don’t be rude, darling. It’s a Muscovy.', child2: 'IT HAS EARS.',
      porter: 'Mind your beak in the revolving door, ducky!',
      desk: ['Checking out, I see.', 'And a fond farewell to the bath duck?'],
      farewell: 'Do bring the duck back next season. Preferably dry.',
    },
  },
  statue: {
    label: 'modern statue', a: 'a statue', the: 'the statue', billHead: 'GUEST AND MODERN STATUE', deskId: 'art',
    dressTip: 'silver dish cover, doily, or frame',
    maid: {
      hello: 'They told me there’s a modern statue in here. I shan’t dare move the art.',
      act: 'statue', say: 'I’ll only dust very gently around the sculpture.',
      fitWin: 'So lifelike. Almost seems to breathe.',
      mismatch: 'Wait—they said there was a modern statue in 402. What is that?',
    },
    waiter: {
      hello: 'Room service. The maid says your sculpture is practically breathing.',
      act: 'admire', say: 'Forty buns. And one deeply moving piece of modern art.',
      fitWin: 'I don’t understand it, which means it’s priceless.',
      mismatch: 'Excuse me—I was expecting a modern statue.',
    },
    guest: {
      ask: 'Ooh, the modern statue everyone’s talking about! Such a bold coat rack—may we?',
      opts: ['Yes. Interactive sculpture.', 'Only tasteful coats, please.', 'Do not hang coats on the art.'],
      reply: ['Brilliant! A living installation!', 'Only our very best wool!', 'So prickly, artists! Just forty quick coats.'],
      lines: ['So avant-garde!', 'Look how it holds a velvet cape!', 'Is it granite? It feels squishy!', 'True art makes you wonder.', 'Pure genius!'],
      uncle: 'I love this statue. It’s soft.',
    },
    lobby: {
      waiter: 'Off to the gallery, sir? Mind the buns!',
      maid: 'I never laid a finger on the sculpture, honest!',
      uncle: 'Goodbye, magnificent monument!',
      bride: 'So brave to travel with a sculpture that size!',
      child: 'That statue is an elephant.', granny: 'Don’t be rude, darling. It’s abstract.', child2: 'It just SNEEZED.',
      porter: 'Easy with the plinth in the revolving door, sir!',
      desk: ['Checking out, I see.', 'Shipping the modern statue to the Tate?'],
      farewell: 'An honour to house such bold, mobile sculpture.',
    },
  },
  coats: {
    label: 'mountain of winter coats', a: 'winter coats', the: 'the winter coats', billHead: 'GUEST AND WINTER COATS', deskId: 'luggage',
    dressTip: 'coats or wardrobe',
    maid: {
      hello: 'Word downstairs is you’ve got a mountain of winter coats. I’ll give them a brush.',
      act: 'brush', say: 'Just taking the lint off your winter coats.',
      fitWin: 'Heavy tweed, that. Must keep the chill out.',
      mismatch: 'Hang on—I thought this room was full of winter coats!',
    },
    waiter: {
      hello: 'Room service. Still feeling the cold with all those winter coats, sir?',
      act: 'check', say: 'Hope a cinnamon bun didn’t roll into your winter coats.',
      fitWin: 'Very cosy pile. Not a crumb on them.',
      mismatch: 'Wait—the maid said it was a pile of winter coats.',
    },
    guest: {
      ask: 'The staff said this is where the winter coats live! We’ve brought forty more!',
      opts: ['Pile them right on top.', 'Only very large coats.', 'Those are MY winter coats.'],
      reply: ['Birds of a feather! Coats of a rack!', 'Perfect—these are enormous!', 'Sharing is caring at a wedding!'],
      lines: ['What a glorious mountain of coats!', 'Mine’s the grey one underneath!', 'So warm! Practically radiating heat!', 'Forty coats and room for more!', 'Best cloakroom in the city!'],
      uncle: 'I love these coats. They hug back.',
    },
    lobby: {
      waiter: 'Taking all the winter coats at once, sir?',
      maid: 'I brushed those coats on Tuesday! Still spotless!',
      uncle: 'Look! My coat’s still in that pile!',
      bride: 'So sensible to wear all your coats at once!',
      child: 'Those coats are an elephant.', granny: 'Don’t be rude, darling. It’s winter.', child2: 'Coats don’t have FEET.',
      porter: 'Need a hand with the… luggage, sir?',
      desk: ['Checking out, I see.', 'Taking the entire winter wardrobe with you?'],
      farewell: 'Do keep warm. You certainly have the coats for it.',
    },
  },
  lining: {
    label: 'thick curtain lining', a: 'curtain lining', the: 'the curtain lining', billHead: 'GUEST AND LINED CURTAINS', deskId: 'lining',
    dressTip: 'curtains, bedspread, or rug',
    maid: {
      hello: 'The manager won’t stop praising your curtain lining. I’ll have a quick feel.',
      act: 'pat', say: 'Let’s inspect this famous draught-proof lining.',
      fitWin: 'My word, not a whisper of breeze gets through that.',
      mismatch: 'Wait—where’s all that thick curtain lining the manager mentioned?',
    },
    waiter: {
      hello: 'Room service. Heard the draught is completely cured by your curtains.',
      act: 'draught', say: 'Not a flicker of breeze! Superb lining.',
      fitWin: 'Keeps the buns warm, too. Marvellous.',
      mismatch: 'Pardon me—I thought you just had very thick curtains?',
    },
    guest: {
      ask: 'Everybody’s raving about the lined curtains! Can we drape forty coats on the lining?',
      opts: ['Yes. Very load-bearing lining.', 'Only the heavy coats.', 'Please don’t touch the drapery.'],
      reply: ['Luxury tailoring!', 'These velvet ones weigh a ton!', 'Too late, darling—up they go!'],
      lines: ['What sumptuous fabric!', 'Not a draught in sight!', 'Best curtains I’ve ever hung a coat on!', 'Such generous folds!', 'Is it Belgian velvet?'],
      uncle: 'I love these curtains. They sigh.',
    },
    lobby: {
      waiter: 'Taking the curtain lining with you, sir? Fair enough.',
      maid: 'I knew those curtains were heavy, I just didn’t know they walked!',
      uncle: 'Farewell, splendid drapery!',
      bride: 'What a dramatic travelling cloak!',
      child: 'Those curtains are an elephant.', granny: 'Don’t be rude, darling. It’s heavy brocade.', child2: 'Brocade doesn’t TRUMPET.',
      porter: 'Mind the hem in the revolving door, sir!',
      desk: ['Checking out, I see.', 'Taking our… your custom curtain lining?'],
      farewell: 'May your next room be equally draught-free.',
    },
  },
  picture: {
    label: 'painting of an elephant', a: 'a painting', the: 'the painting', billHead: 'GUEST AND OIL PAINTING', deskId: 'picture',
    dressTip: 'picture frame',
    maid: {
      hello: 'They said you’ve got a lifelike painting of an elephant. I do love art.',
      act: 'peer', say: 'Ooh, let me admire the elephant painting up close.',
      fitWin: 'Remarkable brushwork. You can practically hear it breathe.',
      mismatch: 'Hold on—where did the painting of an elephant go? What is THAT?',
    },
    waiter: {
      hello: 'Room service. The maid says your elephant painting practically leaps off the wall.',
      act: 'paint', say: 'Could swear that painting just sniffed my buns.',
      fitWin: 'Masterful realism. The eyes follow the trolley.',
      mismatch: 'Excuse me—they said there was a painting in here.',
    },
    guest: {
      ask: 'Is that the famous elephant painting? It’s practically 3D! Mind holding our coats?',
      opts: ['Yes. Very thick impasto.', 'Hang them on the frame.', 'Don’t hang coats on fine art!'],
      reply: ['Museum quality!', 'What a sturdy gilt frame!', 'Art is for living with, darling!'],
      lines: ['So realistic!', 'It’s practically standing in the room!', 'The grey tones are extraordinary!', 'Mind the wet paint—no, it’s dry!', 'A masterpiece!'],
      uncle: 'I love this painting. It’s warm.',
    },
    lobby: {
      waiter: 'Off to Sotheby’s with the painting, sir?',
      maid: 'There’s that lifelike painting! Still following me with its eyes!',
      uncle: 'Goodbye, old master!',
      bride: 'Such realistic perspective! It’s practically walking!',
      child: 'That painting is a REAL elephant.', granny: 'Don’t be rude, darling. It’s trompe-l’oeil.', child2: 'It’s stepping on the carpet!',
      porter: 'Careful with the gilt corners in the door, sir!',
      desk: ['Checking out, I see.', 'Taking the elephant painting home with you?'],
      farewell: 'A true masterpiece. Do frame it somewhere sturdy.',
    },
  },
  sign: {
    label: 'strict No Pets sign', a: 'a No Pets sign', the: 'the sign', billHead: 'NO PETS, OFFICIALLY', deskId: 'pet',
    dressTip: 'No Pets sign',
    maid: {
      hello: 'I heard you’re very strict about the No Pets sign. Quite right too.',
      act: 'sign', say: 'Let me just straighten the No Pets sign.',
      fitWin: 'Clear as day. Not a pet in sight.',
      mismatch: 'Wait—where’s the No Pets sign? And what is that?',
    },
    waiter: {
      hello: 'Room service. Strictly no pets on the trolley either, sir.',
      act: 'sign', say: 'Lovely clear signage. Keeps everything above board.',
      fitWin: 'Rules are rules. Forty buns, zero pets.',
      mismatch: 'Excuse me—without the sign, I’m not sure what that is.',
    },
    guest: {
      ask: 'Oh, how civilised—No Pets, just a cloakroom! May we hang forty coats here?',
      opts: ['Yes. Strictly coats, no pets.', 'Only non-pet coats.', 'It’s a bedroom. Still no pets.'],
      reply: ['Marvellous! Love a clear rule.', 'Not a terrier among them!', 'How orderly! Forty coats it is.'],
      lines: ['So glad there are no pets!', 'What a law-abiding coat stand!', 'Read the sign—plain as day!', 'Completely pet-free!', 'Such clear hotel policy!'],
      uncle: 'I love a clear sign. Very reassuring.',
    },
    lobby: {
      waiter: 'No pets here, sir! Just a gentleman checking out.',
      maid: 'I do appreciate a guest who reads the signs.',
      uncle: 'Farewell, clearly labelled non-pet!',
      bride: 'So refreshing—not a pet in sight!',
      child: 'That sign is ON an elephant.', granny: 'Don’t be rude, darling. Can’t you read?', child2: 'It says NO PETS on a PET.',
      porter: 'Right this way, sir—and your completely legal companion.',
      desk: ['Checking out, I see.', 'Still strictly no pets, I gather?'],
      farewell: 'Thank you for observing our No Pets policy.',
    },
  },
  damp: {
    label: 'creeping damp', a: 'the damp', the: 'the damp', billHead: 'GUEST AND SEVERE DAMP', deskId: 'damp',
    dressTip: 'cover her head',
    maid: {
      hello: 'The manager said the damp in 402 is dreadful. I’ve brought a bucket.',
      act: 'damp', say: 'Oh dear, that damp really is bulging out into the room.',
      fitWin: 'I’ll report it to maintenance. Dreadful grey colour.',
      mismatch: 'Wait—the manager said it was damp! Damp doesn’t have a face!',
    },
    waiter: {
      hello: 'Room service. Kitchen heard about the damp. Buns absorb moisture.',
      act: 'damp', say: 'My word, the damp has crossed the carpet since Tuesday.',
      fitWin: 'Very persistent damp. I’ll leave extra napkins.',
      mismatch: 'Excuse me—is THAT the damp everyone’s been whispering about?',
    },
    guest: {
      ask: 'Goodness, the damp really IS enormous! Can we pile our damp coats on it?',
      opts: ['Yes. Damp to damp.', 'Only raincoats, please.', 'That is not damp. Well, slightly.'],
      reply: ['Makes total sense!', 'All forty are soaked anyway!', 'How humble! Up go the coats!'],
      lines: ['Worst damp I’ve ever seen!', 'It’s practically three-dimensional damp!', 'So grey! Very authentic!', 'Hope it dries by Friday!', 'Charming old hotel, terrible damp!'],
      uncle: 'I love this damp. Surprisingly dry.',
    },
    lobby: {
      waiter: 'Taking the damp with you, sir? Very public-spirited.',
      maid: 'Well! The damp’s finally clearing up!',
      uncle: 'Goodbye, damp! Don’t forget to drip!',
      bride: 'So thoughtful to remove the damp yourself!',
      child: 'That damp is an elephant.', granny: 'Don’t be rude, darling. Old buildings have character.', child2: 'Damp doesn’t have TOENAILS.',
      porter: 'Easy now, don’t let the damp jam the door, sir!',
      desk: ['Checking out, I see.', 'And removing the room’s damp personally?'],
      farewell: 'Most considerate of you to take the damp along. Safe journey.',
    },
  },
};

const ZINGERS = {
  'aunt>lamp': 'I thought your aunt was a lampshade?',
  'lamp>aunt': 'First a reading lamp, and now your aunt from Belgium?',
  'sofa>duck': 'The manager swore it was a sofa. Now it’s a duck?',
  'duck>sofa': 'You told downstairs it was a duck in the bath!',
  'sofa>aunt': 'So the heirloom sofa is actually your aunt?',
  'aunt>sofa': 'Wait—didn’t you say your aunt was staying in here?',
  'duck>aunt': 'I thought your aunt was the duck in the bath?',
  'aunt>duck': 'Your aunt from Belgium is a duck now?',
  'sofa>lamp': 'Yesterday it was a sofa, and today it’s a lamp?',
  'statue>aunt': 'So the modern statue is your aunt from Belgium?',
};
export function contradictionLine(fromId, toId, pick = (a) => a[0]) {
  const key = `${fromId}>${toId}`;
  if (ZINGERS[key]) return ZINGERS[key];
  const f = RUMORS[fromId], t = RUMORS[toId];
  if (!f || !t) return 'Wait—that’s not what downstairs said!';
  return pick([
    `I thought ${f.the} was ${t.a}?`,
    `Yesterday it was ${f.a}, and now it’s ${t.a}?`,
    `Downstairs they swore it was ${f.a}.`,
  ]);
}
export function pivotChatter(rumors) {
  if (!rumors || rumors.length < 2) return null;
  const a = RUMORS[rumors[rumors.length - 2]], b = RUMORS[rumors[rumors.length - 1]];
  if (!a || !b) return null;
  return `First ${a.a}, then ${b.a}—make up your mind!`;
}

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
  if (k.has('shawl') && (k.has('hat') || k.has('glasses') || k.has('cap'))) return 'Mabel, as your aunt from Belgium';
  if (k.has('shawl')) return 'Mabel, looking very cosy';
  if (coats >= 4) return 'Mabel, as a cloakroom';
  if (k.has('tophat')) return 'Mabel, as a gentleman';
  if (k.has('cap') || k.has('towel')) return 'Mabel, as a lady just out of the bath';
  if (k.has('hat') || k.has('glasses')) return 'Mabel, as nobody you know';
  if (k.has('bedspread') || k.has('rug') || k.has('cushion')) return 'Mabel, as a sofa';
  return 'Mabel, as somebody else';
}
