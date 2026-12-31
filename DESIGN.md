# Frighten the Badger

A shadow puppet theatre in the woods. A bedsheet hangs between two trees with a small fire behind it. You tell a 30-second scary story with three things from the camp, and a badger, two moths and something tall that nobody mentions come out to watch. So do strangers.

## An evening

1. **Watch.** One stranger's show plays on the sheet. Hold a finger (or Space) anywhere when you're scared or delighted and your eyes widen in the grass. Earlier viewers' eyes sit around you and widen when theirs did.
2. **Backstage.** You are dealt three of ten props: fork, glove, pinecone, colander, boot, bent umbrella, kettle, branch, garden shears, banjo. The animals have their eyes closed, so there's time to try things. First-timers get one short hint at a time.
3. **Tell.** A title card, then 30 seconds. A fuse along the hem shows the time left. Everything that moves is recorded.
4. **Look back.** The sheet says how the animals took it. Your show goes up for others. When someone watches, you get a note, and a replay shows every pair of eyes opening at the moment it happened, above a timeline you can drag.

Everyone tells the same title on the same UTC day. There are thirty titles in rotation. **All stories** lists tonight's shows.

## Hands

- Drag a prop up off the ground into the light. Left and right moves its shadow. Down, towards the fire, makes it swell. Drag it back to the ground to put it away.
- Swing the orange knob to turn it. The mouse wheel or a second finger on the same prop also works.
- Drag the shadow itself to lift or lower it.
- Tap the twigs to feed the fire. Two fingers can hold two props, and a prop stays where you leave it.
- Keyboard: 1–3 pick, arrows move, Q/E turn, W/S lift, Space throws a twig, Enter presses the main button, Escape goes back, M mutes.

Two shadows that overlap for most of a second open a pair of eyes and become a creature.

## Fire and audience

The fire cools all the time. Low fire gives faint, soft shadows. A twig adds heat and a short leap that enlarges and sharpens every shadow. Too many twigs turn the sheet white and the shadows vanish.

The animals judge only what's visible on the sheet, 15 times a second:

- **Gasp:** a lot more darkness within half a second. Repeating the trick soon needs a bigger jump.
- **Huddle:** a few seconds of slow, steady movement. It builds faster when the fire is low.
- **Yawn:** one prop shaken back and forth, or nothing moving for about six seconds.
- **Covered eyes:** too much light.
- **Flinch:** the tall one, once per show at most. It takes a long creep, then a shadow filling the sheet together with a fresh twig.

The crickets stop when something big appears. The cello rises with the size of the shadows.

## Shows and strangers

A show is a list of prop positions and twig times. `public/stage.mjs` replays it on the server and in the browser with the same result, so reactions are never sent by the client.

`next` gives a viewer last night's favourite first, then the least-watched show from tonight they haven't seen. If there is none, one of three stories told by the camp plays instead, and is introduced as such. Holding for five seconds counts as full marks from one viewer; the best average, weighted towards shows seen by more people, opens the following night.

The server keeps three nights of shows with up to 120 a night, 5 per teller and 60 viewers each. When a limit is reached the least-loved show makes room. They are stored as `shadow-theatre.json` in the state directory. Players without a platform session can watch and tell, but their shows and reactions aren't kept.

## Ballot

One gasp in a finished show asks for a vote and three gasps ask for an idea. The progress bar shows gasps in the latest story. The server checks the recording and that 27 seconds have passed since the show began.

## Files

- `server.mjs`, `socket.mjs`, `storage.mjs`: web server, WebSocket and saved shows.
- `public/stage.mjs`: shadows, fire, audience, recordings, titles. `public/props.mjs`: prop outlines.
- `public/app.mjs`: screens and input. `public/art.mjs`: drawing. `public/sound.mjs`: synthesised sound. `public/link.mjs`: connection and identity.
- `node --test test/*.test.mjs` runs the tests. `node tools/shots.mjs` followed by `python3 tools/paint.py .check/*.json` draws the screens as PNGs without a browser.
