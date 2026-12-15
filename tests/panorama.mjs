import { enter } from './enter.mjs'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1536, height: 1024 },
  })
  const js = (
    await build({
      entryPoints: ['src/officeArt.ts'],
      bundle: true,
      write: false,
      globalName: 'views',
    })
  ).outputFiles[0].text
  await page.goto(pathToFileURL(resolve('art/night.webp')).href)
  await page.addScriptTag({ content: js })
  const layers = await page.evaluate(() => {
    const img = document.images[0]
    function render(done) {
      const c = document.createElement('canvas')
      c.width = 1536
      c.height = 1024
      const g = c.getContext('2d', { willReadFrequently: true })
      views.paintPlaza(g, img, 'night', done, false)
      return new Uint32Array(g.getImageData(0, 0, 1536, 1024).data.buffer)
    }
    const empty = render([])
    // No ground may cover the lower storeys, and no sign on the rink level.
    const source = document.createElement('canvas')
    source.width = 1536
    source.height = 1024
    const g = source.getContext('2d')
    g.drawImage(img, 0, 0)
    const base = new Uint32Array(g.getImageData(0, 0, 1536, 1024).data.buffer)
    for (const [x0, y0, x1, y1] of [
      [934, 371, 1047, 397],
      [650, 710, 1350, 745],
      [920, 745, 1360, 770],
    ]) {
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const n = y * 1536 + x
          if (base[n] !== empty[n])
            throw Error('Facade changed at ' + x + ',' + y)
        }
    }
    const limits = [
      [429, 685, 625, 892],
      [115, 646, 250, 757],
      [1080, 655, 1365, 968],
      [417, 650, 543, 735],
      [105, 536, 433, 660],
      [1385, 765, 1536, 940],
      [92, 138, 1438, 846],
    ]
    return limits.map(([x0, y0, x1, y1], i) => {
      const one = render([i])
      let changed = 0,
        unexpected = 0
      for (let n = 0; n < one.length; n++) {
        if (one[n] === empty[n]) continue
        changed++
        const x = n % 1536,
          y = Math.floor(n / 1536)
        if (x < x0 || x > x1 || y < y0 || y > y1) unexpected++
      }
      return { changed, unexpected }
    })
  })
  console.log(layers)
  assert(layers.every((r) => r.changed > 150 && r.unexpected === 0))
  // The map stays open while a timer completes. Only that part of the plaza should change.
  await page.addInitScript(() => {
    const epoch = Date.now()
    window.shift = 0
    Date.now = () => epoch + window.shift
    localStorage.setItem(
      'tspace.walk.1',
      JSON.stringify({ done: [0], active: [{ id: 2, since: epoch - 10000 }] }),
    )
  })
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await enter(page)
  await page.waitForSelector('#load', { state: 'hidden' })
  await page.click('#overview')
  await page.waitForFunction(
    () => document.querySelector('#office-map')?.naturalWidth === 1536,
  )
  const differences = await page.evaluate(async () => {
    const img = document.querySelector('#office-map')
    const canvas = document.createElement('canvas')
    canvas.width = 1536
    canvas.height = 1024
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    async function read() {
      await img.decode()
      ctx.drawImage(img, 0, 0)
      return new Uint32Array(ctx.getImageData(0, 0, 1536, 1024).data.buffer)
    }
    const before = await read(),
      src = img.src
    window.shift += 5000
    for (let i = 0; i < 80 && img.src === src; i++)
      await new Promise((r) => setTimeout(r, 80))
    const after = await read()
    let tree = 0,
      other = 0
    for (let n = 0; n < before.length; n++)
      if (before[n] !== after[n]) {
        const x = n % 1536,
          y = Math.floor(n / 1536)
        if (x >= 1050 && x < 1300 && y >= 670 && y <= 992) tree++
        else other++
      }
    return { tree, other }
  })
  console.log('Map update', differences)
  assert(differences.tree > 5000)
  assert.equal(differences.other, 0)
} finally {
  await browser.close()
}
