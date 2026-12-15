import { enter } from './enter.mjs'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await enter(page)
  await page.waitForSelector('#load', { state: 'hidden' })
  assert.match(await page.title(), /Чудо под Новый год/)
  await page.waitForFunction(
    () => document.querySelector('#action span').textContent === 'Поговорить',
  )
  await page.keyboard.press('e')
  await page.waitForSelector('dialog .portrait')
  await page.screenshot({ path: '/tmp/tny-dialog-mobile.png' })
  await page.keyboard.press('Escape')
  await page.evaluate(() =>
    localStorage.setItem(
      'tspace.walk.1',
      JSON.stringify({ done: [0, 1, 2, 3, 4, 5, 6], active: [] }),
    ),
  )
  await page.reload()
  await enter(page)
  await page.waitForSelector('#load', { state: 'hidden' })
  await page.click('#action')
  await page.fill('#player-name', 'Саша')
  await page.screenshot({ path: '/tmp/tny-end-mobile.png' })
  for (const [width, height] of [
    [844, 390],
    [667, 375],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    assert(
      await page
        .locator('dialog')
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    )
  }
  await page.setViewportSize({ width: 844, height: 390 })
  for (const id of ['photo', 'letter', 'card']) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#save-' + id),
    ])
    assert.match(download.suggestedFilename(), /\.png$/)
    assert.equal(await download.failure(), null)
    await download.saveAs('/tmp/tny-' + id + '.png')
  }
  const capture = () =>
    page.locator('.card-view canvas').evaluate((c) => c.toDataURL())
  const basic = await capture()
  await page.click('#requests')
  await page.click('[data-id="0"]')
  await page.click('#leave-chat')
  assert.equal(await capture(), basic)
  for (let i = 0; i < 20; i++) {
    await page.click('#requests')
    await page.click('[data-id="' + i + '"]')
    await page.click('#favour')
    await page.click('#leave-chat')
    if (i === 18) assert.equal(await capture(), basic)
  }
  assert.equal(await page.inputValue('#player-name'), 'Саша')
  const complete = await capture()
  assert.notEqual(complete, basic)
  assert.equal(await page.locator('#requests').count(), 0)
  await page.screenshot({ path: '/tmp/tny-special-mobile.png' })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#save-card'),
  ])
  await download.saveAs('/tmp/tny-complete.png')
  await page.reload()
  await enter(page)
  await page.waitForSelector('#load', { state: 'hidden' })
  await page.click('#action')
  await page.fill('#player-name', 'Саша')
  assert.equal(await capture(), complete)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
