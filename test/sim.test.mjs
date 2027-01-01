// Unit tests for Snowmelt river physics, valley tradeoffs, flotsam carry/beaching,
// rock pooling & over-spill, and shared valley landscape evolution.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEA_Y, initialValley, evolveValley, bedAt, encodeBeds, decodeBeds,
} from '../public/valley.mjs';
import {
  DT, createRun, stepRun, replayTape, summarizeRun, quantizeLean,
} from '../public/sim.mjs';

// Gentle proportional steering helper to aim the river smoothly toward a sequence of waypoints.
function steerToWaypoints(valley, waypoints, maxLean = 0.72) {
  const sim = createRun(valley);
  const tape = [];
  let wpIdx = 0;

  while (!sim.finished && sim.tick < 30 * 210) {
    while (wpIdx < waypoints.length && sim.y > waypoints[wpIdx][1] + 25) wpIdx++;
    let lean = 0;
    if (wpIdx < waypoints.length) {
      const targetX = waypoints[wpIdx][0];
      const err = targetX - (sim.x + sim.vx * 0.45);
      lean = Math.max(-maxLean, Math.min(maxLean, err / 135));
    }
    const q = quantizeLean(lean);
    const last = tape[tape.length - 1];
    if (last && last[1] === q) last[0] += 1;
    else tape.push([1, q]);
    stepRun(sim, q);
  }
  return { sim, tape };
}

test('river flows downhill from snowflake to sea in about two minutes and replays deterministically', () => {
  const valley = initialValley();
  const { sim, tape } = steerToWaypoints(valley, [[600, SEA_Y]]);
  const sum = summarizeRun(sim);
  assert.equal(sum.finished, true);
  assert.ok(sum.seconds >= 55 && sum.seconds <= 160, 'expected ~2 min run, got ' + sum.seconds + 's');
  assert.ok(sim.trail.length > 200);

  // Exact bit-for-bit deterministic replay from compact RLE tape
  const replayed = replayTape(valley, tape);
  assert.equal(replayed.tick, sim.tick);
  assert.equal(replayed.x, sim.x);
  assert.equal(replayed.y, sim.y);
  assert.deepEqual(summarizeRun(replayed), sum);
});

test('sleeping sheep blocks a tiny drip, while swallowing trickles grows volume and lets you nudge sheep', () => {
  const valley = initialValley();
  // Head straight for first sleeping sheep at (612, 530) without taking trickles
  const tiny = createRun(valley);
  let blocked = false;
  for (let i = 0; i < 450 && tiny.y < 600; i++) {
    const lean = Math.max(-1, Math.min(1, (612 - tiny.x) / 60));
    stepRun(tiny, lean);
    if (tiny.events.some((e) => e.type === 'sheep_block')) blocked = true;
  }
  assert.equal(blocked, true, 'tiny drip should be blocked by sleeping sheep');

  // Now swallow trickles first so volume > 2.25 and nudge the second/third sheep
  const { sim } = steerToWaypoints(valley, [
    [530, 420], // trickle 1 (+0.95 -> 1.95)
    [690, 660], // trickle 2 (+1.05 -> 3.00)
    [665, 1170], // sheep 3
  ], 1.0);
  assert.ok(sim.volume >= 2.5);
  assert.equal(sim.sheep[2].nudged, true, 'larger brook should gently nudge sheep aside');
});

test('hitting a rock head-on pools water behind it until spilling over the top', () => {
  const valley = initialValley();
  // Aim directly at rock r1 (565, 740)
  const sim = createRun(valley);
  let sawPool = false;
  let sawSpill = false;
  for (let i = 0; i < 700 && sim.y < 900; i++) {
    const lean = Math.max(-1, Math.min(1, (565 - sim.x) / 45));
    stepRun(sim, lean);
    if (sim.pooling > 0.2) sawPool = true;
    if (sim.events.some((e) => e.type === 'spill')) sawSpill = true;
  }
  assert.equal(sawPool, true, 'water should pool behind rock');
  assert.equal(sawSpill, true, 'water should spill over top of rock once full');
  assert.ok(sim.pools.length >= 1, 'spill leaves a visible pool');
});

