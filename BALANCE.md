# Balance notes

A first-person shooter for up to eight blobs. They share one world and race to be the biggest when the moon falls. What you shoot down is eaten from afar, and what you touch is eaten as before. A blob grows from 0.4 m to about 30 m by eating its way up a ladder: coins, slimes, chests, knights, trees, houses, mountains and one bite of the Slop King. The biggest blob eats the moon. That happens at 3:00 at the latest, or sooner once the King has been bitten.

Eating enough for house size earns the vote. A bite of the King earns the idea. Both count only when the server saw them in one of its own rounds, and only for what a player ate or grew after joining: a big blob that was taken over starts at zero. Pieces knocked off a blob are not a new meal. For whoever is in from the start this is the same as reaching house size.

## Latest measurement

One player against seven computer blobs, as on a quiet day.

| Player, 6 seeds each | House size | Bit the King | Ate the moon | Mean rank | Hits | Bitten | Bites | Splatted | Splats | Relics | Median size | House at | King at | Round |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beginner | 100% | 67% | 0% | 4.7 | 7.0 | 5.8 | 7.2 | 2.7 | 4.7 | 6.8 | 14.2 m | 98 s | 149 s | 163 s |
| Casual | 100% | 83% | 33% | 3.3 | 2.5 | 5.0 | 9.7 | 5.3 | 4.8 | 7.8 | 18.9 m | 86 s | 141 s | 153 s |
| Good | 100% | 100% | 50% | 1.8 | 2.7 | 2.5 | 11.5 | 4.2 | 3.2 | 8.7 | 28.5 m | 68 s | 126 s | 132 s |
| Perfect | 100% | 100% | 100% | 1.0 | 2.3 | 0.3 | 8.7 | 1.8 | 1.8 | 9.8 | 30.0 m | 58 s | 116 s | 122 s |

*Splatted* is how often the player was shot empty, *Splats* how often it did that to others. The median computer blob ends at 7.6 m.

These players are one autopilot (`public/pilot.mjs`) with different reaction times, eyesight, caution, wobble and steadiness of the gun. It aims by calculation, not with a mouse or thumbs. They are not people, and six seeds is a small sample. Expect real first runs to land near Beginner or below it.

## The gun

- Everything counts in the shooter's own size: a shot flies 16 radii in 17 ticks, straight, from the eyes. Six shots a second, twelve with Hot Sauce, two at once with Twin Fang.
- `toughness` in `public/world.mjs` is how many shots a thing takes. Food takes three at most. What is bigger than the shooter takes 4 times the cube of the size ratio, so twice the size is 32 shots.
- A blob has 100 health. A hit takes 12, between 6 (from a much smaller blob) and 18 (from a bigger one), so nine good hits among equals. Three seconds without a hit and it comes back, 30 a second.
- Health at zero is a splat: 17% of the mass, like a bite, and 8 seconds in a bubble. The shooter gets a third of that. Whoever hurts a rival leaves their own bubble.
- Mirror Mail sends shots back.
- The King shrinks under fire, but only to 74% of his size. Smaller than you, one shot is your bite. He can't be shot dead.
- Awake hunters come for whoever shoots them.
- Everyone can hop, which dodges a lunge. Frog Boots make it a leap over everything.
- With the gun everybody grew about twice as fast, so `gain` went down by about 40%.

## Rules of thumb

- A hit by a hunter, a splat or a bite costs 17% of a blob's mass. Nobody is ever knocked out.
- A blob must be 12% bigger to bite another. It swallows a third of the piece and the rest can be eaten back by anyone. The victim is safe from other blobs for 8 seconds.
- A bump without a bite bounces both blobs softly, each in its own size, at most every 40 ticks for the same two. It costs nothing.
- `face` in `public/world.mjs` decides which mark a rival wears, on the radar too. The closest three whose names can be read show one. Nobody can bite whoever wears a bubble, and its size is the time left out of 8 seconds.
- The blades of Twin Fang let a small blob cut a big one. Mirror Mail bounces biters off.
- Relics come up to 2.5 times as often to a small blob as to the biggest.
- Hunters are slower than their prey, warn before they start and wind up before they lunge.
- The King comes once somebody reaches 9 m, between 1:35 and 2:10. Everyone gets one bite. Each bite shrinks him by 14%, so smaller blobs can follow.
- After a real player's first bite the others have 40 seconds before the moon falls. When every real player has bitten, it falls at once.
- `gain` in `public/world.mjs` sets how much each kind feeds. `temper` in `public/pilot.mjs` sets how good the computer blobs are, and `aim` in it how well they shoot. With `aim` .25 to .75 a beginner ended up seventh on average, with .05 to .5 and slower reactions fifth.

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
