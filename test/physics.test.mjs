import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, ITEM_ORDER, buildBodyGeometry } from '../public/items.mjs';
import {
  PEDESTAL_H,
  analyzeStructure,
  createBody,
  measureTower,
  setActiveZone,
  stepPhysics,
} from '../public/physics.mjs';

test('all 13 items have valid CCW convex hulls and physical traits', () => {
  const allIds = ['stone', ...ITEM_ORDER];
  assert.equal(allIds.length, 13);
  for (const id of allIds) {
    const spec = ITEMS[id];
    assert.ok(spec, 'missing item ' + id);
    assert.ok(spec.verts.length >= 4, id + ' needs >= 4 verts');
    assert.ok(spec.mass > 0 && spec.friction > 0);
    // Verify strictly CCW convex winding
    const n = spec.verts.length;
    for (let i = 0; i < n; i++) {
      const a = spec.verts[i];
      const b = spec.verts[(i + 1) % n];
      const c = spec.verts[(i + 2) % n];
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      assert.ok(cross > 0, `${id} vertex ${i} not strictly CCW convex (${cross})`);
    }
    // Planked & glued geometry stays strictly convex and increases grip
    const planked = buildBodyGeometry(id, { planked: true });
    assert.ok(planked.friction >= 0.78);
    assert.ok(planked.verts.length >= 4);
    const glued = buildBodyGeometry(id, { glued: true });
    assert.ok(glued.friction >= 1.2);
  }
});

test('sleeping cow slides on sloped cheese while glue holds it in place', () => {
  function runCowOnCheese(glued) {
    const cheese = createBody({ id: 1, type: 'cheese', x: 0, y: PEDESTAL_H + 0.6 });
    for (let i = 0; i < 90; i++) stepPhysics([cheese], 1 / 60);
    const cow = createBody({ id: 2, type: 'cow', x: 0, y: cheese.aabb.maxY + 0.65, glued });
    const bodies = [cheese, cow];
    for (let i = 0; i < 240; i++) stepPhysics(bodies, 1 / 60);
    return cow.x;
  }
  const ungluedX = runCowOnCheese(false);
  const gluedX = runCowOnCheese(true);
  assert.ok(Math.abs(ungluedX) > Math.abs(gluedX) + 0.35, `expected unglued cow (${ungluedX}) to slide further than glued (${gluedX})`);
});

test('tall 16-item tower stacks cleanly and detects structural stress when overloaded off-center', () => {
  const stack = [];
  const types = ['stone', 'sofa', 'bookshelf', 'suitcase', 'bathtub', 'sofa', 'bookshelf', 'suitcase'];
  let topY = PEDESTAL_H;
  for (let i = 0; i < 16; i++) {
    const type = types[i % types.length];
    const b = createBody({ id: i + 1, type, x: (i % 2 === 0 ? 0.05 : -0.05), y: topY + 1.0 });
    stack.push(b);
    for (let t = 0; t < 120; t++) stepPhysics(stack, 1 / 60);
    for (const o of stack) { o.vx = 0; o.vy = 0; o.va = 0; }
    setActiveZone(stack);
    topY = measureTower(stack).topY;
  }
  const metrics = measureTower(stack);
  assert.ok(metrics.heightMetres > 18, 'expected tall stack > 18m, got ' + metrics.heightMetres);
  const balanced = analyzeStructure(stack);
  assert.ok(balanced.maxStress < 0.5, 'balanced stack should have low stress, got ' + balanced.maxStress);

  // Add a heavy piano way off to the right side -> high stress!
  const lopsided = [...stack, createBody({ id: 99, type: 'piano', x: 3.4, y: topY + 0.8 })];
  const stressed = analyzeStructure(lopsided);
  assert.ok(stressed.maxStress > balanced.maxStress + 0.3, 'lopsided piano should spike tower stress');
});
