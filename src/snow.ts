import { SnowLane, cellWidth, pathY, bankY } from './clearance'
import Phaser from 'phaser'
type Track = { x: number; y: number; angle: number; at: number; guest: boolean }
const rand = (i: number) => {
  const a = Math.sin(i * 12.9898) * 43758.5453
  return a - Math.floor(a)
}
const life = (guest: boolean) => (guest ? 11500 : 38500)
// One half-resolution field. Foot compression is kept per street, independently
// of the draw list that is rebuilt when a decoration is finished.
export class Snow {
  private lanes = new Map<string, SnowLane>()
  sweep(view: string, dt: number, elapsed: number) {
    let route = this.lanes.get(view)
    if (!route) {
      route = new SnowLane()
      this.lanes.set(view, route)
    }
    route.tick(dt, elapsed)
    return route
  }
  private paths = new Map<string, Track[]>()
  private texture: Phaser.Textures.CanvasTexture
  private view = ''
  private last = -500
  private step = 0
  private base = document.createElement('canvas')
  private weather = ''
  constructor(scene: Phaser.Scene) {
    this.base.width = 768
    this.base.height = 512
    this.texture = scene.textures.createCanvas('powder', 768, 512)!
    scene.add.image(0, 0, 'powder').setOrigin(0).setScale(2).setDepth(1)
  }
  print(
    view: string,
    x: number,
    y: number,
    angle: number,
    at: number,
    guest = false,
  ) {
    if (x < 0 || x > 1536 || y < 599) return
    const list = this.paths.get(view) ?? []
    const d =
      (guest ? 4 : 8) *
      ((guest ? Math.floor(at / 300) : this.step++) % 2 ? 1 : -1)
    list.push({
      x: (x - Math.sin(angle) * d) / 2,
      y: (y + Math.cos(angle) * d) / 2,
      angle,
      at,
      guest,
    })
    this.paths.set(view, list)
    if (!guest) this.last -= 120
  }
  private cover(view: string, level: number) {
    const ctx = this.base.getContext('2d')!
    ctx.clearRect(0, 0, 768, 512)
    const top =
      view === 'front'
        ? 333
        : view === 'east'
          ? 350
          : view === 'rear' || view === 'fence'
            ? 362
            : 312
    const edge = view === 'front' || view === 'tower' ? 471 : 503
    // The walking lane stays thinner than the undisturbed edges.
    const snow = ctx.createLinearGradient(0, top, 0, edge)
    snow.addColorStop(0, 'rgba(215,228,255,0)')
    snow.addColorStop(0.14, 'rgba(225,234,255,' + (0.24 + level * 0.4) + ')')
    snow.addColorStop(0.5, 'rgba(215,229,255,' + (0.16 + level * 0.35) + ')')
    snow.addColorStop(1, 'rgba(246,250,255,' + (0.33 + level * 0.65) + ')')
    ctx.fillStyle = snow
    ctx.fillRect(0, top, 768, edge - top)
    for (let i = 0; i < 5200; i++) {
      const x = Math.floor(768 * rand(i + 51)),
        y = Math.floor(top + (edge - top) * rand(8701 + i))
      ctx.fillStyle = i % 4 ? '#fafcff' : '#9aa5d2'
      ctx.globalAlpha = (0.06 + rand(i + 506) * 0.25) * (0.55 + level)
      ctx.fillRect(
        x,
        y,
        1 + Math.floor(rand(i + 906) * 5),
        1 + Math.floor(rand(i + 642) * 2),
      )
    }
    ctx.globalAlpha = 1
    const bank = (x: number, y: number, w: number, h: number) => {
      const l = Math.floor(w * (0.55 + 0.45 * level))
      for (let i = 0; i < l; i++) {
        const u = i / l
        const ht = Math.ceil(
          h *
            (0.26 + 0.74 * level) *
            Math.sin(Math.PI * u) ** 0.65 *
            (1 +
              0.15 * Math.sin(i / 9) +
              0.09 * Math.cos(i / 3) +
              0.04 * rand(i)),
        )
        const px = Math.floor(x - l / 2 + i)
        ctx.fillStyle = '#8493c6'
        ctx.fillRect(px, y - ht, 1, ht + 1)
        ctx.fillStyle = '#b8c8ed'
        ctx.fillRect(px, y - ht, 1, Math.ceil(ht * 0.89))
        ctx.fillStyle = '#dbeaff'
        ctx.fillRect(
          px,
          y - ht,
          1,
          Math.ceil(ht * (0.64 + 0.1 * Math.sin(i / 8))),
        )
        ctx.fillStyle = '#fcfcff'
        ctx.fillRect(px, y - ht, 1, Math.ceil(ht * 0.26))
      }
    }
    for (const [x, w, h] of [
      [5, 172, 46],
      [163, 197, 35],
      [278, 152, 19],
      [534, 226, 28],
      [681, 211, 38],
      [760, 166, 43],
    ])
      bank(x, edge, w, h)
    bank(12, top + 9, 148, 29)
    if (view !== 'east') bank(735, top + 4, 174, 26)
    bank(224, top, 106, 14)
  }
  private clearPath(
    c: CanvasRenderingContext2D,
    view: string,
    elapsed: number,
    route: SnowLane,
  ) {
    c.save()
    c.globalCompositeOperation = 'destination-out'
    for (const [lane, cells] of route.swept.entries()) {
      const y = pathY(view, lane) / 2
      const edge = c.createLinearGradient(0, y - 18, 0, y + 18)
      for (const [t, a] of [
        [0, 0],
        [0.12, 0.4],
        [0.23, 1],
        [0.77, 1],
        [0.9, 0.45],
        [1, 0],
      ])
        edge.addColorStop(t, 'rgba(0,0,0,' + a + ')')
      c.fillStyle = edge
      for (const [i, time] of cells.entries()) {
        const x = i * cellWidth
        if (!Number.isFinite(time)) continue
        const amount = 1 - route.remaining(x, lane, elapsed)
        if (amount <= 0) continue
        c.globalAlpha = amount
        c.fillRect(
          x / 2,
          Math.floor(y) - 17 + Math.floor(rand(i) * 5),
          cellWidth / 2,
          30 + Math.floor(rand(i + 78) * 5),
        )
        c.globalAlpha = amount * 0.48
        c.fillRect(x / 2, y - 18, cellWidth / 2, 36)
      }
    }
    c.globalCompositeOperation = 'source-over'
    for (const p of route.piles) {
      c.globalAlpha = Math.min(1, (p.at + 90000 - elapsed) / 22000)
      const width = 21 + p.mass * 0.51
      const y = Math.floor(bankY(view, p.lane) / 2)
      for (let i = -Math.floor(width); i <= width; i++) {
        const ripple =
          1 +
          0.1 * Math.sin(i / 6 + p.x) +
          0.05 * Math.cos(i / 2 + p.x) +
          0.035 * rand(i + p.x)
        const h = Math.round(
          (6 + p.mass * 0.38) * (1 - (i / width) ** 2) ** 1.4 * ripple,
        )
        const x = Math.floor(p.x / 2 + i)
        c.fillStyle = '#8493c6'
        c.fillRect(x, y - h, 1, h + 1)
        c.fillStyle = '#c9ddfa'
        c.fillRect(x, y - h, 1, Math.ceil(h * 0.8))
        c.fillStyle = '#e2edff'
        c.fillRect(x, y - h, 1, Math.ceil(h * 0.58))
        c.fillStyle = '#fcfeff'
        c.fillRect(x, y - h, 1, Math.ceil(h * (0.27 + 0.06 * Math.sin(i / 4))))
      }
    }
    c.restore()
  }
  update(view: string, elapsed: number) {
    if (this.view === view && elapsed - this.last < 155) return
    this.last = elapsed
    this.view = view
    const grade = Math.min(60, Math.floor(elapsed / 1450))
    if (this.weather !== view + grade) {
      this.weather = view + grade
      this.cover(view, grade / 60)
    }
    const c = this.texture.context
    c.clearRect(0, 0, 768, 512)
    c.drawImage(this.base, 0, 0)
    const route = this.lanes.get(view)
    if (route) this.clearPath(c, view, elapsed, route)
    const list = (this.paths.get(view) ?? []).filter((p) => {
      if (elapsed - p.at >= life(p.guest)) return false
      if (!route) return true
      return !route.swept.some(
        (cells, lane) =>
          Math.abs(p.y * 2 - pathY(view, lane)) <= 27 &&
          cells[Math.floor((p.x * 2) / cellWidth)] >= p.at,
      )
    })
    this.paths.set(view, list)
    for (const p of list) {
      let alpha = 1 - (elapsed - p.at) / life(p.guest)
      if (route)
        for (const lane of [0, 1]) {
          if (Math.abs(p.y * 2 - pathY(view, lane)) < 28)
            alpha *= route.remaining(p.x * 2, lane, elapsed)
        }
      c.save()
      c.translate(Math.round(p.x), Math.round(p.y))
      c.rotate(p.angle)
      c.globalCompositeOperation = 'destination-out'
      c.globalAlpha = alpha * (p.guest ? 0.23 : 0.91)
      c.save()
      c.scale(1, 0.51)
      const depth = c.createRadialGradient(0, 0, 3, 0, 0, p.guest ? 15 : 31)
      depth.addColorStop(0, 'black')
      depth.addColorStop(1, 'transparent')
      c.fillStyle = depth
      c.fillRect(-32, -32, 64, 64)
      c.restore()

      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = alpha * (p.guest ? 0.21 : 0.73)
      if (p.guest) c.scale(0.77, 0.77)
      c.fillStyle = '#f8fcff'
      c.fillRect(-6, -3, 13, 7)
      c.fillStyle = '#383456'
      c.fillRect(-6, -3, 4, 6)
      c.fillRect(-1, -3, 7, 6)
      c.fillRect(6, -2, 1, 4)
      c.fillStyle = '#969fca'
      c.fillRect(1, -2, 1, 4)
      c.fillRect(4, -2, 1, 4)
      c.restore()
    }
    this.texture.refresh()
  }
}
