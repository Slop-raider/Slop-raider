# Balance notes

A first-person shooter for up to eight blobs. They share one world and race to be the biggest when the moon falls. What you shoot down is eaten from afar, and what you touch is eaten as before. A blob grows from 0.4 m to about 30 m by eating its way up a ladder: coins, slimes, chests, knights, trees, houses, mountains and one bite of the Slop King. The biggest blob eats the moon. That happens 15 seconds after the first bite of the King, and at 3:00 at the latest.

Eating enough for house size earns the vote. A bite of the King earns the idea. Both count only when the server saw them in one of its own rounds, and only for what a player ate or grew after joining: a big blob that was taken over starts at zero. Pieces knocked off a blob are not a new meal. For whoever is in from the start this is the same as reaching house size.

## Latest measurement

One player against seven computer blobs, as on a quiet day.

| Player, 6 seeds each | House size | Bit the King | Ate the moon | Mean rank | Hits | Splatted | Splats | Relics | Median size | House at | King at | Round |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beginner | 100% | 83% | 33% | 2.2 | 3.0 | 0.8 | 5.3 | 8.0 | 21.3 m | 89 s | 144 s | 154 s |
| Casual | 100% | 83% | 83% | 1.8 | 1.0 | 0.3 | 0.7 | 5.8 | 30.3 m | 71 s | 116 s | 131 s |
| Good | 100% | 100% | 100% | 1.0 | 1.0 | 0.5 | 3.0 | 9.5 | 32.8 m | 75 s | 123 s | 138 s |
| Perfect | 100% | 100% | 83% | 1.2 | 1.0 | 1.0 | 2.8 | 9.8 | 30.9 m | 67 s | 116 s | 131 s |

*Splatted* is how often the player was shot empty, *Splats* how often it did that to others. The median computer blob ends at 7.7 m. Before the last call, when the moon fell six seconds after the player's bite, the same rounds took 150, 127, 129 and 122 s and every player bit the King. Now a computer blob that is first starts the clock too, and two of the 24 players didn't make it. While the King still had to be shot smaller, rounds on the same seeds took 168, 136, 145 and 137 s.

These players are one autopilot (`public/pilot.mjs`) with different reaction times, eyesight, caution, wobble and steadiness of the gun. It aims by calculation, not with a mouse or thumbs. They are not people, and six seeds is a small sample. Expect real first runs to land near Beginner or below it.

## The gun

- Everything counts in the shooter's own size: a shot flies 16 radii in 17 ticks, straight, from the eyes, with a forgiving width (`0.22` radii). Five shots a second, ten with Hot Sauce.
- `toughness` in `public/world.mjs` is how many shots a thing takes. Food takes two at most. What is bigger than the shooter takes 4 times the cube of the size ratio, so twice the size is 32 shots.
- A blob has 100 health. A hit takes 9, between 4.5 (from a much smaller blob) and 13.5 (from a bigger one), so twelve good hits among equals. Two seconds without a hit and it comes back, 36 a second.
- Shooting is the only way to fight a rival. Health at zero is a splat: it costs 12% of the mass and brings 11 seconds in a bubble. The shooter gets as much as the rival lost (`SPOILS`), three times what it was while blobs could still bite, and half as much again lies around in pieces for anyone. Whoever hurts a rival leaves their own bubble.
- The King has one rule: get bigger than him, then shoot once to bite. Until then shots do nothing to him. He is 12.4 m from the start, which is what shots used to whittle him down to from 16.8 m, and a bite feeds as much as it did at that size.
- Awake hunters come for whoever shoots them.
- Everyone can hop, which dodges a lunge. Frog Boots make it a leap over everything (see Relics).
- Walking speed (`SPEED = 0.088`), camera motion, audio tempo and hunter cadence are tuned for a calmer, more readable first-person pace.

## What the crosshair says

- `gauge` in `public/gauge.mjs` turns `toughness` into a mark: one or two dots are the shots that are left, a ring is more work, and a lock is more than 32 shots (`LOCK`), so whatever is more than twice as big as the player. It only shows what the rules already say and changes none of them.
- The ring has 32 beads, so every hit takes at least one away. The last two shots are dots.
- A chest that will run when it is shot shows a full ring, because a dot would promise too much. While it runs there is no mark, only the words.
- The King has a lock while the player is too small, and one dot for the bite. Never a ring. A shot at a locked King splashes, but doesn't flash or ding like a hit. Rivals keep their health bar.
- A player's own copy of the world only counts that player's hits on a thing. If somebody else shot it as well, it takes fewer shots than the mark says. On a slow line a shot that only hit on the player's own screen can make it one more.
- `Locks` in the same file watches what is within 13 radii. A lock that opens because the player grew glints once, when it is on the screen, and never two at a time. That is about 8 to 13 times in a round of two minutes, measured with an autopilot.

