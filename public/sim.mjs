// The town runs the same clockwork on the server and in the browser.
// Time is measured in eighths of a minute. A free wheel advances 1 unit per tick.
export const START = 539, END = 1440;
export const wishes = [
  ['Match the postman and tuba player.', 'They moved in together. So did the tuba.'],
  ['Trap the thief in the window.', 'The thief is serving time at the bread counter.'],
  ["Save his ice cream for Grandma.", 'Grandma opened a sundae stand. Free sprinkles!']
];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function time(m) {
  const h = Math.floor(m / 60);
  return (h % 12 || 12) + ':' + String(Math.floor(m % 60)).padStart(2, '0') + (h % 24 >= 12 ? ' PM' : ' AM');
}
export function game(day = 1, legacy = {}) {
  return { day, legacy, quest: (day - 1) % wishes.length, m: START, ticks: 0, trust: 100,
    climb: 0, held: 0, cuts: 0, bald: false, splash: false, bell: 0, bells: 0, stage: 0,
    freeze: 0, melt: 0, won: false, done: '', notice: '', ttl: 0, wind: 0, rewind: 0, backwards: 0, baths: 0, bathtime: 0 };
}
export function say(s, text, n = 155) { s.notice = text; s.ttl = n; }
export const lunch = s => s.m >= 720 && s.m < 780;
export function hint(s) {
  if (s.done) return '';
  if (!s.trust && !lunch(s) && !s.won && s.climb<250) return 'Quick! Noon stops the repairman.';
  if (s.won) {
    if (!s.bald) return 'Bonus: Hold still for a 4s haircut.';
    if (!s.splash) return 'Bonus: Chime on the hour.';
    return 'Both pranks done! End at midnight.';
  }
  switch (s.quest) {
    case 0:
      if (s.stage) return 'Let time run until 10:35 AM.';
      if (s.m < 600) return 'Chime at 10 AM to make him wait.';
      if (s.m < 625) return 'Chime now! He is by the fountain.';
      return 'Rewind to 10 AM and chime.';
    case 1:
      if (s.stage) return 'Wind back past noon to trap him!';
      if (s.m < 730) return 'Chime at 12:10 PM to snag him.';
      if (s.m < 760) return 'Chime now! Snag his coat.';
      return 'He got away! Rewind to 12:10 PM.';
    case 2:
      if (s.stage) return 'Wind to 3:15 PM! Melts in ' + Math.ceil((240 - s.melt) / 60) + 's.';
      if (s.m < 855) return 'Hold still at 2:15 PM to chill it.';
      if (s.m < 885) return 'Hold still! ' + Math.floor(s.freeze / 1.2) + '% chilled.';
      return 'Rewind to 2:15 PM and hold still.';
  }
}
function spoil(s, n) {
  if (s.trust > 0) {
    s.trust = Math.max(0, s.trust - n);
    if (!s.trust) say(s, 'Repairman! Noon is his lunch break.', 200);
  }
}
function win(s) {
  s.won = true;
  say(s, ['Love at first toot!', 'Caught by the coat!', 'Two spoons, one sundae!'][s.quest], 210);
}
function move(s, delta) {
  s.m = clamp(s.m + delta / 8, 360, END);
  s.held = 0;
  if (!s.won) {
    if (s.quest === 2 && !s.stage) s.freeze = 0;
    if (s.stage) {
      if (s.quest === 0) {
        if (s.m >= 635) win(s);
        else if (s.m < 600) s.stage = 0;
      } else if (s.quest === 1) {
        if (s.m < 720) win(s);
        else if (s.m >= 780) { s.stage = 0; say(s, 'He wriggled free!'); }
      } else if (s.m >= 915) win(s);
    }
  }
  if (s.m >= END) s.done = 'midnight';
}
function tick(s, hold) {
  s.ticks++;
  if (s.ttl) s.ttl--;
  if (s.bell) s.bell--;
  if (s.rewind) s.rewind--;
  if (s.bathtime) s.bathtime--;
  if (s.quest === 2 && s.stage && !s.won && ++s.melt >= 240) {
    s.stage = s.freeze = 0;
    say(s, 'A little pink puddle. Try again!');
  }
  if (hold) {
    s.held++;
    if (s.held > 60) spoil(s, .043);
    if (s.held === 1 && !s.bald) s.cuts = 0;
    if (!s.bald && ++s.cuts === 240) { s.bald = true; say(s, 'Bald! The barber has gone too far.'); }
    if (s.quest === 2 && !s.stage && s.m >= 855 && s.m < 885 && ++s.freeze >= 120) {
      s.stage = 1; s.melt = 0; say(s, 'Frozen solid! Quick, turn the hand!', 80);
    }
  } else move(s, 1);
  if (!s.trust && !s.done) {
    if (!lunch(s)) s.climb++;
    else s.climb -= .5;
    s.climb = Math.max(0, s.climb);
    if (s.climb >= 1080) s.done = 'repaired';
  }
}
// Positive integers run time, negative integers hold it. [n] turns the hand.
export function act(s, op) {
  if (s.done) return;
  if (Array.isArray(op)) {
    const n = op[0], before = s.m;
    move(s, n);
    const diff = s.m - before;
    if (diff < 0) { s.rewind = 48; s.backwards -= diff; }
    s.wind += Math.abs(diff);
    spoil(s, diff < 0 ? -diff * .145 : diff * .049);
  } else if (op === 'bell' && !s.bell) {
    s.bell = 75; s.bells++;
    spoil(s, 5);
    if (Math.abs(s.m - 60 * Math.round(s.m / 60)) <= 6) {
      s.splash = true; s.baths++; s.bathtime = 75; say(s, 'Splash! The mayor took a bath.');
    } else say(s, 'Everyone looks up!');
    if (!s.won && !s.stage) {
      if (s.quest === 0 && s.m >= 600 && s.m < 625) { s.stage = 1; say(s, 'He stopped! Let the clock run.'); }
      if (s.quest === 1 && s.m >= 730 && s.m < 760) { s.stage = 1; say(s, 'Snagged! Turn back past noon!'); }
    }
  } else if (op === 'skip' && s.won) move(s, END * 8);
  else if (Number.isInteger(op)) {
    for (let i = 0; i < Math.abs(op) && !s.done; i++) tick(s, op < 0);
  }
}
export function entry(s) {
  return (s.done === 'repaired' ? 'The clock was replaced.' : s.won ? wishes[s.quest][1] :
    ['The postman missed her by eleven seconds.', 'A thief escaped with 42 croissants.', 'Grandma got a cone of soup.'][s.quest])
    + (s.bald ? ' A wig shop moved in.' : '')
    + (s.baths>1 ? ' The mayor took '+s.baths+' baths.' : s.splash ? ' The mayor fell in.' : '')
    + (s.bells>=8 ? ' The bell filed a noise complaint.' : s.backwards>180 ? ' Lunch went back in the tin.' :
      s.wind>720 ? ' The sundial resigned.' : !s.wind && !s.bells ? ' A suspiciously punctual day.' : '');
}
