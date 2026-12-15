import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  routine,
  crowdSize,
  rinkSize,
  type Activity,
  schedule,
} from '../src/crowd'
import { clock } from '../src/progress'
test('a commuter stops, uses the right device and walks on', () => {
  for (const act of ['phone', 'work', 'debug', 'slip'] as Activity[]) {
    const poses = new Set<string>()
    for (let ms = 0; ms < 8000; ms += 40) {
      const f = routine(act, ms)
      poses.add(f.pose)
      if (f.angry) assert(act === 'debug' && f.pose.startsWith('type'))
      if (f.swear) assert.equal(act, 'slip')
      if (f.pose !== 'walk') assert(f.still)
    }
    assert.equal(poses.has('phone'), act === 'phone')
    assert.equal(poses.has('type'), act === 'work' || act === 'debug')
    assert.equal(poses.has('fall'), act === 'slip')
    assert(!routine(act, 8000).still)
  }
  assert(routine('debug', 3000).angry)
  assert(routine('slip', 950).swear)
})
test('commute and rink vary by hour', () => {
  for (const fn of [crowdSize, rinkSize]) {
    const count = (h: number) => fn(clock(((h + 16) % 24) * 20000))
    assert(count(8) > count(14))
    assert(count(19) > count(14))
    assert(count(14) > count(2))
  }
})
test('different passers carry the devices they use', () => {
  for (let lap = 0; lap < 20; lap++)
    for (let n = 0; n < 7; n++) {
      const p = schedule(n, lap, 0.27)
      assert.equal(
        p.laptop,
        p.act === 'work' || p.act === 'debug' || p.act === 'carry',
      )
      assert(p.stop > 300 && p.stop < 1236)
    }
})