## Pointing to the Slop King

- Once you grow bigger than the Slop King (`kingAction(g) === 'bite'`), `kingBeacon` in `public/crown.mjs` activates a gold crown marker so you can head straight to him instead of wandering.
- Reaching King size plays a short royal chime (`play.crown`), with a 90-tick cooldown so network jitter never double-chimes.
- While the King is off-screen (or above/below your pitch), a gold-framed voxel crown badge with a directional pointer and distance in metres sits at the edge of the screen near the top, clear of the radar and always above touch thumbs on phones.
- Once the King is cleanly in view in front of you (with hysteresis so edges never flicker), the marker moves above his head to display the gold crown and `SHOOT TO BITE!`.
- It stays during the last call, because there is still time for a bite. As soon as you bite him, the marker disappears so you can focus on growing biggest for the moon.

## The last call

- The first bite of the King, by a player, a replay or a computer blob, starts 15 seconds (`FALL` in `public/world.mjs`) for everyone. Without a bite it starts at 2:45, so no round ends out of nowhere and none is longer than 3:00.
- More bites don't change the clock, and the King can be bitten until the moon lands. A bite after 2:45 comes with what is left of it.
- `lastCall` in `public/lastcall.mjs` has the seconds, the place and the advice. The metres to grow are always enough to pass whoever leads now: rounded up, in tenths below one metre.
- The countdown takes the spot of the ladder and of the comparison with the King. On a wide screen the words are next to the number, to stay clear of the crosshair.
- The server sends the tick on which the moon lands, so a slow line doesn't get more time. Whoever comes back gets what is left.
- The moon sinks all the way from its spot in the sky. When the lead changes, it swings over to the new leader. The last five seconds tick (`LAST`), each once, and the whistle starts at four.

## What comes from behind

- `threat` in `public/warn.mjs` picks the one hunter to warn about: it is after this player, less than about half of it is on the screen, and it can hurt soonest. No arrow while a bubble or Mirror Mail outlasts its attack. Rivals are not hunters and get no arrow.
- "HOP!" and the sound come 18 ticks before the lunge (`HOP`). A hop lasts 36 ticks and a lunge lands about 14 ticks after it starts, so a hop at the start of the wind-up is over too soon. From the cue on there is a good half second in which any hop dodges it. A slow line takes its delay off that.
- The King hurts whoever he touches, lunge or not. Hop and walk, because he sits on whoever lands where they stood.
- The arrow is left or right at the edge, or at the bottom for behind. It is never under a thumb: it moves up when one comes near.
- The server sends the direction of every hit (`hurt`), so slop lands on the right side of the glass, and the red arc shows it as well.
- Hunters themselves are the same as before.

## Chests that run away

- A third of all chests are runners, the same ones for everyone (`runs` in `public/world.mjs`), and a quarter hunt as before. The first chest a player shoots in a round runs in any case, unless it is already hunting. `skittish` decides. Walking into a chest eats it as ever.
- A runner flees from whoever shot it for 5 seconds (`RUN`) at 62% of that blob's speed, zigzags included, then trips and stays on its back.
- Shots only knock some gold off a running chest. Touching it eats it. On its back it takes one shot, or as many as any chest that is bigger than the shooter.
- It spills ten coins with 5% of its food in each (`SPILL`). `meal` counts what is left, so the chest and all of its coins feed exactly as much as a chest that stood still.
- It never hurts anyone, not even one that used to hunt, and it never grows back.
- The server tells everyone who made which chest run (`ran`). The rest is the same simulation everywhere.
- Rounds are about as long as without them. On seeds 7 to 12, with and without: King at 162 and 160 s (Beginner), 131 and 136 s (Casual), 126 and 120 s (Good), 129 and 133 s (Perfect). Every one of those players bit him. On seeds 1 to 6 two of the six Beginners didn't.

## Slimes that fly off

- A slime that is shot down may puff up, whizz around for two seconds with a long raspberry, and come down as a pancake. The first one a player shoots in a round always does, and then one in three, the same ones for everyone. `leaky` in `public/world.mjs` decides. Walking into a slime eats it as ever.
- It is only a sight. The slime is eaten on the spot and feeds as much as any other, and what flies is not a thing in the world: nothing can hit it or be hit by it.
- The server tells everyone which slime flew off (`whizz`). Whoever shot it sees it at once and doesn't wait for that. The flight is worked out by each client (`public/whizz.mjs`) from the slime's key, so it looks about the same for all.
- Three fly at once at most (`MOST`), for each player on their own screen. Your own come first: one of somebody else's runs out of air to make room. The others are just eaten.
- The smallest slimes squeak and the biggest rumble, as do all of the King's.

## Feet when you hop

