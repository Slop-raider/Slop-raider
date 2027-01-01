# Seven Kilos

You are the last customs officer before the afterlife. Five travellers cross in one night shift of a few minutes. Everybody gets one suitcase, and seven kilos may go through. You decide what stays. At dawn they write to you.

## How it plays

- **Zip:** drag the zip across the case, or tap it.
- **Rummage:** drag things. They have real weight, pile up, and heavy ones follow the hand more slowly. What is in the case counts on the scale; what is in the tray on the left stays behind. Things can be moved back.
- **Open:** tap socks, tins, lunchboxes and bottles. Boots, hats and wigs need shaking: tap twice, or shake them while dragging. A thing weighs whatever is hidden in it too, so socks of 1.1 kg are worth a look.
- **Listen:** hold a thing to the ear on the right to hear its one sentence. There is time for three per traveller. Hearing the same one again is free. About 70 seconds of rummaging boils the kettle; pour the tea and there's time for one more story.
- **Watch their face:** eyes follow what they care about, and avoid (with a drop of sweat) what shouldn't be there. What matters most gets a sharp breath when it lands in the tray; everything else gets a remark.
- **Stamp:** tap the stamp or the passport. Over seven kilos, the gate says no.
- **The needle:** tap the scale to lean on it. That lets one overweight case through per night, and always works for the last traveller.
- Keys: Space or Enter does the obvious next thing (zip, stamp, next postcard), M is sound.

There is no timer and no score during the shift.

## Travellers

`public/people.mjs` holds all the writing: 13 regulars and 3 who come last. Each has one thing that matters (`heart`), with a weight that never exceeds the limit, except for the last traveller, whose case holds a single thing that is far too heavy.

- The first shift is always Opal Finch, the dog, the Great Aldous, the twins and Arlo Wren. After that the cast is whoever this officer hasn't seen for longest, with at most one quick visitor (the dog or the parking ticket) in the middle.
- **Forbidden:** grudges, unfinished arguments and other people's secrets. Most travellers hide one in something that opens; which kind and where differs by night. Horace Bulstrode has swallowed his: poke him three times.
- The magician's case has three layers. The next one rises when the case is nearly empty, and the scale shows the weight of all of them from the start.
- The twins disagree about everything except the thing that matters, about which they both fall silent.
- If the tray overflows, the lowest thing slides down a hatch for good, but never the thing that matters.

## Postcards

`verdict` in `public/shift.mjs` decides, `public/cards.mjs` draws. Something forbidden got through: on fire (grudge), torn in two (argument) or blacked out (secret). Otherwise, if they have what matters, the picture shows it in use with somebody there. If not, a polite card and an empty chair.

## What strangers leave behind

After the postcards an officer may pack one thing from a shelf of twelve with one sentence (up to 110 characters). It turns up in other officers' queues with a small blue-green tag on it, without a name. They hear the line and decide. Each officer counts once. Next time, a note on the desk tells how many found it and how many let it pass. Up to two such things appear per night; the things that fewest officers have seen go first, and ten house lines fill the gaps.

`words.mjs` refuses links, numbers and abuse. After hearing a stranger's line, a button takes it out of your queue; two officers doing so take it out of everyone's.

Everything confiscated lands on one mountain outside the window, shared by everybody. It grows all week, and on Monday a barge clears it. Some nights a traveller sees something of theirs out there; tap it to put it in their case.

## Server and rewards

Node 22, no build step and no dependencies. `run.sh` starts `server.mjs`: static files, `/health`, `/ws` and `/internal/rename`. `border.mjs` keeps the shifts, the luggage and the mountain; `storage.mjs` saves them in `border.json` outside the repo (`SLOP_BORDER_FILE` overrides the place).

The server deals a night as a short description (seed, cast, strangers' things). Browser and server work out the same suitcases from it (`deal`). The browser sends only which things went through; `audit` checks that they existed and what they weighed, and judges them again. A shift counts once, and not within 30 seconds of being dealt.

- **Vote:** three or more grateful postcards.
- **Idea:** all five.

Without the server the page deals its own night, which earns nothing. Without the Ballot desk people play as guests. An unconfirmed shift is sent again on reconnecting.

## Code

- `physics.mjs`: small rigid-body solver for convex shapes. `bench.mjs`: one suitcase, the tray and the hand.
- `kinds.mjs`: every object, with weight, material and drawing. `faces.mjs`: travellers. `booth.mjs`: the desk, the two layouts (wide and upright), the gate. `ink.mjs`: the pen.
- `app.mjs`: the shift from shutter to last postcard. `sound.mjs`: all sound, synthesised.

## Checking it

- `node --test test/shift.test.mjs`: the writing, dealing, judging, physics, luggage and word filter. `node --test test/server.test.mjs`: a whole shift by hand through the real page and server with a pretend Ballot desk. They can run side by side.
- `node tools/stills.mjs shots wide` (or `phone`, `short`) plays the page and saves key moments; `contact.mjs`, `people.mjs` and `mail.mjs` make sheets of all objects, travellers and postcards. `python3 tools/paint.py shots/*.json` turns them into PNGs.
