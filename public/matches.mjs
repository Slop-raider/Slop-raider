// The five matches of childhood: ages, boards, heights, fridge art, rules, and door-frame quotes.
import { boardFromSpec } from './checkers.mjs';

export const CHAPTERS = [
  {
    index: 0,
    age: 6,
    heightCm: 114,
    heightImp: "3'9\"",
    title: 'Age 6',
    subtitle: 'Her whole left side is wide open. Don’t you dare.',
    goalHint: 'Lose without her noticing. Wait for her eyes to wander before skipping a jump.',
    playForReal: false,
    handTremor: 0,
    gazeInterval: 2.35,
    suspicionMax: 3,
    cushion: 'tall',
    feetReach: false,
    hasPhone: false,
    drink: 'juice',
    fridge: 'age6',
    lighting: 'morning',
    boards: [
      // Left side (2,1) wide open for (3,2)->(1,0) jump! Also (4,3)->(3,4) feeds her (2,5)!
      [
        [1, 2, 'g'], [2, 1, 'g'], [2, 5, 'g'],
        [3, 2, 'p'], [4, 3, 'p'], [5, 2, 'p'],
      ],
      // Variant 2: left side (2,1) & (1,2) open
      [
        [0, 3, 'g'], [2, 1, 'g'], [2, 3, 'g'],
        [3, 2, 'p'], [4, 5, 'p'], [5, 2, 'p'],
      ],
    ],
    intro: (gp) => `“I’m thinking very hard, ${gp}. Don’t look at my plan.”`,
    caughtLine: (gp) => `“${gp}! You’re NOT even trying! Play it properly!”`,
    accidentalWinLine: () => '“...good game.”',
    glareLine: (gp) => `“${gp}.”`,
    glareSub: 'She stares straight up at you over the board.',
    inventedRules: {
      kangaroo: '“That’s a kangaroo jump. You’re allowed to hop your own guy.”',
      crab: '“That’s a sideways crab move. It’s in the box.”',
    },
    teaWhisper: 'While you reach for the teapot, a small red sleeve darts across the board...',
    teaCaught: '“It was SLIPPERY! It slid by itself!”',
    teaMilk: 'You take a very, very long time finding the milk. When you look back, she is humming innocently.',
  },
  {
    index: 1,
    age: 9,
    heightCm: 133,
    heightImp: "4'4\"",
    title: 'Age 9',
    subtitle: 'No booster cushion anymore. And she’s watching the corner.',
    goalHint: 'Her eyes are quicker now, and she remembers the squirrel.',
    playForReal: false,
    handTremor: 0,
    gazeInterval: 1.75,
    suspicionMax: 3,
    cushion: 'none',
    feetReach: false,
    hasPhone: false,
    drink: 'milk',
    fridge: 'age9',
    lighting: 'bright',
    boards: [
      // (2,3) can jump (1,4) right into top-right corner (0,5) to crown!
      [
        [1, 0, 'g'], [1, 4, 'g'], [2, 1, 'g'], [2, 5, 'g'],
        [2, 3, 'p'], [4, 1, 'p'], [4, 3, 'p'], [5, 4, 'p'],
      ],
      // Variant 2: (3,2) can jump (2,1) into left corner (1,0)!
      [
        [0, 5, 'g'], [1, 2, 'g'], [2, 1, 'g'], [2, 5, 'g'],
        [3, 2, 'p'], [4, 3, 'p'], [4, 5, 'p'], [5, 0, 'p'],
      ],
    ],
    intro: (gp) => `“Wait — why do you always miss the corner, ${gp}?”`,
    caughtLine: (gp) => `“${gp}, you literally moved AWAY from my piece! Start over for real!”`,
    accidentalWinLine: () => '“...good game. I almost had you.”',
    glareLine: (gp) => `“${gp}. You saw the corner.”`,
    glareSub: 'Her eyes narrow. She is counting your excuses.',
    inventedRules: {
      early_king: '“Maya says row four counts as a princess king at school.”',
    },
    teaWhisper: 'As the kettle steams, she casually flips a checker upside down...',
    teaCaught: '“It was ALREADY a king! It just rolled over!”',
    teaMilk: 'You stir the milk for twelve peaceful seconds. Her brand-new king gleams proudly.',
  },
  {
    index: 2,
    age: 13,
    heightCm: 158,
    heightImp: "5'2\"",
    title: 'Age 13',
    subtitle: 'Half looking at her phone. Somehow still sees everything.',
    goalHint: 'Time your move while she glances down at her phone — or cover it well.',
    playForReal: false,
    handTremor: 0,
    gazeInterval: 1.4,
    suspicionMax: 3,
    cushion: 'none',
    feetReach: true,
    hasPhone: true,
    drink: 'soda',
    fridge: 'age13',
    lighting: 'afternoon',
    boards: [
      // Sharp 4v4 mid-game with her King on (1,2) and tempting jump (3,2)->(1,0) over (2,1)
      [
        [1, 2, 'G'], [1, 4, 'g'], [2, 1, 'g'], [2, 5, 'g'],
        [3, 2, 'p'], [3, 4, 'p'], [4, 1, 'p'], [5, 4, 'p'],
      ],
      // Variant 2
      [
        [1, 4, 'G'], [2, 1, 'g'], [2, 3, 'g'], [0, 3, 'g'],
        [3, 2, 'p'], [4, 3, 'p'], [4, 5, 'p'], [5, 2, 'p'],
      ],
    ],
    intro: (gp) => `“Hold on, one sec— okay, your move, ${gp}.”`,
    caughtLine: (gp) => `“Okay, ${gp}, you are literally throwing. Reset the board.”`,
    accidentalWinLine: () => '“...good game. Whatever, I wasn’t even looking.”',
    glareLine: (gp) => `“${gp}. Seriously?”`,
    glareSub: 'She didn’t even put the phone down and she still caught it.',
    inventedRules: {},
    teaWhisper: 'Without looking up from her screen, two fingers slide an extra red piece onto the back row...',
    teaCaught: '“What? That piece was always there. Probably.”',
    teaMilk: 'You inspect the milk jug’s expiry date very carefully. She pockets her phone and smirks.',
  },
  {
    index: 3,
    age: 17,
    heightCm: 168,
    heightImp: "5'6\"",
    title: 'Age 17',
    subtitle: 'She’s simply better than you now. Play as well as you can.',
    goalHint: 'No tricks left. Play for real.',
    playForReal: true,
    handTremor: 0,
    gazeInterval: 1.5,
    suspicionMax: 99,
    cushion: 'none',
    feetReach: true,
    hasPhone: false,
    drink: 'tea',
    fridge: 'age17',
    lighting: 'warm',
    boards: [
      // Balanced, lively 4v4 real checkers puzzle
      [
        [0, 3, 'g'], [1, 2, 'g'], [2, 1, 'g'], [2, 5, 'g'],
        [3, 2, 'p'], [4, 3, 'p'], [4, 5, 'p'], [5, 2, 'p'],
      ],
      [
        [0, 5, 'g'], [1, 0, 'g'], [1, 4, 'g'], [2, 3, 'g'],
        [3, 0, 'p'], [3, 4, 'p'], [4, 1, 'p'], [5, 4, 'p'],
      ],
    ],
    intro: (gp) => `“Alright, ${gp}. No mercy. I’ve got the kettle on.”`,
    caughtLine: () => '',
    accidentalWinLine: () => '',
    glareLine: () => '',
    glareSub: '',
    inventedRules: {},
    teaWhisper: '',
    teaCaught: '',
    teaMilk: '',
  },
  {
    index: 4,
    age: 22,
    heightCm: 170,
    heightImp: "5'7\"",
    title: 'Age 22',
    subtitle: 'She’s visiting home. Your hand shakes a little as you drag.',
    goalHint: 'Play to win. Watch her eyes.',
    playForReal: true,
    handTremor: 3.1,
    gazeInterval: 1.6,
    suspicionMax: 99,
    cushion: 'none',
    feetReach: true,
    hasPhone: false,
    drink: 'tea',
    fridge: 'age22',
    lighting: 'golden',
    boards: [
      // Crafted so you're playing well, and by turn 2–3 she has a clear jump she chooses to skip while humming!
      [
        [0, 5, 'g'], [1, 2, 'G'], [2, 5, 'g'],
        [3, 0, 'P'], [4, 3, 'p'], [5, 0, 'p'],
      ],
    ],
    intro: (gp) => `“I missed this table, ${gp}. Come on — one game before dinner.”`,
    caughtLine: () => '',
    accidentalWinLine: () => '',
    glareLine: () => '',
    glareSub: '',
    inventedRules: {},
    teaWhisper: '',
    teaCaught: '',
    teaMilk: '',
  },
];

