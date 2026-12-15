import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SnowLane } from '../src/clearance'
test('a shovel clears only its path, throws its load and the path slowly fills', () => {
  const lane = new SnowLane()
  let t = 1000
  for (; t <= 3300; t += 50) lane.tick(50, t)
  assert(lane.load > 0)
  assert(lane.remaining(90, 0, t) < 0.08)
  assert.equal(lane.remaining(600, 0, t), 1)
  assert.equal(lane.remaining(90, 1, t), 1)
  assert.equal(lane.piles.length, 0)
  for (; t <= 5600; t += 50) lane.tick(50, t)
  assert.equal(lane.piles.length, 1)
  assert(lane.piles[0].mass > 0)
  assert(lane.remaining(90, 0, t + 14000) > 0.2)
  assert.equal(lane.remaining(90, 0, t + 60000), 1)
})
test('on return the worker clears the other lane', () => {
  const lane = new SnowLane()
  for (let t = 0; t < 40000; t += 50) lane.tick(50, t)
  assert(lane.remaining(1450, 1, 40000) < 0.6)
  assert.equal(lane.remaining(20, 1, 40000), 1)
})
