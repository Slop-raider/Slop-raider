# Balance notes

## Latest: simple again

Weak foes now fall in one or two hits, and gold upgrades are bought at buildings on the map. The King keeps his 3,400 HP. **1,757 wins in 1,792 runs (98.0%)**, against 97.9% for the last version with the same "leave the chest" policy.

| Strategy, 256 seeds each | Win rate | Seconds | Turns per foe | Turns on the King |
|---|---:|---:|---:|---:|
| Beginner, first try | 94.9% | 55.3 | 1.4 | 17.1 |
| Sword + Heal | 100% | 45.2 | 1.2 | 8.7 |
| Sword, no spells | 93.0% | 44.4 | 1.2 | 7.8 |
| Counter | 100% | 48.4 | 1.5 | 10.1 |
| Spellblade | 100% | 39.3 | 1.0 | 4.1 |
| Magic | 100% | 39.0 | 1.0 | 2.5 |
| First slot | 93.4% | 40.7 | 1.0 | 6.1 |

99.9% of fights with regular foes ended within two turns. Magic killed the King on turn one in 5 of 256 runs.

The Beginner is new. It starts in level 1, takes the first relic every time and does only what the tips and the gold arrow say. It is allowed to revive, and all 256 got there in the end. Building it changed the game twice:

- Sword and shield alone couldn't beat the King without helpful relics, at any upgrade level. Healing could. So a one-line tip now points to Heal the first time HP runs low.
- A beginner who lost with no gold was sent straight back to lose again. After a loss to the King, the highlighted step now earns gold and buys more upgrades first.

Chests have about half the HP and slightly stronger bites. Bots won 3,534 of 3,584 chest fights (98.6%), and 290 of 340 rated Deadly. All 50 losses were rated Deadly.

These bots play almost perfectly and never miss a jump. Expect people to lose more often. One unlucky set of relics (two Glass Stars and two Hot Sauces) also beat a Beginner that never casts damage spells 30 times in a row.

```sh
node tools/balance.mjs 256 public leave
node tools/balance.mjs 256 public hit
node --test
```

The harness follows the current rules, so it can't run older versions. For those, use the copy of `tools/balance.mjs` from the same revision. Everything below describes earlier versions.

## Can the AI beat the Slop King?

**1,453 → 1,504 wins in 1,536 runs** per version. All six strategies reached the King on every seed. Magic still won fastest, but its turn-one kills fell from 181/256 (70.7%) to 16/256 (6.3%). All turn-one kills in this sample came from magic.

### Before → after

Each row uses the same 256 seeds on both versions. Damage is mean actual HP removed per run including losses, excluding overkill. Time is mean winning run length in seconds at 60 ticks/s.

| Strategy | Wins | Win rate | Deaths | Dealt | Taken | Seconds |
|---|---:|---:|---:|---:|---:|---:|
| Sword + Heal | 256 → 256 | 100% → 100% | 0 → 0 | 5536 → 5536 | 679.2 → 436.3 | 82.7 → 65.5 |
| Sword, no spells | 199 → 238 | 77.7% → 93.0% | 57 → 18 | 5348.8 → 5499.9 | 610.0 → 418.8 | 78.4 → 64.1 |
| Counter | 256 → 256 | 100% → 100% | 0 → 0 | 5536 → 5536 | 454.3 → 268.4 | 98.1 → 71.5 |
| Spellblade | 256 → 256 | 100% → 100% | 0 → 0 | 5536 → 5536 | 184.7 → 156.0 | 46.2 → 45.4 |
| Magic | 256 → 256 | 100% → 100% | 0 → 0 | 5536 → 5536 | 29.0 → 96.3 | 39.6 → 40.6 |
| First slot, shop only | 230 → 242 | 89.8% → 94.5% | 26 → 14 | 5487.3 → 5516.9 | 428.8 → 409.6 | 59.3 → 58.3 |

Every death was to the King. Cataclysm killed 45 → 15, Royal Claw 27 → 10 and Dark Tide 11 → 7. Earlier fights and falls killed zero in both versions.

On 256 additional seeds held back during tuning, deaths fell from 74 to 27 across 1,536 more runs. Magic scored 181 → 34 turn-one kills. To check this second sample, use 512 in both commands below and subtract the first 256 seeds’ counts.

### What worked

- Rest now triples base sword damage. That change alone raised no-spell wins from 199 to 221. Cataclysm fell from 3× to 2.5× power so blocking the heavy hit buys a better chance to strike back.
- Realm bonuses, Glass Star and Echo Bell now add to base spell damage. Hot Sauce, Frog Boots and War Drum can still multiply it. Glass Star’s incoming penalty fell from 30% to 25% per stack. Magic took more hits but kept every win.
- We tried all three final cards from each identical pre-pick state, separately from the totals. Every relic gave a uniquely fastest win at least once. Mana Tap did so only 3/384 times and Piggy Bank 13/384. Giving Tap +1 sword damage per 4 MP held and Pig +8 per hit even with empty pockets (still capped at +25 per stack) raised those counts to 16 and 20. Neither was ever the sole winning choice. Earlier picks may have different value.

### Reproduce

From the repository root with Node 22, run that revision’s harness against both sets of rules. Use the public directory from the revision immediately before this update for the first command.

```sh
node tools/balance.mjs 256 ../before/public
node tools/balance.mjs 256 public leave
node --test
```

The baseline ran before tuning. Seeds are the low 32 bits of indices 1–256 multiplied by 0x9e3779b9. Each bot starts at `create(seed)`, sends validated inputs to `tick` and stops on victory or first death. Policies stay fixed but adapt to previews. They block heavy hits unless they can finish, follow the direct three-lair route and skip farming, skirmishes and revives. Instant decisions and practiced jumps make these optimistic estimates of player performance.

## Exit chests

A later update added a chest by the exit of the first two lairs. The third argument sets what every bot does with it: `take` (the default), `hit` or `leave`. Same 256 seeds, 1,536 runs each.

| Chest policy | Wins | Win rate | Mean win, seconds |
|---|---:|---:|---:|
| Leave | 1504 | 97.9% | 57.9 |
| Take | 1522 | 99.1% | 57.4 |
| Hit | 1517 | 98.8% | 62.8 |

Leaving it matches the old total, so the chest itself doesn't disturb the raid. Ember Falls' last Inferno did move 48 pixels left so it no longer stands on the chest. Bots now wait 0 to 2 frames on arrival so all three kinds appear, which shifts times by a fraction of a second.

Bots won 2,980 of 3,072 chest fights. Every loss was to a Greedy Chest: 63 of 510 in lair 1 and 29 of 510 in lair 2. The first draft had no losses at all, so bites were raised until the big payout carried some risk. These bots play almost perfectly. Expect people to lose more often.

The rating on the panel plays out the fight with sword and shield only. Easy, Fair and Tough fights were won 2,372 out of 2,372 times. Deadly means sword and shield alone would lose. Bots, most of them using magic, won 608 of 700 of those.
