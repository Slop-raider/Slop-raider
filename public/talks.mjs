// Conversations across childhood, memory callbacks, evolving fridge drawings,
// and the four grown-ups she can become at Age 22.

export function fillGP(text, gp = 'Grandpa') {
  return String(text || '').replaceAll('{GP}', gp);
}

export const GROWN_UPS = {
  worms: {
    id: 'worms',
    shortTitle: 'The one who studies worms',
    doorLabel: 'Soil biologist · still looking close',
    doodle: 'worm',
    coatColor: '#556c47',
    coatBorder: '#2f3d26',
    scarfColor: '#e2b659',
    scarfBorder: '#8d6a27',
    pinColor: '#d9c698',
    gradPhoto: 'worms',
    intro22: (gp) => `“Brought mud on my boots again, ${gp}. One game before dinner?”`,
    callOut22: (gp, doubleThrow) => doubleThrow
      ? `“Wait — are we BOTH trying to lose?! Come on, ${gp}, I brought fresh tea from the field station.”`
      : `“You taught me to look closely at small things — and how to hum at the wrong piece, ${gp}. Kettle’s on.”`,
    takeWin22: (gp) => `“Still got it, ${gp}. Even a soil biologist can’t beat that trap. Good game.”`,
    doorQuote22: (gp, outcome) => outcome === 'call_out'
      ? `“You taught me to look close, ${gp}.”`
      : `“Still got it, ${gp}. Muddy boots and all.”`,
  },
  writes: {
    id: 'writes',
    shortTitle: 'The one who writes',
    doorLabel: 'Writer · kept every word',
    doodle: 'book',
    coatColor: '#9f4a3f',
    coatBorder: '#57241e',
    scarfColor: '#efe2c7',
    scarfBorder: '#8b7359',
    pinColor: '#d4b054',
    gradPhoto: 'writes',
    intro22: (gp) => `“Finished a chapter on the train home, ${gp}. One game before dinner?”`,
    callOut22: (gp, doubleThrow) => doubleThrow
      ? `“Wait — are we BOTH trying to lose?! I’m putting this in the book, ${gp}. Kettle’s on.”`
      : `“You taught me how to hum at the wrong piece, ${gp}. I wrote a whole scene about it. Kettle’s on.”`,
    takeWin22: (gp) => `“Still got it, ${gp}. Best story at this table. Good game.”`,
    doorQuote22: (gp, outcome) => outcome === 'call_out'
      ? `“I wrote down the hum too, ${gp}.”`
      : `“Best story in the house, ${gp}. Good game.”`,
  },
  bikes: {
    id: 'bikes',
    shortTitle: 'The one who fixes bikes',
    doorLabel: 'Bicycle mechanic · grease on her hands',
    doodle: 'wheel',
    coatColor: '#3f5874',
    coatBorder: '#233244',
    scarfColor: '#c96244',
    scarfBorder: '#753320',
    pinColor: '#d8dee6',
    gradPhoto: 'bikes',
    intro22: (gp) => `“Rode the old frame all the way up the hill, ${gp}. One game before dinner?”`,
    callOut22: (gp, doubleThrow) => doubleThrow
      ? `“Wait — are we BOTH trying to lose?! My brakes work better than our poker faces, ${gp}.”`
      : `“You taught me how to spot a wobbly wheel — and a fake hum, ${gp}. Come on, kettle’s on.”`,
    takeWin22: (gp) => `“Still got it, ${gp}. Smooth as a fresh chain. Good game.”`,
    doorQuote22: (gp, outcome) => outcome === 'call_out'
      ? `“You taught me how to spot a wobble, ${gp}.”`
      : `“Rode home for this game, ${gp}. Good game.”`,
  },
  teaches: {
    id: 'teaches',
    shortTitle: 'The one who came home to teach',
    doorLabel: 'Came home to teach · Room 4',
    doodle: 'apple',
    coatColor: '#ba894a',
    coatBorder: '#6a4b24',
    scarfColor: '#416c57',
    scarfBorder: '#264234',
    pinColor: '#f5e4b8',
    gradPhoto: 'teaches',
    intro22: (gp) => `“Got chalk on my sleeve from Room 4, ${gp}. One game before dinner?”`,
    callOut22: (gp, doubleThrow) => doubleThrow
      ? `“Wait — are we BOTH trying to lose?! I do this with my six-year-olds now, ${gp}!”`
      : `“I use your hum on my own students now, ${gp}. Nobody tells. Come on, kettle’s on.”`,
    takeWin22: (gp) => `“Still got it, ${gp}. Taught me everything worth knowing. Good game.”`,
    doorQuote22: (gp, outcome) => outcome === 'call_out'
      ? `“I teach the hum to Room 4 now, ${gp}.”`
      : `“Best teacher in the kitchen, ${gp}. Good game.”`,
  },
};

export const GROWN_UP_IDS = ['worms', 'writes', 'bikes', 'teaches'];

// Helper to keep question definitions crisp and readable.
function q(id, age, ask, replies, extra = {}) {
  return { id, age, ask, replies, ...extra };
}

function r(tone, label, face, react, doorLine, path, tag, { fridgeArt = null, echo22Ask = '', echo22Back = '' } = {}) {
  return { tone, label, face, react, doorLine, path, tag, fridgeArt, echo22Ask, echo22Back };
}

