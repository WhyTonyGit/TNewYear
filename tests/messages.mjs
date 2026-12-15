import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  const tap = (selector) => page.tap(selector)
  const game = () => page.waitForSelector('#game[data-view="front"]')
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('tspace.walk.1')))
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await tap('#play')
  await tap('#skip')
  await game()
  await tap('#phone')
  assert.equal(await page.locator('[data-contact]').count(), 0)
  await page.reload()
  await tap('#how')
  await tap('#replay')
  await page.waitForSelector('#nickname')
  await page.evaluate(() =>
    localStorage.setItem(
      'tspace.walk.1',
      JSON.stringify({
        done: [0, 1],
        active: [],
        helped: [3],
        campaign: { met: true, known: [3], name: 'Таня', elapsed: 500000 },
      }),
    ),
  )
  await page.reload()
  await tap('#play')
  assert.match(await page.textContent('.speech'), /20%/)
  for (let i = 0; i < 3; i++) await tap('.replies button')
  await game()
  await tap('#phone')
  const after = await state()
  assert.deepEqual(after.done, [0, 1])
  assert.equal(after.campaign.name, 'Таня')
  assert.equal(after.campaign.tutorial, 'done')
  assert.deepEqual(after.helped, [3])
  assert.deepEqual(after.campaign.known, [3, 5])
  assert.equal(await page.locator('[data-contact]').count(), 2)
  assert.equal(await page.locator('[data-contact] strong').count(), 2)
  await tap('[data-contact="5"]')
  await tap('.photo-preview')
  assert.equal(
    await page.getAttribute('.photo-preview', 'aria-expanded'),
    'true',
  )
  await tap('.photo-preview')
  for (const [width, height] of [
    [667, 375],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(150)
    assert.ok(
      await page.locator('#back-yard').evaluate((btn) => {
        const dialog = btn.closest('dialog').getBoundingClientRect()
        const box = btn.getBoundingClientRect()
        return box.bottom <= dialog.bottom && box.right <= dialog.right
      }),
    )
  }
  await tap('#leave-chat')
  assert.equal(await page.locator('[data-contact] strong').count(), 1)
  await page.reload()
  await tap('#play')
  await game()
  await tap('#phone')
  await tap('[data-contact="3"]')
  assert.equal(await page.locator('#phone.unread').count(), 0)
  await tap('#ask')
  assert.match(await page.textContent('.thread'), /Сестра/)
  assert.doesNotMatch(await page.textContent('.thread'), /варежка/)
  await tap('#back-yard')
  assert.deepEqual(errors, [])
  console.log(
    'Skipped intro, replay, legacy tour, restored progress, private conversations, photo zoom and individual read state passed',
  )
} finally {
  await browser.close()
}
