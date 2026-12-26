# Balance notes

Up to eight blobs share one world and race to be the biggest when the moon falls. A blob grows from 0.4 m to about 30 m by eating its way up a ladder: coins, slimes, chests, knights, trees, houses, mountains and one bite of the Slop King. The biggest blob eats the moon. That happens at 3:00 at the latest, or sooner once the King has been bitten.

House size earns the vote. A bite of the King earns the idea. Both count only when the server saw them in one of its own rounds.

## Latest measurement

One player against seven computer blobs, as on a quiet day.

| Player, 6 seeds each | House size | Bit the King | Ate the moon | Mean rank | Hits | Bitten | Bites | Relics | Median size | House at | King at | Round |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beginner | 100% | 83% | 33% | 3.7 | 9.0 | 3.5 | 3.5 | 12.0 | 20.3 m | 93 s | 139 s | 151 s |
| Casual | 100% | 100% | 17% | 2.5 | 5.8 | 4.8 | 5.0 | 11.3 | 21.7 m | 84 s | 143 s | 149 s |
| Good | 100% | 100% | 100% | 1.0 | 3.8 | 1.7 | 3.7 | 10.2 | 33.3 m | 72 s | 125 s | 131 s |
| Perfect | 100% | 83% | 67% | 2.2 | 6.5 | 1.0 | 5.7 | 10.8 | 31.1 m | 84 s | 128 s | 142 s |

These players are one autopilot (`public/pilot.mjs`) with different reaction times, eyesight, caution and wobble. They are not people, and six seeds is a small sample. Expect real first runs to land near Beginner or below it.

## Rules of thumb

- A hit or a bite costs 17% of a blob's mass. Nobody is ever knocked out.
- A blob must be 12% bigger to bite another. It swallows a third of the piece and the rest can be eaten back by anyone. The victim is safe from other blobs for 8 seconds.
- Twin Fang lets a small blob cut a big one. Mirror Mail bounces biters off.
- Relics come up to 2.5 times as often to a small blob as to the biggest.
- Hunters are slower than their prey, warn before they start and wind up before they lunge.
- The King comes once somebody reaches 9 m, between 1:35 and 2:10. Everyone gets one bite. Each bite shrinks him by 14%, so smaller blobs can follow.
- After a real player's first bite the others have 40 seconds before the moon falls. When every real player has bitten, it falls at once.
- `gain` in `public/world.mjs` sets how much each kind feeds. `temper` in `public/pilot.mjs` sets how good the computer blobs are.

## How a round works

- `rooms.mjs` gathers everyone who presses Play within 3.6 seconds and fills the empty spots: first with today's runs of other players (REPLAY), then with computer blobs (BOT). Replays live in memory, so a restart clears them.
- The world's seed is the UTC date.
- The server runs `public/world.mjs` for everyone. Each player runs the same code ahead of it (`public/link.mjs`), so steering and eating show at once. The server's answers correct it 15 times a second. Only the server decides about hits, bites and the King.
- One full round costs about 0.8 ms per tick, or 5% of a core. The hall opens 12 at most; after that, players play alone.
- A player gets about 10 KB/s.

## Reproduce

```sh
node tools/balance.mjs 4 1   # seeds per player, first seed; about a minute on two cores
node --test                  # includes eight simulated players on slow and dropped lines
```
