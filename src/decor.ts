import { capyLights } from './officeArt'
import Phaser from 'phaser'
import { jobs } from './rules'
export function makeGlow(scene: Phaser.Scene) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!,
    grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
  grad.addColorStop(0, '#fff5b4')
  grad.addColorStop(0.24, '#ffb239ad')
  grad.addColorStop(1, '#ff810000')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  scene.textures.addCanvas('light', c)
}
export function decorate(
  s: Phaser.Scene,
  group: Phaser.GameObjects.Container,
  id: number,
  view: string,
  pattern = 0,
) {
  const g = s.add.graphics()
  group.add(g)
  function bulb(x: number, y: number, n = 1, color = 0xfff8bf) {
    const b = s.add
      .image(x, y, 'light')
      .setScale(n * 0.75)
      .setBlendMode(Phaser.BlendModes.ADD)
    if (pattern && id === 0) b.setTint(color)
    group.add(b)
    g.fillStyle(color).fillRect(x - 3 * n, y - 3 * n, 6 * n, 6 * n)
    s.tweens.add({
      targets: b,
      alpha: 0.52,
      duration: 650 + Math.random() * 800,
      yoyo: true,
      repeat: -1,
    })
  }
  function string(x: number, y: number, end: number, sag: number, step = 22) {
    const f = (t: number) => y + sag * Math.sin(Math.PI * t)
    const n = Math.ceil((end - x) / step)
    g.lineStyle(3, 0x443335, 0.9).beginPath().moveTo(x, y)
    for (let i = 1; i <= n; i++) g.lineTo(x + ((end - x) * i) / n, f(i / n))
    g.strokePath()
    for (let i = 0; i <= n; i++)
      bulb(x + ((end - x) * i) / n, f(i / n) + 5, 0.8)
  }
  function star(x: number, y: number, r: number) {
    const pts = Array.from(
      { length: 10 },
      (_, i) =>
        new Phaser.Math.Vector2(
          x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.46 : 1),
          y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.46 : 1),
        ),
    )
    g.fillStyle(0xffce36)
      .fillPoints(pts, true)
      .lineStyle(3, 0xfff8ac)
      .strokePoints(pts, true)
    bulb(x, y, 1.8)
  }
  function tree(x: number, y: number, w: number, h: number) {
    if (id === 2) snowflake(x, y, 23)
    for (let k = 1; k <= 5; k++) {
      const a = (w * (k + 1)) / 6
      string(x - a, y + (h * k) / 6, x + a, a * 0.33, 17)
      for (let i = 0; i < k; i++) {
        const xx = x - a + (2 * a * (i + 0.33)) / k,
          yy = y + (h * k) / 6 + 18
        g.fillStyle(i % 2 ? 0xfcc243 : 0xf9fcff)
          .fillCircle(xx, yy, 6)
          .fillStyle(0xffefb5)
          .fillRect(xx - 3, yy - 3, 3, 3)
      }
    }
  }
  if (id === 0)
    for (const { x, y, color } of capyLights(pattern))
      bulb(x, y, pattern ? 0.57 : 0.43, color)
  if (id === 1) {
    string(56, 220, 252, 42)
    for (let i = 0; i < 48; i++) {
      const a = (Math.PI * i) / 24,
        x = 155 + Math.sin(a) * 48,
        y = 314 + Math.cos(a) * 48
      g.fillStyle([0x0d493b, 0x126049, 0x328556][i % 3]).fillCircle(x, y, 16)
      if (i % 3 === 0) bulb(x, y, 0.76)
      else if (i % 2) g.fillStyle(0xe82f38).fillCircle(x, y, 5)
    }
    g.fillStyle(0xd52b36)
      .fillTriangle(155, 360, 122, 344, 125, 379)
      .fillTriangle(155, 360, 187, 344, 184, 379)
    g.fillStyle(0xff565a).fillCircle(155, 360, 10)
  }
  if (id === 2) tree(jobs[2].x, jobs[2].y, 98, 348)
  if (id === 3) {
    string(563, 245, 797, 46)
    string(797, 245, 1040, 46)
    for (let i = 0; i < 2; i++)
      for (let k = 1; k < 7; k++) {
        const px = 563 + i * 234 + (k * 234) / 7,
          py = 245 + 46 * Math.sin((k * Math.PI) / 7)
        g.fillStyle(k % 2 ? 0xc3283b : 0xf8ce37).fillTriangle(
          px - 10,
          py,
          px + 10,
          py,
          px,
          py + 27,
        )
      }
    star(797, 270, 24)
  }

  function snowflake(x: number, y: number, r: number) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      const u = Math.sin(a) * r,
        v = Math.cos(a) * r
      g.lineStyle(4, 0xe3fbff).lineBetween(x, y, x + u, y + v)
      for (const d of [-1, 1])
        g.lineBetween(
          x + 0.55 * u,
          y + 0.55 * v,
          x + 0.8 * u + d * 0.25 * v,
          y + 0.8 * v - d * 0.25 * u,
        )
      bulb(x + u, y + v, 0.38)
    }
    bulb(x, y, 0.95)
  }
  if (id === 4)
    for (let k = 0; k < 4; k++) {
      const x = 799 + k * 157
      g.lineStyle(2, 0xfef5c0).lineBetween(x, 276, x, 364)
      snowflake(x, k % 2 ? 375 : 394, k % 2 ? 34 : 49)
    }
  if (id === 6) {
    for (let i = 0; i < (view === 'east' ? 3 : 6); i++) {
      const x = i * 256
      string(x, 251, x + 256, 54, 17)
      for (let k = 1; k < 11; k++) {
        const y = 255 + 54 * Math.sin((k * Math.PI) / 11)
        const px = x + (k * 256) / 11
        const h = 22 + 18 * (k % 3)
        g.lineStyle(1, 0xfbd491, 0.65).lineBetween(px, y, px, y + h)
        bulb(px, y + h, 0.65)
      }
    }
  }
}
export function marker(scene: Phaser.Scene, id: number) {
  const j = jobs[id],
    c = scene.add.container(
      j.x,
      id === 2
        ? 231
        : id === 1
          ? 459
          : id === 6
            ? 440
            : Math.max(300, j.y - 59),
    )
  const g = scene.add.graphics()
  g.fillStyle(0x19142f)
    .fillRoundedRect(-26, -26, 52, 52, 7)
    .fillTriangle(-13, 24, 13, 24, 0, 38)
  g.fillStyle(0xffce32)
    .fillRoundedRect(-22, -22, 44, 44, 5)
    .fillTriangle(-10, 21, 10, 21, 0, 32)
  g.fillStyle(0xfff4a8).fillRect(-17, -20, 34, 4)
  g.fillStyle(0x2a1832).fillRect(-4, -13, 8, 16).fillRect(-4, 7, 8, 7)
  c.add(g)
  scene.tweens.add({
    targets: c,
    y: c.y - 10,
    duration: 750,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  })
  return c
}
