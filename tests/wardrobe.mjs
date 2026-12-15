import { build } from 'esbuild'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Measure the opaque pixels, not the differently padded sprite canvases.
const { outputFiles } = await build({
  stdin: {
    contents: `import {frame} from './src/hero'
 import {Snow} from './src/snow'
 window.Snow=Snow
 import * as sprites from './src/commuter'
 window.sprites={frame,...sprites}`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
})
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage({ viewport: { width: 1440, height: 840 } })
  await page.addScriptTag({ content: outputFiles[0].text })
  const metrics = await page.evaluate(() => {
    const { commuter, styleCount, frame, streetScale, relativeHeight } =
      window.sprites
    function bounds(c) {
      const { width: w, height: h } = c
      const pixels = c.getContext('2d').getImageData(0, 0, w, h).data
      let top = h,
        bottom = 0
      for (let i = 3; i < pixels.length; i += 4)
        if (pixels[i]) {
          top = Math.min(top, Math.floor(i / 4 / w))
          bottom = Math.max(bottom, Math.floor(i / 4 / w))
        }
      return { top, bottom, h: bottom - top + 1 }
    }
    const stand = frame('side', -1)
    const hero = (bounds(stand).h * 2.78 * 815) / 810
    const heights = [],
      cut = []
    for (let id = 0; id < styleCount; id++) {
      const scale = streetScale(775) * relativeHeight(id)
      heights.push(Math.round(bounds(commuter(id, 'walk', 0)).h * scale))
      for (const pose of [
        'walk',
        'front',
        'skate',
        'phone',
        'tap',
        'type',
        'type2',
        'lift',
        'open',
        'raise',
        'fall',
        'sit',
        'rise',
        'skid',
      ]) {
        for (let i = 0; i < (['walk', 'skate'].includes(pose) ? 8 : 1); i++) {
          const c = commuter(
            id,
            pose,
            i,
            ['type', 'type2', 'lift', 'open'].includes(pose),
            pose === 'type',
          )
          if (pose === 'front') {
            const g = c.getContext('2d')
            for (const x of [32, 40]) {
              const pixel = g.getImageData(x, 24, 1, 1).data
              if (pixel.join(',') !== '28,23,50,255')
                throw new Error('Missing front-facing eye for outfit ' + id)
            }
          }
          const { top, bottom } = bounds(c)
          if (top === 0 || bottom < c.height - 10) cut.push([id, pose, i])
        }
      }
    }
    const c = document.body.appendChild(document.createElement('canvas'))
    document.body.style.margin = '0'
    c.width = 1440
    c.height = 690
    const g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    g.fillStyle = '#24253e'
    g.fillRect(0, 0, c.width, c.height)
    for (let row = 0; row < 3; row++) {
      const y = 188 + row * 225
      g.fillStyle = '#383d63'
      g.fillRect(0, y, 1440, 33)
      const group =
        row === 0
          ? [-1, 6, 0, 3, 2, 1, 5, 4]
          : row === 1
            ? [7, 8, 9, 10, 11, 12, 13, 14]
            : [15, 16, 17, 18, 19, 20, 21, 23]
      group.forEach((id, index) => {
        const x = 90 + index * 180 - (id === 23 ? 23 : 0),
          scale = streetScale(775) * (id < 0 ? 1 : relativeHeight(id))
        const person =
          id < 0 ? stand : commuter(id, id === 23 ? 'push' : 'walk', 2)
        const w = Math.round(person.width * scale),
          h = Math.round(person.height * scale)
        g.fillStyle = '#191932'
        g.beginPath()
        g.ellipse(x, y, 42, 7, 0, 0, 2 * Math.PI)
        g.fill()
        g.drawImage(person, Math.round(x - w / 2), y - h, w, h)
      })
    }
    return { hero: Math.round(hero), heights, cut }
  })
  await page.locator('canvas').screenshot({ path: '/tmp/wardrobe.png' })
  const pixels = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 512
    const context = c.getContext('2d')
    const texture = { context, refresh() {} }
    const image = {
      setOrigin() {
        return this
      },
      setScale() {
        return this
      },
      setDepth() {
        return this
      },
    }
    const snow = new window.Snow({
      textures: { createCanvas: () => texture },
      add: { image: () => image },
    })
    const alpha = (x, y) => context.getImageData(x, y, 1, 1).data[3]
    snow.update('front', 90000)
    const start = alpha(65, 365),
      outside = alpha(65, 408)
    for (let ms = 0; ms < 5000; ms += 40) snow.sweep('front', 40, 90000 + ms)
    snow.update('front', 95000)
    const after = alpha(65, 365),
      other = alpha(65, 408)
    snow.update('tower', 95500)
    const tower = alpha(65, 365)
    snow.update('front', 96000)
    const back = alpha(65, 365)
    snow.update('front', 150000)
    return {
      start,
      after,
      outside,
      other,
      tower,
      back,
      refilled: alpha(65, 365),
    }
  })
  console.log({ metrics, pixels })
  assert(pixels.after < pixels.start * 0.1 && pixels.back < pixels.start * 0.15)
  assert.equal(pixels.other, pixels.outside)
  assert(pixels.tower > pixels.start * 0.5)
  assert.equal(pixels.refilled, pixels.start)
  assert(metrics.heights.length >= 20)
  assert.deepEqual(metrics.cut, [])
  assert(metrics.heights.every((h) => Math.abs(h / metrics.hero - 1) < 0.08))
} finally {
  await b.close()
}
