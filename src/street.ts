import Phaser from 'phaser'
import type { clock } from './progress'
import type { WinterSound } from './audio'
import { bugs, crowdSize, routine, schedule, slips, type Pose } from './crowd'
import { pathY, bankY } from './clearance'
import {
  cleanerStyle,
  commuter,
  styleCount,
  relativeHeight,
  streetScale,
} from './commuter'
import { Snow } from './snow'

export function sprite(
  scene: Phaser.Scene,
  id: number,
  pose: Pose,
  phase: number,
  laptop: boolean,
  angry: boolean,
) {
  const variant =
    pose === 'walk' || pose === 'skate' || pose === 'push' || pose === 'toss'
      ? phase
      : angry
        ? phase % 2
        : 0
  const key = 'ped-' + [id, pose, variant, +laptop, +angry].join('-')
  if (!scene.textures.exists(key))
    scene.textures.addCanvas(key, commuter(id, pose, variant, laptop, angry))
  return key
}
function bubble(s: Phaser.Scene) {
  const text = s.add
    .text(0, -29, '', {
      fontFamily: 'Pixel, monospace',
      fontSize: '14px',
      color: '#251932',
    })
    .setOrigin(0.5)
  const bg = s.add.graphics()
  const group = s.add
    .container(0, 0, [bg, text])
    .setDepth(1030)
    .setVisible(false)
  return (words: string, x: number, y: number, alpha: number, zoom: number) => {
    group.setVisible(!!words)
    if (!words) return
    if (text.text !== words) text.setText(words)
    const scale = Math.min(
      1.05,
      1.05 / zoom,
      s.cameras.main.width / (text.width + 55) / zoom,
    )
    const w = Math.ceil(text.width / 2) + 14
    const screen = s.cameras.main
    const bound = screen.width / 2 / zoom - (w + 6) * scale
    const center = Phaser.Math.Clamp(
      x,
      screen.midPoint.x - bound,
      screen.midPoint.x + bound,
    )
    const tip = Phaser.Math.Clamp((x - center) / scale, -w + 18, w - 18)
    group.setPosition(center, y).setScale(scale).setAlpha(alpha)
    bg.clear()
    for (let i = 0; i < 2; i++) {
      const a = w - 3 * i,
        b = -49 + i * 3
      bg.fillStyle(i ? 0xfff9df : 0x211737)
        .fillRect(-a + 6, b, a * 2 - 12, 40 - 6 * i)
        .fillRect(-a + 3, b + 3, 2 * a - 6, 34 - 6 * i)
        .fillRect(-a, b + 6, 2 * a, 28 - 6 * i)
      for (let n = 0; n < 5; n++)
        bg.fillRect(
          tip - 11 + n * 2 + 3 * i,
          -10 + n * 3 - 3 * i,
          22 - 4 * n - 4 * i,
          4,
        )
    }
  }
}
function makeActor(s: Phaser.Scene, i: number) {
  const plan = schedule(i, 0, 0)
  if (plan.act === 'slip') plan.stop += Math.random() * 110 - 55
  const body = s.add.image(0, 0, 'side0').setOrigin(0.5, 1)
  return {
    body,
    shadow: s.add.ellipse(0, 0, 66, 12, 0x23193d, 0.25),
    speak: bubble(s),
    plan,
    lap: 0,
    distance: [268, -65, -105, 1004, -510, 736, 425][i],
    speed: [128, 142, 107, 115, 153, 129, 169][i],
    id: i,
    alpha: 0,
    ms: -1,
    acted: false,
    left: i % 2 === 1,
    door: i % 2 === 1,
    step: 0,
    last: 0,
  }
}
export class Street {
  people: ReturnType<typeof makeActor>[]
  talkingTo = -1
  nearest(x: number, y: number) {
    let id = -1,
      distance = 145
    for (const p of this.people) {
      if (!p.body.visible || p.alpha < 0.6) continue
      const pose = routine(p.plan.act, p.ms).pose
      if (pose !== 'walk' && pose !== 'front') continue
      const d = Math.hypot(p.body.x - x, p.body.y - y)
      if (d < distance) {
        id = p.id
        distance = d
      }
    }
    return id
  }
  private cleaner: Phaser.GameObjects.Image
  private scoop: Phaser.GameObjects.Graphics
  private shade: Phaser.GameObjects.Ellipse
  snow: Snow
  last = 0
  constructor(private scene: Phaser.Scene) {
    this.people = Array.from({ length: 7 }, (_, i) => makeActor(scene, i))
    this.snow = new Snow(scene)
    this.cleaner = scene.add.image(0, 0, 'side0').setOrigin(0.5, 1)
    this.scoop = scene.add.graphics()
    this.shade = scene.add.ellipse(0, 0, 85, 16, 0x151433, 0.35)
  }
  private shovel(
    view: string,
    dt: number,
    elapsed: number,
    hx: number,
    hy: number,
  ) {
    const lane = this.snow.sweep(view, dt, elapsed)
    const y = pathY(view, lane.lane)
    const scale = streetScale(y) * relativeHeight(cleanerStyle)
    const x = lane.blade - 27 * scale * lane.direction
    const phase =
      lane.pause > 0
        ? Math.min(7, Math.floor((1130 - lane.pause) / 141))
        : Math.floor(lane.distance / 11) % 8
    const key = sprite(
      this.scene,
      cleanerStyle,
      lane.pause ? 'toss' : 'push',
      phase,
      false,
      false,
    )
    const fade =
      y > hy && y - hy < 126
        ? Phaser.Math.Clamp(Math.abs(x - hx) / 115, 0.38, 1)
        : 1
    this.cleaner
      .setTexture(key)
      .setScale(scale)
      .setPosition(x, y)
      .setFlipX(lane.direction < 0)
      .setAlpha(fade)
      .setDepth(y + 0.3)
    this.shade
      .setPosition(x, y - 4)
      .setDepth(y - 1)
      .setAlpha(0.26 * fade)
    const g = this.scoop.clear().setDepth(y + 0.5)
    if (!lane.load) return
    const progress =
      Phaser.Math.Clamp((lane.pause ? 1130 - lane.pause : 0) - 550, 0, 370) /
      370
    const rise = lane.pause ? [0, 1, 6, 16, 24, 24, 14, 4][phase] : 0
    const endY = bankY(view, lane.lane)
    const base = y - (progress ? 24 : rise) * scale
    const midX = lane.blade + lane.direction * (10 + 51 * progress)
    const midY =
      base + (endY - base) * progress - 4 * progress * (1 - progress) * 67
    const w = 11 + Math.sqrt(lane.load) * 2.6
    for (let i = -Math.round(w); i <= w; i += 2) {
      const h = Math.ceil(
        (7 + lane.load * 0.42) *
          Math.sqrt(Math.max(0, 1 - (i / w) ** 2)) *
          (1 + 0.1 * Math.sin(i)),
      )
      const u = Math.round(midX + i),
        v = Math.round(midY - h)
      g.fillStyle(0x9cb8dc)
        .fillRect(u, v, 2, h)
        .fillStyle(0xdce9ff)
        .fillRect(u, v, 2, h * 0.75)
        .fillStyle(0xffffff)
        .fillRect(u, v, 2, h * 0.4)
    }
    if (progress > 0)
      for (let i = 0; i < 17; i++) {
        const d = Math.sin(progress * Math.PI)
        g.fillStyle(0xf6fcff).fillRect(
          midX + d * 43 * Math.sin(i * 18),
          midY + d * 25 * Math.cos(i * 13),
          4,
          4,
        )
      }
  }
  update(
    view: string,
    t: number,
    c: ReturnType<typeof clock>,
    elapsed: number,
    heroX: number,
    heroY: number,
    sound: WinterSound,
    close: boolean,
    guideId = -1,
  ) {
    const dt = Math.max(0, Math.min(80, t - this.last))
    this.last = t
    this.shovel(view, dt, elapsed, heroX, heroY)
    this.snow.update(view, elapsed)
    const count = crowdSize(c)
    let speaking = false
    this.people.forEach((p, i) => {
      // Keep the colleague from the opening scene beside the same row of trees.
      if (guideId >= 0 && i === guideId && view === 'front') {
        if (p.id !== guideId) {
          const other = this.people.find((person) => person.id === guideId)
          if (other) other.id = p.id
          p.id = guideId
        }
        p.ms = -1
        const x = 942,
          y = 716
        p.alpha = 1
        p.body
          .setVisible(true)
          .setAlpha(1)
          .setTexture(sprite(this.scene, guideId, 'front', 0, false, false))
          .setFlipX(false)
          .setScale(streetScale(y))
          .setPosition(x, y)
          .setDepth(y)
        p.shadow
          .setVisible(true)
          .setAlpha(0.28)
          .setPosition(x, y - 2)
          .setDepth(y - 1)
        const line =
          guideId === 1
            ? 'Я Антон. На минутку?'
            : heroX > 1020
              ? 'Нажми «Украсить»'
              : 'К ёлкам →'
        p.speak(
          close && heroX > 620 && heroX < 1310 ? line : '',
          x,
          y - 141,
          1,
          this.scene.cameras.main.zoom,
        )
        speaking = true
        return
      }
      if (this.talkingTo === p.id) {
        p.body
          .setTexture(sprite(this.scene, p.id, 'front', 0, false, false))
          .setFlipX(false)
          .setAlpha(1)
        p.speak('', 0, 0, 0, 1)
        return
      }
      const enabled = i < count
      p.alpha = Phaser.Math.Clamp(
        p.alpha + ((enabled ? 1 : -1) * dt) / 690,
        0,
        1,
      )
      if (!p.alpha) {
        p.body.setVisible(false)
        p.shadow.setVisible(false)
        p.speak('', 0, 0, 0, 1)
        return
      }
      const audible =
        close &&
        Math.abs(heroX - (p.left ? 1536 - p.distance : p.distance)) < 665
      if (p.distance > 1650) {
        p.lap++
        p.distance = -110 - Math.random() * 210
        p.speed = 101 + Math.random() * 79
        p.plan = schedule(i, p.lap, Math.random())
        p.id = (i + 7 * p.lap) % styleCount
        while (this.people.some((other) => other !== p && other.id === p.id))
          p.id = (p.id + 1) % styleCount
        p.acted = false
        p.ms = -1
        p.door = i % 2 === 0 && c.rush
        p.left = p.door ? c.hour < 12 : Math.random() < 0.5
      }
      if (!p.acted && p.distance >= p.plan.stop) {
        p.ms = 0
        p.acted = true
        if (audible && p.plan.act === 'slip') sound.effect('slip')
      }
      const prev = routine(p.plan.act, p.ms)
      if (p.ms >= 0) p.ms += dt
      const action = routine(p.plan.act, p.ms)
      if (audible && action.pose === 'open' && prev.pose === 'lift')
        sound.effect('open')
      if (
        audible &&
        (action.pose === 'phone' || action.pose === 'tap') &&
        prev.pose === 'raise'
      )
        sound.effect('phone')
      if (audible && action.pose === 'type' && prev.pose === 'type2')
        sound.effect('key')
      if (!action.still) {
        p.distance += (dt * p.speed) / 1000
        p.step += (dt * p.speed) / 1000
      } else if (p.plan.act === 'slip' && p.ms < 440)
        p.distance += dt * 0.32 * (1 - p.ms / 440)
      const door = view === 'tower' && p.door
      const v = p.left ? 1536 - p.distance : p.distance
      const x = door ? 155 + v * 0.9 : v
      const path = [738, 814, 857, 763, 793, 845, 728][i]
      const y = door
        ? 551 + Phaser.Math.Clamp(v / 310, 0, 1) * (path - 551)
        : path + Math.sin(p.distance / 120 + i) * 7
      const alpha =
        p.alpha *
        (door ? Phaser.Math.Clamp(v / 60, 0, 1) : 1) *
        (y > heroY && y < heroY + 122
          ? Phaser.Math.Clamp(Math.abs(heroX - x) / 115, 0.26, 1)
          : 1)
      const scale = streetScale(y) * relativeHeight(p.id)
      const phase = action.still
        ? Math.floor(t / 110) % 8
        : Math.floor(p.step / 11) % 8
      const key = sprite(
        this.scene,
        p.id,
        action.pose,
        phase,
        p.plan.laptop,
        action.angry,
      )
      p.body
        .setVisible(true)
        .setAlpha(alpha)
        .setPosition(x, y)
        .setDepth(y)
        .setFlipX(action.pose !== 'front' && p.left)
        .setScale(scale)
        .setTexture(key)
      p.shadow
        .setVisible(true)
        .setScale(scale / 2.42)
        .setAlpha(alpha * 0.24)
        .setDepth(y - 1)
        .setPosition(x, y - 3)
      if (p.step - p.last > 44) {
        p.last = p.step
        this.snow.print(view, x, y, p.left ? Math.PI : 0, elapsed, true)
      }
      let words = ''
      if (
        !speaking &&
        close &&
        (action.angry || action.swear) &&
        Math.abs(this.scene.cameras.main.midPoint.x - x) <
          this.scene.cameras.main.width / this.scene.cameras.main.zoom / 2
      ) {
        words = action.swear
          ? sound.family
            ? 'Ой, каток внизу тоже!'
            : slips[p.lap % slips.length]
          : bugs[p.lap % bugs.length]
        speaking = true
      }
      p.speak(
        words,
        x,
        y - (action.swear ? 43 : 54) * scale,
        p.alpha,
        this.scene.cameras.main.zoom,
      )
    })
  }
}
