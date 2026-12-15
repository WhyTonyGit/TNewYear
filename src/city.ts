import { paintPlaza, paintRide, ridePosition } from './officeArt'
import { lobby, type Phase } from './plaza'
import { jobs } from './rules'
import Phaser from 'phaser'
import { styleCount, relativeHeight } from './commuter'
import { sprite } from './street'
import { rinkSize } from './crowd'
import { clock, specialEnding, type State } from './progress'
const clamp = (x: number) => Math.max(0, Math.min(1, x))
// Follow the pavement between the facade and the foreground roof.
function walkway(x: number) {
  if (x <= 400) return 800 + x * 0.102
  if (x < 520) return 841 + (x - 400) * 0.21
  if (x < 1320) return lobby(x) + 51
  return 940 - 19 * clamp((x - 1320) / 110)
}
const mix = (a: number, b: number, f: number) => a + (b - a) * f
type Clock = ReturnType<typeof clock>
export function light(c: Clock) {
  const h = c.minutes / 60
  return {
    day: clamp(Math.min((h - 7) / 3, (17 - h) / 2)),
    night: clamp(Math.max((8 - h) / 2, (h - 18) / 3)),
  }
}
export class City {
  blend = 0
  layer: Phaser.GameObjects.Container
  day: Phaser.GameObjects.Image
  night: Phaser.GameObjects.Image
  decor: Phaser.GameObjects.Graphics
  skaters: Phaser.GameObjects.Image[]
  walkers: Phaser.GameObjects.Image[]
  hero: Phaser.GameObjects.Image
  pointer: Phaser.GameObjects.Triangle
  private ride: Phaser.GameObjects.Image
  private nextSpin = 0
  private revisions = new Map<Phase, string>()
  private plate(s: Phaser.Scene, phase: Phase, state: State) {
    const key = 'plaza-' + phase
    const texture = (
      s.textures.exists(key)
        ? s.textures.get(key)
        : s.textures.createCanvas(key, 1536, 1024)
    ) as Phaser.Textures.CanvasTexture
    const signature = state.done.join(',') + '-' + specialEnding(state)
    if (this.revisions.get(phase) !== signature) {
      paintPlaza(
        texture.context,
        s.textures.get(phase).getSourceImage() as HTMLImageElement,
        phase,
        state.done,
        specialEnding(state),
        true,
        state.campaign?.pattern,
      )
      texture.refresh()
      this.revisions.set(phase, signature)
    }
    return key
  }
  refreshMap(s: Phaser.Scene, img: HTMLImageElement, c: Clock, state: State) {
    const { day, night } = light(c)
    const phase = day > 0.5 ? 'day' : night > 0.5 ? 'night' : 'sky'
    const revision = phase + state.done.join(',') + specialEnding(state)
    if (img.dataset.revision === revision) return
    const canvas = document.createElement('canvas')
    canvas.width = 1536
    canvas.height = 1024
    paintPlaza(
      canvas.getContext('2d', { willReadFrequently: true })!,
      s.textures.get(phase).getSourceImage() as HTMLImageElement,
      phase,
      state.done,
      specialEnding(state),
      false,
      state.campaign?.pattern,
    )
    img.src = canvas.toDataURL('image/jpeg', 0.95)
    img.dataset.revision = revision
  }
  private sky: Phaser.GameObjects.Image
  constructor(s: Phaser.Scene) {
    this.layer = s.add.container().setDepth(2000)
    const plate = () => s.add.image(0, 0, 'sky').setOrigin(0)
    this.sky = plate()
    this.day = plate()
    this.night = plate()
    this.decor = s.add.graphics()
    s.textures.createCanvas('panorama-ride', 128, 116)
    this.ride = s.add
      .image(ridePosition.x - 64, ridePosition.y - 84, 'panorama-ride')
      .setOrigin(0)
    this.layer.add([
      s.add.rectangle(768, 512, 20000, 20000, 0x101426),
      this.sky,
      this.day,
      this.night,
      this.ride,
      this.decor,
    ])
    this.skaters = Array.from({ length: 12 }, () =>
      s.add.image(0, 0, 'side0').setOrigin(0.5, 1),
    )
    this.layer.add(this.skaters)
    this.walkers = Array.from({ length: 16 }, () =>
      s.add.image(0, 0, 'side0').setOrigin(0.5, 1),
    )
    this.hero = s.add.image(0, 0, 'side0').setOrigin(0.5, 1).setScale(0.68)
    this.pointer = s.add
      .triangle(0, 0, 0, 0, 18, 0, 9, 10, 0xffdd30)
      .setStrokeStyle(2, 0x211534)
    this.layer.add([...this.walkers, this.hero, this.pointer])
  }
  draw(
    s: Phaser.Scene,
    amt: number,
    view: string,
    x: number,
    y: number,
    hero: Phaser.GameObjects.Image,
    c: Clock,
    state: State,
    t: number,
  ) {
    this.blend = clamp(
      this.blend + ((amt >= 0.4 ? 1 : -1) * s.game.loop.delta) / 140,
    )
    this.layer.setVisible(this.blend > 0)
    if (!this.layer.visible) return
    const cam = s.cameras.main
    const f = clamp((amt - 0.25) / 0.75)
    const z =
      (Math.min(cam.width / 1536, cam.height / 1024) * Math.pow(4.5, 1 - f)) /
      cam.zoom
    const u = x / 1536
    const positions: Record<string, number> = {
      front: 356 + 218 * u,
      tower: 162 + 194 * u,
      brick: 574 - 218 * u,
      west: 55 + 107 * u,
      east:
        x < jobs[2].at
          ? mix(574, 1140, x / jobs[2].at)
          : mix(1140, 1504, clamp((x - jobs[2].at) / 390)),
      rear: 1394 - 1339 * u,
      fence: 55 + 1339 * u,
    }
    const xx = positions[view],
      hidden = view === 'rear' || view === 'fence'
    const yy = walkway(xx) + (y - 740) * 0.066
    const cx = cam.midPoint.x,
      cy = cam.midPoint.y
    const w = cam.width / cam.zoom / z,
      h = cam.height / cam.zoom / z
    const focus = (a: number, total: number, size: number) =>
      size > total
        ? total / 2
        : Phaser.Math.Clamp(
            mix(a, total / 2, f * f),
            size / 2,
            total - size / 2,
          )
    this.layer
      .setScale(z)
      .setPosition(
        cx - z * focus(xx, 1536, w),
        cy - z * focus(yy - 44, 1024, h),
      )
      .setAlpha(this.blend)
    const { day, night } = light(c)
    this.sky.setVisible(day < 1 && night < 1)
    if (this.sky.visible) this.sky.setTexture(this.plate(s, 'sky', state))
    if (day > 0) this.day.setTexture(this.plate(s, 'day', state))
    if (night > 0) this.night.setTexture(this.plate(s, 'night', state))
    this.day.setAlpha(day)
    this.night.setAlpha(night)
    this.hero
      .setTexture(hero.texture.key)
      .setFlipX(hero.flipX)
      .setPosition(xx, yy)
      .setVisible(!hidden)
    this.pointer.setPosition(xx, hidden ? 548 : yy - 45 + Math.sin(t / 240) * 4)
    const g = this.decor.clear()
    this.ride.setVisible(state.done.includes(5))
    if (this.ride.visible && t >= this.nextSpin) {
      const texture = this.ride.texture as Phaser.Textures.CanvasTexture
      const ctx = texture.context
      ctx.clearRect(0, 0, 128, 116)
      ctx.save()
      ctx.translate(64, 84)
      paintRide(ctx, t, day > 0.5)
      ctx.restore()
      texture.refresh()
      this.nextSpin = t + 65
    }
    const count = rinkSize(c)
    this.skaters.forEach((person, i) => {
      person.setVisible(i < count)
      if (!person.visible) return
      const lane = i % 3,
        cycle = t / (2490 + lane * 516)
      const a = cycle + i * 2.39996 + 0.037 * Math.sin(t / 490 + i)
      const stride = t / (184 + lane * 18) + i * 2
      const radius = 144 - lane * 29 + Math.sin(stride) * 2
      const x = 1237 + radius * Math.cos(a)
      const y = 421 + (24 - lane * 6) * Math.sin(a) + 0.045 * (x - 1237)
      const dir = Math.sin(a) > 0 ? -1 : 1
      const scale = 0.46 + 0.034 * Math.sin(a)
      g.fillStyle(0x263e79, 0.31).fillEllipse(x, y, 16, 4)
      g.lineStyle(1, 0xf2fbff, 0.7).lineBetween(
        x - dir * 10,
        y + 1,
        x - dir * 2,
        y + 1,
      )
      person
        .setTexture(
          sprite(
            s,
            (2 + i * 7) % styleCount,
            'skate',
            Math.floor(stride) % 8,
            false,
            false,
          ),
        )
        .setPosition(x, y)
        .setFlipX(dir < 0)
        .setScale(scale)
        .setAngle(dir * (8 + 3 * Math.sin(stride)))
    })
    for (let n = 0; n < 115; n++) {
      const x = (n * 317 + t / 120) % 1536,
        y = (n * 179 + t / (27 + (n % 20))) % 1024
      g.fillStyle(0xfafaff, 0.55).fillRect(x, y, 2, 2)
    }
    this.walkers.forEach((person, i) => {
      const dir = i % 2 === 0 ? 1 : -1
      let f = (t / (17500 + i * 575) + i * 0.38196) % 1
      if (dir === -1) f = 1 - f
      const a = 15 + f * 440
      const dest = i % 3 === 0 && c.rush
      let px = a,
        py = 800 + (i % 4) * 22
      if (dest) {
        const phase = (t / (17500 + i * 575) + i * 0.38196) % 1
        const u = c.hour < 12 ? phase : 1 - phase
        px = mix(442, 183, u)
        py = mix(911, 760, u)
      } else if (i % 4 === 1 || i % 4 === 2) {
        px = mix(590, 1510, f)
        py = walkway(px) + (i % 3) * 3
      }
      g.fillStyle(0x151531, 0.28).fillEllipse(px, py, 14, 4)
      person
        .setAlpha(Math.min(1, f * 24, (1 - f) * 24))
        .setVisible(i < (c.rush ? 16 : c.phase === 'Ночь' ? 2 : 5))
        .setFlipX(dest ? c.hour < 12 : dir < 0)
        .setPosition(px, py)
        .setScale(0.68 * relativeHeight(i % styleCount))
        .setTexture(
          sprite(
            s,
            i % styleCount,
            'walk',
            Math.floor(t / 110 + i) % 8,
            i % 4 === 1,
            false,
          ),
        )
    })
  }
}
