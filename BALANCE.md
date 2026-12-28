# Balance notes

A first-person shooter for up to eight blobs. They share one world and race to be the biggest when the moon falls. What you shoot down is eaten from afar, and what you touch is eaten as before. A blob grows from 0.4 m to about 30 m by eating its way up a ladder: coins, slimes, chests, knights, trees, houses, mountains and one bite of the Slop King. The biggest blob eats the moon. That happens at 3:00 at the latest, or sooner once the King has been bitten.

Eating enough for house size earns the vote. A bite of the King earns the idea. Both count only when the server saw them in one of its own rounds, and only for what a player ate or grew after joining: a big blob that was taken over starts at zero. Pieces knocked off a blob are not a new meal. For whoever is in from the start this is the same as reaching house size.

## Latest measurement

One player against seven computer blobs, as on a quiet day.

| Player, 6 seeds each | House size | Bit the King | Ate the moon | Mean rank | Hits | Bitten | Bites | Splatted | Splats | Relics | Median size | House at | King at | Round |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beginner | 100% | 67% | 0% | 4.7 | 5.2 | 0.8 | 5.7 | 0.2 | 0.0 | 6.7 | 16.7 m | 88 s | 156 s | 168 s |
| Casual | 100% | 100% | 83% | 1.3 | 0.8 | 0.5 | 9.2 | 0.5 | 0.2 | 7.5 | 28.3 m | 79 s | 139 s | 145 s |
| Good | 100% | 100% | 67% | 1.3 | 0.8 | 0.2 | 8.0 | 0.3 | 0.2 | 10.0 | 27.9 m | 71 s | 130 s | 137 s |
| Perfect | 100% | 100% | 83% | 1.2 | 1.0 | 0.0 | 6.8 | 0.3 | 0.2 | 9.5 | 28.7 m | 68 s | 128 s | 134 s |

*Splatted* is how often the player was shot empty, *Splats* how often it did that to others. The median computer blob ends at 8.1 m.

These players are one autopilot (`public/pilot.mjs`) with different reaction times, eyesight, caution, wobble and steadiness of the gun. It aims by calculation, not with a mouse or thumbs. They are not people, and six seeds is a small sample. Expect real first runs to land near Beginner or below it.

## The gun

- Everything counts in the shooter's own size: a shot flies 16 radii in 17 ticks, straight, from the eyes, with a forgiving width (`0.22` radii). Five shots a second, ten with Hot Sauce.
- `toughness` in `public/world.mjs` is how many shots a thing takes. Food takes two at most. What is bigger than the shooter takes 4 times the cube of the size ratio, so twice the size is 32 shots.
- A blob has 100 health. A hit takes 9, between 4.5 (from a much smaller blob) and 13.5 (from a bigger one), so twelve good hits among equals. Two seconds without a hit and it comes back, 36 a second.
- Health at zero is a splat: 12% of the mass, like a bite, and 11 seconds in a bubble. The shooter gets a third of that. Whoever hurts a rival leaves their own bubble.
- The King shrinks under fire, but only to 74% of his size. Smaller than you, one shot is your bite. He can't be shot dead.
- Awake hunters come for whoever shoots them.
- Everyone can hop, which dodges a lunge. Frog Boots make it a leap over everything (see Relics).
- Walking speed (`SPEED = 0.088`), camera motion, audio tempo and hunter cadence are tuned for a calmer, more readable first-person pace.

## What comes from behind

- `threat` in `public/warn.mjs` picks the one hunter to warn about: it is after this player, less than about half of it is on the screen, and it can hurt soonest. No arrow while a bubble or Mirror Mail outlasts its attack. Rivals are not hunters and get no arrow.
- "HOP!" and the sound come 18 ticks before the lunge (`HOP`). A hop lasts 36 ticks and a lunge lands about 14 ticks after it starts, so a hop at the start of the wind-up is over too soon. From the cue on there is a good half second in which any hop dodges it. A slow line takes its delay off that.
- The King hurts whoever he touches, lunge or not. Hop and walk, because he sits on whoever lands where they stood.
- The arrow is left or right at the edge, or at the bottom for behind. It is never under a thumb: it moves up when one comes near.
- The server sends the direction of every hit (`hurt`), so slop lands on the right side of the glass, and the red arc shows it as well. A rival's bite splashes in the rival's colour.
- Hunters themselves are the same as before.

## Chests that run away

