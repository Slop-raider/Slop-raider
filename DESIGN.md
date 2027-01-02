# Don't You Dare

One kitchen table, one 6×6 checkers board, and a grandparent who is far too good at this. Across five mid-game matches spanning childhood to adulthood, you choose to sit down as **Grandpa** or **Grandma**. For the first three matches your job is to lose and make it look real; for the last two, she grows up and the table turns.

## At the kitchen table

- **6×6 mid-game checkers:** Drag a cream wooden piece (or tap a piece, then tap a highlighted dark square) to move diagonally forward or jump her red pieces. Kings move both ways. Skipping an available jump is legal — and it is the heart of the game.
- **Watch her eyes:** Her pupils track across the board and rest on the square she is thinking about, marked by a dashed outline and small eye glint. Skip a jump while her gaze is elsewhere (or while she glances at her phone) and you are safe. Skip a jump she is staring right at — or walk blatantly into a capture at ages 9 and 13 — and she looks straight up at you, raising **Doubt** (three pips). Taking a real jump lowers Doubt by one.
- **Cover-up tricks (Matches 1–3, once per match):**
  - **Hum:** Hover a dragged piece over a decoy square (or tap **Hum**) to hum thoughtfully and pull her eyes away from your jump.
  - **Sigh:** Let out a theatrical sigh to drop Doubt by one.
  - **Biscuits:** Knock over the plate of biscuits on the table (tap the plate or button) to scatter them and distract her for a turn.
  - **Squirrel!:** Point out the kitchen window (tap the window or button). It works wonderfully the first time you ever use it — and she remembers the squirrel in later matches.
- **Invented rules & tea-time cheats:** At ages 6 and 9 she occasionally invents a rule mid-game (a kangaroo hop over her own piece, a crab move, or an early princess king). Mid-match in Matches 1–3, while you pour the tea, she quietly cheats (sliding a piece forward, flipping one into a king, or sneaking a red checker back onto row 0). You can **take a very long time with the milk** to let it stand, or **catch her**.
- **Outcomes in Matches 1–3:** Let her win with Doubt below three to earn a pencil mark on the door frame (high Doubt or getting caught earlier leaves a scrawled `GRANDPA/GRANDMA IS A LIAR`). Hit three Doubt and she folds her arms and makes you reset the board and play properly. Win by accident and she says `"good game."` in a tiny voice — you can call for best two out of three or mark the door frame anyway.

## Five matches as she grows up

