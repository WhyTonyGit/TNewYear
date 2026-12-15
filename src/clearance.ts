// One entry per 8 world pixels. A cleared cell slowly fills from fresh snowfall.
export const cellWidth = 8
export const refillMs = 52000
export const pathY = (view: string, lane: number) =>
  (view === 'rear' || view === 'fence' || view === 'east' ? 766 : 729) +
  lane * 94
export const bankY = (view: string, lane: number) =>
  lane ? 914 : pathY(view, 0) - 63
export class SnowLane {
  swept = [
    new Float64Array(1536 / cellWidth).fill(-Infinity),
    new Float64Array(1536 / cellWidth).fill(-Infinity),
  ]
  piles: { x: number; lane: number; mass: number; at: number }[] = []
  load = 0
  lane = 0
  distance = 0
  pause = 0
  next = 292
  wait = 0
  get direction() {
    return this.lane ? -1 : 1
  }
  get blade() {
    return this.lane ? 1536 - this.distance : this.distance
  }
  remaining(x: number, lane: number, now: number) {
    const at = this.swept[lane][Math.floor(x / cellWidth)] ?? -Infinity
    return Math.max(0, Math.min(1, (now - at) / refillMs))
  }
  tick(dt: number, now: number) {
    this.piles = this.piles.filter((p) => now - p.at < 90000)
    if (this.wait > 0) {
      this.wait -= dt
      if (this.wait <= 0) {
        this.lane = 1 - this.lane
        this.distance = 0
        this.next = 292
      }
      return
    }
    if (this.pause > 0) {
      const prev = this.pause
      this.pause = Math.max(0, this.pause - dt)
      if (prev > 210 && this.pause <= 210) {
        this.piles.push({
          x: this.blade + this.direction * 61,
          lane: this.lane,
          mass: this.load,
          at: now,
        })
        this.load = 0
      }
      return
    }
    const start = this.blade
    this.distance = Math.min(this.next, this.distance + dt * 0.091)
    const end = this.blade
    for (
      let i = Math.floor(Math.min(start, end) / cellWidth);
      i < Math.ceil(Math.max(start, end) / cellWidth);
      i++
    ) {
      if (i < 0 || i >= this.swept[0].length) continue
      const x = i * cellWidth
      if (now - this.swept[this.lane][i] < 500) continue
      this.load +=
        this.remaining(x, this.lane, now) *
        (0.25 + 0.75 * Math.min(now / 87000, 1))
      this.swept[this.lane][i] = now
    }
    if (this.distance === this.next) {
      this.next += 292
      this.pause = 1130
    }
    if (this.distance > 1720) this.wait = 4000
  }
}