// 40 base questions (10 per age for 6, 9, 13, 17) + 8 memory-driven callbacks.
export const QUESTIONS = [
  // ===================== AGE 6 (10 questions) =====================
  q('a6_worms', 6, '“Do worms have grandmas?”', [
    r('silly', 'Very long ones, in bonnets.', 'snort', '“Hehe! A tiny bonnet!”', 'Worms have VERY long grandmas.', 'worms', 'worms_bonnet', {
      fridgeArt: 'worm_bonnet',
      echo22Ask: '“{GP}? Do you think the small things still matter?”',
      echo22Back: '“Very long ones, in little bonnets.” You made me look at the dirt differently.',
    }),
    r('honest', 'Probably, somewhere underground.', 'nod', '“I hope they have cosy dirt.”', 'Worms have cosy underground grandmas.', 'worms', 'worms_cosy', {
      fridgeArt: 'worm_tunnel',
      echo22Ask: '“{GP}, do you still think there’s a whole world under our feet?”',
      echo22Back: '“Probably, somewhere underground.” I kept digging until they gave me a lab.',
    }),
    r('dodge', 'Ask them after your move.', 'look', '“Mmm. They don’t talk much.”', 'Worms don’t talk much.', 'writes', 'worms_quiet', {
      fridgeArt: 'worm_bonnet',
      echo22Ask: '“Remember when I asked if worms have grandmas, {GP}?”',
      echo22Back: '“Ask them after your move.” So I started making up their answers myself.',
    }),
  ], { priority: 2 }),

  q('a6_old', 6, '“{GP}? Are you old?”', [
    r('silly', 'Older than the fridge.', 'snort', '“WHOA! Even the freezer part?!”', '{GP} is older than the fridge.', 'writes', 'old_fridge', {
      fridgeArt: 'tall_gp',
      echo22Ask: '“{GP}? How old does it feel today?”',
      echo22Back: '“Older than the fridge.” Still my favourite line you ever gave me.',
    }),
    r('honest', 'Old enough to know good biscuits.', 'nod', '“That’s a very good age.”', 'Old enough for good biscuits.', 'teaches', 'old_biscuits', {
      fridgeArt: 'tall_gp',
      echo22Ask: '“{GP}, do you mind getting slower?”',
      echo22Back: '“Old enough to know good biscuits.” Still the best answer to growing old.',
    }),
    r('dodge', 'Never ask a checker master.', 'look', '“Ooh. Secret age.”', '{GP} has a secret age.', 'bikes', 'old_secret', {
      fridgeArt: 'tall_gp',
      echo22Ask: '“Are you finally going to tell me your secret age, {GP}?”',
      echo22Back: '“Never ask a checker master.” You never did break character.',
    }),
  ], { priority: 2 }),

  q('a6_wind', 6, '“Where does the wind go when it stops?”', [
    r('silly', 'It naps behind the shed.', 'snort', '“Shhh! Don’t wake it up!”', 'The wind naps behind the shed.', 'writes', 'wind_shed', {
      fridgeArt: 'wind_kite',
      echo22Ask: '“It’s so quiet out there today, {GP}. Where’d the breeze go?”',
      echo22Back: '“It naps behind the shed.” I still check behind sheds when the air goes still.',
    }),
    r('honest', 'Off to turn someone else’s windmill.', 'nod', '“Oh! It’s got a job.”', 'The wind has a job to do.', 'bikes', 'wind_job', {
      fridgeArt: 'wind_kite',
      echo22Ask: '“Do you ever feel like everything’s connected by gears and wind, {GP}?”',
      echo22Back: '“Off to turn someone else’s windmill.” Made me want to see how things turn.',
    }),
    r('dodge', 'Right past your open checker.', 'look', '“Hey! Don’t look at my checker!”', 'Wind blew past my checker.', 'teaches', 'wind_checker', {
      fridgeArt: 'wind_kite',
      echo22Ask: '“Still trying to distract me with the weather, {GP}?”',
      echo22Back: '“Right past your open checker.” I knew you were up to something.',
    }),
  ]),

  q('a6_bikes', 6, '“Why do bicycles fall over if you don’t pedal?”', [
    r('silly', 'They get sleepy standing still.', 'snort', '“My bike needs a pillow!”', 'Bicycles get sleepy standing still.', 'writes', 'bike_sleepy', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Do you ever feel like stopping is harder than moving, {GP}?”',
      echo22Back: '“They get sleepy standing still.” I wrote that in the margin of my first notebook.',
    }),
    r('honest', 'Moving forward keeps you steady.', 'nod', '“Oh! Like when I run!”', 'Moving forward keeps you steady.', 'bikes', 'bike_steady', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Was it scary learning to balance, {GP}?”',
      echo22Back: '“Moving forward keeps you steady.” Took me twenty bikes to prove you right.',
    }),
    r('dodge', 'Ask me when you’re taller.', 'look', '“I’m ALREADY almost tall!”', 'Almost tall enough for bikes.', 'bikes', 'bike_tall', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Am I tall enough for the bike answer yet, {GP}?”',
      echo22Back: '“Ask me when you’re taller.” Look at the door frame — I made it.',
    }),
  ]),

  q('a6_story', 6, '“Can a story be true if you made it up?”', [
    r('silly', 'Only if there’s a dragon in it.', 'snort', '“Okay, mine has TWO dragons.”', 'True stories need two dragons.', 'writes', 'story_dragon', {
      fridgeArt: 'pigeon_book',
      echo22Ask: '“Do you think the stuff I write counts as real, {GP}?”',
      echo22Back: '“Only if there’s a dragon in it.” I sneak one in wherever I can.',
    }),
    r('honest', 'The best ones are true inside.', 'nod', '“True inside. I like that.”', 'Stories can be true inside.', 'writes', 'story_true', {
      fridgeArt: 'pigeon_book',
      echo22Ask: '“Do you still read the things I send you, {GP}?”',
      echo22Back: '“The best ones are true inside.” That’s still the only rule I write by.',
    }),
    r('dodge', 'Like your kangaroo jump rule?', 'look', '“Hey! That one’s REALLY true!”', 'Kangaroo rules are totally true.', 'teaches', 'story_dodge', {
      fridgeArt: 'pigeon_book',
      echo22Ask: '“Are we allowed to make up rules today too, {GP}?”',
      echo22Back: '“Like your kangaroo jump rule?” Still waiting for you to admit it was legal.',
    }),
  ]),

  q('a6_teacher', 6, '“What if my teacher forgets my name?”', [
    r('silly', 'Tell her you’re Queen Checkers.', 'snort', '“Hehe! Queen Checkers!”', 'My school name is Queen Checkers.', 'teaches', 'teacher_queen', {
      fridgeArt: 'chalk_apple',
      echo22Ask: '“Think my students will remember me, {GP}?”',
      echo22Back: '“Tell her you’re Queen Checkers.” I still introduce myself with a straight face.',
    }),
    r('honest', 'Teachers remember the kind ones.', 'nod', '“I’ll share my crayons then.”', 'Teachers remember the kind ones.', 'teaches', 'teacher_kind', {
      fridgeArt: 'chalk_apple',
      echo22Ask: '“How do you remember everybody’s little stories, {GP}?”',
      echo22Back: '“Teachers remember the kind ones.” I try to remember every single kid in Room 4.',
    }),
    r('dodge', 'Write it big on your shoe.', 'look', '“Mum would be SO mad.”', 'Don’t write on your shoes.', 'bikes', 'teacher_shoe', {
      fridgeArt: 'chalk_apple',
      echo22Ask: '“Remember telling me to write my name on my shoe, {GP}?”',
      echo22Back: '“Write it big on your shoe.” Practical advice, honestly.',
    }),
  ]),

  q('a6_bugs', 6, '“Do bugs know when it’s Tuesday?”', [
    r('silly', 'Only the ones with tiny watches.', 'snort', '“Six wrists! Six watches!”', 'Bugs wear six tiny watches.', 'worms', 'bugs_watches', {
      fridgeArt: 'beetle_jar',
      echo22Ask: '“Do you ever lose track of what day it is, {GP}?”',
      echo22Back: '“Only the ones with tiny watches.” Six wrists, six watches — I still laugh at that.',
    }),
    r('honest', 'They go by sun and rain.', 'nod', '“Ooh. Rain means stay inside.”', 'Bugs tell time by sun and rain.', 'worms', 'bugs_rain', {
      fridgeArt: 'beetle_jar',
      echo22Ask: '“You know why I like working outdoors, {GP}?”',
      echo22Back: '“They go by sun and rain.” Beats a calendar every time.',
    }),
    r('dodge', 'They don’t have school, lucky them.', 'look', '“Hey! I wanna be a beetle!”', 'Beetles don’t have school.', 'teaches', 'bugs_school', {
      fridgeArt: 'beetle_jar',
      echo22Ask: '“Still wishing we were beetles on a Tuesday, {GP}?”',
      echo22Back: '“They don’t have school, lucky them.” Joke’s on me — I went back to school on purpose.',
    }),
  ]),

  q('a6_wobble', 6, '“How do you fix a wheel that wobbles?”', [
    r('silly', 'Give it a stern talking-to.', 'snort', '“Stop wobbling, wheel!”', 'Give wobbly wheels a talking-to.', 'writes', 'wobble_talk', {
      fridgeArt: 'bicycle',
      echo22Ask: '“My hand’s steadier than yours today, {GP} — what’s the trick?”',
      echo22Back: '“Give it a stern talking-to.” Works on wheels, doesn’t always work on us.',
    }),
    r('honest', 'Tighten one spoke at a time.', 'nod', '“Slowly! Like checkers!”', 'Fix a wobble one spoke at a time.', 'bikes', 'wobble_spoke', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Hey — what do you do when something starts wobbling, {GP}?”',
      echo22Back: '“Tighten one spoke at a time.” You taught me patience before I even owned a wrench.',
    }),
    r('dodge', 'Ride fast enough nobody notices.', 'look', '“That sounds VERY bouncy.”', 'Ride fast over the wobbles.', 'bikes', 'wobble_fast', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Do we slow down or ride through the wobble, {GP}?”',
      echo22Back: '“Ride fast enough nobody notices.” Still terrible safety advice, still funny.',
    }),
  ]),

  q('a6_tea', 6, '“Why do grown-ups drink hot leaf water?”', [
    r('silly', 'It’s secret wizard soup.', 'snort', '“Give me a sip of wizard soup!”', 'Tea is secret wizard soup.', 'writes', 'tea_wizard', {
      fridgeArt: 'teacup_bug',
      echo22Ask: '“Want me to put the kettle on after this, {GP}?”',
      echo22Back: '“It’s secret wizard soup.” Still tastes like magic in this kitchen.',
    }),
    r('honest', 'It gives your hands something warm.', 'nod', '“My hands ARE a bit cold.”', 'Tea is for keeping hands warm.', 'teaches', 'tea_warm', {
      fridgeArt: 'teacup_bug',
      echo22Ask: '“Your hands cold today, {GP}?”',
      echo22Back: '“It gives your hands something warm.” I put the kettle on for everyone now.',
    }),
    r('dodge', 'Wait till you’re twenty-two.', 'look', '“Twenty-two is FOREVER away!”', 'Hot leaf water waits till 22.', 'worms', 'tea_22', {
      fridgeArt: 'teacup_bug',
      echo22Ask: '“Guess what age I turned this year, {GP}?”',
      echo22Back: '“Wait till you’re twenty-two.” Alright — pour me the hot leaf water.',
    }),
  ]),

  q('a6_fridge', 6, '“Will I be as tall as the fridge one day?”', [
    r('silly', 'Taller, if you eat your crusts.', 'snort', '“I’ll eat ALL the crusts!”', 'Crusts make you taller than fridges.', 'teaches', 'tall_crusts', {
      fridgeArt: 'tall_gp',
      echo22Ask: '“Did all those crusts pay off, {GP}?”',
      echo22Back: '“Taller, if you eat your crusts.” Almost beat the fridge, too.',
    }),
    r('honest', 'We’ll keep marking the door frame.', 'nod', '“Right up to the ceiling!”', 'Pencil marks all the way up.', 'teaches', 'tall_frame', {
      fridgeArt: 'tall_gp',
      echo22Ask: '“Think there’s room for one more pencil mark, {GP}?”',
      echo22Back: '“We’ll keep marking the door frame.” Every inch of me is still on that wall.',
    }),
    r('dodge', 'Not if I shrink the fridge.', 'look', '“You can’t shrink a FRIDGE!”', 'Tried to shrink the fridge.', 'worms', 'tall_shrink', {
      fridgeArt: 'tall_gp',
      echo22Ask: '“Did this kitchen get smaller or did I get big, {GP}?”',
      echo22Back: '“Not if I shrink the fridge.” You actually pulled it off.',
    }),
  ]),

  // ===================== AGE 9 (10 questions) =====================
  q('a9_maya', 9, '“Maya says I’m not her best friend any more.”', [
    r('honest', 'I lost a best friend once, too.', 'nod', '“Really? Did it stop hurting?”', '{GP} lost a best friend once too.', 'teaches', 'lost_friend', {
      echo22Ask: '“{GP}, do the friends you keep really start with a messy fight?”',
      echo22Back: '“I lost a best friend once, too.” Telling me that made me brave enough to call her.',
    }),
    r('silly', 'Tell her you beat a grandmaster.', 'snort', '“Heh. She DOES hate losing.”', 'Told Maya I beat a grandmaster.', 'writes', 'maya_champ', {
      echo22Ask: '“Remember when Maya and I fell out at nine, {GP}?”',
      echo22Back: '“Tell her you beat a grandmaster.” Worked better than any grown-up speech.',
    }),
    r('dodge', 'Friends fight. Have a biscuit.', 'look', '“Okay. A chocolate one though.”', 'Chocolate biscuits fix friend fights.', 'bikes', 'maya_biscuit', {
      echo22Ask: '“Still solving heartbreaks with chocolate biscuits, {GP}?”',
      echo22Back: '“Friends fight. Have a biscuit.” Honestly, still holds up.',
    }),
  ], { priority: 2 }),

  q('a9_chain', 9, '“My chain came off my bike and I got grease everywhere.”', [
    r('honest', 'Good. That means you tried.', 'nod', '“Yeah! I almost got it back on!”', 'Bike grease means you tried.', 'bikes', 'chain_tried', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Look at my knuckles — still covered in oil, {GP}.”',
      echo22Back: '“Good. That means you tried.” Never bothered washing it off before dinner again.',
    }),
    r('silly', 'Grease is just mechanic sparkles.', 'snort', '“Haha! Mechanic sparkles!”', 'Grease is mechanic sparkles.', 'bikes', 'chain_sparkles', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Do I still pass inspection at your table, {GP}?”',
      echo22Back: '“Grease is just mechanic sparkles.” Best compliment I ever got.',
    }),
    r('dodge', 'Don’t touch the cream checkers!', 'look', '“I WASHED my hands, mostly!”', 'Mostly washed off the bike grease.', 'writes', 'chain_dodge', {
      fridgeArt: 'bicycle',
      echo22Ask: '“Check my hands — safe for the cream checkers, {GP}?”',
      echo22Back: '“Don’t touch the cream checkers!” I still scrub my thumbs before I sit down.',
    }),
  ]),

  q('a9_pigeon', 9, '“I started writing a book about a rude pigeon.”', [
    r('honest', 'Read me chapter one after this.', 'nod', '“Really?! He steals a chip!”', '{GP} wants chapter one of Rude Pigeon.', 'writes', 'pigeon_read', {
      fridgeArt: 'pigeon_book',
      echo22Ask: '“Will you still read my drafts when I’m old too, {GP}?”',
      echo22Back: '“Read me chapter one after this.” You were my very first audience.',
    }),
    r('silly', 'Name the pigeon after me.', 'snort', '“Captain Grumpy Feathers!”', 'Named the rude pigeon after {GP}.', 'writes', 'pigeon_name', {
      fridgeArt: 'pigeon_book',
      echo22Ask: '“Know who my favourite character is still based on, {GP}?”',
      echo22Back: '“Name the pigeon after me.” Still the grumpiest bird in print.',
    }),
    r('dodge', 'Does the pigeon skip jumps?', 'look', '“No, he’s rude, not sneaky.”', 'Rude pigeon plays honest checkers.', 'teaches', 'pigeon_dodge', {
      fridgeArt: 'pigeon_book',
      echo22Ask: '“Still accusing my characters of skipping jumps, {GP}?”',
      echo22Back: '“Does the pigeon skip jumps?” No — only you did.',
    }),
  ]),

  q('a9_reading', 9, '“Mrs. Patel let me help the little ones read today.”', [
    r('honest', 'You’ve got a patient voice.', 'nod', '“I only sounded out the hard words.”', 'I have a patient voice for reading.', 'teaches', 'read_patient', {
      fridgeArt: 'chalk_apple',
      echo22Ask: '“Think I’m patient enough for a whole classroom, {GP}?”',
      echo22Back: '“You’ve got a patient voice.” You heard it before I did.',
    }),
    r('silly', 'Did you teach them kangaroo jumps?', 'snort', '“Not YET! Wait till Friday!”', 'Teaching the little ones kangaroo jumps.', 'teaches', 'read_kangaroo', {
      fridgeArt: 'chalk_apple',
      echo22Ask: '“Guess what game I keep in the back of Room 4, {GP}?”',
      echo22Back: '“Did you teach them kangaroo jumps?” First thing on rainy Fridays.',
    }),
    r('dodge', 'Bet you were bossy.', 'look', '“I was NOT! Mostly not.”', 'Only a tiny bit bossy.', 'writes', 'read_bossy', {
      fridgeArt: 'chalk_apple',
      echo22Ask: '“Am I still too bossy across the board, {GP}?”',
      echo22Back: '“Bet you were bossy.” Turns out that’s half the job.',
    }),
  ]),

  q('a9_beetles', 9, '“I found seventeen beetles under the shed stone.”', [
    r('honest', 'Did you put their roof back?', 'nod', '“Yeah, gently, so nobody got squished.”', 'Put the beetles’ stone roof back.', 'worms', 'beetle_roof', {
      fridgeArt: 'beetle_jar',
      echo22Ask: '“Remember the seventeen beetles under the shed stone, {GP}?”',
      echo22Back: '“Did you put their roof back?” First lesson in fieldwork I ever had.',
    }),
    r('silly', 'Were they having a meeting?', 'snort', '“Yes! About very tiny taxes!”', 'Seventeen beetles had a meeting.', 'worms', 'beetle_meeting', {
      fridgeArt: 'beetle_jar',
      echo22Ask: '“Think the beetles under the shed are still holding meetings, {GP}?”',
      echo22Back: '“Were they having a meeting?” I spent four years of university finding out.',
    }),
    r('dodge', 'Please say they’re still outside.', 'look', '“...mostly outside.”', 'Beetles are mostly outside.', 'worms', 'beetle_outside', {
      fridgeArt: 'beetle_jar',
      echo22Ask: '“Don’t worry — I left my sample jars in the hall, {GP}.”',
      echo22Back: '“Please say they’re still outside.” Took me thirteen years to listen.',
    }),
  ]),

  q('a9_pretend', 9, '“Do you ever pretend you know how something works?”', [
    r('honest', 'About half of every Tuesday.', 'snort', '“Whoa. Even grown-ups wing it?”', 'Grown-ups wing it on Tuesdays.', 'bikes', 'pretend_tuesday', {
      echo22Ask: '“Do you ever stop feeling like you’re winging it, {GP}?”',
      echo22Back: '“About half of every Tuesday.” Honestly, that took all the pressure off.',
    }),
    r('silly', 'Only when the toaster’s listening.', 'snort', '“Our toaster IS pretty shifty.”', 'Never trust a shifty toaster.', 'writes', 'pretend_toaster', {
      echo22Ask: '“Still keeping secrets from the kitchen appliances, {GP}?”',
      echo22Back: '“Only when the toaster’s listening.” You always made being clueless feel funny.',
    }),
    r('dodge', 'I know how checkers works.', 'look', '“Sure you do. Watch the corner.”', '{GP} claims to know checkers.', 'teaches', 'pretend_dodge', {
      echo22Ask: '“You really did know how checkers worked the whole time, didn’t you?”',
      echo22Back: '“I know how checkers works.” And somehow I still believed you missed the corner.',
    }),
  ]),

  q('a9_brag', 9, '“Is it bragging if you really ARE good at something?”', [
    r('honest', 'Be proud. Just be kind too.', 'nod', '“Oh. Proud AND kind.”', 'Proud is fine. Kind is better.', 'teaches', 'brag_kind', {
      echo22Ask: '“Am I allowed to be proud of where I ended up, {GP}?”',
      echo22Back: '“Be proud. Just be kind too.” I say that to my kids every week.',
    }),
    r('silly', 'Not if you do a little bow.', 'snort', '“I’m practising my bow right now.”', 'Always bow after a good move.', 'writes', 'brag_bow', {
      echo22Ask: '“Should I take a bow after this game, {GP}?”',
      echo22Back: '“Not if you do a little bow.” Still saves me from taking myself too seriously.',
    }),
    r('dodge', 'Win first, brag second.', 'look', '“Ooh, challenge accepted.”', 'Win first, brag second.', 'bikes', 'brag_win', {
      echo22Ask: '“Still holding me to ‘win first, brag second’, {GP}?”',
      echo22Back: '“Win first, brag second.” Kept me honest all the way up the door frame.',
    }),
  ]),

  q('a9_drawings', 9, '“Why do people keep old drawings on the fridge?”', [
    r('honest', 'So we remember who you were.', 'nod', '“Even the wobbly ones?”', 'Fridge art remembers who I was.', 'writes', 'fridge_remember', {
      echo22Ask: '“Look at the fridge — you never took the old ones down, {GP}.”',
      echo22Back: '“So we remember who you were.” Seeing them faded still gets me.',
    }),
    r('silly', 'They hold the fridge door shut.', 'snort', '“Structural crayon!”', 'Crayon art holds the fridge shut.', 'bikes', 'fridge_shut', {
      echo22Ask: '“Is my old crayon art still holding the fridge together, {GP}?”',
      echo22Back: '“They hold the fridge door shut.” Best engineering in this house.',
    }),
    r('dodge', 'Magnets get lonely otherwise.', 'look', '“Fair point. Poor magnets.”', 'Fridge magnets get lonely.', 'worms', 'fridge_magnet', {
      echo22Ask: '“The magnets still have company over there, {GP}?”',
      echo22Back: '“Magnets get lonely otherwise.” You never did throw a single scrap away.',
    }),
  ]),

  q('a9_hardest', 9, '“What was the hardest thing you ever had to learn?”', [
    r('honest', 'Letting go without rushing.', 'nod', '“Like letting a kite string out?”', 'Hardest thing: letting go gently.', 'teaches', 'hard_letgo', {
      echo22Ask: '“Is it still hard to let go, {GP}?”',
      echo22Back: '“Letting go without rushing.” Now I finally understand what you meant.',
    }),
    r('silly', 'Whistling with biscuit crumbs.', 'snort', '“Don’t even TRY that right now!”', 'Never whistle with biscuit crumbs.', 'bikes', 'hard_whistle', {
      echo22Ask: '“Have you mastered whistling with biscuits yet, {GP}?”',
      echo22Back: '“Whistling with biscuit crumbs.” You always knew when to make me laugh.',
    }),
    r('dodge', 'Losing gracefully at checkers.', 'look', '“Wait — WHAT did you just say?”', '{GP} almost gave the game away.', 'writes', 'hard_lose', {
      echo22Ask: '“Remember telling me losing gracefully was the hardest thing?”',
      echo22Back: '“Losing gracefully at checkers.” Turns out it really IS hard to do convincingly.',
    }),
  ]),

  q('a9_shrink', 9, '“If you could shrink down, what would you look at?”', [
    r('honest', 'Inside a blade of grass.', 'nod', '“Whoa. A whole green forest.”', 'Shrunk down inside a blade of grass.', 'worms', 'shrink_grass', {
      fridgeArt: 'stars_hat',
      echo22Ask: '“You know what a microscope feels like, {GP}?”',
      echo22Back: '“Inside a blade of grass.” Like shrinking down just the way you said.',
    }),
    r('silly', 'The inside of a jam doughnut.', 'snort', '“You’d get jam in your hair!”', 'Shrunk inside a jam doughnut.', 'writes', 'shrink_jam', {
      fridgeArt: 'stars_hat',
      echo22Ask: '“Still dreaming about giant jam doughnuts, {GP}?”',
      echo22Back: '“The inside of a jam doughnut.” Pure poetry, honestly.',
    }),
    r('dodge', 'Whatever’s stuck under this table.', 'look', '“Mostly old biscuits, I bet.”', 'Secrets under the kitchen table.', 'bikes', 'shrink_table', {
      fridgeArt: 'stars_hat',
      echo22Ask: '“I love seeing how the underside of things is put together, {GP}.”',
      echo22Back: '“Whatever’s stuck under this table.” Started me peeking under every gear.',
    }),
  ]),

  // ===================== AGE 13 (10 base + callbacks) =====================
  q('a13_school', 13, '“Did you ever not want to go to school?”', [
    r('honest', 'Every rainy Monday for ten years.', 'nod', '“Okay. Good. Not just me.”', '{GP} hated rainy Mondays too.', 'teaches', 'school_mondays', {
      echo22Ask: '“How did you get through all those rainy Mondays, {GP}?”',
      echo22Back: '“Every rainy Monday for ten years.” I tell my quietest kids that exact thing.',
    }),
    r('silly', 'Only on days ending in Y.', 'snort', '“Heh. Okay, that’s pretty good.”', 'Skipped days ending in Y.', 'writes', 'school_y', {
      echo22Ask: '“Even at twenty-two, Mondays are rough, aren’t they {GP}?”',
      echo22Back: '“Only on days ending in Y.” Made me laugh when I really needed it.',
    }),
    r('dodge', 'You’re smart. You’ll survive.', 'look', '“Yeah. I guess.”', 'Survived school anyway.', 'bikes', 'school_dodge', {
      echo22Ask: '“Guess I really did survive school, {GP}.”',
      echo22Back: '“You’re smart. You’ll survive.” Short, blunt, and somehow true.',
    }),
  ], { priority: 2 }),

  q('a13_know', 13, '“Everyone at school already knows what they want to be.”', [
    r('honest', 'Most of them are guessing.', 'nod', '“Honestly? That helps a lot.”', 'Everybody is mostly guessing.', 'writes', 'know_guess', {
      echo22Ask: '“Are we all still guessing a little bit, {GP}?”',
      echo22Back: '“Most of them are guessing.” Best secret any adult ever told me.',
    }),
    r('silly', 'Say you’re going pro at checkers.', 'snort', '“My coach keeps missing jumps though.”', 'Going pro at kitchen checkers.', 'teaches', 'know_pro', {
      echo22Ask: '“Should I still go pro at checkers, {GP}?”',
      echo22Back: '“Say you’re going pro at checkers.” Still undefeated in this kitchen.',
    }),
    r('dodge', 'You don’t have to pick today.', 'look', '“Yeah. Not today.”', 'Didn’t have to pick at 13.', 'worms', 'know_dodge', {
      echo22Ask: '“Glad I didn’t pick at thirteen, {GP}.”',
      echo22Back: '“You don’t have to pick today.” Gave me room to wander into the right thing.',
    }),
  ]),

  q('a13_bolts', 13, '“I took my old bike apart. Now there are three extra bolts.”', [
    r('honest', 'Undo it again till every bolt fits.', 'nod', '“Ugh. Yeah. You’re right.”', 'Found a home for three extra bolts.', 'bikes', 'bolts_home', {
      echo22Ask: '“Zero extra bolts on the workbench now, {GP}.”',
      echo22Back: '“Undo it again till every bolt fits.” That one sentence made me a mechanic.',
    }),
    r('silly', 'Congratulations, you made it lighter.', 'snort', '“Racing edition! No brakes!”', 'Made the bike lighter (three bolts left).', 'bikes', 'bolts_light', {
      echo22Ask: '“Want to see the bike I built with zero spare bolts, {GP}?”',
      echo22Back: '“Congratulations, you made it lighter.” Still laugh about that every repair.',
    }),
    r('dodge', 'Keep them in a jar. Looks important.', 'look', '“Already got a jam jar going.”', 'Jar of mysterious bike bolts.', 'worms', 'bolts_jar', {
      echo22Ask: '“I still keep a mystery jar on my shelf, {GP}.”',
      echo22Back: '“Keep them in a jar. Looks important.” Best shelf ornament I own.',
    }),
  ]),

  q('a13_poem', 13, '“I wrote a poem in class and hid it in my sleeve.”', [
    r('honest', 'Keep it. Future you will want it.', 'nod', '“Okay. I won’t bin it.”', 'Kept the poem hidden in my sleeve.', 'writes', 'poem_keep', {
      echo22Ask: '“Guess what I found tucked inside an old notebook, {GP}?”',
      echo22Back: '“Keep it. Future you will want it.” I’m so glad I didn’t throw it away.',
    }),
    r('silly', 'About a very sneaky grandparent?', 'snort', '“Maybe the second verse.”', 'Wrote a sleeve poem about {GP}.', 'writes', 'poem_gp', {
      echo22Ask: '“Want to hear the second verse I never read you, {GP}?”',
      echo22Back: '“About a very sneaky grandparent?” Guilty as charged.',
    }),
    r('dodge', 'Better than passing notes, I suppose.', 'look', '“It’s not even that good.”', 'Wrote a secret poem in class.', 'teaches', 'poem_dodge', {
      echo22Ask: '“You know I still scribble lines on scraps, {GP}?”',
      echo22Back: '“Better than passing notes, I suppose.” Kept me writing anyway.',
    }),
  ]),

  q('a13_pond', 13, '“The biology teacher let us look at pond water under glass.”', [
    r('honest', 'Whole cities in one drop, huh?', 'nod', '“Yeah! It was kind of amazing.”', 'Whole cities in one drop of pond water.', 'worms', 'pond_cities', {
      echo22Ask: '“Remember talking about pond water at thirteen, {GP}?”',
      echo22Back: '“Whole cities in one drop, huh?” That was the day I was hooked.',
    }),
    r('silly', 'Hope you didn’t drink it by mistake.', 'snort', '“Ew! No! Just stared at it.”', 'Definitely did not drink pond water.', 'worms', 'pond_drink', {
      echo22Ask: '“Still haven’t drunk any pond water, {GP}.”',
      echo22Back: '“Hope you didn’t drink it by mistake.” Only studied it for six years.',
    }),
    r('dodge', 'Sounds cold and wet to me.', 'look', '“You’d like it if you looked.”', 'Pond water is cooler than it sounds.', 'worms', 'pond_dodge', {
      echo22Ask: '“Told you I’d get you interested in mud eventually, {GP}.”',
      echo22Back: '“Sounds cold and wet to me.” It IS, and I love it.',
    }),
  ]),

  q('a13_cousin', 13, '“My little cousin asked me to teach him checkers.”', [
    r('honest', 'Let him win the first one.', 'nod', '“Wait… oh. Oh, you—”', 'Learned the secret of letting someone win.', 'teaches', 'cousin_letwin', {
      echo22Ask: '“Remember what you told me when my cousin wanted to learn, {GP}?”',
      echo22Back: '“Let him win the first one.” That’s when it clicked what you’d been doing for years.',
    }),
    r('silly', 'Teach him the squirrel trick first.', 'snort', '“No way, that’s our family secret.”', 'Passed down the squirrel trick.', 'teaches', 'cousin_squirrel', {
      echo22Ask: '“Guess which trick I still never tell anyone about, {GP}?”',
      echo22Back: '“Teach him the squirrel trick first.” Family trade secret.',
    }),
    r('dodge', 'Show him no mercy.', 'look', '“Haha, he’s five! I can’t!”', 'Refused to crush a five-year-old.', 'bikes', 'cousin_dodge', {
      echo22Ask: '“Still preaching ‘no mercy’ across the board, {GP}?”',
      echo22Back: '“Show him no mercy.” Funny, coming from you.',
    }),
  ]),

  q('a13_friends', 13, '“Do people actually stay friends after school?”', [
    r('honest', 'The ones who keep showing up do.', 'nod', '“Keep showing up. Okay.”', 'Real friends keep showing up.', 'teaches', 'friends_showup', {
      echo22Ask: '“You know why I keep coming back to this table, {GP}?”',
      echo22Back: '“The ones who keep showing up do.” Best rule for people I know.',
    }),
    r('silly', 'Only if you share your snacks.', 'snort', '“Note to self: buy better biscuits.”', 'Friendship runs on good biscuits.', 'writes', 'friends_snacks', {
      echo22Ask: '“I brought the good biscuits today, {GP}.”',
      echo22Back: '“Only if you share your snacks.” Still keeps everyone close.',
    }),
    r('dodge', 'Wait till you’re my age.', 'look', '“That’s not even an answer.”', '{GP} dodged the friendship question.', 'bikes', 'friends_dodge', {
      echo22Ask: '“Still keeping your old friends close, {GP}?”',
      echo22Back: '“Wait till you’re my age.” I’m getting there, slowly.',
    }),
  ]),

  q('a13_weird', 13, '“Is it weird that I still like coming over here?”', [
    r('honest', 'Best part of my whole week.', 'nod', '“...mine too. Don’t tell anyone.”', 'Best part of both our weeks.', 'teaches', 'weird_week', {
      echo22Ask: '“Still got room for me on Sundays, {GP}?”',
      echo22Back: '“Best part of my whole week.” Still is, nine years later.',
    }),
    r('silly', 'Where else do you get free biscuits?', 'snort', '“Fair. Plus your terrible poker face.”', 'Came for free biscuits (mostly).', 'bikes', 'weird_biscuits', {
      echo22Ask: '“Guess why I really drove all the way over, {GP}?”',
      echo22Back: '“Where else do you get free biscuits?” Never gets old.',
    }),
    r('dodge', 'Only if you lose to me.', 'look', '“Not happening today.”', 'Still coming over to beat {GP}.', 'writes', 'weird_dodge', {
      echo22Ask: '“Still not weird that I like this kitchen best, {GP}?”',
      echo22Back: '“Only if you lose to me.” Guess we’ll see in a minute.',
    }),
  ]),

  q('a13_fix', 13, '“What’s the point of fixing old stuff when you can buy new?”', [
    r('honest', 'Old things know your hands.', 'nod', '“Huh. Like this board.”', 'Old things know your hands.', 'bikes', 'fix_hands', {
      echo22Ask: '“Look how smooth these checkers are from our fingers, {GP}.”',
      echo22Back: '“Old things know your hands.” That’s why I never throw a good frame away.',
    }),
    r('silly', 'New things don’t have good scuffs yet.', 'snort', '“True. Scuffs are character.”', 'Scuffs give old things character.', 'bikes', 'fix_scuffs', {
      echo22Ask: '“This old table’s got more character every year, {GP}.”',
      echo22Back: '“New things don’t have good scuffs yet.” My whole shop runs on that motto.',
    }),
    r('dodge', 'Because I’m too stubborn to shop.', 'look', '“Yeah, I definitely got that from you.”', 'Too stubborn to buy new.', 'worms', 'fix_dodge', {
      echo22Ask: '“Still too stubborn to throw anything away, {GP}?”',
      echo22Back: '“Because I’m too stubborn to shop.” Runs in the family, clearly.',
    }),
  ]),

  q('a13_grownup', 13, '“Do you think anyone ever feels completely grown up?”', [
    r('honest', 'Not once. You just get kinder.', 'nod', '“Oh. That’s actually a relief.”', 'Nobody feels grown up, just kinder.', 'teaches', 'grown_kinder', {
      echo22Ask: '“At twenty-two I still feel thirteen half the time, {GP}.”',
      echo22Back: '“Not once. You just get kinder.” I hold onto that on the tough days.',
    }),
    r('silly', 'Only when they buy their own teapot.', 'snort', '“I’m getting a green one then.”', 'Grown-ups own their own teapot.', 'writes', 'grown_teapot', {
      echo22Ask: '“I finally bought my own teapot this month, {GP}.”',
      echo22Back: '“Only when they buy their own teapot.” Officially grown up now, right?',
    }),
    r('dodge', 'Ask me again at twenty-two.', 'look', '“You always say that!”', 'Waiting till 22 to feel grown up.', 'worms', 'grown_dodge', {
      echo22Ask: '“Alright, I’m twenty-two — do I feel grown up yet, {GP}?”',
      echo22Back: '“Ask me again at twenty-two.” Turns out neither of us knows.',
    }),
  ]),

  // ===================== AGE 17 (10 base questions) =====================
  q('a17_away', 17, '“What if I go away and hate it?”', [
    r('honest', 'Then you come home. Door’s unlocked.', 'nod', '“...thanks, {GP}. Really.”', 'If I hate it, the door’s unlocked.', 'teaches', 'away_door', {
      echo22Ask: '“Remember when I was terrified of leaving at seventeen, {GP}?”',
      echo22Back: '“Then you come home. Door’s unlocked.” Knowing that let me go.',
    }),
    r('silly', 'Then you’ll have great material.', 'snort', '“Heh. Worst-case scenario, a good story.”', 'Bad places make good stories.', 'writes', 'away_story', {
      echo22Ask: '“Remember my seventeen-year-old panic about moving away, {GP}?”',
      echo22Back: '“Then you’ll have great material.” You weren’t wrong — wrote three pieces about it.',
    }),
    r('dodge', 'Hate it for a week, then check again.', 'look', '“Give it a week. Fair.”', 'Give new places at least a week.', 'worms', 'away_week', {
      echo22Ask: '“Remember telling me to give it a week before hating it, {GP}?”',
      echo22Back: '“Hate it for a week, then check again.” Day eight was when I fell in love with it.',
    }),
  ], { priority: 2 }),

  q('a17_stay', 17, '“What if I stay near home and regret not leaving?”', [
    r('honest', 'Home is a fine place to build a life.', 'nod', '“You really think so?”', 'Home is a fine place to build.', 'teaches', 'stay_home', {
      echo22Ask: '“Do you think I made the right call coming back, {GP}?”',
      echo22Back: '“Home is a fine place to build a life.” Best decision I ever made.',
    }),
    r('silly', 'Trains run both ways, you know.', 'snort', '“Right. Not a one-way ticket.”', 'Trains run both ways.', 'bikes', 'stay_trains', {
      echo22Ask: '“Glad the road runs both ways, aren’t you {GP}?”',
      echo22Back: '“Trains run both ways, you know.” And my bike gets me back here faster.',
    }),
    r('dodge', 'Pick the warmer path.', 'look', '“Pick the warmer path. Huh.”', 'Picked the warmer path.', 'writes', 'stay_warm', {
      echo22Ask: '“Still think I should pick the warmer path, {GP}?”',
      echo22Back: '“Pick the warmer path.” Led me right back to this table.',
    }),
  ]),

  q('a17_hands', 17, '“I think I’d rather fix things with my hands than sit in lectures.”', [
    r('honest', 'The world needs good hands.', 'nod', '“Yeah. I think I’ve got them.”', 'The world needs good hands.', 'bikes', 'hands_good', {
      echo22Ask: '“Glad I skipped the lecture hall for the workshop, {GP}?”',
      echo22Back: '“The world needs good hands.” I think of you every time a frame rolls out straight.',
    }),
    r('silly', 'Can you start with my squeaky kettle?', 'snort', '“Bring me a screwdriver after this.”', 'Fixed {GP}’s squeaky kettle.', 'bikes', 'hands_kettle', {
      echo22Ask: '“Is that kettle still behaving itself, {GP}?”',
      echo22Back: '“Can you start with my squeaky kettle?” My very first paying customer.',
    }),
    r('dodge', 'You’ll figure out which fits.', 'look', '“Guess I’ll try the workshop first.”', 'Tried the workshop first.', 'bikes', 'hands_dodge', {
      echo22Ask: '“Think the workshop suits me, {GP}?”',
      echo22Back: '“You’ll figure out which fits.” Fits like an old glove.',
    }),
  ]),

  q('a17_paper', 17, '“I sent a story to the town paper. Don’t tell Mum.”', [
    r('honest', 'Save me the first clipping.', 'nod', '“Deal. Even if it’s on page twelve.”', 'Saved {GP} my first newspaper clipping.', 'writes', 'paper_clip', {
      echo22Ask: '“You still keep that page-twelve clipping in a drawer, {GP}?”',
      echo22Back: '“Save me the first clipping.” Still the proudest thing I ever handed you.',
    }),
    r('silly', 'My lips are sealed for two biscuits.', 'snort', '“Extortion! Fine, take the ginger ones.”', 'Bribed {GP} with two ginger biscuits.', 'writes', 'paper_bribe', {
      echo22Ask: '“Think I still owe you two ginger biscuits for keeping my secret, {GP}?”',
      echo22Back: '“My lips are sealed for two biscuits.” Worth every crumb.',
    }),
    r('dodge', 'About a rude pigeon by any chance?', 'look', '“...no comment.”', 'Maybe the story had a pigeon.', 'writes', 'paper_dodge', {
      echo22Ask: '“You knew the story was about the pigeon, didn’t you {GP}?”',
      echo22Back: '“About a rude pigeon by any chance?” Still my best opening line.',
    }),
  ]),

  q('a17_wetlands', 17, '“There’s a field-science grant out by the wetlands.”', [
    r('honest', 'Go get mud on your boots.', 'nod', '“I already found my old wellies.”', 'Went to get mud on my boots.', 'worms', 'wetlands_mud', {
      echo22Ask: '“Remember telling me to apply for the wetlands grant, {GP}?”',
      echo22Back: '“Go get mud on your boots.” Haven’t had clean boots since.',
    }),
    r('silly', 'Say hello to the worms’ grandmas.', 'snort', '“Haha! I’ll send them your regards.”', 'Sent regards to the wetlands worms.', 'worms', 'wetlands_worms', {
      echo22Ask: '“The wetland worms send their regards, {GP}.”',
      echo22Back: '“Say hello to the worms’ grandmas.” Still makes the whole lab laugh.',
    }),
    r('dodge', 'Pack warm socks if you go.', 'look', '“Classic {GP}. Warm socks noted.”', 'Packed warm socks for the wetlands.', 'worms', 'wetlands_socks', {
      echo22Ask: '“Still wearing thick wool socks in the field, {GP}.”',
      echo22Back: '“Pack warm socks if you go.” Practical love, every time.',
    }),
  ]),

  q('a17_tutor', 17, '“The primary school asked if I’d help tutor after class.”', [
    r('honest', 'You’d be wonderful with them.', 'nod', '“You think? Okay — I’ll say yes.”', 'Said yes to tutoring after class.', 'teaches', 'tutor_yes', {
      echo22Ask: '“Think I’ve got the hang of Room 4 now, {GP}?”',
      echo22Back: '“You’d be wonderful with them.” One afternoon of tutoring turned into my whole life.',
    }),
    r('silly', 'Charge them three checkers an hour.', 'snort', '“Only if they let me be red.”', 'Tutored for three checkers an hour.', 'teaches', 'tutor_checkers', {
      echo22Ask: '“Still letting the six-year-olds have the red pieces, {GP}.”',
      echo22Back: '“Charge them three checkers an hour.” Best salary in town.',
    }),
    r('dodge', 'Lots of loud little voices.', 'look', '“I actually kind of like the noise.”', 'Liked the loud little classroom voices.', 'teaches', 'tutor_dodge', {
      echo22Ask: '“Still love a noisy classroom, {GP}.”',
      echo22Back: '“Lots of loud little voices.” Sounds like home to me.',
    }),
  ]),

  q('a17_kind', 17, '“How did you know what kind of person you were going to be?”', [
    r('honest', 'I just kept noticing what I loved.', 'nod', '“Noticing what you love. Huh.”', 'Just kept noticing what I loved.', 'worms', 'kind_notice', {
      echo22Ask: '“How do you always say the quiet thing that sticks, {GP}?”',
      echo22Back: '“I just kept noticing what I loved.” Turned out to be the whole map.',
    }),
    r('silly', 'Picked a cardigan and grew into it.', 'snort', '“Okay, solid strategy.”', 'Grew into a good cardigan.', 'writes', 'kind_cardigan', {
      echo22Ask: '“How’s this coat doing for growing into, {GP}?”',
      echo22Back: '“Picked a cardigan and grew into it.” Worked better than a five-year plan.',
    }),
    r('dodge', 'Ask me when I’ve finished deciding.', 'look', '“Fair enough, {GP}.”', 'Still deciding who to be.', 'bikes', 'kind_dodge', {
      echo22Ask: '“Finished deciding who you’re going to be yet, {GP}?”',
      echo22Back: '“Ask me when I’ve finished deciding.” I like that we’re both still at it.',
    }),
  ]),

  q('a17_alright', 17, '“Do you think I’m turning out alright?”', [
    r('honest', 'Better than alright. Every year.', 'nod', '“...okay. Stop, you’ll make me lose.”', 'Turning out better than alright.', 'teaches', 'alright_yes', {
      echo22Ask: '“Still proud of the person sitting across from you, {GP}?”',
      echo22Back: '“Better than alright. Every year.” Carried that in my pocket all through uni.',
    }),
    r('silly', 'You beat me at checkers, didn’t you?', 'snort', '“Honestly, high bar.”', 'Turning out alright (undefeated).', 'bikes', 'alright_checkers', {
      echo22Ask: '“Still measuring my life in checkers games, {GP}?”',
      echo22Back: '“You beat me at checkers, didn’t you?” Still the highest bar I know.',
    }),
    r('dodge', 'Ask me after you make this move.', 'look', '“Watch this move then.”', 'Proved it on the board.', 'writes', 'alright_dodge', {
      echo22Ask: '“Alright — how’d I do since seventeen, {GP}?”',
      echo22Back: '“Ask me after you make this move.” You made me earn it.',
    }),
  ]),

  q('a17_kitchen', 17, '“What happens to this kitchen when I’m away?”', [
    r('honest', 'It stays warm and waits for your coat.', 'nod', '“Leave my chair out, okay?”', 'The kitchen waits for my coat.', 'teaches', 'kitchen_warm', {
      echo22Ask: '“This room feels just the same as when I left it, {GP}.”',
      echo22Back: '“It stays warm and waits for your coat.” Best place in the world to come back to.',
    }),
    r('silly', 'I get all the chocolate biscuits.', 'snort', '“Hide one in the tin for me!”', 'Saved a chocolate biscuit in the tin.', 'writes', 'kitchen_biscuit', {
      echo22Ask: '“Did you actually save me a chocolate biscuit, {GP}?”',
      echo22Back: '“I get all the chocolate biscuits.” Always knew you’d leave the last one.',
    }),
    r('dodge', 'Same old teapot, same old board.', 'look', '“Good. Don’t change the board.”', 'Same old teapot, same old board.', 'bikes', 'kitchen_dodge', {
      echo22Ask: '“Same teapot, same board — feels good, {GP}.”',
      echo22Back: '“Same old teapot, same old board.” Some things shouldn’t change.',
    }),
  ]),

  q('a17_slower', 17, '“Are you ever scared of getting slower?”', [
    r('honest', 'A little. Makes me look closer.', 'nod', '“Then we’ll play slow games too.”', 'Going slow makes you look closer.', 'worms', 'slower_close', {
      echo22Ask: '“Your hand’s shaking a little, {GP}. Take your time — okay?”',
      echo22Back: '“A little. Makes me look closer.” We’ve got all afternoon.',
    }),
    r('silly', 'Gives you a fighting chance.', 'snort', '“Hey! I’m winning right now!”', 'Slower {GP} still talks big.', 'bikes', 'slower_chance', {
      echo22Ask: '“Still giving me a fighting chance today, {GP}?”',
      echo22Back: '“Gives you a fighting chance.” Never lost your timing.',
    }),
    r('dodge', 'Not as long as the kettle boils.', 'look', '“I’ll always put it on for you.”', 'Still fine while the kettle boils.', 'teaches', 'slower_kettle', {
      echo22Ask: '“Kettle’s still boiling — we’re alright, aren’t we {GP}?”',
      echo22Back: '“Not as long as the kettle boils.” Always will be.',
    }),
  ]),

  // ===================== MEMORY CALLBACK QUESTIONS (8) =====================
  q('cb9_worms', 9, '“I did my science poster on worms’ grandmas. Got a star!”', [
    r('honest', 'Of course — you paid attention.', 'nod', '“Even drew the little bonnet!”', 'Got a star for the worm grandma poster.', 'worms', 'cb_worms_star', {
      fridgeArt: 'worm_bonnet',
      echo22Ask: '“Remember my nine-year-old worm poster with the gold star, {GP}?”',
      echo22Back: '“Of course — you paid attention.” Never stopped paying attention.',
    }),
    r('silly', 'Did you cite me as a scientist?', 'snort', '“Wrote ‘Dr. {GP}’ at the bottom!”', 'Cited Dr. {GP} on my worm poster.', 'worms', 'cb_worms_doc', {
      fridgeArt: 'worm_bonnet',
      echo22Ask: '“Still my co-author, Dr. {GP}?”',
      echo22Back: '“Did you cite me as a scientist?” Put you in my thesis acknowledgements too.',
    }),
    r('dodge', 'Hope it goes on the fridge too.', 'look', '“Right next to the old one!”', 'Two worm drawings on the fridge.', 'worms', 'cb_worms_fridge', {
      fridgeArt: 'worm_bonnet',
      echo22Ask: '“Look — the faded worm in a bonnet is STILL up there, {GP}.”',
      echo22Back: '“Hope it goes on the fridge too.” Never came down.',
    }),
  ], { requiresAnyTag: ['worms_bonnet', 'worms_cosy', 'worms_quiet'] }),

  q('cb13_maya', 13, '“I called Maya. Like you said.”', [
    r('honest', 'I’m glad. How did it go?', 'nod', '“Awkward for five minutes. Then fine.”', 'Called Maya. Awkward, then fine.', 'teaches', 'cb_maya_good', {
      echo22Ask: '“Guess who texted me on my way over here today, {GP}? Maya.”',
      echo22Back: '“I’m glad. How did it go?” Still awkward for five minutes, then fine.',
    }),
    r('silly', 'Did you challenge her to checkers?', 'snort', '“Told her we’d split a packet of biscuits.”', 'Made up with Maya over biscuits.', 'writes', 'cb_maya_silly', {
      echo22Ask: '“Maya still asks after you, {GP}.”',
      echo22Back: '“Did you challenge her to checkers?” She still won’t play me.',
    }),
    r('dodge', 'Brave thing to pick up the phone.', 'look', '“Yeah. Thanks for not making it weird.”', 'Brave enough to call Maya.', 'teaches', 'cb_maya_brave', {
      echo22Ask: '“Remember when calling Maya felt like the hardest thing ever, {GP}?”',
      echo22Back: '“Brave thing to pick up the phone.” Still remember how proud that made me.',
    }),
  ], { requiresAnyTag: ['lost_friend', 'maya_champ', 'maya_biscuit'] }),

  q('cb13_pigeon', 13, '“Found my old Rude Pigeon book under my bed. It’s kinda funny.”', [
    r('honest', 'You’ve always had a good ear.', 'nod', '“Maybe I’ll write a proper one.”', 'Might write a proper book one day.', 'writes', 'cb_pigeon_ear', {
      echo22Ask: '“Remember when I dug up the Rude Pigeon book at thirteen, {GP}?”',
      echo22Back: '“You’ve always had a good ear.” You heard a writer before I did.',
    }),
    r('silly', 'Still waiting on the sequel.', 'snort', '“Rude Pigeon Goes to High School.”', 'Planned the Rude Pigeon sequel.', 'writes', 'cb_pigeon_seq', {
      echo22Ask: '“Still waiting on that pigeon sequel, {GP}?”',
      echo22Back: '“Still waiting on the sequel.” Dedicated it to you.',
    }),
    r('dodge', 'Keep it safe. Worth millions someday.', 'look', '“Haha, sure, {GP}.”', 'Saved the pigeon book for later.', 'writes', 'cb_pigeon_keep', {
      echo22Ask: '“Still think my notebooks will be worth something, {GP}?”',
      echo22Back: '“Keep it safe. Worth millions someday.” Worth everything to me.',
    }),
  ], { requiresAnyTag: ['pigeon_read', 'pigeon_name', 'pigeon_dodge', 'story_true', 'story_dragon'] }),

  q('cb13_bike', 13, '“Remember my bike chain at nine? I fixed my friend’s brakes today.”', [
    r('honest', 'You’ve got a knack for fixing things.', 'nod', '“Feels good when it clicks back in.”', 'Fixed a friend’s brakes at 13.', 'bikes', 'cb_bike_knack', {
      echo22Ask: '“Remember when fixing my friend’s brakes felt like magic, {GP}?”',
      echo22Back: '“You’ve got a knack for fixing things.” Still feels good when it clicks back in.',
    }),
    r('silly', 'Any leftover bolts this time?', 'snort', '“Only one washer! Doesn’t count!”', 'Fixed brakes with one spare washer.', 'bikes', 'cb_bike_bolts', {
      echo22Ask: '“Zero spare washers these days, {GP}.”',
      echo22Back: '“Any leftover bolts this time?” Never lived that down.',
    }),
    r('dodge', 'Did you charge them a biscuit?', 'look', '“Two. Ginger ones.”', 'Brakes fixed for two ginger biscuits.', 'bikes', 'cb_bike_fee', {
      echo22Ask: '“My rates went up from two ginger biscuits, {GP}.”',
      echo22Back: '“Did you charge them a biscuit?” Still free for you, though.',
    }),
  ], { requiresAnyTag: ['chain_tried', 'chain_sparkles', 'chain_dodge', 'bike_steady', 'wobble_spoke'] }),

  q('cb17_school', 17, '“Remember when I hated rainy Mondays at thirteen? I’m weirdly going to miss school.”', [
    r('honest', 'That’s how you know you grew.', 'nod', '“Yeah. Didn’t expect that.”', 'Even missed the rainy Mondays.', 'teaches', 'cb_school_grew', {
      echo22Ask: '“Funny how I ended up right back in a school every Monday, {GP}.”',
      echo22Back: '“That’s how you know you grew.” Never thought I’d look forward to Mondays.',
    }),
    r('silly', 'Don’t worry, work has Mondays too.', 'snort', '“Oh good, something to look forward to.”', 'Discovered work has Mondays too.', 'writes', 'cb_school_work', {
      echo22Ask: '“You were right — grown-up life has plenty of Mondays, {GP}.”',
      echo22Back: '“Don’t worry, work has Mondays too.” At least Sundays still have checkers.',
    }),
    r('dodge', 'You’ll still visit on Sundays.', 'look', '“Try and stop me.”', 'Promised to still visit on Sundays.', 'teaches', 'cb_school_sun', {
      echo22Ask: '“Kept my promise about Sundays, didn’t I {GP}?”',
      echo22Back: '“You’ll still visit on Sundays.” Wouldn’t miss it.',
    }),
  ], { requiresAnyTag: ['school_mondays', 'school_y', 'school_dodge'] }),

  q('cb17_poem', 17, '“That poem I hid in my sleeve at thirteen? I sent a real story in today.”', [
    r('honest', 'I always knew you’d write.', 'nod', '“You’re the only one I told first.”', 'Sent a real story in — told {GP} first.', 'writes', 'cb_poem_knew', {
      echo22Ask: '“Remember when I only told you about sending that story in, {GP}?”',
      echo22Back: '“I always knew you’d write.” You believed it before it had my name on it.',
    }),
    r('silly', 'Hope there’s a checker game in it.', 'snort', '“Page three. Someone’s humming suspiciously.”', 'Put a suspicious hum on page three.', 'writes', 'cb_poem_hum', {
      echo22Ask: '“Still looking for yourself on page three, {GP}?”',
      echo22Back: '“Hope there’s a checker game in it.” Every book I write has this kitchen in it.',
    }),
    r('dodge', 'Let me read it before the world does.', 'look', '“Deal. Right after this game.”', 'Saved the first read for {GP}.', 'writes', 'cb_poem_read', {
      echo22Ask: '“Brought my new pages in my bag for you, {GP}.”',
      echo22Back: '“Let me read it before the world does.” Always yours first.',
    }),
  ], { requiresAnyTag: ['poem_keep', 'poem_gp', 'poem_dodge'] }),

  q('cb17_pond', 17, '“Remember the pond water at thirteen? I got accepted into soil biology.”', [
    r('honest', 'From worms in bonnets to real science.', 'nod', '“Wait — you remember the bonnet?!”', 'Accepted to study soil biology!', 'worms', 'cb_pond_bio', {
      echo22Ask: '“Can you believe I actually get paid to study dirt now, {GP}?”',
      echo22Back: '“From worms in bonnets to real science.” Best straight line I ever walked.',
    }),
    r('silly', 'Tell the worms I said hello.', 'snort', '“First day in the lab, promise.”', 'Said hello to the lab worms.', 'worms', 'cb_pond_hi', {
      echo22Ask: '“Passed your hello along to the lab worms, {GP}.”',
      echo22Back: '“Tell the worms I said hello.” They’re doing great.',
    }),
    r('dodge', 'Wash your hands before biscuits.', 'look', '“Never gonna let that go, are you?”', 'Soil scientist, still washing hands.', 'worms', 'cb_pond_wash', {
      echo22Ask: '“Hands washed and ready for biscuits, {GP}.”',
      echo22Back: '“Wash your hands before biscuits.” Some rules never change.',
    }),
  ], { requiresAnyTag: ['pond_cities', 'pond_drink', 'pond_dodge', 'beetle_roof', 'beetle_meeting'] }),

  q('cb17_bolts', 17, '“The bike shop downtown offered me an apprenticeship.”', [
    r('honest', 'Take it. You’ll be brilliant.', 'nod', '“Yeah. I’m going to take it.”', 'Took the bike shop apprenticeship.', 'bikes', 'cb_bolts_take', {
      echo22Ask: '“Remember when I was nervous about the bike shop offer, {GP}?”',
      echo22Back: '“Take it. You’ll be brilliant.” Best workshop in town now.',
    }),
    r('silly', 'No more mystery bolt jars then?', 'snort', '“One small jar, for luck.”', 'Kept one lucky bolt jar at the shop.', 'bikes', 'cb_bolts_jar', {
      echo22Ask: '“Still got my lucky bolt jar on the shop counter, {GP}.”',
      echo22Back: '“No more mystery bolt jars then?” Never letting that jar go.',
    }),
    r('dodge', 'Do grandparents get a discount?', 'look', '“Free tune-ups for life, {GP}.”', 'Free bike tune-ups for {GP} forever.', 'bikes', 'cb_bolts_disc', {
      echo22Ask: '“Brought oil for your squeaky gate too, {GP}.”',
      echo22Back: '“Do grandparents get a discount?” Free tune-ups for life.',
    }),
  ], { requiresAnyTag: ['bolts_home', 'bolts_light', 'bolts_jar', 'cb_bike_knack'] }),
];

