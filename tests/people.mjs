import { enter } from './enter.mjs'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  const errors = []
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  await page.addInitScript(() => {
    const real = Date.now.bind(Date)
    window.skip = 0
    Date.now = () => real() + window.skip
    const Audio = window.AudioContext
    window.AudioContext = class extends Audio {
      constructor() {
        super()
        window.audio = this
        const dest = this.destination,
          connect = AudioNode.prototype.connect
        window.analyser = this.createAnalyser()
        AudioNode.prototype.connect = function (node, ...args) {
          if (node === dest) connect.call(this, window.analyser)
          return connect.call(this, node, ...args)
        }
      }
    }
  })
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await enter(page)
  await page.waitForSelector('#game[data-view="front"]', { timeout: 10000 })
  const snap = async (key) =>
    page.screenshot({ path: '/tmp/commuter-' + key + '.jpg', quality: 94 })
  const wait = (ms) => page.waitForTimeout(ms)
  const start = Date.now()
  for (const [at, key] of [
    [2550, 'phone'],
    [5300, 'work'],
    [7020, 'anger'],
    [10870, 'fall'],
  ]) {
    await wait(Math.max(0, at + start - Date.now()))
    await snap(key)
  }
  await page.evaluate(() => (window.skip += 87000))
  await page.keyboard.down('d')
  const peaks = await page.evaluate(async () => {
    const data = new Float32Array(window.analyser.fftSize)
    const levels = []
    for (let i = 0; i < 42; i++) {
      await new Promise((resolve) => setTimeout(resolve, 22))
      window.analyser.getFloatTimeDomainData(data)
      levels.push(Math.max(...data))
    }
    return [window.audio.state, Math.max(...levels)]
  })
  await page.keyboard.up('d')
  console.log('Audio state and peak', peaks)
  assert.equal(peaks[0], 'running')
  assert(peaks[1] > 0.01 && peaks[1] < 0.3)
  await snap('snow')
  await page.mouse.wheel(0, 900)
  await wait(920)
  await snap('rink')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
