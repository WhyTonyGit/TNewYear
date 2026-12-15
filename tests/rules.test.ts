import { test } from 'node:test'
import assert from 'node:assert/strict'
import { around, reverse, settle, jobs, canStand } from '../src/rules'
test('round trip in either direction and from a reversed view', () => {
  for (const dir of [-1, 1]) {
    let v = 'front'
    for (let i = 0; i < 5; i++) v = around(v, dir)
    assert.equal(v, 'front')
    assert.equal(around(reverse('front'), dir), around('front', -dir))
    assert.equal(around('rear', dir), dir === 1 ? 'west' : 'east')
  }
})
test('unobstructed lengthwise path, central arch, benches and facade', () => {
  for (const view of ['front', 'rear', 'west', 'east', 'brick', 'fence']) {
    for (let i = 40; i < 1500; i += 15) assert.ok(canStand(view, i, 780))
  }
  assert.ok(canStand('front', 765, 472))
  assert.ok(!canStand('front', 250, 472))
  assert.ok(!canStand('rear', 360, 690))
})
test('first purchase, no duplicate, affordable subsequent jobs', () => {
  assert.deepEqual(settle([0]), { money: 400, fame: 10, level: 1 })
  assert.deepEqual(settle([0, 0]), settle([0]))
  const ids: number[] = []
  for (const [i, j] of jobs.entries()) {
    assert.ok(settle(ids).money >= j.cost)
    ids.push(i)
  }
  assert.equal(settle(ids).fame, 225)
})
test('carousel is on the far side of the right tower, beyond the fir', () => {
  const ride = jobs[5]
  assert.equal(ride.view, around('front', 1))
  assert.equal(jobs[2].view, ride.view)
  assert.ok(ride.at > jobs[2].at)
  assert.ok(canStand('west', 442, 651))
  assert.ok(!canStand(ride.view, ride.at, 651))
  assert.ok(canStand(ride.view, ride.at, 730))
})
