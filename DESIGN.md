# What Elephant?

You are staying in room 402 of the Grand Hotel. It does not allow pets. Mabel is an elephant. Somebody is on the stairs.

A stay is five nights and takes about ten minutes. Each night you have around forty seconds to hide Mabel or dress her as something else. Then you open the door yourself and get through the visit. On Friday you walk her out through the lobby and are handed an itemised bill with her photograph clipped to it.

## The room

One wide room, seen from the side: bathroom, archway, bed, lamp, window, wardrobe, door. On a narrow screen the camera follows whatever matters, and dragging empty space looks around.

Everything is done with one hand, by mouse or touch:

- **Lead her** by the trunk. **Push** her from behind. **Hold a bun** in front of her and she follows it until she can reach it.
- **Hide her** by leaving her at the wardrobe, window, bath or bed. The wardrobe has to be held shut until it clicks. The curtains have to be drawn. The bath needs bubbles, and the taps flood the floor if left on.
- **Dress her** by dropping things on her: lampshade, bedspread, rug, cushions, hat, towel, shower cap, sunglasses, picture frame, the No Pets sign, and whatever earlier visitors left behind (an extra shawl if the staff think she is your aunt; a cloche, napkin and doily; a veil, top hat and bouquet; a few coats).
- **Stroke her** to calm her. Shoving her or yanking her trunk makes her sulk.

Mabel is a soft body: a ring of springs with a head, trunk, tail and four feet. She bulges in the wardrobe, wedges in the archway and sags under a cushion. She shuts her eyes when she is hidden because she thinks it helps. She holds her breath when you hold yours.

**Calm** is how long she can keep still. It starts higher the more she trusts you, and trust lasts all week. Buns raise both, and make her rumble.

## The visit

A dashed light shows exactly where the visitor is looking. Whatever grey they can see there raises their suspicion. So does a lump under a bedspread that nobody has explained, and heavy footsteps.

Things get out: an ear, the tail, the trunk (towards the fruit bowl or the buns), a gap in the curtains or doors, an item sliding off, a tummy rumble. Pressing and holding tucks most of them back. A cough covers a rumble, but four coughs in a short time earn a lozenge. Dragging yourself across puts you in the way. You have one hand, so only one of these at a time. The visitor notices a slip after about a second.

When they ask, time nearly stops and there are three terrible answers. An answer works if it suits what they can see, and then it has to stay true. Say “sofa” and they sit on it while you keep her still. Say there is a duck in the bath and you have to quack. Changing your story within the same visit counts against you. Silence does too.

## Hotel gossip

The hotel staff talk downstairs. Once a whole-elephant excuse is accepted on an earlier night—sofa, aunt from Belgium, lamp, bath duck, modern statue, winter coats, lined curtains, elephant painting, No Pets sign, or creeping damp—that rumor sticks and shapes the rest of the week.

Later visitors arrive already expecting whatever you claimed earlier and act on it:
- **The maid** fluffs and vacuums a “sofa”, greets your “aunt” with an extra knitted shawl, polishes a “lamp”, brings towels for a “duck”, or brings a bucket for the “damp”.
- **Room service** sets a bun down on the “sofa” without looking, offers your “aunt” a warm cinnamon bun directly, or tosses a bun toward the “duck”.
- **The wedding party** admires the rumored sofa, aunt, lamp, duck, or statue before piling forty coats on it.
- **Checkout** turns the lobby walk and front-desk farewell into a send-off for whatever the hotel thinks Mabel is, and the bill header reflects the staff’s consensus.

Each night you can double down by dressing or hiding Mabel to match what the staff expect—which lowers suspicion while it fits—or pivot to a brand-new excuse when questioned, sending the hotel’s gossip into spiraling contradictions (“I thought your aunt was a lampshade?”) that follow you to the lobby.

Visitors stop at whatever she is hiding in and ask about it. Using the same place again on a later night makes them more suspicious, unless the hotel already expects what you claimed was in there.

