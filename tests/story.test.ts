import test from 'node:test'
import assert from 'node:assert/strict'
import { restore, helpColleague } from '../src/progress'
import {
  readiness,
  story,
  relation,
  refuse,
  apologize,
  guide,
  remember,
} from '../src/story'
test('old saves receive onboarding and keep colleagues and decorations', () => {
  const s = restore('{"done":[0],"helped":[3]}')
  assert.equal(story(s).met, true)
  assert.equal(story(s).tutorial, 'pending')
  assert.equal(readiness(s), 10)
  assert.equal(relation(s, 3), 5)
  assert.equal(story(restore('[]')).met, false)
  assert.equal(readiness(restore('[0,1,2,3,4,5]')), 75)
  assert.equal(readiness(restore('[0,1,2,3,4,5,6]')), 100)
})
test('guidance follows the first order through installation and the finale', () => {
  const s = restore('[]')
  assert.match(guide(s, 0), /капибар/)
  s.active.push({ id: 0, since: 0 })
  assert.match(guide(s, -1), /монтаж/)
  assert.match(guide(restore('[0]'), 1), /венок/i)
  const end = restore('[0,1,2,3,4,5,6]')
  assert.match(guide(end, -1), /Итоги/)
})
test('declining is reversible and never grants a favour', () => {
  let s = restore('[]')
  refuse(s, 5)
  assert.equal(relation(s, 5), 1)
  s = restore(JSON.stringify(s))
  assert.equal(relation(s, 5), 1)
  apologize(s, 5)
  assert.equal(relation(s, 5), 3)
  assert.deepEqual(s.helped, [])
  helpColleague(s, 5)
  assert.equal(relation(s, 5), 5)
})

import { toggleSegment } from '../src/lights'
test('the three lamp switches allow a solution from every position', () => {
  for (let bits = 0; bits < 8; bits++) {
    const reachable = new Set([bits])
    for (const current of reachable)
      for (let i = 0; i < 3; i++) reachable.add(toggleSegment(current, i))
    assert.ok(reachable.has(7))
  }
})

import { ask, syncMail, readThread, peers } from '../src/mail'
test('no messages from strangers, including overnight, after tasks, or before meeting Lera', () => {
  const s = restore(
    '{"done":[0,1,2],"campaign":{"met":true,"elapsed":480000,"mail":[{"id":1,"day":27,"key":"timer","text":"spam"}]}}',
  )
  syncMail(s, s.done, true)
  assert.deepEqual(peers(s), [])
  remember(s, 5)
  syncMail(s)
  assert.deepEqual(peers(s), [5])
  remember(s, 0)
  syncMail(s)
  assert.deepEqual(peers(s), [0, 5])
  assert.equal(story(s).mail.filter((m) => m.id === 0).length, 1)
  readThread(s, 0)
  const copy = restore(JSON.stringify(s))
  syncMail(copy)
  assert.deepEqual(story(copy).mail, story(s).mail)
  assert.deepEqual(
    story(copy)
      .mail.filter((m) => !m.read)
      .map((m) => [m.id, m.key]),
    [
      [5, 'request'],
      [5, 'photo'],
    ],
  )
})
test('a favour unlocks a personal story once and a private morning follow-up', () => {
  const s = restore('[]')
  remember(s, 1)
  syncMail(s)
  ask(s, 1)
  assert.equal(story(s).mail.length, 1)
  helpColleague(s, 1)
  syncMail(s)
  ask(s, 1)
  ask(s, 1)
  story(s).elapsed = 480000
  syncMail(s, [], true)
  syncMail(s, [], true)
  assert.deepEqual(
    story(s).mail.map((m) => m.key),
    ['request', 'thanks', 'ask', 'story', 'test'],
  )
})