export function dealBoard(chapterIndex, variant = 0) {
  const ch = CHAPTERS[chapterIndex];
  const spec = ch.boards[variant % ch.boards.length];
  return boardFromSpec(spec);
}

// Generate the personalized pencil-mark quote and marginalia for the kitchen door frame!
export function makeDoorMark({
  chapterIndex,
  gp, // 'Grandpa' or 'Grandma'
  outcome, // 'graceful' | 'suspicious_loss' | 'accidental_win' | 'real_win' | 'real_loss' | 'real_draw' | 'call_out' | 'take_win'
  caughtBefore = false,
  usedSquirrel = false,
  usedBiscuits = false,
  usedHum = false,
  usedSigh = false,
  letHerCheat = false,
  caughtHerCheat = false,
  acceptedRule = false,
  squirrelBackfired = false,
  talkLine = '',
  grownUp = null,
}) {
  const ch = CHAPTERS[chapterIndex];
  const GP = gp.toUpperCase();
  const doodles = [];
  if (usedSquirrel) doodles.push('squirrel');
  if (usedBiscuits) doodles.push('biscuit');
  if (letHerCheat) doodles.push('crown');
  if (usedHum) doodles.push('note');
  if (chapterIndex === 4 && grownUp?.doodle && !doodles.includes(grownUp.doodle)) {
    doodles.unshift(grownUp.doodle);
  }

  let quote = '';
  let scrawl = '';

  if (chapterIndex === 0) {
    if (outcome === 'accidental_win') {
      quote = '“good game.”';
      scrawl = 'rematch tomorrow';
    } else if (caughtBefore || outcome === 'suspicious_loss') {
      quote = `“I WON (FOR REAL THIS TIME)”`;
      scrawl = `${GP} IS A LIAR`;
    } else if (letHerCheat) {
      quote = `“I beat ${gp} ALL BY MYSELF!!”`;
      scrawl = 'tell Mom!';
    } else if (acceptedRule) {
      quote = `“Kangaroo jump ALWAYS wins!”`;
      scrawl = 'world champion';
    } else if (usedSquirrel) {
      quote = `“Beat ${gp} AND saw a squirrel!”`;
      scrawl = 'best day';
    } else {
      quote = `“MUM!! I BEAT ${GP} AT CHECKERS!!”`;
      scrawl = 'first win!';
    }
  } else if (chapterIndex === 1) {
    if (outcome === 'accidental_win') {
      quote = '“good game. I almost had you.”';
      scrawl = 'so close';
    } else if (caughtBefore || outcome === 'suspicious_loss') {
      quote = `“Made ${gp} play properly. Still won.”`;
      scrawl = `${GP} IS A LIAR`;
    } else if (squirrelBackfired) {
      quote = `“There was NO squirrel. Still won.”`;
      scrawl = 'nice try';
    } else if (caughtHerCheat) {
      quote = `“Okay fine, no flippy kings. I still won!”`;
      scrawl = 'fair & square';
    } else if (letHerCheat) {
      quote = `“My king was totally legal.”`;
      scrawl = '2-0!';
    } else {
      quote = `“Why do you always miss the corner?”`;
      scrawl = 'undefeated';
    }
  } else if (chapterIndex === 2) {
    if (outcome === 'accidental_win') {
      quote = '“good game. I wasn’t even trying.”';
      scrawl = 'whatever';
    } else if (caughtBefore || outcome === 'suspicious_loss') {
      quote = `“Caught ${gp} throwing. Still counts.”`;
      scrawl = `${GP} IS A LIAR`;
    } else if (squirrelBackfired) {
      quote = `“Tried the squirrel again lol.”`;
      scrawl = 'unbelievable';
    } else if (usedSquirrel) {
      quote = `“Wait, that actually WAS a huge squirrel.”`;
      scrawl = 'still beat you';
    } else if (usedBiscuits) {
      quote = `“Beat you + got the chocolate biscuit.”`;
      scrawl = '3-0';
    } else {
      quote = `“Beat ${gp} without putting my phone down.”`;
      scrawl = 'too easy';
    }
  } else if (chapterIndex === 3) {
    if (outcome === 'real_win') {
      quote = `“Wait — how did you STILL beat me?!”`;
      scrawl = 'demand a rematch';
    } else if (outcome === 'real_draw') {
      quote = `“A draw? Okay, you’ve still got it.”`;
      scrawl = 'closest game yet';
    } else {
      quote = `“You played for real that time. I could tell.”`;
      scrawl = 'finally tall enough';
    }
  } else {
    if (outcome === 'call_out') {
      quote = grownUp?.doorQuote22 ? grownUp.doorQuote22(gp, outcome) : `“You taught me how to hum, ${gp}.”`;
      scrawl = 'kettle’s on';
      if (!doodles.includes('note')) doodles.push('note');
    } else {
      quote = grownUp?.doorQuote22 ? grownUp.doorQuote22(gp, outcome) : `“Still got it, ${gp}. Good game.”`;
      scrawl = 'same time Sunday';
    }
  }

  return {
    chapterIndex,
    age: ch.age,
    heightCm: ch.heightCm,
    heightImp: ch.heightImp,
    outcome,
    quote,
    scrawl,
    doodles,
    gp,
    talkLine: talkLine || '',
    grownUp: chapterIndex === 4 && grownUp ? grownUp.id : '',
    grownUpLabel: chapterIndex === 4 && grownUp ? grownUp.doorLabel : '',
  };
}
