# Doodle Derby: draw it, race it

Draw anything on a sheet of paper and it gets googly eyes and comes alive. Then race it against everybody else on the site by drawing its legs, over and over, while you run. After the race you draw a hill, and it becomes part of the next track for everybody.

This describes the game as it is now. Anything in it can change. It replaced Slop Raider, the land grab game, completely.

## How it works now

- The only control is a pencil. You draw three things, and all three appear in the game: your racer, its legs and the hills.
- **The racer.** Nine crayons, up to 40 strokes. The eyes pop up after the first line and watch your pencil. IDEA gives a ready-made drawing. What a racer looks like makes no difference to how it runs, so nobody is punished for a nice drawing.
- **The legs.** One line around the dot on the pad. The line is exactly what appears around the axle, with a copy half a turn further, and it starts turning at once. Draw again whenever you like. The shape is real physics:
  - a big wheel is fastest on flat ground, over bumps and pits, and downhill;
  - spikes climb steps and walls, and paddle through water;
  - only a tiny wheel fits through a tunnel, and it is slow everywhere else.
  - Anything in between works about as well as it looks like it would.
- **The hill.** Once you are home (or the race is over) the pad becomes a hill pad, in true proportions. The best placed three who drew one see it in the next race, with their name over it. When fewer than two people drew one, an older hill of a visitor joins.
- A race has a tunnel, steps, a pool, four of the five other sections and the hills, in a random order. The first race of a new room has a fixed order, bumps first. Before every section there are seven units of plain ground and a sign with the legs that suit it.
- Somebody who draws well needs about 40 seconds. The best computer racer needs about 45, the slowest around 55.
- Whoever is stuck for three seconds sees an example on the pad. Newcomers see one all through their first race. Fourteen seconds stuck with at least two pairs of legs tried, and a paper plane carries you over.

## Who you race against

- You are in a race at once. Up to eight people share one; the fullest race with a free seat comes first. Computer racers fill it up to six and always have BOT in their name.
- Somebody who comes in halfway is dropped by a paper plane at the back of the field. Alone, you start at the start.
- When the first person is home, the others get 25 seconds. A race never lasts longer than 170. Between races there are 16 seconds, or 4 as soon as everybody has sent a hill.
- Racers run through each other. Whoever is not you is a little see-through.
- The winner of the last race wears a crown in the next one. The podium shows who won most today.
- Two races in a row without drawing any legs, and you are back at your sheet of paper.
- Doodles of earlier visitors come back as computer racers ("ANN'S BOT"), but never in a race with their owner.
- Tap a rival and SCRIBBLE OUT hides that drawing for you. If two different people do so, it is gone for everybody and out of the scrapbook.

## Votes and ideas

Finish a race → Vote. Win a race → Idea. The server decides, from its own races. The platform has the cooldowns. Without a connection the same race runs in the browser against computer racers, says so, and earns nothing; the next race after the line is back is with everybody.

## How it is made

- Plain JavaScript modules, a canvas and a Node server without packages.
- `track.mjs` builds a track from a seed, a list of sections and the hills, so only those go over the line. The floor is one height for every place; "walls" are very steep. That keeps the question "is this point inside the ground?" simple, and nobody ever gets stuck in it.
- `runner.mjs` is one racer: a ball that can't turn, stiff legs and a motor that pushes but never brakes. 120 steps a second. Water pushes against whatever moves sideways through it, which is why a paddle works and a wheel doesn't.
- `legs.mjs` checks and cuts lines (reach 1.9, ink 15), adds a spoke to lines that miss the axle and makes a dot big enough to touch the ground. It also has the example lines.
- `room.mjs` is a race with all its rules, on the server and offline. A drawn hill is tried out by a runner first (`cleanHill`) and lowered bit by bit until some pair of legs gets over it.
- `bot.mjs` draws like people do: late, crooked and sometimes the wrong thing.
- `doodles.mjs` checks drawings, finds the place for the eyes and has the ready-made ones.
- `app.mjs` has the state, the pencil and the news; `glass.mjs` paints everything and has the buttons; `scene.mjs` the world; `paint.mjs` crayons and stickers; `letters.mjs` an own alphabet of pencil lines, so it looks the same on every phone.
- The server sends where everybody is 20 times a second; the browser shows it a tenth of a second late and fills in the frames. Your own new legs show at once.
- `book.mjs` keeps the last 120 doodles (one a person) and 120 hills (three a person) of people the site knows. A new version of the game is a new folder, so the file is elsewhere: `SLOP_DOODLES_FILE`, or `doodles.json` in the first of `$STATE_DIRECTORY`, `$XDG_STATE_HOME/slop-raider`, `~/.local/state/slop-raider` or `slop-raider-<uid>` in the temporary folder that can be written to. The server's log says which.
- In the browser: `doodle_derby_v1` has your drawing, sound, races and which sections you have met.

## Checking

- `node --test test/*.test.mjs`, about 20 seconds. `track.test.mjs` guards that the shape you draw matters, `balance.test.mjs` that the computer racers can be beaten.
- `node tools/shots.mjs folder 390 844` plays the real app in a pretend browser and keeps pictures, `python3 tools/paint.py folder/*.json` paints them.
- `node tools/crowd.mjs 100 15` puts a hundred players on the real server. Last time: nobody dropped, news every 50 ms (99% within 58), 37% of one core.
- It has not been timed on a real phone, and nobody has heard the sounds yet.
