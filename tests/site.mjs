import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, readdirSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'chrome' })
let server
try {
  let url = process.argv[2]
  if (!url) {
    server = spawn(process.execPath, ['serve.mjs'], {
      env: { ...process.env, PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const [address] = await once(server.stdout, 'data')
    url = address.toString().trim()
  }
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  p.setDefaultTimeout(server ? 15000 : 90000)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  const files = new Set()
  p.on('response', (r) => {
    const name = new URL(r.url()).pathname.split('/').pop()
    if (!name.endsWith('.webp')) return
    if (!r.ok() || !r.headers()['content-type']?.includes('image/webp'))
      errors.push(r.url())
    files.add(name)
  })
  const response = await p.goto(url)
  assert.equal(response.status(), 200)
  assert.deepEqual([...files].sort(), ['front.webp', 'night.webp'])
  const bytes = () =>
    p.evaluate(
      () =>
        performance
          .getEntriesByType('resource')
          .filter((r) => r.name.endsWith('.webp'))
          .reduce((n, r) => n + r.transferSize, 0) +
        performance.getEntriesByType('navigation')[0].transferSize,
    )
  console.log('Menu bytes', await bytes())
  await p.tap('#play')
  await p.fill('#nickname', 'Саша')
  for (let i = 0; i < 5; i++) await p.tap('.replies button')
  await p.waitForSelector('#game[data-view="front"]')
  const expected = readdirSync('art')
    .filter((f) => f.endsWith('.webp') && f !== 'overview.webp')
    .sort()
  assert.deepEqual([...files].sort(), expected)
  console.log('Yard bytes', await bytes())
  await p.tap('#phone')
  await p.tap('[data-contact="5"]')
  assert.match(await p.textContent('.peer-head'), /Лера/)
  await p.tap('#back-yard')
  await p.tap('#overview')
  await p.waitForFunction(
    () => document.querySelector('#office-map')?.naturalWidth > 0,
  )
  await p.tap('#close')
  await p.tap('#right')
  await p.waitForSelector('#game[data-view="east"]')

  if (server) {
    for (const name of expected) {
      const asset = readFileSync('art/' + name)
      assert.equal(asset.toString('ascii', 12, 16), 'VP8L')
      assert.deepEqual(readFileSync('dist/site/art/' + name), asset)
    }
    await p.route('**/art/east.webp', (route) => route.abort())
    await p.reload()
    await p.tap('#play')
    await p.waitForSelector('#load button')
    await p.unroute('**/art/east.webp')
    await p.tap('#load button')
    await p.tap('#play')
    await p.waitForSelector('#game[data-view="front"]')
  }
  assert.deepEqual(errors, [])
  console.log('Site passed', url)
} finally {
  server?.kill()
  await browser.close()
}