If suspicion fills up, there is no game over. Everyone stares. The manager takes off his hat and writes “Elephant, 1.” on the bill. The night ends and the stay goes on.

When the door closes, Mabel comes out and pats you on the head.

## The nights

1. **The manager** looks at every hiding place in turn. Mabel breaks the bed before he arrives.
2. **The maid** says what she will clean next, turns her back while she does it, and swaps the bath with the bed. Mabel can be moved meanwhile. The duster makes her sneeze.
3. **Room service** brings forty buns and keeps counting them.
4. **The wedding party** takes the room for the cloakroom and Mabel for the coat stand. Eight guests leave forty coats on her. They forgive a great deal.
5. **Checkout** has no clock. Dress her in what survived, then hold the pointer ahead of her to lead her through the lobby, stopping while people look. The manager asks who this is. She sticks in the revolving door and has to be pushed.

Broken things stay broken: the bed, the archway, the ceiling, the tiles, the curtain rail, and the wardrobe door, which comes off if she is pulled out while it is shut. The blue vase wobbles every time and never falls.

## The bill

The bill lists everything broken and eaten, the explanations you gave (the last eight if there were many), the hotel’s final verdict on who stayed in Room 402, and the number of elephants seen. It is written stroke by stroke in a cursive hand drawn for the game (`public/hand.mjs`). The photograph shows Mabel exactly as you dressed her and is captioned accordingly: “Mabel, as a sitting room” or “Mabel, as your aunt from Belgium”. It can be shared or saved as a PNG.

The title card opens a wall of photographs of other guests’ elephants in the disguises they left in.

## Files

- `public/game.mjs`: the rules, the hand, the slips, the visitors’ scripts. No drawing, no page.
- `public/mabel.mjs`, `wear.mjs`, `items.mjs`: her body, where things sit on her and what can be seen of her, the things themselves.
- `public/room.mjs`, `people.mjs`, `scene.mjs`: furniture, people, and the room with its bubbles, rings and meters.
- `public/lobby.mjs`, `bill.mjs`, `hand.mjs`: Friday, the bill and photograph, the handwriting.
- `public/words.mjs`: everything anybody says, and every line of the bill.
- `public/app.mjs`, `sound.mjs`, `link.mjs`: the page, synthesised sound and music, the line to the server.
- `server.mjs`, `hotel.mjs`, `socket.mjs`, `storage.mjs`: the server.

Everything is drawn with Canvas 2D code and there are no packages to install.

## Server and Ballot

`./run.sh` starts the Node server in the foreground on `${HOST:-127.0.0.1}:${PORT:-8092}`. It serves `public/` with relative paths, `GET /health`, `GET /ws` and `POST /internal/rename`.

The page reports each finished night. Two nights grant a Vote (`two_nights`) and checking out grants an Idea (`checkout`). Nights have to come in order and at least twelve seconds apart (`SLOP_QUICKEST_NIGHT_MS`). Getting caught does not affect either reward.

The hotel keeps bookings for 21 days, running totals, and the last sixty photographs in `hotel.json` outside the repository (`SLOP_HOTEL_FILE` overrides the path). A photograph is only the list of things worn and three counts. Players are not named in it and are kept as a hash so that nobody is shown their own. The stay itself is saved in the browser at the start of each night, so closing the page loses at most one night. Without the server or the Ballot the whole game still plays.

Keys: `1` `2` `3` answer, `C` coughs, holding space holds your breath, and space also presses the big yellow button and pushes the revolving door.

## Testing

- `node --test test/*.test.mjs` plays the nights with a bot, runs the server in process with a pretend Ballot, clicks the page through from title to bill in a pretend browser, and writes out every line of the bill.
- `node tools/stills.mjs <dir> wide|phone|short`, then `python3 tools/paint.py <dir>/*.json`, paints staged moments as PNGs.
