export class WinterSound {
  private ctx?: AudioContext
  private master?: GainNode
  private noise?: AudioBuffer
  private note = 0
  private next = 0
  enabled = true
  family = true
  preview() {
    this.tone(523, 0, 0.033 * this.music)
    this.tone(659, 0.14, 0.033 * this.music)
  }
  unlock() {
    if (!this.enabled || !window.AudioContext) return
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume()
      return
    }
    const ctx = (this.ctx = new AudioContext())
    if (ctx.state !== 'running') void ctx.resume()
    const master = (this.master = ctx.createGain())
    master.gain.value = 0.65
    master.connect(ctx.destination)
    const noise = (this.noise = ctx.createBuffer(
      1,
      ctx.sampleRate * 2,
      ctx.sampleRate,
    ))
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const wind = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    wind.buffer = noise
    wind.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 370
    const wave = ctx.createOscillator(),
      swing = ctx.createGain()
    wave.frequency.value = 0.13
    swing.gain.value = 110
    wave.connect(swing).connect(filter.frequency)
    wave.start()
    gain.gain.value = 0.065
    wind.connect(filter).connect(gain).connect(master)
    wind.start()
  }
  toggle() {
    this.enabled = !this.enabled
    this.unlock()
    if (this.master)
      this.master.gain.setTargetAtTime(
        this.enabled ? 0.65 : 0,
        this.ctx!.currentTime,
        0.01,
      )
    this.chime(659, 880)
  }
  private burst(hz: number, duration: number, amp: number, delay = 0) {
    if (!this.ctx || !this.enabled) return
    const ctx = this.ctx,
      src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay
    src.buffer = this.noise!
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, t)
    filter.frequency.exponentialRampToValueAtTime(hz * 0.52, t + duration)
    filter.Q.value = 0.87
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(amp, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(filter).connect(g).connect(this.master!)
    src.start(t, Math.random())
    src.stop(t + duration + 0.01)
  }

  private heel = 0
  steps = 0.65
  music = 0.7
  // Two soft layers with a rounded attack. Filter out the sharp hiss of white noise.
  step() {
    if (!this.ctx || !this.enabled || !this.steps) return
    const ctx = this.ctx
    const pitch = (this.heel++ % 2 ? 1 : 0.9) * (0.95 + Math.random() * 0.1)
    const layer = (
      hz: number,
      amp: number,
      delay: number,
      rise: number,
      length: number,
    ) => {
      const source = ctx.createBufferSource(),
        low = ctx.createBiquadFilter(),
        gain = ctx.createGain()
      source.buffer = this.noise!
      const t = ctx.currentTime + delay
      low.type = 'lowpass'
      low.Q.value = -3
      low.frequency.setValueAtTime(hz * pitch, t)
      low.frequency.exponentialRampToValueAtTime(0.42 * hz * pitch, t + length)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(amp * this.steps, t + rise)
      gain.gain.setTargetAtTime(0, t + rise, length / 6)
      gain.gain.setTargetAtTime(0, t + length, 0.003)
      source.connect(low).connect(gain).connect(this.master!)
      source.start(t, Math.random() * 1.5)
      source.stop(t + length + 0.025)
    }
    layer(345, 0.56, 0, 0.026, 0.188)
    layer(1160, 0.093, 0.027, 0.035, 0.15)
  }
  effect(event: 'phone' | 'open' | 'key' | 'slip') {
    if (event === 'phone') {
      this.tone(920, 0, 0.033)
      this.tone(1240, 0.078, 0.024)
    }
    if (event === 'slip') {
      this.burst(1850, 0.39, 0.09)
      this.burst(290, 0.27, 0.44, 0.39)
    }
    if (event === 'key' || event === 'open') {
      this.burst(event === 'key' ? 2700 : 990, 0.045, 0.15)
      this.burst(1700, 0.048, 0.105, 0.061)
    }
  }
  private tone(hz: number, delay: number, amp: number) {
    if (!this.ctx || !this.enabled) return
    const ctx = this.ctx,
      o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay
    o.frequency.value = hz
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(amp, t + 0.014)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.86)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.9)
  }
  chime(...notes: number[]) {
    notes.forEach((f, i) => this.tone(f, i * 0.103, 0.105))
  }
  tick(time: number, ride: boolean) {
    if (!this.ctx || !this.enabled || time < this.next) return
    const score = ride
      ? [523, 659, 784, 880, 784, 659, 587, 698, 880, 987, 880, 698]
      : [
          659, 0, 784, 988, 0, 880, 0, 0, 523, 0, 659, 784, 0, 587, 0, 0, 494,
          0, 587, 740, 0, 784, 0, 0, 392, 0, 587, 523, 0, 0, 0, 0,
        ]
    const f = score[this.note++ % score.length]
    if (f) {
      this.tone(f, 0, 0.033 * this.music)
      this.tone(f / 2, 0, 0.025 * this.music)
      this.tone(f * 2, 0.03, 0.008 * this.music)
    }
    this.next = time + (ride ? 265 : 570)
  }
}
