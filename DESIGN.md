# Seven Kilos

You work the last customs desk before the afterlife. Five travellers arrive each night with one suitcase apiece. Seven kilos can cross. At dawn they write back. There’s no score or countdown.

## At the window

- Tap the zip or pull it across. Drag things to the tray on the left to leave them behind. You can put them back. Heavy objects take longer to follow your hand.
- The scale counts the contents of the case, including anything still hidden. While you hold something, the dial shows what remains and the brass strip previews the weight if you put it back. The tag by your hand shows the weight of the object and its contents.
- Tap socks, tins, lunchboxes and bottles to open them. Shake boots, hats and wigs as you drag, or tap twice. A pair of socks weighing 1.1 kg deserves a look.
- Hold something to the ear on the right to hear its story. You have three listens per traveller. Repeats are free. After about 70 seconds of rummaging the kettle boils. Tap it to pour tea and hear one more story.
- Watch the traveller. They follow what matters with their eyes and take a sharp breath if you put it in the tray. They look away and sweat when you pick up something forbidden or its hiding place.
- Each regular with forbidden baggage has one piece they can try to put right at your counter. When you fish it out and start moving it, they say something quiet and open their hands above the case. Slide it into their hands and they make a first attempt that gives a clue, then it comes back just as heavy. Put the right memory from their suitcase into their hands alongside it — either by placing the forbidden item back in their hands first or by sliding the memory straight up after their first attempt — and it unfolds into a small, legal 40-gram letter (free to read at the ear). Wrong objects draw out more of the story, and which memory unlocks it varies from shift to shift. You can always just confiscate the forbidden thing in the tray instead.
- A case weighing **6.5 to 7.0 kg** warms the dial and closes with a deeper zip and a thud. The glow only tells you about weight. There could still be a grudge inside.
- Tap the stamp or passport to send them through. Over seven, the gate refuses. Tap the dial to lean on the needle once a night and again for the last traveller. A false reading of seven doesn’t get the glow.
- Space or Enter opens a case, stamps, speeds the crossing or turns a card. M toggles sound. Escape backs out of a postcard preview or the gallery.

## Travellers

The first shift brings Opal Finch, the dog, the Great Aldous, Ines and Agnes, then Arlo Wren. Later shifts favour people you haven’t seen for a while, with at most one quick visitor in the middle. Each of the thirteen regulars has one thing that matters most. The three possible last travellers each carry just one impossibly heavy thing.

Grudges, unfinished arguments and other people’s secrets are forbidden. Their hiding places vary. Horace Bulstrode has swallowed his. Poke him three times. The magician’s case has three layers. The scale counts them all from the start, and another layer emerges when the case is nearly empty. The twins disagree about everything except the thing that makes them both fall silent.

When the tray overflows the lowest eligible thing slides through the hatch for good. The thing that matters, any container still holding it, the unlocking memory for an unresolved piece of baggage and any unfolded letter stay within reach.

## Dawn post

The stamped contents determine the card. With what mattered and nothing forbidden, the traveller sends a grateful card showing the reunion. Without it, you get a polite note and a quieter scene. A grudge sets the picture alight, an argument tears it and a secret blacks it out. These outcomes take precedence over a reunion.

The postmark shows the actual weight (including the 40 grams of a mended letter). If you put a traveller’s forbidden baggage right and packed the small letter, the postcard shows the other person reading it beside them and adds a line about it to the P.S. Each safe extra appears in the illustration and gets a sentence in the P.S. The three colours of Opal’s knitting have different stories. A stranger’s object keeps its blue-green tag, and a recovered object gets a line about finding it again. Travelling with just the cherished object earns the same gratitude, a sparse picture and a note about the lighter journey.

After all five cards, select any picture to reread it, then choose **Pin to board** or go back. You can pin one per shift or continue without pinning. The newest cards hang by the window. Tap **Postcards** at the shutter or during inspection to pause and browse all your pins, five per page. The gallery saves in this browser under the officer’s identity, with a separate guest board. It stores the illustration details and postcard text, leaving out strangers’ sentences and moderation tags. If browser storage is unavailable, pins last for the visit.

## Other officers

After dawn, you can leave one of twelve objects with a sentence of up to 110 characters. A stranger hears it and decides whether to let it through. Next time, a desk note tells you how many officers saw it and how many let it pass. Each officer counts once. Up to two tagged objects appear each night, favouring the least seen. Ten house lines fill gaps.

The word filter refuses links, numbers and abuse. After listening, you can report a line to remove it from your queue. Two reports remove it for everyone.

Confiscated things collect on a shared mountain outside the window. A barge clears it on Mondays. Occasionally a traveller spots a lost possession there. Tap it to return it to the case.

## Running and checking the game

`./run.sh` runs the dependency-free Node 22 server in the foreground. It serves the page and relative assets, `/health`, `/ws` and `/internal/rename`. The server saves shifts, player luggage, histories and the mountain in `border.json` outside the repository. `SLOP_BORDER_FILE` overrides the path.

The server sends a seed, cast and guest items. Browser and server deal the same bags, including which memory unlocks each mendable piece of forbidden baggage on that shift. The browser sends the IDs that crossed (including an unfolded letter’s `.letter` ID if packed). The server audits the contents, weights and outcomes. It counts a shift once, at least 30 seconds after dealing it. Three grateful postcards earn a Vote and all five earn an Idea, subject to Ballot cooldowns. Extra comforts, weight, mended letters and pins have no effect on grants. The browser retries an unconfirmed shift on reconnect. Without the Ballot desk you can play as a guest. Without the game server a locally dealt night earns no grants.

`node --test test/*.test.mjs` covers the luggage, physics, counter mending, postcard writing and drawing, scale feedback, pins, storage, server and Ballot bridge. The integration test uses in-process HTTP and WebSocket traffic with a mock Ballot desk. `node tools/stills.mjs shots wide` records a game for inspection. The other sizes are `phone` and `short`. `python3 tools/paint.py shots/*.json` renders the recorded canvas frames.
