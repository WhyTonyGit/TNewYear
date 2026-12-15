import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const { outputFiles } = await build({
    entryPoints: ['src/audio.ts'],
    bundle: true,
    write: false,
    globalName: 'snow',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const data = await page.evaluate(async () => {
    async function render(volume) {
      const ctx = new OfflineAudioContext(1, 48000, 48000)
      const s = new snow.WinterSound()
      s.ctx = ctx
      s.master = ctx.createGain()
      s.master.gain.value = 0.65
      s.master.connect(ctx.destination)
      s.steps = volume
      s.noise = ctx.createBuffer(1, 96000, 48000)
      let seed = 5
      const noise = s.noise.getChannelData(0)
      for (let i = 0; i < noise.length; i++)
        noise[i] = (2 * (seed = (seed * 16807) % 2147483647)) / 2147483647 - 1
      s.step()
      const sample = (await ctx.startRendering()).getChannelData(0)
      let power = 0,
        rough = 0,
        peak = 0
      for (let i = 1; i < 12500; i++) {
        power += sample[i] ** 2
        rough += (sample[i] - sample[i - 1]) ** 2
        peak = Math.max(peak, Math.abs(sample[i]))
      }
      return {
        peak,
        rms: Math.sqrt(power / 12500),
        difference: power ? Math.sqrt(rough / power) : 0,
      }
    }
    return [await render(0.65), await render(0)]
  })
  console.log(data)
  assert(data[0].peak < 0.13 && data[0].rms > 0.002 && data[0].rms < 0.025)
  assert(data[0].difference < 0.15)
  assert.equal(data[1].peak, 0)
} finally {
  await browser.close()
}
