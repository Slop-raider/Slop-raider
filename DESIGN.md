# The Sound Effects Guy

You work in a tiny sound studio underneath a silent cinema. A 30-second film is showing upstairs and you make all its noises, live, with six things on your desk. You get one take. Then the lights go down and you watch the film again with everything you did.

## A visit

1. **Stage door.** One card, one button.
2. **Opening credits** (11 s, once a day, can be skipped). Tonight's title, then last night's best loved artist at their desk, playing the liveliest 8.6 seconds of their soundtrack and taking a bow. If nobody has played in the last six days, the studio cat does it.
3. **Countdown** (6 s). The props already work, here and during the credits, so this is when you find out what they do.
4. **The take** (30 s). A red lamp and a shrinking line show it is being recorded. Nothing says which noise goes where. A take with no sound at all doesn't count and can be done again.
5. **Playback.** The view moves up into the cinema and your take is played back. The props light up and move as you used them.
6. **The cinema.** Three strangers' takes of the same film, back to back, then you give one a standing ovation: the audience gets up, roses are thrown, the artist bows. Each film can be skipped after 10 seconds.

Once tonight's take is done, the stage door offers the cinema, your own take, and "Play another film": tonight's film and those of up to six earlier days, as often as you like. Those takes are never sent anywhere.

## The props

| Prop | What it does |
|---|---|
| Coconut | Tap: clop. Hold and lift: clip-clop. Rub: scrape. Pitch goes left to right |
| Pig | Press: squeak. Let go: wheeze. Higher up is higher |
| Cutlery | Touch: clink. Drag: crash, louder and denser with speed, then it settles |
| Sponge | Quick press: splat and drips. Hold, then let go: a kiss, bigger the longer you squeeze. Drag: squelch |
| Thunder | Tap: bong, higher towards the top. Shake: a storm |
| Whistle | Hold to blow, slide up and down for pitch |

Several fingers work at once. Keys 1 to 6 also play the props; cutlery and thunder shake themselves while the key is held, and the whistle rises.

## The films

Seven, one a day (UTC), in this order from 31 December 2026, then round again: *The Thirsty Stranger*, *Down She Goes*, *An Affair of Honour*, *Meet the Parents*, *The Moon Has Had Enough*, *The Quiet Burglar*, *It's Alive, Unfortunately*. Each is code: a list of shots drawn from the time alone, in shades of one tint.

## What a take is

A take is the list of touches (prop; down, move or up; time; position), not audio. Live playing goes through the same recorder and the same instruments as playback, so both make the same noises. Chance in the instruments is worked out from the event itself, so it repeats too. Playback only adds the cinema's echo. A take is at most about 7 KB of text.

Artists' faces are drawn from one number, which "Different face" changes.

## Ovations and tomorrow's credits

- The server keeps the first take per player per night. One that finishes up to 15 minutes after midnight still counts for the night it was played.
- Seats go to takes you haven't heard, tonight's first and the least shown first. If there are none, an earlier night's film is shown. Never your own.
- You can give one ovation per visit, to somebody in that visit, at least 30 seconds after sitting down, and only one ever per take.
- The take with the most ovations from its own night plays over the next day's credits. Later applause reaches the artist but doesn't change who won. Takes are kept for the last six days, at most 400 a night.
- Artists hear about ovations at once, or on their next visit.

**House players** (the cat, the intern, Auntie Oink, Mr Drip, the Colonel) fill empty seats. They are labelled, they play from each film's cue list, and applauding one earns nothing.

## Votes and ideas

- **Finish tonight's take → vote** (`finished_take`).
- **Give a stranger a standing ovation → vote** (`standing_ovation`).
- **Get three standing ovations for one take → idea** (`three_ovations`). Progress is reported as "Standing ovations". An idea the platform won't grant yet is kept and asked for again when that player next connects.

If the platform or the game server can't be reached, everything still plays, with house players in the cinema. Your take stays in the browser and is sent when the line comes back.

## How it is made

Plain Node 22, Canvas 2D and WebAudio. No packages, images or sound files.

| File | What it does |
|---|---|
| `public/take.mjs` | Recording, packing and checking takes; which film is on. Shared with the server |
| `public/kit.mjs` | The six instruments, the two rooms, applause |
| `public/props.mjs`, `artist.mjs` | The props and how they move; the artists; the score strip |
| `public/pen.mjs` | Drawing and timing helpers, and the bendy cast member |
| `public/films1.mjs` to `films3.mjs`, `films.mjs` | The films and their order |
| `public/reel.mjs` | Title cards, countdown, credits, dust and flicker |
| `public/theatre.mjs` | The building cut open, the layouts, the audience |
| `public/house.mjs` | House players |
| `public/app.mjs`, `link.mjs`, `index.html` | Running order and input; connection and identity; cards |
| `night.mjs` | The server's rules |
| `server.mjs`, `socket.mjs`, `storage.mjs` | HTTP, WebSocket, ballot calls, and the saved books |

The books are saved as `sound-effects.json` in `$STATE_DIRECTORY`, `$XDG_STATE_HOME/slop-raider`, `~/.local/state/slop-raider` or the temp directory, whichever is usable first. `SLOP_THEATRE_FILE` overrides that. `SLOP_PATIENCE` (milliseconds) changes the wait before an ovation; the tests use it.

## Checking

- `node --test test/*.test.mjs` runs every film from end to end, the instruments, the rules, and the real server with the real client in a small stand-in browser (`tools/fakedom.mjs`).
- `node tools/shots.mjs OUT [film]` draws contact sheets and `node tools/play.mjs OUT [phone|short]` plays the client; `python3 tools/paint.py OUT/*.json` turns either into PNGs. These show canvases only, not the HTML cards.
