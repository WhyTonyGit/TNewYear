import { structure, steed } from './rideArt'
import { plaza, oval, pool, randomSequence, type Phase } from './plaza'
import { lightWindows } from './windows'

type G = CanvasRenderingContext2D
const twoPi = 2 * Math.PI
function lamp(
  g: G,
  x: number,
  y: number,
  r: number,
  day: boolean,
  color = '#ffb03d',
) {
  if (!day) pool(g, x, y, r * 5, r * 5, color + '80')
  oval(g, x, y, r, r * 1.25, day ? color : '#fff4bb')
}
function stringLights(
  g: G,
  day: boolean,
  left: number,
  right: number,
  top: number,
  end: number,
  sag: number,
  sections: number,
  fringe = true,
) {
  const len = right - left
  const height = (t: number) =>
    top +
    (end - top) * t +
    4 * sag * ((t * sections) % 1) * (1 - ((t * sections) % 1))
  g.beginPath()
  for (let i = 0; i <= len; i++) g.lineTo(left + i, height(i / len))
  g.lineWidth = 1.35
  g.strokeStyle = day ? '#414252' : '#513833'
  g.stroke()
  const n = sections * 14
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = left + t * len,
      y = height(t)
    if (fringe && i % 2 === 0) {
      const h = i % 14 === 0 ? 13 : i % 4 === 0 ? 7 : 4
      g.fillStyle = day ? '#66627280' : '#fdb44b9a'
      g.fillRect(x, y, 0.8, h)
      lamp(g, x, y + h, 0.94, day)
    }
    lamp(g, x, y, 1.35, day, i % 3 ? '#ffa836' : '#ffce67')
  }
}
function facade(g: G, day: boolean) {
  for (const [x, r, y, b, drop, n, fringe] of [
    [108, 428, 160, 192, 13, 4, 1],
    [105, 432, 336, 371, 13, 4, 1],
    [105, 432, 519, 554, 13, 4, 1],
    [105, 430, 651, 687, 12, 4, 1],
    [525, 1044, 349, 365, 14, 6, 1],
    [526, 823, 540, 570, 13, 4, 1],
    [823, 1206, 570, 608, 3, 5, 0],
    [1206, 1403, 608, 620, 12, 3, 1],
    [532, 1302, 720, 794, 14, 9, 0],
    [1302, 1415, 794, 762, 9, 2, 0],
    [1057, 1111, 400, 382, 7, 1, 0],
    [1111, 1362, 382, 394, 7, 3, 0],
    [1362, 1402, 394, 411, 6, 1, 0],
  ])
    stringLights(g, day, x, r, y, b, drop, n, !!fringe)
}
function snowflake(g: G, x: number, y: number, day: boolean) {
  g.save()
  g.translate(x, y)
  if (!day) pool(g, 0, 0, 22, 22, '#60cbff70')
  g.strokeStyle = day ? '#eefbff' : '#c3eeff'
  g.lineWidth = 1.6
  for (let j = 0; j < 6; j++) {
    g.rotate(Math.PI / 3)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -11)
    g.moveTo(-3, -8)
    g.lineTo(0, -5)
    g.lineTo(3, -8)
    g.stroke()
  }
  g.restore()
}
function pine(
  g: G,
  x: number,
  y: number,
  h: number,
  day: boolean,
  lit: boolean,
  star = false,
  pattern = 0,
) {
  const rng = randomSequence(710 + x)
  g.save()
  g.translate(x, y)
  const r = h * 0.285
  pool(g, -5, 2, r * 1.6, r * 0.4, '#0b102cbb')
  if (lit && !day) pool(g, 0, 0, r * 1.6, r * 0.55, '#ffb9416b')
  oval(g, 0, -1, r * 0.48, r * 0.14, '#110f28bf')
  g.fillStyle = '#594336'
  g.fillRect(-r * 0.37, -12, r * 0.74, 10)
  oval(g, 0, -3, r * 0.37, 3, '#765639')
  g.scale(h / 150, h / 150)
  const shadow = day ? '#153b40' : '#091d24'
  // Uneven drooping boughs, built bottom up so upper tiers shade the lower ones.
  for (let k = 11; k >= 0; k--) {
    const w = 6 + k * 3.1,
      base = -143 + k * 10.65
    for (let i = 0; i < 38; i++) {
      const t = (i / 37) * 2 - 1,
        depth = Math.sqrt(1 - t * t)
      const end = t * w * (0.83 + rng() * 0.22),
        drop = 8 + depth * 7 + rng() * 6
      const a = base + 3 * rng()
      g.fillStyle = shadow
      g.beginPath()
      g.moveTo(0, base - 10)
      g.lineTo(end - 3, a + drop)
      g.lineTo(end + 3, a + drop + 2)
      g.fill()
      for (let n = 0; n < 11; n++) {
        const tx = end * (0.4 + n * 0.06),
          ty = a + drop * n * 0.1
        g.fillStyle = day
          ? ['#1b4947', '#296052', '#41846b'][n % 3]
          : ['#103836', '#1b4940', '#295847'][n % 3]
        g.fillRect(tx - 2, ty, 3 + rng() * 3, 1 + rng() * 4)
        if (n > 6 && rng() < 0.22) g.fillStyle = day ? '#f0f8ff' : '#849abc'
        g.fillRect(tx, ty - 1, 1 + rng() * 3, 1.4)
      }
    }
  }
  if (lit) {
    for (let j = 0; j < 7; j++) {
      const w = 7 + j * 4.8,
        top = -128 + j * 16
      for (let i = 0; i <= 6 + j * 2; i++) {
        const f = i / (6 + j * 2)
        const u = (f * 2 - 1) * w,
          v = top + Math.sin(f * Math.PI) * 8 + 3 * rng()
        if (i % 4 === 1) {
          oval(g, u, v, 2.4, 2.8, i % 3 ? '#ad2930' : '#d99b37')
          oval(g, u - 0.6, v - 1, 0.85, 1, '#ffdeb4')
        } else if (pattern) {
          const hue = ['#ff69ae', '#6bfaff', '#91ff85'][(i + j) % 3]
          if (!day) pool(g, u, v, 10, 10, hue + 'b0')
          oval(g, u, v, 1.9, 1.9, hue)
        } else lamp(g, u, v, 0.95 + rng() * 0.65, day)
      }
    }
  }
  if (star) {
    if (!day) pool(g, 0, -151, 27, 26, '#ffbd50d0')
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 4 : 11
      g.lineTo(r * Math.sin(a), -151 - r * Math.cos(a))
    }
    g.fillStyle = '#ffcb41'
    g.fill()
    lamp(g, 0, -151, 2.5, day)
  }
  g.restore()
}
function capy(g: G, day: boolean, lit: boolean, pattern: number) {
  // The statue has a permanent unlit group of firs. Only their lights are a job.
  const x = 505,
    y = 849
  pool(g, x, y, 66, 13, '#0b0c2eaa')
  pine(g, 468, 838, 65, day, lit, false, pattern)
  pine(g, 486, 833, 82, day, lit, false, pattern)
  pine(g, 523, 834, 76, day, lit, false, pattern)
  pine(g, 541, 840, 59, day, lit, false, pattern)
  g.save()
  g.translate(x, y)
  if (lit && !day) pool(g, 0, 1, 54, 10, '#ffc25288')
  oval(g, 0, 0, 19, 4, '#140f21bd')
  // Thin stone plinth with the statue's shadow underneath.
  oval(g, 0, -2, 18, 4, '#403a49')
  oval(g, 0, -4, 18, 4, day ? '#eddedb' : '#9e7e67')
  function form(x: number, y: number, w: number, h: number, colors: string[]) {
    const grad = g.createRadialGradient(
      x - w * 0.25,
      y - h * 0.45,
      0,
      x,
      y,
      Math.max(h, w) * 1.12,
    )
    colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v))
    g.fillStyle = grad
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, twoPi)
    g.fill()
  }
  const coat = ['#ffdf67', '#f4ac10', '#93500f'],
    fur = ['#e0b685', '#9b6b47', '#553331']
  for (const side of [-1, 1]) {
    form(6 * side, -6, 5, 3, fur)
    form(11 * side, -16, 5, 10, coat)
  }
  form(0, -18, 11, 14, coat)
  g.fillStyle = '#573a29'
  g.fillRect(-1, -18, 1, 11)
  g.fillStyle = '#fff0cc'
  g.fillRect(-4, -24, 8, 7)
  g.fillStyle = '#473027'
  g.fillRect(-2, -23, 5, 1.5)
  g.fillRect(0, -22, 1.3, 4)
  form(0, -35, 12, 11, fur)
  for (const x of [-9, 9]) {
    form(x, -43, 3.3, 4, fur)
    oval(g, x, -43, 1.5, 2, '#674032')
  }
  for (const x of [-7, 6]) oval(g, x, -36, 1.15, 1.45, '#221720')
  form(-3, -31, 6.8, 4.6, ['#9c6c54', '#613e37'])
  oval(g, -4, -33, 2.8, 1.7, '#342026')
  form(0, -45, 9, 4.5, coat)
  oval(g, 0, -43, 10, 2, '#ffd13c')
  form(0, -50, 3, 3, coat)
  if (!day) {
    g.fillStyle = '#32194332'
    g.globalCompositeOperation = 'source-atop'
    oval(g, 0, -21, 14, 15, '#2c1f6326')
  }
  g.restore()
}
function wreath(g: G, day: boolean) {
  const rng = randomSequence(132)
  g.save()
  g.translate(185, 694)
  pool(g, 1, 3, 23, 23, '#150c2f88')
  for (let j = 0; j < 132; j++) {
    const a = j * 2.4,
      r = 11 + rng() * 6,
      x = r * Math.cos(a),
      y = r * Math.sin(a)
    oval(g, x, y, 2, 2, ['#124339', '#215839', '#0a332b', '#51855c'][j % 4])
  }
  for (let j = 0; j < 24; j++) {
    const a = (j * twoPi) / 24,
      x = 14 * Math.cos(a),
      y = 14 * Math.sin(a)
    if (j % 3 === 0) oval(g, x, y, 2, 2, '#b6282d')
    else lamp(g, x, y, 1, day)
  }
  g.fillStyle = '#c52939'
  g.fill(new Path2D('M0 14L-9 10L-9 18L-2 16L-6 24L0 21L5 24L3 16L9 18L9 10Z'))
  lamp(g, 0, 14, 1.6, day)
  g.restore()
}
export const ridePosition = { x: 1477, y: 876, scale: 0.67 }
function carouselFloor(g: G, day: boolean) {
  const { x, y } = ridePosition
  g.save()
  g.translate(x, y)
  g.scale(ridePosition.scale, ridePosition.scale)
  g.translate(-x, -y)
  pool(g, x - 20, y + 4, 107, 32, day ? '#2f326385' : '#060624e8')
  if (!day) {
    pool(g, x, y + 5, 118, 35, '#ffb242aa')
    const rng = randomSequence(198)
    for (let i = 0; i < 56; i++) {
      const v = rng() * 140 - 70
      pool(
        g,
        x + v,
        y + 18 + rng() * 8,
        1 + rng() * 3,
        8 + rng() * 19,
        '#ffae4336',
      )
    }
  }
  oval(g, x, y + 3, 75, 24, '#1c17398f')
  oval(g, x, y + 2, 71, 22, '#25151edb')
  g.restore()
}
function carouselAssets() {
  const pieces = {
    base: structure('base'),
    column: structure('column'),
    rail: structure('rail'),
  }
  const horses = Array.from({ length: 8 }, (_, i) => steed(i % 4, i > 3))
  return { pieces, horses }
}
let art: ReturnType<typeof carouselAssets> | undefined
// Looking down from the towers exposes the top of the canopy and compresses the posts.
export function paintRide(g: G, time: number, day: boolean) {
  const { pieces, horses } = (art ??= carouselAssets())
  g.save()
  g.scale(ridePosition.scale, ridePosition.scale)
  g.save()
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.scale(0.244, 0.212)
  const part = (name: keyof typeof pieces) =>
    g.drawImage(pieces[name], -330, -454)
  g.save()
  g.scale(1, 1.65)
  part('base')
  g.restore()
  const angles = horses
    .map((_, i) => ({ i, a: (i * Math.PI) / 4 + 0.2 + time / 2080 }))
    .sort((a, b) => Math.sin(a.a) - Math.sin(b.a))
  angles.forEach(({ i, a }, k) => {
    if (k === 4) part('column')
    const z = Math.sin(a)
    g.save()
    g.translate(201 * Math.cos(a), z * 55)
    g.fillStyle = '#653a21'
    g.fillRect(-4, -296, 8, 265)
    g.fillStyle = '#eabe68'
    g.fillRect(-2, -296, 4, 265)
    g.scale((z > 0 ? -1 : 1) * (0.68 + 0.33 * Math.abs(z)), 1)
    g.drawImage(
      horses[(i % 4) + (Math.abs(z) < 0.32 ? 4 : 0)],
      -86,
      -203 + 12 * Math.sin(3 * a + time / 410),
    )
    g.restore()
  })
  g.save()
  g.scale(1, 1.35)
  part('rail')
  g.restore()
  g.restore()
  // Snow falls on the upward-facing panels and accumulates along the eaves.
  g.save()
  const roof = -65
  oval(g, 0, roof + 6, 71, 22, '#4e251f')
  for (let j = 0; j < 20; j++) {
    const a = (j * twoPi) / 20,
      b = ((j + 1) * twoPi) / 20
    g.beginPath()
    g.moveTo(0, -95)
    g.ellipse(0, roof, 71, 21, 0, a, b)
    g.closePath()
    const light = 0.45 + 0.45 * Math.cos(a - 2)
    g.fillStyle = day
      ? 'hsl(39 74% ' + (51 + 17 * light) + '%)'
      : 'hsl(34 83% ' + (31 + 27 * light) + '%)'
    g.fill()
    g.strokeStyle = day ? '#fff5d5' : '#ffd489'
    g.lineWidth = 0.95
    g.stroke()
  }
  g.fillStyle = day ? '#fcfcff' : '#d7e1fb'
  g.fill(
    new Path2D(
      'M-28 -85L0 -96L27 -86L12 -87L10 -86L8 -88L0 -87L-3 -86L-9 -87Z',
    ),
  )
  oval(g, 0, -94, 4, 2, '#d58437')
  g.fillStyle = '#8c5a30'
  g.fillRect(-1, -106, 2, 12)
  oval(g, 0, -105, 2.4, 2.4, '#ffba33')
  lamp(g, 0, -107, 1.5, day)
  g.beginPath()
  g.ellipse(0, roof, 71, 21, 0, 0, twoPi)
  g.strokeStyle = day ? '#f7faff' : '#bbcbe1'
  g.lineWidth = 2.2
  g.stroke()
  for (let n = 0; n < 32; n++) {
    const a = (n * Math.PI) / 31,
      x = 70 * Math.cos(a),
      y = roof + 21 * Math.sin(a)
    g.fillStyle = '#a54a22'
    g.fillRect(x - 1, y + 1, 2, 5)
    lamp(g, x, y + 3, 1, day)
    if (n % 2) lamp(g, x, y + 6, 1, day)
  }
  if (!day) pool(g, 0, -24, 67, 36, '#ffbf452b')
  g.restore()
  g.restore()
}
export function paintPlaza(
  g: G,
  plate: CanvasImageSource,
  phase: Phase,
  done: readonly number[],
  heart = false,
  animated = false,
  pattern = 0,
) {
  const day = phase === 'day'
  g.save()
  plaza(g, plate, phase)
  if (heart) lightWindows(g)
  if (done.includes(6)) facade(g, day)
  if (done.includes(4))
    for (let i = 0; i < 6; i++) snowflake(g, 141 + i * 49, 602 + i * 5, day)
  if (done.includes(1)) wreath(g, day)
  if (done.includes(3)) {
    stringLights(g, day, 442, 518, 681, 687, 10, 2, true)
    lamp(g, 480, 692, 3, day)
  }
  capy(g, day, done.includes(0), pattern)
  if (done.includes(2)) {
    const x = 1170,
      y = 914
    if (!day) pool(g, x, y - 54, 75, 86, '#ffbb4b35')
    pine(g, x, y, 145, day, true, true)
  }
  if (done.includes(5)) {
    carouselFloor(g, day)
    if (!animated) {
      g.save()
      g.translate(ridePosition.x, ridePosition.y)
      paintRide(g, 0, day)
      g.restore()
    }
  }
  g.restore()
}

export function capyLights(pattern: number) {
  const result = []
  for (const [x, y, w, h] of [
    [1051, 394, 53, 191],
    [1135, 348, 49, 221],
    [1290, 361, 44, 202],
    [1388, 430, 45, 158],
  ]) {
    for (let k = 1; k <= 5; k++) {
      const a = (w * (k + 1)) / 6
      for (let i = 0; i <= k * 2; i++) {
        const u = x - a + (2 * a * i) / (k * 2)
        const color = pattern
          ? [0xff99db, 0x88ffff, 0xc0ff98][Math.floor(u) % 3]
          : 0xfff8bf
        result.push({
          x: u,
          y: y + (h * k) / 6 + 7 * Math.cos(i * 4 + k),
          color,
        })
      }
    }
  }
  return result
}