1. **Age 6 (114 cm / 3'9"):** Booster cushion, pigtails, thinking tongue poking out, crayon sun on the fridge. Slow, wandering eyes and a wide-open left side.
2. **Age 9 (133 cm / 4'4"):** Booster cushion gone, gap-toothed grin, spelling test and horse drawing on the fridge. Faster eyes watching the corner.
3. **Age 13 (158 cm / 5'2"):** Hoodie and glowing smartphone, skate sticker and school photo beside the faded age-6 sun. Half looking at her phone, yet locks straight onto your jumps whenever she looks up.
4. **Age 17 (168 cm / 5'6"):** Cardigan, university brochure and polaroid on the fridge. No cover-up tricks and no Doubt meter — she plays strong 5-ply minimax checkers and you play for real.
5. **Age 22 (170 cm / 5'7"):** Golden-hour kitchen, wool coat and scarf, graduation photo on the fridge. Your hand shakes gently as you drag pieces. You play to win, and once she spots a winning jump of her own, her eyes linger on it, she lets out a soft familiar hum, and she moves something else instead. You can **Call her out** (`"You saw that jump."`) or **take the win** on the board — both endings are good ones.

## Her chair

After the first finished match her chair is pulled out. **Sit in her chair** is on the title card, on the door-frame sheet, and (on wide screens) the chair itself can be tapped beside the card. The camera swings round and the kitchen is seen from her side: a high table edge with her hands on it, biscuits the size of her head, and Grandpa or Grandma across the board. At 6 the board is seen at a low slant; at 9 and 13 she sits higher.

- **Playback:** a match another player won the right way (by losing it) runs move for move, with their hesitations, hums, sighs, spilled biscuits, squirrels, tea and invented rules, in the order and roughly the timing they happened. Matches of more than nine moves run a little faster. A sitting usually takes about a minute.
- **Three looks:** when they have finished a move, a ring runs down around their face. Tapping the face, the button or the space bar before her own hand moves says “You did that on purpose.” One look per move.
- **A fib** is a skipped jump, stopping halfway through a double jump, or walking into her capture when another piece or square was safe. Caught, they freeze, go pink and study the teapot while the jump lights up on the board. An honest move gets a hurt face and costs the look.
- **Watching them:** their eyes rest on a jump they are about to ignore, and they glance up afterwards more often when they fibbed (70% against 30%), so eyes are a hint and the board is the proof. The decoy square glows during a hum, biscuits roll over the board, and the squirrel runs past the window as the piece moves.
- **The choice:** the sheet lists every fib as caught, past you, or played after your looks ran out. Then you tell them or hug them and say “I won!” Both endings are warm.
- **The biscuit tin:** twelve ready-made matches in `public/tin.mjs` (made by `tools/tin.mjs`) are used when no unseen player match is waiting, or offline. The result sheet says which kind it was.

### Your matches, across the table

A match from ages 6, 9 or 13 that she won and that holds at least one fib is shared. Only the age, Grandpa or Grandma, the starting board, moves, tricks and pauses are stored: no names and no text. The server replays each one under the rules before keeping it. You never get your own match or one you have seen, and the least-watched come first.

When somebody has sat through one of your matches, a note in her handwriting appears under a fridge magnet and on the title card, for example “Three people sat in my chair. Two believed you. One saw you skip the jump on move 4 and didn’t say anything.” **See it from her side** replays that moment, and then your other fibs.

A fib earns a small **gold star** beside its pencil mark once two people have let it pass with a look still to spend and nobody has caught it. Stars stay, and show on saved frames and posters.

## The kitchen door frame

Every finished match adds a graphite pencil mark to the painted wooden door frame along the left side of the kitchen: her age, height, what she said afterwards, any cheeky scrawl, and small graphite doodles reflecting the tricks and cheats from that match. Tap the door frame anytime during play to peek at your progress.

After Match 5, the complete five-mark door frame renders as a keepsake poster (`720×1280`) that you can download as a PNG, copy as text, or revisit from **Saved door frames** (stored locally per player identity or guest). When connected to the server, the footer also shows the percentage of grandparents who took the win versus called her out at 22.

## Controls & accessibility

- Mouse drag, touch drag, or tap-piece-then-tap-square movement.
- Tap the window, biscuits plate, or door frame directly on the canvas, or use the table buttons.
- From her chair: tap the face, press the button, or press space to look up; **Get down** or `Escape` leaves.
- `M` toggles procedural Web Audio sound; `Escape` closes the door-frame peek or gallery overlay.

## Running and testing

`./run.sh` starts the dependency-free Node 22 server (`server.mjs`) in the foreground on `${HOST:-127.0.0.1}:${PORT:-8092}`. It serves `public/` with relative asset paths, `GET /health`, `GET /ws`, and `POST /internal/rename`.

Over WebSocket, `kitchen.mjs` tracks each childhood session, validates match marks, persists aggregate ending counts to `kitchen.json` outside the repository (`SLOP_KITCHEN_FILE` overrides the path), and reports Ballot progress: reaching Age 13 (3 pencil marks) grants a Vote (`three_pencil_marks`) and completing all 5 matches grants an Idea (`childhood_complete`), subject to Ballot cooldowns. The same file holds up to 400 shared matches (ten per player) with up to 99 sittings each; players are kept only as hashes, and older files without matches still open. `share`, `sit`, `verdict` and `notes` are the messages for her chair. What was caught is worked out on the server from the looks. A browser keeps its secret share ids, seen matches, stars and read notes in `localStorage` under `dontyoudare_chair`, so guests get notes too. Guests can play fully offline when the Ballot desk is unreachable.

- `node --test test/*.test.mjs` runs the checkers rules/AI/suspicion unit suite and the full in-process HTTP/WebSocket/Ballot/client integration test. `test/chair.test.mjs` covers match validation, fib-finding, playback, notes, stars and seating.
- `node tools/stills.mjs <dir> wide|phone|short` followed by `python3 tools/paint.py <dir>/*.json` renders desktop, phone, and door-frame scenes to PNG.