test('landmarks and flotsam: gentle steering carries treasures to sea, violent whipping beaches them', () => {
  const valley = initialValley();
  // Gentle route visiting boot, goose, field, fisherman, mill, frogs, piano, waterfall
  const { sim } = steerToWaypoints(valley, [
    [530, 420],   // trickle 1
    [690, 660],   // trickle 2
    [645, 920],   // boot
    [470, 1050],  // trickle 3
    [525, 1710],  // furious goose
    [345, 2380],  // farmer's field
    [625, 2910],  // fisherman in boat
    [705, 3040],  // trickle 8
    [845, 3200],  // dry watermill
    [690, 3920],  // trickle 10
    [730, 4410],  // piano
    [830, 4680],  // trickle 12 (spares village at 595!)
    [685, 5680],  // waterfall cliff
    [650, SEA_Y], // sea
  ]);
  const sum = summarizeRun(sim);
  assert.equal(sum.finished, true);
  assert.ok(sum.landmarks.length >= 2, 'should awaken at least 2 landmarks, got: ' + sum.landmarks.join(','));
  assert.ok(sum.flotsam.length >= 2, 'should carry at least 2 treasures to sea, got: ' + sum.flotsam.join(','));
  assert.equal(sum.earnsVote, true);
  assert.equal(sum.earnsProposal, true);

  // Now pick up the boot and violently whip left/right repeatedly -> should lose it on the bank!
  const rough = createRun(valley);
  let pickedBoot = false;
  let beachedAny = false;
  for (let i = 0; i < 1200 && !rough.finished; i++) {
    let lean = 0;
    if (!pickedBoot) {
      lean = Math.max(-1, Math.min(1, (645 - rough.x) / 50));
    } else {
      // Sharp hard bends held long enough to sling the boot onto the outer bank
      lean = (Math.floor(i / 35) % 2 === 0) ? 1 : -1;
    }
    stepRun(rough, lean);
    if (rough.events.some((e) => e.type === 'pickup' && e.kind === 'boot')) pickedBoot = true;
    if (rough.events.some((e) => e.type === 'beach')) beachedAny = true;
  }
  assert.equal(pickedBoot, true);
  assert.equal(beachedAny, true, 'sharp whipping bends should beach carried flotsam on the bank');
});

test('mighty torrent can uproot and move the red barn', () => {
  const valley = initialValley();
  // Swallow lots of trickles to build massive volume >= 7.2 before the red barn at (435, 5280)
  const { sim } = steerToWaypoints(valley, [
    [530, 420],
    [690, 660],
    [470, 1050],
    [750, 1480],
    [560, 1820],
    [775, 2240],
    [390, 2660],
    [705, 3040],
    [465, 3500],
    [690, 3920],
    [375, 4540],
    [435, 5280], // Red barn!
    [500, SEA_Y],
  ]);
  const barn = sim.flotsam.find((f) => f.kind === 'barn');
  assert.ok(sim.maxVol >= 7.2, 'expected mighty volume >= 7.2, got ' + sim.maxVol);
  assert.ok(barn.state === 'floating' || barn.state === 'sea' || barn.state === 'beached', 'mighty river should uproot the barn, state was ' + barn.state);
});

test('shared valley evolves: beds deepen into canyons, bridges get old river names, villages drift, oxbows form', () => {
  const valley = initialValley();
  const startVillageX = valley.villages[1].x;

  // Run 5 rivers down the right-hand side -> should carve a canyon and spawn a named bridge!
  for (let i = 0; i < 5; i++) {
    const { sim } = steerToWaypoints(valley, [[820, 2400], [840, 4780], [800, SEA_Y]]);
    evolveValley(valley, {
      spine: sim.trail,
      riverName: i === 0 ? 'SILVER GOOSE' : 'CANYON RUN ' + i,
      playerName: 'PIP',
      playerId: 'p1',
      summary: summarizeRun(sim),
    });
  }

  const deep = bedAt(valley.beds, 840, 4780);
  assert.ok(deep >= 60, 'repeated runs should deepen bed into canyon (>= 60), got ' + deep);
  assert.ok(valley.bridges.some((b) => Math.abs(b.x - 840) < 130 && b.riverName), 'bridge should appear on established crossing');
  assert.ok(valley.villages[1].x > startVillageX, 'village should drift toward the water over time');

  // Now run a new river down the far LEFT side -> bypassed deep right bend should turn into an oxbow lake!
  const beforeOxbows = valley.oxbows.length;
  const { sim: leftSim } = steerToWaypoints(valley, [[280, 2400], [280, 4780], [320, SEA_Y]]);
  evolveValley(valley, {
    spine: leftSim.trail,
    riverName: 'LEFT MEANDER',
    playerName: 'ZED',
    playerId: 'p2',
    summary: summarizeRun(leftSim),
  });
  assert.ok(valley.oxbows.length > beforeOxbows, 'abandoned bend should become an oxbow duck lake');

  // Base64 bed encoding round-trip
  const rt = decodeBeds(encodeBeds(valley.beds));
  assert.deepEqual(Array.from(rt), valley.beds);
});
