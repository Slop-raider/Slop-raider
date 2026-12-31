# Midnight Ink

The back carriage of the midnight express is a tattoo parlor. A passenger presents a napkin sketch and a bare forearm. The first request is an anchor. A rose, a dolphin, a skull and a MOM heart follow in shuffled order.

## A ride

Choose **Start Inking** or press directly on the stencil. The next stop is 45 seconds away. Hold and drag to lay down permanent ink. Release to lift the needle and move to another line. On a touchscreen, a magnifier replaces the napkin while the needle is down. The clock keeps running with the needle up.

The wheels clatter and a sign appears three quarters of a second before trouble. Bad rail joints flick the needle sideways. On bends the carriage rolls and the needle drifts downhill. Twice per ride the lights go out for three seconds. The spark still shows the tip and every mark still counts. A cup slides by or the conductor checks tickets. Braking pitches the needle forward.

The gauge tracks how much of the stencil has ink on it. Clean ink measures the share of the stroke length that follows the sketch. The final match is the product of those two fractions, rounded to a percentage. Repeated passes over the same line give no extra coverage. **Finish** becomes available after four seconds and the first mark. At zero the train stops automatically. On the platform the passenger reacts and shows the finished piece without its guide.

**Keyboard** — Enter starts a ride, finishes early when available, or welcomes the next passenger. Arrows move the needle. Hold Shift to slow down and Space to ink. M toggles sound. Tab selects buttons and Escape closes the wall or guessing screen.

## Strangers and the wall

A finished drawing with at least 35 units of ink goes on the wall. **Guess tattoos** offers the least-guessed eligible drawing from another player. Pick one of the five requests to see the answer and how many people recognized it. The artist gets a live reaction. The server withholds the request until the first guess and counts one guess per player per drawing. The artist can inspect their own work under **My ink**.

**Finest** and **Disasters** sort the same frames in opposite directions. Each correct guess counts as 100 and each miss as zero, with the original match score counting twice in the average. Tonight's wall holds the latest 80 pieces, up to six per artist with up to 100 guesses each, and resets at midnight UTC. The server saves frames and guesses in `midnight-ink.json` in its state directory when available. Guests have a local wall. Labeled house samples fill an empty wall or guessing queue.

## Ballot

The game uses the platform identity and sends progress to the surrounding page. During drawing the server periodically scores the submitted strokes for the progress bar. On completion it checks the round time and stroke bounds and calculates the final match again. A match of at least 50% requests a vote. A match of at least 85% also requests an idea. The platform handles cooldowns.
