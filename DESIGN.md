# Slop Raider: loop it and it's yours

A live land grab for everybody on the site at once. Leave your patch, drag a tail around something and come home: everything inside the loop is yours. Land, coins, slimes, chests, rivals and the Slop King. If anybody touches your tail while you are out, you are splatted.

This describes the game as it is now. Anything in it can change.

## How it works now

- One control (a direction) and one idea (the loop).
- Play starts at once: one island that never stops, with bots up to 12 blobs. Bots are always marked as such and leave when people come. At most 18 people share an island, then a second one opens.
- Your own tail never hurts you. A newcomer and their patch are safe for 5 seconds.
- A loop only fills what that very tail closed in, so nobody is swallowed by a loop elsewhere.
- Chests hold one of three things: Hot Sauce (faster, 9 s), a bubble (your tail can't be cut, 12 s) or a big splash of land.
- A volcano, a lost duckling, a hermit crab, a sleeping cannon, a sneaky raccoon, a tiny artist and a giant beach ball take turns. Only one appears at once. After 3 seconds of peace the cannon gets a turn if due, then whoever has waited longest. On an island of bots a cannon comes about every 108 seconds and each of the others about every three minutes (medians, `node tools/events.mjs`).
- A volcano comes about once a minute at most: 5 seconds of smoke, then 40 seconds to loop it (looping the smoke counts, too). It rains ten splats of land for whoever does, about 1.5% of the island, near and far. Falling slop takes land from rivals, but never their last bit, never a newcomer's patch, and nobody gets splatted by it. Bots only go once it is up, so people have a head start.
- A lost duckling sits on free sand about once every 90 seconds (never at the same time as a volcano or a hermit crab), with a small "peep!" bubble. Loop it and its giant mum lands on your patch with a huge QUACK, shows a dotted line for 1 second, then waddles straight across the island in your walking direction for about 6 seconds. Each big webbed footprint becomes land in your color (never taking a newcomer's patch or anybody's last bit). Rivals whose tails she steps on are splatted with credit to you; safe players get a gentle bump; bumping the Slop King sits him dizzy for 5 seconds. At the beach she scoops up her duckling, gives a wink, and dives into the sea with an enormous splash. Your own tail ducklings salute as she walks past.
- A nervous hermit crab shuffles across the island about once every 75 seconds (one at a time, never together with a volcano or a lost duckling), carrying a teapot, a boot or a tiny castle on its back and showing a "knock knock" bubble. Now and then it stops to peek out of its window. Close your loop around it and the house pops off with a loud "plop!" onto your blob (only your eyes peek out and your hat sits on the roof), while the bright pink embarrassed crab covers itself with its claws, squeaks "don't look!" and runs for the sea. The house saves you once: if a rival cuts your tail (or loops you while you still have land), the house shatters instead of you, your tail snaps back and you land safely at home (keeping your land and life, losing the loop); whoever breaks it gets 5 coins. The house lasts up to 40 seconds, wobbling in the last 5 before the crab scurries up and takes it back. Bots wait 3 seconds before going for it.
- A fat little cannon snores in the sand about every 108 seconds, for 45 seconds. Loop it (any fresh land under it counts, as with the volcano) and it swallows you. For 2 seconds a dotted arc shows everybody where you will land, up to 46 steps away and never in the sea. Any direction aims it; hands off, and it picks a good spot itself. Then BOOM: nobody can touch you in the cannon or in the air, even if they take all your land, and you touch nobody. You land in a round puddle of 1% of the island, which is home like any other land.
- Under that splash rivals are bounced to its edge: they lose their loop, not their life. Whoever only has their tail there is cut, with credit for you (a bubble or a house helps, as always). It takes no newcomer's patch and leaves everybody their last 12 cells. The Slop King is put down dizzy just outside the puddle for 5 seconds, because on your own land you couldn't loop him. Bots wait 3 seconds before going for the cannon.
- The ducklings that hop into the barrel, pile up on your head and miss are only in your own browser, like the parade.
- A tiny masked raccoon tiptoes onto free sand about every 80 seconds (taking turns with the volcano, lost duckling, hermit crab and sleeping cannon), dragging an empty sack, glancing around nervously and showing a "psst!" bubble. Loop it and it gives a cheeky salute, pulls its mask down and sprints straight for the leader's border. There it scoops up a big bite of their patch (never their last bit or a newcomer's patch), stuffs it into its sack (swelling up in your color) and bolts back toward your nearest land. If it makes it home, it dumps the sack with a happy chitter: the stolen chunk splatters onto your border as fresh land, plus 15 bonus coins. The leader—or any rival—can chase it down on the way back: touch it and it squeaks, drops a small splash of land for whoever caught it, and scurries off into the sea. If you are already the leader when you loop it, it shrugs and robs second place instead, and your ducklings wear tiny bandit masks until the heist is over. Bots wait 3 seconds before going for it.
- A mouse in a beret paints the sea. Loop the mouse and it dips its brush in your color. Everyone sees your turns on a canvas across the island for up to 8 seconds. Close your next loop in time and the mouse prints a half-width, half-height copy of the new land at the canvas. You can start and finish loops there. The paw print lasts 15 seconds and the land stays until someone takes it or you splat.
- The first rival to loop the canvas gets the copy in their color when you finish. The print starts at the nearest fresh cell if the thief already owns the sand at the easel. If the thief splats, the painting is up for grabs again. If the painter splats or time runs out, the painting disappears. The print spares newcomers and each rival’s last 12 cells, and never splats anyone or loops the King.
- A giant striped beach ball bounces onto the sand with a "boing?" bubble and wobbles there for 45 seconds, then blows out to sea. Loop it (any fresh land under it counts, as with the volcano) and your blob headbutts it: it turns your color and flies off the way you are walking, at a bit over twice walking speed, for 8 seconds. It hops about every 14 steps and ricochets off the shoreline, never so flat that it would roll along the beach.
- Every bounce stamps a small round splash of your land, and the last one is a BANG with a splash of 0.7% of the island and confetti. Undisturbed, a ball is worth about 2 to 3% of the island on free sand. It takes no newcomer's patch and leaves everybody their last 12 cells.
- A ball that rolls over a rival's tail cuts it, with credit to whoever owns the ball at that moment. A bubble or a house helps, as always.
- Walk into the flying ball head-on and it is yours: your color, your direction, a fresh 8 seconds. A ball that comes past from behind doesn't count. Dots and a ring show everybody where it comes down next, so that they can get in front of it. A rally lasts 30 seconds at most, so that the next event gets its turn. Heading your own ball turns it, but gives no extra time.
- If its owner is splatted, the ball flies on as nobody's: it takes no land and cuts no tails until somebody heads it.
- The ducklings of the owner stay beside the loop to watch the ball instead of diving into the land, and hop with every bounce. On the next trip they hop in the parade. This is only in your own browser.
- Bots wait 3 seconds before going for the ball, dodge its path with their tails, and about half of those near the next bounce try a header: about 1.3 steals per ball on an island of bots.
- Whoever is splatted leaves a grumpy ghost with their hat on, for 20 seconds. Loop it (any fresh land under it counts, as with the volcano) and it haunts the killer for 8 seconds: a thin trail of the ground they tread on their own land becomes the looper's. Away from home it does nothing. Your own ghost haunts for 12 seconds, and your ducklings wear sheets until it ends. It never takes the last bit or a newcomer's patch, and splats nobody.
- A trail can't be won back by walking over it while the haunting lasts, or staying home would cost nothing. Afterwards it is land like any other.
- With nobody to haunt (the killer is gone, was the King or the mum, or is the one who loops it) the ghost bursts into a splash of land.
- At most three ghosts. A person's always appears and pops the oldest. A bot only leaves one when there is room, because bots are splatted every 6 seconds and would chase a person's ghost away before they can get to it. For the same reason you start again about 20 steps from your own ghost.
- Coins only buy hats, and hats only look good.
- The star marks the biggest patch. Loop the Slop King for 60 coins and his crown. Until he whistles it back 35 seconds later, the wearer gets bows from their ducklings and extra attention from nearby bots. Splat the wearer to take the crown and 25 bonus coins on top of the usual 10. Transfers keep the original deadline and give no ballot credit. If the wearer leaves or has no surviving killer, the King keeps the crown for his return.

