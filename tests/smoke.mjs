import { enter } from './enter.mjs'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.setDefaultTimeout(8500)
  const errors = []
  p.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  await p.goto(pathToFileURL(resolve('dist/index.html')).href)
  await enter(p)
  await p.waitForSelector('#load', { state: 'hidden', timeout: 8500 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: '/tmp/tn-start.png' })
  const press = (k) => p.keyboard.press(k)
  const check = async (text) =>
    p.getByText(text, { exact: true }).first().waitFor({ timeout: 4500 })
  await p.click('#overview')
  await p.waitForFunction(
    () => document.querySelector('dialog img')?.naturalWidth === 1536,
  )
  await press('Escape')
  const coords = () => p.getAttribute('#game', 'data-position')
  // E also opens a conversation now. Test the empty-area case away from a passer.
  await check('Действие')
  const before = await coords()
  await press('e')
  await p.waitForTimeout(550)
  assert.equal(await coords(), before)
  assert.equal(await p.locator('dialog').isVisible(), false)
  await p.click('#quest')
  await check('План работ')
  await press('Escape')
  await p.mouse.click(1160, 425)
  await check('Украсить')
  await press('e')
  await check('Начать монтаж')
  await p.click('.primary')
  await check('200')
  await p.waitForSelector('#timers')
  await p.reload()
  await enter(p)
  await p.waitForSelector('#load', { state: 'hidden' })
  await check('200')
  await p.mouse.wheel(0, 1000)
  await p.waitForFunction(
    () => +document.querySelector('#game').dataset.zoom >= 0.98,
  )
  await p.screenshot({ path: '/tmp/tn-wide.png' })
  await p.mouse.wheel(0, -620)
  await p.waitForFunction(
    () => +document.querySelector('#game').dataset.zoom < 0.02,
  )
  await p.waitForSelector('#timers', { state: 'hidden' })
  await check('400')
  await p.screenshot({ path: '/tmp/tn-lights.png' })
  await p.click('#sound')
  assert.equal(await p.getAttribute('#sound', 'aria-label'), 'Включить звук')
  await press('r')
  await check('Галерея')
  await p.waitForTimeout(400)
  await press('r')
  await check('Между башнями')
  await p.waitForTimeout(500)
  await p.reload()
  await enter(p)
  await check('400')
  await p.keyboard.down('ArrowUp')
  await check('Задний двор')
  await p.waitForTimeout(1200)
  await p.keyboard.up('ArrowUp')
  assert.equal(await p.textContent('#location'), 'Задний двор')
  await p.keyboard.down('d')
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.waitForTimeout(2700)
  await p.keyboard.up('d')
  assert.equal(await p.textContent('#location'), 'Задний двор')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: '/tmp/tn-mobile.png' })
  await p.click('#help')
  await p.waitForSelector('dialog[open]')
  await press('Escape')
  assert.deepEqual(errors, [])
  console.log('Smoke passed')
} finally {
  await b.close()
}
