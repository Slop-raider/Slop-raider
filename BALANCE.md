# Balance notes

Up to eight blobs share one world and race to be the biggest when the moon falls. A blob grows from 0.4 m to about 30 m by eating its way up a ladder: coins, slimes, chests, knights, trees, houses, mountains and one bite of the Slop King. The biggest blob eats the moon. That happens at 3:00 at the latest, or sooner once the King has been bitten.

Eating enough for house size earns the vote. A bite of the King earns the idea. Both count only when the server saw them in one of its own rounds, and only for what a player ate or grew after joining: a big blob that was taken over starts at zero. Pieces knocked off a blob are not a new meal. For whoever is in from the start this is the same as reaching house size.

## Latest measurement

One player against seven computer blobs, as on a quiet day.

| Player, 6 seeds each | House size | Bit the King | Ate the moon | Mean rank | Hits | Bitten | Bites | Relics | Median size | House at | King at | Round |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beginner | 100% | 50% | 0% | 5.3 | 9.8 | 3.8 | 3.3 | 11.5 | 11.9 m | 97 s | 153 s | 170 s |
| Casual | 83% | 67% | 50% | 3.2 | 8.3 | 2.8 | 4.2 | 11.3 | 27.9 m | 83 s | 131 s | 151 s |
| Good | 100% | 100% | 67% | 2.0 | 4.0 | 2.5 | 4.7 | 9.3 | 29.5 m | 75 s | 136 s | 142 s |
| Perfect | 100% | 100% | 67% | 1.3 | 3.7 | 1.3 | 4.8 | 10.3 | 31.2 m | 59 s | 117 s | 123 s |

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

- A round always has eight blobs. A new one starts with today's runs of other players (REPLAY) and computer blobs (BOT), and a player takes one of them over, at any time. Replays live in memory, so a restart clears them. A run is kept as a replay when its player had the blob for at least half of the round.
- Play goes to the round with the most real players that has a free spot and at least 60 seconds left. Only without one does a new round start.
- A newcomer gets the biggest free blob that isn't bigger than the biggest player, and two seconds of peace. Players' blobs are never taken, nor blobs that have had their bite of the King.
- An invite link leads to the host's round. If that is full or nearly over, friends watch it and come along to the host's next one.
- When every round is full, people stand in line, watch a round and see how long it takes at most. First come, first served.
- The world's seed is the UTC date.
- The server runs `public/world.mjs` for everyone. Each player runs the same code ahead of it (`public/link.mjs`), so steering and eating show at once. The server's answers correct it 15 times a second. Only the server decides about hits, bites and the King.
- One full round costs about 0.45 ms per tick plus 0.1 ms for the messages. The hall opens 16 at most, and no new one while the server is busy for more than 75% of the time.
- 120 players on real sockets, all in within a minute: 15 rounds, about 60% of a core, 99% of the messages within 77 ms of the one before (66.7 is perfect).
- A player gets about 10 KB/s.

## Reproduce

```sh
node tools/balance.mjs 4 1   # seeds per player, first seed; about a minute on two cores
node tools/load.mjs 120 60   # the real server with 120 sockets: people, seconds to arrive
node --test --test-concurrency=2   # includes slow and dropped lines, and 120 people within a minute
```