## Ballot

Own 5% of the island → Vote. Loop the Slop King → Idea. Both count only on the server's own islands, once per life. The platform keeps the cooldowns.

## How it fits together

- `public/world.mjs` rules, `public/bot.mjs` bots, `public/arena.mjs` one live island. No sockets in there, so the browser can run an island itself when the server is away (no rewards then).
- `hall.mjs` who is on which island, invite links, today's best (in memory, so it also starts again after a deploy). `server.mjs` HTTP, sockets and the platform.
- `public/link.mjs` the browser's copy. It walks ahead with the same `stride()` as the server. A step is a direction, or null for hands off: that is how the cannon knows that nobody is aiming.
- `public/look.mjs`, `view.mjs`, `hud.mjs`, `ducks.mjs`, `ghosts.mjs`, `crab.mjs`, `cannon.mjs`, `raccoon.mjs`, `artist.mjs`, `ball.mjs` drawing, `public/app.mjs` everything else.

- The beach ball is a chain of hops. The server only tells where each one starts and ends and when (`ballhop`), and the browser works out the rest (`bouncing()` in `link.mjs`). So the ball costs no news in between, and every bounce is in the same place for everybody.

## Fast on a phone

- What looks the same in the next frame is a picture, not paths. `ground.mjs` keeps the sand and all land as one picture a bit bigger than the screen, painted again about three times a second. `stamp.mjs` keeps words, coins, slimes, chests, ducks and the crown (`stamp`), and buttons, the table and the map (`Plate`). Only blobs, tails and effects are drawn afresh.
- Something that changes every frame in a key paints a new picture each time. Words that swell or move use `grow` in `text()`.
- During a shot the camera moves back. The pictures keep the size they have in normal play (`fine` in `view.mjs`) and the ground is stretched from one rough picture, or every step of the zoom would paint a whole new set.
- `pace.mjs` takes away pixels and flying drops when frames are slow, gives them back later, and leaves a phone alone if fewer pixels don't help (battery savers allow 30 frames). Phones draw at most 60 frames a second.
- On a 390x844 phone a frame of play went from about 490 paints and 16,600 pieces of path to about 180 and 150. `test/speed.test.mjs` guards that. These are counts from the pretend browser: nobody has timed it on a real phone yet.

## Checking

- `node --test test/*.test.mjs`. About a minute of work, so `--test-concurrency=2` helps on two cores.
- `node tools/crowd.mjs 120 60 30` puts 120 players and 60 watchers on the real server. Last time: nobody dropped, news every 65 ms (99% within 92 ms), a third of one core.
- `tools/page.mjs` runs the real app without a browser, and `tools/paint.py` paints what it drew with Cairo.
- On an island of bots a volcano is mostly looped 5 to 20 seconds after it rises, and hardly ever left to burp.
- On an island of bots there are two ghosts at any time, half of them get looped, and a haunting mostly takes 0.1 to 0.3% of the island.
- Bots reach 5% after 47 s (median) and live for 36 s. They are not people.
