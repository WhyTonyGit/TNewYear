import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 720 },
    hasTouch: true,
  })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  const shot = async (n) =>
    p.screenshot({ path: '/tmp/tspace-' + n + '.jpg', quality: 94 })
  const save = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('tspace.walk.1')))
  await p.goto(pathToFileURL(resolve('dist/index.html')).href)
  await p.waitForSelector('#play')
  await p.keyboard.press('d')
  await p.keyboard.press('e')
  assert.equal(await p.locator('#game canvas').count(), 0)
  assert.equal(await save(), null)
  await p.click('#options')
  await p.locator('#steps').press('Home')
  await p.click('dialog .primary')
  await p.reload()
  await p.click('#options')
  assert.equal(await p.inputValue('#steps'), '0')
  await p.locator('#steps').press('End')
  await p.click('dialog .primary')
  await p.waitForTimeout(300)
  await shot('menu')
  await p.click('#play')
  await p.fill('#nickname', 'Аня')
  await p.keyboard.press('Enter')

  await p.waitForSelector('.replies button:nth-child(4)')
  assert.match(await p.textContent('.speech'), /Аня/)
  assert.equal(await p.locator('#game canvas').count(), 0)
  await shot('lera')
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [667, 375],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height })
    const bounds = await p
      .locator('.speech')
      .evaluate((e) => [
        e.scrollWidth - e.clientWidth,
        e.scrollHeight - e.clientHeight,
      ])
    console.log(width, bounds)
    assert(bounds[0] < 2)
    assert(bounds[1] < 2)
  }
  await p.setViewportSize({ width: 844, height: 390 })
  await p.tap('.replies button:nth-child(2)')
  await p.tap('.replies button:last-child')
  await p.tap('.replies button')
  await p.tap('.replies button')
  await p.tap('.replies button')
  await p.waitForSelector('#game[data-view="front"]')
  assert.deepEqual((await save()).campaign.declined, [5])
  await p.tap('#phone')
  assert.equal(await p.locator('[data-contact]').count(), 1)
  await p.tap('[data-contact="5"]')
  await p.tap('#sorry')
  await p.tap('#favour')
  await p.tap('#leave-chat')
  await p.tap('#sleep')
  await p.tap('dialog .primary')
  await p.waitForFunction(
    () => document.querySelector('#date').textContent === '28 дек',
  )
  assert.deepEqual((await save()).helped, [5])
  await p.setViewportSize({ width: 1280, height: 720 })
  await p.waitForTimeout(700)
  await shot('first')
  await p.keyboard.down('d')
  await p.getByText('Украсить', { exact: true }).waitFor()
  await p.keyboard.up('d')
  await p.keyboard.press('e')
  await p.click('#test-lights')
  await p.click('#lamps button:first-child')
  await p.click('#lamps button:last-child')
  await p.getByText('Выбрать цветные огни').click()
  assert.equal(
    await p.getAttribute('[data-pattern="1"]', 'aria-pressed'),
    'true',
  )
  await p.click('dialog .primary')
  await p.waitForSelector('#timers')
  await p.waitForSelector('#timers', { state: 'hidden', timeout: 11500 })
  assert.equal(await p.textContent('#money'), '400')
  assert.equal(await p.textContent('#ready'), '10%')
  await p.click('#phone')
  await p.click('[data-contact=\"5\"]')
  await shot('time')
  assert.match(await p.textContent('.tip'), /венок/)
  await p.reload()
  await p.waitForSelector('#new-game')
  await p.click('#how')
  assert.match(await p.textContent('dialog'), /венок/)
  await p.click('#cancel-how')
  await p.click('#new-game')
  await p.click('dialog .secondary')
  await p.click('#play')
  await p.waitForSelector('#game[data-view="front"]')
  const state = await save()
  assert.deepEqual(state.done, [0])
  assert.equal(state.campaign.name, 'Аня')
  assert.equal(state.campaign.pattern, 1)
  assert.deepEqual(errors, [])
  console.log(
    'Welcome, mobile, settings, trust, next morning, first build and resume passed',
  )
} finally {
  await b.close()
}
