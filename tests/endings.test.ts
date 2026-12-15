import { test } from 'node:test'
import assert from 'node:assert/strict'
import { restore, helpColleague, specialEnding } from '../src/progress'
import { cast } from '../src/souvenirs'
import { jobs } from '../src/rules'
const done = jobs.map((_, i) => i)
test('old saves keep the basic card until each distinct colleague is helped', () => {
  let s = restore(JSON.stringify(done))
  assert.deepEqual(s.helped, [])
  assert(!specialEnding(s))
  for (let id = 0; id < cast.length - 1; id++) {
    assert(helpColleague(s, id))
    assert(!helpColleague(s, id))
  }
  assert(!specialEnding(s))
  assert(!helpColleague(s, 20))
  assert(!helpColleague(s, -1))
  assert(helpColleague(s, 19))
  s = restore(JSON.stringify(s))
  assert(specialEnding(s))
  s.done.pop()
  assert(!specialEnding(s))
})
test('invalid, repeated or out-of-range ids never unlock the heart', () => {
  const s = restore(
    JSON.stringify({
      done,
      helped: [...Array(20).fill(0), 1.5, 300, -2, null, '1'],
    }),
  )
  assert.deepEqual(s.helped, [0])
  assert(!specialEnding(s))
})
