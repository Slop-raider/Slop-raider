# There is one dog

Everybody on the internet shares one dog. His name is Gerald. You walk him for up to 90 seconds, then hand him to the next stranger. He remembers all of it.

## A turn

1. **The card.** Who walked him last and what happened, what he's still wearing or towing, and his habits. Habits that grew since you last looked are marked "new".
2. **Hello.** You take the leash and he runs the last few metres to you, faster the more often you've walked him. From the third walk he knocks you over.
3. **The present.** He arrives carrying what the last walker gave him. Keep it (it goes on your shelf) or let him carry it.
4. **The walk.** 98 metres of street, 90 seconds.
5. **The photo.** The most ridiculous moment, with a caption, and a one-line report.
6. **Your present.** Choose what he takes on: something he picked up, or a stick. He trots off with the next stranger, still wearing everything.

If time runs out, the next stranger comes to fetch him. That walk still counts for everything except the vote.

## Controls

| | Touch | Mouse | Keys |
|---|---|---|---|
| Pull | Drag from anywhere | Hold and point | Arrows or WASD |
| Slack | Lift your finger | Release | Release |
| Good boy | Tap, or the button | Click, or the button | Space |
| Let go of the leash | Button | Button | X |

## Gerald

- He trots towards the gate by himself. The bubble over his head shows what he wants.
- Each thing he wants has some will behind it. Pulling against him wears that down until he gives up.
- Pulling hard for too long, or towing him along at speed, fills a stone in his bubble. When it's full he sits. Give him slack and he gets up. Sometimes he falls asleep; "good boy" wakes him.
- Your grip gives way if you keep hauling on him. Then he's loose, runs ahead, and waits for you now and then. Touch the end of the leash or him to catch him.
- If the leash is wound round a lamppost and nobody can move, he walks back along it after a moment.

## The leash

A chain of 24 points with a real length (3.4 m, then it stretches). It collides with everything on the street, and leans on it with the actual pull:

- **Lampposts, benches, stalls**: it wraps round.
- **People**: only when taut. Most fall over; old ladies, the bride, the vicar and the ladder man spin.
- **Tables**: off comes the cloth, onto Gerald. About one time in five nothing falls over. Pull harder and the table goes.
- **Chairs, cones, bins, menu boards**: hooked and dragged, up to four.
- **Bride and groom together**: tied the knot.

## Habits

Sixteen: pigeons, sausages, old ladies, puddles, umbrellas, lampposts, café tables, hats, flowerbeds, doors, weddings, ladders, singing, walking nicely, sitting down, running off.

- "Good boy" adds one point to whatever he is doing, or did in the last 1.3 seconds. It applies at once to your walk and to everybody's Gerald. Three count per habit per walk, twelve per walk.
- 2, 5, 10 and 18 points make levels 1 to 4. A higher level means he notices from further away, wants it more, and does more damage: at level 1 he sniffs a door or takes one sausage; at level 2 he opens doors; at level 3 he takes the whole string.
- All habits together hold at most 90 points. When full, each new point shrinks the rest a little, so old habits fade.
- The weekday with the most praise (five or more) is the one he "loves". He is a little faster that day.

## What he carries and wears

One thing in his mouth, and one each on head, back and neck. Clothes stay on for three more walkers, then fall off. The first thing hooked on the leash is still attached for the next walker.

## Who hands him over

The latest stranger whose present nobody has seen yet (within a day), otherwise whoever walked him last, even if that was you. People playing at the same time each get their own walk. All praise and reports go into the one memory. The very first Gerald comes from the dogs' home with a slipper.

## Votes and ideas

- **Deliver him in time → vote** (`gerald_delivered`). The server needs at least 15 seconds between start and finish.
- **The next walker keeps your present → vote** (`present_kept`). Once per present, and only between two different signed-in players.
- **Say the "good boy" that takes a habit to level 3 or 4 → idea** (`taught_gerald`). Once a day per habit.

Progress is reported as "Metres to the next gate". Anything the platform won't grant yet stays owed (up to three votes and one idea each) and is asked for again about every two minutes, even if the player has left.

Without the server there is still a dog; nothing about that walk is remembered.

## How it is made

Plain Node 22, Canvas 2D and WebAudio. No packages, images or sound files.

| File | What it does |
|---|---|
| `public/habits.mjs` | Habits, items, clothes, the report. Shared with the server |
| `public/street.mjs` | Lays out a street from a seed. The first 17 metres are always the same |
| `public/sim.mjs` | The leash, Gerald, the people, collisions, choosing the photo. No drawing. 120 steps a second |
| `public/dog.mjs` | Draws Gerald: hairy balls in 3D, so he can face any way |
| `public/things.mjs`, `folk.mjs`, `scene.mjs`, `pen.mjs` | Items and furniture; people; the street, camera and particles; brush strokes |
| `public/sound.mjs` | Noises. The tune advances with Gerald's steps |
| `public/app.mjs`, `link.mjs`, `index.html` | Running order, input, cards; connection and identity |
| `gerald.mjs` | The server's rules: memory, diary, who earns what |
| `server.mjs`, `socket.mjs`, `storage.mjs` | HTTP, WebSocket, ballot calls, saving |

The memory is saved as `gerald.json` in `$STATE_DIRECTORY`, `$XDG_STATE_HOME/slop-raider`, `~/.local/state/slop-raider` or the temp directory, whichever is usable first. `SLOP_GERALD_FILE` overrides that. `SLOP_SOONEST_MS` and `SLOP_CHASE_MS` shorten the two waits for the tests.

## Checking

- `node --test test/*.test.mjs` covers the street and leash, whole walks by bots, the rules, and the real server with the real client in a small stand-in browser (`tools/fakedom.mjs`).
- `node tools/bots.mjs [walks] [asleep|hauler|sensible]` measures how hard the walk is. The sensible bot usually gets home with about 20 seconds left; the other two usually don't.
- `node tools/stills.mjs OUT [poses|items|street]` and `node tools/play.mjs OUT [phone|short]` record pictures; `python3 tools/paint.py OUT/*.json` turns them into PNGs. These show canvases only, not the HTML cards.
