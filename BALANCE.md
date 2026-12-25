# Balance notes

The slop grows from 0.4 m to about 38 m by eating its way up a ladder: coins, slimes, chests, knights, trees, houses, mountains, the Slop King and the moon. A new step should open roughly every 20 seconds. The moon falls at 3:00, or as soon as the King is eaten, so no run is longer than that.

House size earns the vote. Eating the King earns the idea.

## Latest measurement

| Player, 20 seeds each | House size | Ate the King | Ate the moon | Hits | Median size | House at | King at | Run |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Beginner | 95% | 35% | 35% | 17.6 | 13.5 m | 102 s | 160 s | 175 s |
| Casual | 100% | 95% | 95% | 7.3 | 38.6 m | 77 s | 135 s | 143 s |
| Good | 100% | 95% | 95% | 6.0 | 38.1 m | 74 s | 126 s | 134 s |
| Perfect | 95% | 90% | 90% | 7.3 | 38.8 m | 79 s | 137 s | 146 s |

These players are one autopilot (`public/pilot.mjs`) with different reaction times, eyesight, caution and wobble. They are not people. Expect real first runs to land near Beginner or below it. The autopilot can also get wedged between trees, which explains most of the runs where the stronger ones stay small.

## Rules of thumb

- A hit costs 17% of the slop's mass, and about 80% of that can be eaten back. Nothing kills except the moon.
- Hunters are slower than the slop, warn before they start and wind up before they lunge. One chases at a time, two from house size on. They ignore anything much smaller than themselves.
- Coins rain down when there is little left to eat nearby.
- The King arrives at 9 m and drops snacks. Relics can trim him by at most 12%, and he is always filling enough to make the moon edible.
- `gain` in `public/world.mjs` sets how much each kind feeds. It is the main dial for pace.

## Reproduce

```sh
node tools/balance.mjs 20 2000   # seeds per player, first seed
node --test
```
