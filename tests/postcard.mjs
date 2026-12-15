import { chromium } from 'playwright'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const { outputFiles } = await build({
    entryPoints: ['src/souvenirs.ts'],
    bundle: true,
    write: false,
    globalName: 'cards',
  })
  await page.goto(pathToFileURL(resolve('art/night.webp')).href)
  await page.addScriptTag({ content: outputFiles[0].text })
  const checks = await page.evaluate(() => {
    const plate = document.images[0]
    const all = [0, 1, 2, 3, 4, 5, 6]
    const draw = (done, helped = []) => {
      const c = cards.postcard(plate, 'Саша', { done, active: [], helped })
      return new Uint32Array(
        c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer,
      )
    }
    const basic = draw(all)
    const changes = all.map((id) => {
      const without = draw(all.filter((i) => i !== id))
      return basic.reduce((sum, p, i) => sum + Number(p !== without[i]), 0)
    })
    const special = draw(
      all,
      cards.cast.map((_, i) => i),
    )
    const mask = new Uint8Array(basic.length)
    for (const { x, y, width, height } of cards.windowLights())
      for (let j = y; j < y + height; j++) {
        const i = j * 2048 + x + 512
        mask.fill(1, i, i + width)
      }
    let top = 0,
      heart = 0,
      outside = 0
    for (let i = 0; i < basic.length; i++) {
      if (basic[i] === special[i]) continue
      // The last row of the bulb halos is y=90.
      if (i < 91 * 2048) top++
      else if (mask[i]) heart++
      else outside++
    }
    return { changes, top, heart, outside }
  })
  console.log(checks)
  assert(checks.changes.every((n) => n > 100))
  assert(checks.top > 1000 && checks.heart > 10000)
  assert.equal(checks.outside, 0)
} finally {
  await browser.close()
}