- Hopping kicks two tiny feet in mismatched socks (red-and-cream stripes on the left, teal polka dots on the right) up into the bottom of the view (`public/feet.mjs`), strictly below the crosshair and labels so you can still aim on both desktop and phone.
- On your first sock hop of a round, the four toes on each foot wiggle in a wave all the way down until you land.
- With Frog Boots on, two big green rubber boots with yellow soles and googly frog eyes kick up instead.
- Landing emits `land` in `public/world.mjs` without changing hop physics; the feet tuck smoothly back into the slop over `TUCK` (10) ticks with a little squeak (`play.squeak`).

## Relics

Three, each with one job and nothing on the side:

- Hot Sauce: shots come twice as fast. It doesn't make anyone run faster.
- Frog Boots: a hop becomes a leap over everything. Landing does nothing to whatever is there.
- Mirror Mail: shots go back, and hunters and the King bounce off dizzy, but in one piece.

`relics` in `public/world.mjs` holds the name, label and colour, and `relicArt` in `public/models.mjs` the shape. The same picture is used on the ground, on the radar, next to a rival's name and with the time left. Name and label have three words at most: the name floats over a relic, and the label says what it does once it is picked up. Rivals keep their own colour, and only your own slop takes that of your newest relic. Every three on offer are one of each.

Twin Fang and Mana Tap are gone, and so are running with Hot Sauce and stomping with Frog Boots. All of them fed people, so rounds got about a fifth slower. Food (`gain`) feeds 20% more to make up for it.

## Rules of thumb

- A hit by a hunter or a splat costs 12% of a blob's mass. Nobody is ever knocked out.
- Rivals can't bite each other. Whoever touches a rival of any size bounces off softly (`clash` in `public/world.mjs`), each in its own size, at most every 40 ticks for the same two. It costs nothing and nothing is written about it.
- Rivals look the same whatever their size, on the radar too. Only a bubble shows: shots bounce off it, and its size is the time left out of 11 seconds.
- Relics last 11 seconds and come up to 2.5 times as often to a small blob as to the biggest.
- At most one hunter chases a blob at a time; hunters are slower than their prey, warn generously before they start and wind up before they lunge.
- The King comes once somebody reaches 9 m, between 1:35 and 2:10. Everyone gets one bite. Each bite shrinks him by 14%, so smaller blobs can follow. Nothing else changes his size.
- The first bite starts the last call, whoever takes it (see The last call).
- `gain` in `public/world.mjs` sets how much each kind feeds. `temper` in `public/pilot.mjs` sets how good the computer blobs are, and `aim` in it how well they shoot. Computer blobs and replays stay calm (`nerve` .15–.4, `aim` .05–.37) so players have room to eat and explore.

## How a round works

- A round always has eight blobs. A new one starts with today's runs of other players (REPLAY) and computer blobs (BOT), and a player takes one of them over, at any time. Replays live in memory, so a restart clears them. A run is kept as a replay when its player had the blob for at least half of the round.
- Play goes to the round with the most real players that has a free spot and at least 60 seconds left. Only without one does a new round start.
- A newcomer gets the biggest free blob that isn't bigger than the biggest player, and two seconds of peace. Players' blobs are never taken, nor blobs that have had their bite of the King.
- An invite link leads to the host's round. If that is full or nearly over, friends watch it and come along to the host's next one.
- When every round is full, people stand in line, watch a round and see how long it takes at most. First come, first served.
- The world's seed is the UTC date.
- The server runs `public/world.mjs` for everyone. Each player runs the same code ahead of it (`public/link.mjs`), so steering, shooting and eating show at once. The server's answers correct it 15 times a second. Only the server decides about hits, splats, bumps and the King.
- One number per tick holds everything two hands do: where to walk, where to look, fire and hop (`order` in `public/world.mjs`). Shots are never sent: everyone works them out from where the others look and whether they fire.
- A replay walks the trail of its player, but aims and shoots like a computer blob.
- One full round costs about 0.6 ms per tick, computer blobs included, plus the messages. The hall opens 16 at most, and no new one while the server is busy for more than 75% of the time.
- 120 shooting players on real sockets, all in within 20 seconds: 15 rounds, about 60% of a core, 99% of the messages within 77 ms of the one before (66.7 is perfect).
- A player gets about 11 KB/s.

## Reproduce

```sh
node tools/balance.mjs 4 1   # seeds per player, first seed; about a minute on two cores
node tools/load.mjs 120 20   # the real server with 120 sockets: people, seconds to arrive
node --test --test-concurrency=2   # includes slow and dropped lines, and 120 people within a minute
```

To see the game without a browser, `tools/photo.mjs` writes down what a page draws and `tools/photo.py` paints it with a real OpenGL. It needs an X display with Mesa, such as Xvfb.