function mulberry32(seed) {
  let a = (seed >>> 0) || 1337;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMemory(seed = Math.floor(Math.random() * 1e9)) {
  return {
    seed: (seed >>> 0) || 1,
    scores: { worms: 0, writes: 0, bikes: 0, teaches: 0 },
    tags: [],
    history: [], // answered talks: { age, questionId, ask, replyLabel, tone, doorLine, path, fridgeArt, echo22Ask, echo22Back }
    askedIds: [],
    fridgeArts: [], // { art, atAge }
    neverMindCount: 0,
    isQuiet: false, // becomes true if neverMindCount >= 2; one good answer clears it!
    reopened: false,
    byAge: { 6: [], 9: [], 13: [], 17: [], 22: [] },
  };
}

export function resolveGrownUp(memory) {
  const scores = memory?.scores || { worms: 0, writes: 0, bikes: 0, teaches: 0 };
  let best = GROWN_UP_IDS[(memory?.seed || 0) % GROWN_UP_IDS.length];
  let bestVal = -1;
  // Seeded order so ties pick a distinct grown-up per childhood
  const offset = (memory?.seed || 0) % GROWN_UP_IDS.length;
  for (let i = 0; i < GROWN_UP_IDS.length; i++) {
    const id = GROWN_UP_IDS[(offset + i) % GROWN_UP_IDS.length];
    const v = scores[id] || 0;
    if (v > bestVal) {
      bestVal = v;
      best = id;
    }
  }
  return GROWN_UPS[best];
}

// Draw 2 questions for Ages 6, 9, 13, 17 (or 1 active + 1 reserve at Age 17 if quiet).
// Prioritizes matching callbacks from earlier ages and fresh questions not seen in recent childhoods.
export function pickMatchTalks(memory, age, recentIds = []) {
  const rng = mulberry32((memory.seed ^ (age * 2654435761)) >>> 0);
  const asked = new Set(memory.askedIds || []);
  const recent = new Set(Array.isArray(recentIds) ? recentIds : []);
  const tags = new Set(memory.tags || []);

  const callbacks = QUESTIONS.filter(
    (item) => item.age === age && item.requiresAnyTag && !asked.has(item.id)
      && item.requiresAnyTag.some((t) => tags.has(t))
  );
  const normals = QUESTIONS.filter(
    (item) => item.age === age && !item.requiresAnyTag && !asked.has(item.id)
  );

  const rank = (list) => list
    .map((item) => {
      const freshBonus = recent.has(item.id) ? 0 : 3.0;
      const prioBonus = item.priority ? item.priority * 0.6 : 0;
      return { item, score: freshBonus + prioBonus + rng() * 2.4 };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  const picked = [];
  if (callbacks.length) {
    picked.push(rank(callbacks)[0]);
  }
  for (const item of rank(normals)) {
    if (picked.length >= 2) break;
    if (!picked.some((p) => p.id === item.id)) picked.push(item);
  }

  // If she is quiet at Age 17 due to repeated "...never mind." moments, she only starts 1 conversation
  // — until one good answer opens her up again and unlocks the reserve!
  if (age === 17 && memory.isQuiet && picked.length >= 2) {
    return { queue: [picked[0]], reserve: picked[1] };
  }
  return { queue: picked, reserve: null };
}

// Build the Age 22 returning question: grounded in something you told her when she was small,
// and returning YOUR OWN earlier answer back to you in your own words.
export function buildAge22Talk(memory, gp = 'Grandpa') {
  const grown = resolveGrownUp(memory);
  const history = memory?.history || [];
  // Prefer an early childhood memory (6 or 9) with a rich echo22Back, falling back to 13 or 17
  const early = history.filter((h) => h.age <= 9 && h.echo22Back);
  const mid = history.filter((h) => h.age > 9 && h.echo22Back);
  const chosen = early.length
    ? early[memory.seed % early.length]
    : mid.length
      ? mid[memory.seed % mid.length]
      : null;

  if (chosen) {
    const askText = fillGP(chosen.echo22Ask || `“{GP}, do you remember what you told me when I was ${chosen.age}?”`, gp);
    const backLine = fillGP(chosen.echo22Back, gp);
    return {
      id: 'a22_echo_' + chosen.questionId,
      age: 22,
      ask: askText,
      isEcho22: true,
      fromAge: chosen.age,
      replies: [
        {
          tone: 'honest',
          label: 'I remember every word.',
          face: 'nod',
          react: backLine,
          doorLine: chosen.doorLine,
          path: grown.id,
          tag: 'echo22_honest',
        },
        {
          tone: 'silly',
          label: 'Did I really say that?',
          face: 'snort',
          react: backLine,
          doorLine: chosen.doorLine,
          path: grown.id,
          tag: 'echo22_silly',
        },
        {
          tone: 'dodge',
          label: 'Make your move, kiddo.',
          face: 'warm',
          react: backLine,
          doorLine: chosen.doorLine,
          path: grown.id,
          tag: 'echo22_dodge',
        },
      ],
    };
  }

  // Tender fallback if the player stayed quiet and moved through every earlier question
  const quietBack = memory?.neverMindCount >= 3
    ? `“You never said much while we played, ${gp}. Just sat across from me and poured the tea. That was enough.”`
    : `“I missed quiet games at this table, ${gp}. Didn’t even need words.”`;
  return {
    id: 'a22_quiet_fallback',
    age: 22,
    ask: `“Your hand’s shaking a little, ${gp}. Still up for one more?”`,
    isEcho22: true,
    fromAge: 6,
    replies: [
      {
        tone: 'honest',
        label: 'Always, for you.',
        face: 'nod',
        react: quietBack,
        doorLine: 'Always up for one more game.',
        path: grown.id,
        tag: 'echo22_quiet_honest',
      },
      {
        tone: 'silly',
        label: 'Still steady enough to beat you.',
        face: 'snort',
        react: quietBack,
        doorLine: 'Still steady enough for checkers.',
        path: grown.id,
        tag: 'echo22_quiet_silly',
      },
      {
        tone: 'dodge',
        label: 'Your move.',
        face: 'warm',
        react: quietBack,
        doorLine: 'Quiet games across the kitchen table.',
        path: grown.id,
        tag: 'echo22_quiet_dodge',
      },
    ],
  };
}

export function recordReply(memory, age, question, replyIndex, gp = 'Grandpa') {
  const reply = question.replies[replyIndex] || question.replies[0];
  if (!memory.askedIds.includes(question.id)) memory.askedIds.push(question.id);
  if (reply.path && reply.path in memory.scores) {
    // Honest and silly replies lean a bit stronger than a dodge, though every choice shapes her
    memory.scores[reply.path] += reply.tone === 'dodge' ? 1 : 2;
  }
  if (reply.tag && !memory.tags.includes(reply.tag)) memory.tags.push(reply.tag);

  const doorLine = fillGP(reply.doorLine, gp);
  const entry = {
    age,
    questionId: question.id,
    ask: fillGP(question.ask, gp),
    replyLabel: fillGP(reply.label, gp),
    tone: reply.tone,
    doorLine,
    path: reply.path,
    fridgeArt: reply.fridgeArt || null,
    echo22Ask: reply.echo22Ask || '',
    echo22Back: reply.echo22Back || '',
  };
  memory.history.push(entry);
  (memory.byAge[age] ||= []).push({ kind: 'answered', doorLine, tone: reply.tone, isEcho22: Boolean(question.isEcho22) });

  let pinnedArt = null;
  if (reply.fridgeArt && !memory.fridgeArts.some((f) => f.art === reply.fridgeArt)) {
    pinnedArt = { art: reply.fridgeArt, atAge: age };
    memory.fridgeArts.push(pinnedArt);
  }

  // "One good answer opens her up again. It is never too late."
  let justReopened = false;
  if (memory.isQuiet) {
    memory.isQuiet = false;
    memory.reopened = true;
    justReopened = true;
  }

  return {
    reply,
    reactText: fillGP(reply.react, gp),
    face: reply.face,
    doorLine,
    pinnedArt,
    justReopened,
  };
}

export function recordNeverMind(memory, age, question) {
  if (question && !memory.askedIds.includes(question.id)) memory.askedIds.push(question.id);
  memory.neverMindCount = (memory.neverMindCount || 0) + 1;
  if (memory.neverMindCount >= 2) {
    memory.isQuiet = true;
    memory.reopened = false;
  }
  (memory.byAge[age] ||= []).push({ kind: 'never_mind', doorLine: '…never mind.' });
  return {
    neverMindCount: memory.neverMindCount,
    isQuiet: memory.isQuiet,
  };
}

// Pick the single handwritten door-frame line for a finished match's age.
export function doorTalkLineForAge(memory, age) {
  const list = memory?.byAge?.[age] || [];
  const answered = list.filter((e) => e.kind === 'answered');
  if (answered.length) {
    // Prefer the first memorable talk of that year (or the returning echo at 22)
    return answered[0].doorLine;
  }
  if (list.some((e) => e.kind === 'never_mind')) {
    return '…never mind.';
  }
  return '';
}
