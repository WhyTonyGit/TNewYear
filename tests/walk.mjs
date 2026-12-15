import { enter } from './enter.mjs'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
const address = pathToFileURL(resolve('dist/index.html')).href
let failed = 0
async function scenario(label, run) {
  const page = await b.newPage({ viewport: { width: 1536, height: 1024 } })
  page.setDefaultTimeout(10500)
  await page.addInitScript(() => {
    const original = Date.now.bind(Date)
    window.offset = 0
    Date.now = () => original() + window.offset
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const at = async (name) =>
    page.waitForFunction(
      (name) => document.getElementById('location').textContent === name,
      name,
      { timeout: 10500 },
    )
  const wait = (ms) => page.waitForTimeout(ms)
  try {
    await page.goto(address)
    await enter(page)
    await page.locator('#load').waitFor({ state: 'hidden', timeout: 8500 })
    await run(page, at, wait)
    assert.deepEqual(errors, [])
    console.log('passed', label)
  } catch (e) {
    console.error(
      label,
      e.message,
      await page.getAttribute('#game', 'data-view'),
      await page.getAttribute('#game', 'data-position'),
      errors,
    )
    await page.screenshot({ path: '/tmp/tn-failed-' + label + '.png' })
    failed++
  } finally {
    await page.close()
  }
}
await Promise.all([
  scenario('reverse during fade', async (p, at, wait) => {
    await p.keyboard.down('ArrowUp')
    await at('Задний двор')
    await p.keyboard.up('ArrowUp')
    await p.keyboard.down('ArrowUp')
    await at('Между башнями')
  }),
  scenario(
    'click the arch before finishing the rear job',
    async (p, at, wait) => {
      await p.mouse.click(768, 471)
      await at('Задний двор')
      await wait(400)
      await p.mouse.click(768, 480)
      await at('Между башнями')
    },
  ),
  scenario('all orders and restart', async (p, at, wait) => {
    const goto = async (view, key) => {
      await p.keyboard.down(key)
      await at(view)
      await p.keyboard.up(key)
      await wait(350)
    }
    const job = async (label, seconds, number) => {
      const atX = [1185, 162, 975, 880, 1130, 1329, 363][number]
      const key = number === 0 ? 'd' : 'a'
      await p.keyboard.down(key)
      await p.waitForFunction(
        (x) =>
          Math.abs(
            +document.querySelector('#game').dataset.position.split(',')[0] - x,
          ) < 64,
        atX,
      )
      await p.keyboard.up(key)
      if (number === 3) {
        await p.keyboard.down('w')
        await p.waitForSelector('#action:not(.distant)')
        await p.keyboard.up('w')
      }
      await p.waitForSelector('#action:not(.distant)')
      await p.keyboard.press('e')
      await p.getByText(label, { exact: true }).click()
      await p.waitForSelector('#timers')
      if (number === 5) {
        await p.evaluate(() => (window.offset += 19000))
        await wait(350)
        await p.screenshot({ path: '/tmp/tn-building.png' })
        seconds -= 19
      }
      await p.evaluate((ms) => (window.offset += ms), seconds * 1000)
      await p.waitForSelector('#timers', { state: 'hidden' })
      await wait(300)
      await p.screenshot({ path: '/tmp/tn-order' + number + '.jpg' })
    }
    const basic = 'Начать монтаж'
    await job(basic, 7, 0)
    await goto('Левый вход', 'a')
    await job(basic, 10, 1)
    await goto('У высокой башни', 'a')
    await job(basic, 11, 4)
    await goto('Задний двор', 'a')
    await job(basic, 13, 3)
    await goto('У вокзала', 'a')
    await job('Начать стройку', 31, 5)
    await job(basic, 15, 2)
    await goto('Между башнями', 'a')
    await job('Нанять бригаду', 46, 6)
    await p.evaluate(() => (window.offset = 305000))
    await p.mouse.wheel(0, 1000)
    await wait(920)
    await p.screenshot({ path: '/tmp/tn-final.png' })
    await p.mouse.wheel(0, -1000)
    await p.waitForFunction(
      () => +document.querySelector('#game').dataset.zoom < 0.03,
    )
    await p.keyboard.down('d')
    await p.getByText('Снять фото', { exact: true }).waitFor()
    await p.keyboard.up('d')
    await p.keyboard.press('e')
    await p.getByText('Лера, без тебя не снимаем!').click()
    await p.getByText('Семён, это вы?').click()
    await p.getByText('Открыть подарки').click()
    await p.getByText('Офис сияет!').waitFor({ timeout: 6000 })
    assert.equal(await p.textContent('#ready'), '100%')
    await p.click('.secondary')
    await p.click('.primary')
    await p.getByText('Играть', { exact: false }).waitFor()
    await enter(p)
    await p.getByText('300', { exact: true }).waitFor({ timeout: 6500 })
  }),
  scenario('hold D for a circuit', async (p, at, wait) => {
    await p.keyboard.down('KeyD')
    for (const v of [
      'У вокзала',
      'Задний двор',
      'У высокой башни',
      'Левый вход',
      'Между башнями',
    ])
      await at(v)
  }),
])
await b.close()
process.exitCode = failed
