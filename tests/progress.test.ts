import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  start,
  finish,
  available,
  near,
  clock,
  restore,
  unlocked,
  portion,
} from '../src/progress'
import { jobs } from '../src/rules'
test('interact only on foot nearby', () => {
  assert(!near(0, 'front', 768, 770))
  assert(near(0, 'front', 1190, 730))
  assert(!near(0, 'rear', 1190, 730))
})
test('materials up front, pay once on completion including offline progress', () => {
  const state = { done: [] as number[], active: [], helped: [] }
  assert(!start(state, 6, 0))
  assert(start(state, 0, 5000))
  assert.equal(available(state), 200)
  assert(!start(state, 0, 6000))
  const later = JSON.parse(JSON.stringify(state))
  assert.deepEqual(finish(later, 5000 + jobs[0].seconds * 1000 - 1), [])
  assert.deepEqual(finish(later, 5000 + jobs[0].seconds * 1000), [0])
  assert.deepEqual(finish(later, 10000000), [])
  assert.equal(available(later), 400)
})
test('clock rush hour at start, quieter at midday', () => {
  assert(clock(0).rush)
  assert(!clock((3600 * 4 * 1000) / 180).rush)
})
test('parallel work survives a reload, pays in deadline order and unlocks the crew', () => {
  const state = restore('[0]')
  assert(start(state, 3, 2000))
  assert(start(state, 1, 2100))
  assert.equal(available(state), 0)
  assert(!start(state, 2, 2200))
  assert(!unlocked(state, 6))
  const later = restore(JSON.stringify(state))
  assert.equal(portion(later.active[0], 8000), 0.5)
  assert.deepEqual(finish(later, 21000), [1, 3])
  assert(unlocked(later, 6))
  assert(start(later, 6, 22000))
  assert.equal(portion(later.active[0], 67000), 1)
  assert.deepEqual(finish(later, 67000), [6])
  assert.deepEqual(finish(later, 67001), [])
})
test('evening commute, midnight and the next day', () => {
  assert.equal(clock(200000).phase, 'Вечер')
  assert(clock(200000).rush)
  assert.equal(clock(320000).time, '00:00')
  assert.equal(clock(320000).phase, 'Ночь')
  assert.deepEqual(clock(480000), clock(0))
})
