import { test } from 'node:test'
import assert from 'node:assert/strict'
import { routine } from '../src/crowd'
import { windowLights, earnedTitles, cast } from '../src/souvenirs'
test('a passer can stop and turn to camera before walking away', () => {
  assert.equal(routine('walk', -1).pose, 'walk')
  assert.equal(routine('walk', 560).pose, 'front')
  assert(routine('walk', 560).still)
  assert.equal(routine('walk', 2500).pose, 'walk')
})
test('on the night plate the heart stays between floor bands below the rink', () => {
  const windows = windowLights()
  assert.equal(new Set(windows.map((w) => w.row)).size, 7)
  const bands = [440, 497, 543, 589, 635, 681, 728, 775]
  for (const { x, y, width, height, row } of windows) {
    const shift = (x - 1000) * 0.096
    assert(x >= 841 && x + width <= 1190)
    assert(
      y > bands[row] + shift + 4 && y + height < bands[row + 1] + shift - 4,
    )
    if (x >= 1040) assert(y > 449)
  }
})
test('titles are awarded only for completed goals', () => {
  assert.equal(new Set(cast.map((c) => c[0])).size, 20)
  assert.deepEqual(earnedTitles({}), [])
  assert.deepEqual(earnedTitles({ office: true }), ['Главный по празднику'])
  assert.deepEqual(
    earnedTitles({
      office: true,
      team: true,
      capy: true,
      anton: true,
      all: true,
    }),
    [
      'Главный по празднику',
      'Сердце Т-команды',
      'Лучший друг капибары',
      'Почётный разработчик',
      'Новогодний волшебник',
    ],
  )
})
