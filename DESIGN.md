# Breakfast Without Blame

It's 4 AM. You're the cat. The bowl is empty, or at least you can see the bottom of it. Wake the human three times before the alarm at 6:00 without being blamed, and breakfast comes early. A night lasts at most two minutes: one second is one minute on the clock.

## How it plays

- **Tap furniture** to jump there. **Tap a thing** in reach to pat it away from you. **Drag** from a thing to hook, pull or swipe it, or from empty air to push with the paw. Dragging from far away looks around the room on narrow screens. Tapping the cat lets go of the red yarn if you are holding it, or makes it blink slowly, which helps a little when the light is on.
- **Red yarn:** Drag from the red ball of yarn on the windowsill onto a movable thing, the curtain, or Biscuit’s collar (or tap the ball to take the loose end in your teeth, then tap a thing to snag it). As you hop around, the yarn pays out behind you and catches around furniture corners and bedposts. Tap a second thing to tie the other end, or keep it in your teeth and walk away.
- Keys: Left and Right hop along the furniture, Down goes to the nearest innocent spot, Space pats or snags, X lets go of the yarn or slow-blinks, M is sound, F is the fridge.
- The clock doesn't start until the first touch.

Everything moves under real weight (`public/phys.mjs`). The cat can't lift. The shelf above the bed hangs crooked, so a marble patted out of its saucer rolls along it by itself. A cactus bites back and hops the other way.

## Noise, warning, light

Small noises fill a thin bar and make the human mumble; a full bar, or one crash, makes the blanket twitch. Exactly one second later the lamp comes on. A paw in the air, or setting off after that, is an instant strike. If the lamp itself was broken, the human uses a phone as a torch and sees a little less.

The eyes go from the crime to the cat, the dog, and whoever gets the blame. The verdict (`Night.judge`) adds up what they can see:

- **Cat:** closeness to the crime, being in mid-jump, sitting where the thing stood, feathers in the mouth, wet fur, earlier strikes, and how awake the human already is. Lying in an innocent spot (rug, laundry, corner, foot of the bed) takes suspicion away, but less each time the same spot is used. If the light comes on while a taut red thread runs straight from the wreckage to the cat's mouth, the human follows it to you and sends you straight to the hallway.
- **Biscuit the dog:** always looks guilty, more so when close, with feathers in his mouth, or tangled in red yarn from the wreckage.
- **The wind:** for things near the window or tied to the curtain, just after a draught.
- **This old house:** blamed when nobody stands out. It works less well each time.

A waking without blame removes one Z. A very big pile-up, or a crash while the human is already looking at a resting cat, removes two. Three strikes means the hallway.

## Schemes

- The marble reaches the glass about four seconds after a pat, and the glass can take the lamp with it.
- Every 16 seconds a draught swells the curtain and pushes whatever stands at the right end of the windowsill.
- Biscuit walks to whatever hits the floor. Bones and pillows keep him longer, and pillows leave feathers on him. Dropping something on him makes him bark.
- One long piece of red yarn (`public/yarn.mjs`) pulls only when it runs out of slack; its last curl straightens visibly just before tension kicks in. Tie a heavy book to the curtain for the next draught to shift, link two shelves for a chain crash, or loop a breakable around a bedpost onto Biscuit’s collar and loaf on the rug until he gets up for a walk. Stay greedy with the yarn still in your teeth and a falling lamp can yank you right out of your innocent spot.
- Breaking the alarm clock gives thirty more minutes.

## Endings

Breakfast: one slipper, a raised tail, and the can. Three strikes: the hallway, where tapping sings. Alarm: breakfast at eight. Each is followed by the night seen from the ceiling in ten seconds, with dotted trails, numbered crimes and who got the blame, and then a card.

## What strangers leave behind

Everyone shares one bedroom, kept in `bedroom.json` (`storage.mjs` picks the place; `SLOP_BEDROOM_FILE` overrides it). After each night (`remember` in `public/room.mjs`):

- Each of seven places for breakables counts the nights its object was smashed or knocked down. After 3 it is glued and breaks more easily, after 6 it is wrapped in plastic and only thuds, after 9 the place stays bare for two nights, and then a different object moves in.
- The perch most used for crimes gets sticky tape, which delays jumping off. The second gets a spray bottle, which goes off when a cat lands there.
- The fridge lists recent crimes with the cat's name and who was blamed.

## Server and rewards

Node 22, no build step and no dependencies. `run.sh` starts `server.mjs`, which serves `public/`, `/health`, `/ws` and `/internal/rename`.

The room is described by a short layout text. The browser plays locally and sends that text with a packed tape of its touches; `bedroom.mjs` relives the same night in small slices and only then records it. The simulation uses only arithmetic and square roots, so browser and server agree to the last bit.

- **Vote:** breakfast without blame.
- **Idea:** breakfast with at least one perfect alibi, meaning the cat had been resting for a second when something crashed, or something crashed while the human was watching it rest.
- The progress bar shows how many times the human was woken without blame.

If the Ballot service is away, people play as guests. Unconfirmed nights are sent again when the connection returns.

## Checking it

- `node --test test/night.test.mjs` covers physics, schemes, suspicion, tapes and memory. `node --test test/server.test.mjs` plays a night through the real client and server with a pretend Ballot desk. They can run side by side.
- `node tools/bot.mjs 16 fresh` plays whole nights with human-like reaction times and prints how they end. Rooms: `fresh`, `glued`, `plastic`, `bare`.
- `node tools/stills.mjs shots && python3 tools/paint.py shots/*.json` paints key moments as PNGs.