- A third of all chests are runners, the same ones for everyone (`runs` in `public/world.mjs`), and a quarter hunt as before. The first chest a player shoots in a round runs in any case, unless it is already hunting. `skittish` decides. Walking into a chest eats it as ever.
- A runner flees from whoever shot it for 5 seconds (`RUN`) at 62% of that blob's speed, zigzags included, then trips and stays on its back.
- Shots only knock some gold off a running chest. Touching it eats it. On its back it takes one shot, or as many as any chest that is bigger than the shooter.
- It spills ten coins with 5% of its food in each (`SPILL`). `meal` counts what is left, so the chest and all of its coins feed exactly as much as a chest that stood still.
- It never hurts anyone, not even one that used to hunt, and it never grows back.
- The server tells everyone who made which chest run (`ran`). The rest is the same simulation everywhere.
- Rounds are about as long as without them. On seeds 7 to 12, with and without: King at 162 and 160 s (Beginner), 131 and 136 s (Casual), 126 and 120 s (Good), 129 and 133 s (Perfect). Every one of those players bit him. On seeds 1 to 6 two of the six Beginners didn't.

## Relics

Three, each with one job and nothing on the side:

- Hot Sauce: shots come twice as fast. It doesn't make anyone run faster.
- Frog Boots: a hop becomes a leap over everything. Landing does nothing to whatever is there.
- Mirror Mail: shots go back, and biters, hunters and the King bounce off dizzy, but in one piece.

`relics` in `public/world.mjs` holds the name, label and colour, and `relicArt` in `public/models.mjs` the shape. The same picture is used on the ground, on the radar, next to a rival's name and with the time left. Name and label have three words at most: the name floats over a relic, and the label says what it does once it is picked up. Rivals keep their own colour, and only your own slop takes that of your newest relic. Every three on offer are one of each.

Twin Fang and Mana Tap are gone, and so are running with Hot Sauce and stomping with Frog Boots. All of them fed people, so rounds got about a fifth slower. Food (`gain`) feeds 20% more to make up for it.

## Rules of thumb

- A hit by a hunter, a splat or a bite costs 12% of a blob's mass. Nobody is ever knocked out.
- A blob must be 12% bigger to bite another. It swallows a third of the piece and the rest can be eaten back by anyone. The victim is safe from other blobs for 11 seconds.
- A bump without a bite bounces both blobs softly, each in its own size, at most every 40 ticks for the same two. It costs nothing.
- `face` in `public/world.mjs` decides which mark a rival wears, on the radar too. The closest three whose names can be read show one. Nobody can bite whoever wears a bubble, and its size is the time left out of 11 seconds.
- Relics last 11 seconds and come up to 2.5 times as often to a small blob as to the biggest.
- At most one hunter chases a blob at a time; hunters are slower than their prey, warn generously before they start and wind up before they lunge.
- The King comes once somebody reaches 9 m, between 1:35 and 2:10. Everyone gets one bite. Each bite shrinks him by 14%, so smaller blobs can follow.
- After a real player's first bite the others have 40 seconds before the moon falls. When every real player has bitten, it falls at once.
- `gain` in `public/world.mjs` sets how much each kind feeds. `temper` in `public/pilot.mjs` sets how good the computer blobs are, and `aim` in it how well they shoot. Computer blobs and replays stay calm (`nerve` .15–.4, `aim` .05–.37) so players have room to eat and explore.

## How a round works

- A round always has eight blobs. A new one starts with today's runs of other players (REPLAY) and computer blobs (BOT), and a player takes one of them over, at any time. Replays live in memory, so a restart clears them. A run is kept as a replay when its player had the blob for at least half of the round.
- Play goes to the round with the most real players that has a free spot and at least 60 seconds left. Only without one does a new round start.
- A newcomer gets the biggest free blob that isn't bigger than the biggest player, and two seconds of peace. Players' blobs are never taken, nor blobs that have had their bite of the King.
- An invite link leads to the host's round. If that is full or nearly over, friends watch it and come along to the host's next one.
- When every round is full, people stand in line, watch a round and see how long it takes at most. First come, first served.
- The world's seed is the UTC date.
- The server runs `public/world.mjs` for everyone. Each player runs the same code ahead of it (`public/link.mjs`), so steering, shooting and eating show at once. The server's answers correct it 15 times a second. Only the server decides about hits, splats, bites and the King.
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
