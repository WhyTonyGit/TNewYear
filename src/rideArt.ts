// Separate transparent layers let the horses orbit behind the drum and in front of it.
type Paint = string | CanvasGradient
function painter(w: number, h: number, cx: number, cy: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  c.translate(cx, cy)
  function gradient(
    x: number,
    y: number,
    u: number,
    v: number,
    ...colors: string[]
  ) {
    const g = c.createLinearGradient(x, y, u, v)
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  function disc(x: number, y: number, a: number, b: number, color: Paint) {
    c.beginPath()
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function box(x: number, y: number, w: number, h: number, color: Paint) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function path(d: string, fill: Paint, edge?: Paint, width = 1.6) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (edge) {
      c.lineJoin = 'round'
      c.lineWidth = width
      c.strokeStyle = edge
      c.stroke(p)
    }
  }
  function glow(x: number, y: number, r: number) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, '#ffec91ed')
    g.addColorStop(0.26, '#ffaf315f')
    g.addColorStop(1, '#ff962300')
    disc(x, y, r, r, g)
  }
  function lamp(x: number, y: number, r: number) {
    glow(x, y, r * 5)
    disc(x, y, r * 1.35, r * 1.35, '#ffc451')
    disc(x, y, r, r * 1.07, '#ffffdf')
  }
  const brass = (x: number, w: number) =>
    gradient(
      x,
      0,
      x + w,
      0,
      '#663128',
      '#e08a23',
      '#fff5a8',
      '#d99526',
      '#73361f',
    )
  return { canvas, c, path, box, disc, lamp, glow, gradient, brass }
}
const dark = '#492039',
  gold = '#ffcf54',
  cream = '#fff5ca'
export function structure(layer: 'base' | 'column' | 'roof' | 'rail') {
  const { canvas, c, path, box, disc, lamp, glow, gradient, brass } = painter(
    660,
    532,
    330,
    454,
  )
  const arc = (x: number, y: number, r: number, h: number) =>
    y + h * Math.sqrt(1 - (x / r) ** 2)
  const wood = gradient(
    -260,
    0,
    260,
    0,
    '#4e2028',
    '#9d451e',
    '#d4904a',
    '#964423',
    '#79302b',
  )
  if (layer === 'base') {
    disc(0, 8, 309, 62, '#31204655')
    disc(0, 5, 281, 55, '#23163688')
    for (const [y, r, h, color] of [
      [-2, 270, 49, dark],
      [-6, 269, 48, wood],
      [-13, 268, 48, '#ffcf52'],
      [-17, 268, 48, wood],
      [-28, 268, 48, '#ffe383'],
    ] as const)
      disc(0, y, r, h, color)
    const floor = gradient(
      0,
      -71,
      0,
      14,
      '#713727',
      '#cd9042',
      '#f6c26c',
      '#ad592e',
    )
    disc(0, -28, 261, 45, floor)
    for (let i = 0; i < 60; i++) {
      const a = (i / 30) * Math.PI
      path(
        'M0 -28 L' + 260 * Math.cos(a) + ' ' + (-28 + 44 * Math.sin(a)),
        '',
        '#69342260',
        1,
      )
    }
    for (let i = -21; i <= 21; i++) {
      const x = i * 12.6
      lamp(x, arc(x, -18, 269, 48), 2.1)
    }
    for (let i = 0; i < 6; i++) glow(i * 88 - 220, 35, 47)
  }
  if (layer === 'column') {
    const cylinder = gradient(
      -84,
      0,
      84,
      0,
      '#7f361b',
      '#c37c16',
      '#ffca26',
      '#ffc329',
      '#e69b0d',
      '#9f5215',
    )
    disc(0, -30, 96, 19, '#562326aa')
    box(-84, -298, 168, 265, cylinder)
    disc(0, -33, 84, 13, cylinder)
    for (let i = -7; i < 7; i++) {
      const l = 84 * Math.sin((i * Math.PI) / 14),
        r = 84 * Math.sin(((i + 1) * Math.PI) / 14)
      const y = arc((l + r) / 2, -274, 84, 6)
      path(
        'M' +
          l +
          ' ' +
          y +
          ' L' +
          r +
          ' ' +
          y +
          ' L' +
          (l + r) / 2 +
          ' ' +
          (y + 59) +
          'Z',
        '#fff2c9',
      )
    }
    for (let i = -2; i <= 2; i++) {
      const x = 81 * Math.sin(i * 0.68),
        y = arc(x, -171, 84, 10),
        w = 10 * Math.cos(i * 0.58)
      c.save()
      c.translate(x, y)
      c.scale(w / 10, 1)
      path('M-10 -9H10V2Q10 10 0 14Q-10 10 -10 2Z', cream, '#db9325')
      box(-6, -5, 12, 4, dark)
      box(-2, -3, 4, 10, dark)
      c.restore()
    }
    for (const y of [-277, -211, -74, -54, -40, -30]) {
      const r = y === -30 ? 92 : 86
      for (let i = -r; i < r; i++) {
        const v = arc(i, y, r, 12)
        box(i, v, 1, 6, '#7b3716')
        box(i, v, 1, 3, gold)
        box(i, v, 1, 1, cream)
      }
    }
    for (let i = -6; i <= 6; i++) {
      const x = 83 * Math.sin(i * 0.235)
      lamp(x, arc(x, -284, 84, 7), 2.1)
    }
  }
  if (layer === 'roof') {
    // A broad cornice and a low, snow-dusted crown above the visible bulb rings.
    path(
      'M-282 -336 Q-75 -356 0 -407 Q75 -356 282 -336Z',
      gradient(0, -408, 0, -328, '#ffd353', '#f6a82a', '#994017'),
      dark,
      3,
    )
    for (let i = -8; i < 8; i++) {
      const x = 279 * Math.sin((i * Math.PI) / 16)
      path('M0 -403 Q' + x * 0.32 + ' -365 ' + x + ' -337', '', '#ffdd71', 2)
    }
    path(
      'M-264 -338 Q-67 -362 -8 -406H8Q67 -362 264 -338Q104 -350 69 -362Q41 -361 11 -381Q-5 -373 -19 -379Q-92 -350 -264 -338',
      '#e9edff',
    )
    disc(0, -405, 12, 7, '#8e4a1f')
    box(-3, -430, 6, 24, brass(-3, 6))
    disc(0, -429, 7, 8, gold)
    lamp(0, -431, 3)
    const rim = gradient(
      -289,
      0,
      289,
      0,
      '#814019',
      '#eb9d14',
      '#ffdd49',
      '#ffc020',
      '#c47113',
      '#84311e',
    )
    box(-288, -337, 576, 54, rim)
    disc(0, -337, 288, 14, rim)
    for (let i = -288; i <= 288; i++) {
      const top = arc(i, -339, 288, 13),
        bot = arc(i, -299, 288, 27)
      box(i, top - 9, 1, 9, '#b4bfe4')
      box(i, top - 10, 1, 6 + Math.sin(i * 0.23) * 2, '#fffaff')
      box(i, top, 1, 4, dark)
      box(i, top + 2, 1, 3, gold)
      box(i, bot - 2, 1, 4, '#833c21')
    }
    disc(0, -285, 288, 33, '#642f25')
    disc(
      0,
      -286,
      282,
      30,
      gradient(0, -315, 0, -255, '#422338', '#89482c', '#ac6029', '#643025'),
    )
    for (let i = -11; i < 11; i++) {
      const a = (i * Math.PI) / 22,
        b = ((i + 1) * Math.PI) / 22
      const l = 285 * Math.sin(a),
        r = 285 * Math.sin(b),
        x = (l + r) / 2,
        y = arc(x, -341, 288, 14)
      path(
        'M' +
          l +
          ' ' +
          (y + 6) +
          ' Q' +
          x +
          ' ' +
          (y + 46) +
          ' ' +
          r +
          ' ' +
          (y + 6),
        '',
        '#924522',
        2.5,
      )
      path(
        'M' +
          l +
          ' ' +
          (y + 4) +
          ' Q' +
          x +
          ' ' +
          (y + 42) +
          ' ' +
          r +
          ' ' +
          (y + 4),
        '',
        '#fff1ad',
        2,
      )
      lamp(l, y + 6, 2.1)
      if (r - l > 18) {
        c.save()
        c.translate(x, y + 13)
        c.rotate(Math.PI / 4)
        box(-4, -4, 8, 8, cream)
        c.restore()
      }
    }
    for (let n = 0; n < 28; n++) {
      const a = (n * Math.PI) / 14
      path(
        'M0 -286 L' + 280 * Math.cos(a) + ' ' + (-286 + 29 * Math.sin(a)),
        '',
        '#ffcc6338',
        2,
      )
    }
    for (const [r, num] of [
      [282, 126],
      [201, 88],
      [112, 52],
    ]) {
      disc(0, -285, r, r * 0.111, '#3f15252b')
      for (let i = 0; i < num; i++) {
        const a = (i * 2 * Math.PI) / num
        const x = r * Math.cos(a),
          y = -285 + r * 0.111 * Math.sin(a)
        box(x - 1, y - 7, 2, 7, '#e7993b')
        lamp(x, y, Math.sin(a) > 0 ? 3.15 : 2.1)
      }
    }
  }
  if (layer === 'rail') {
    for (let i = -18; i <= 18; i++) {
      const x = 284 * Math.sin(i * 0.084),
        y = arc(x, 4, 286, 54)
      const w = i % 4 ? 4 : 8
      box(x - w / 2, y - 69, w, 70, brass(x - w / 2, w))
      if (!(i % 4)) {
        disc(x, y - 69, 5, 6, gold)
        lamp(x, y - 70, 2.4)
      }
    }
    for (let i = -284; i <= 284; i++) {
      const y = arc(i, 4, 286, 54)
      for (const h of [69, 8]) {
        box(i, y - h, 1, 5, '#733522')
        box(i, y - h, 1, 3, gold)
        box(i, y - h, 1, 1, cream)
      }
    }
    // Lit firs frame the fence, leaving the horses visible.
    for (const [x, y, size] of [
      [-261, 31, 1],
      [259, 28, 0.78],
      [-208, 51, 0.59],
    ]) {
      c.save()
      c.translate(x, y)
      c.scale(size, size)
      box(-23, -35, 46, 35, brass(-23, 46))
      for (let n = 0; n < 16; n++) {
        const w = 10 + n * 3.1,
          v = -211 + 11 * n
        for (let k = -8; k <= 8; k++) {
          const u = (k * w) / 8,
            f = v + Math.abs(k) * 2 + Math.sin(k * 13 + n * 15) * 6
          path(
            'M0 ' +
              (v - 26) +
              ' L' +
              u +
              ' ' +
              (f + 13) +
              ' L' +
              u * 0.64 +
              ' ' +
              (f + 10) +
              'Z',
            ['#10312b', '#265039', '#173d30', '#38603b'][(k + 8 + n) % 4],
          )
          if ((n * 17 + k) % 7 === 0) lamp(u, f, 2.2)
          if ((n * 9 + k) % 13 === 0) {
            disc(u, f, 5, 5, '#cf9b46')
            disc(u - 1, f - 2, 2, 2, cream)
          }
        }
      }
      c.restore()
    }
  }
  return canvas
}
export function steed(variant: number, turned: boolean) {
  const { canvas, c, path, box, disc, gradient } = painter(172, 144, 86, 78)
  const body = gradient(0, -26, 0, 27, cream, '#fff9df', '#e6c997', '#a96841')
  const mane = gradient(
    -40,
    0,
    53,
    0,
    '#613036',
    '#d28833',
    '#fff2ab',
    '#df8026',
    '#834121',
  )
  const saddle = ['#af2939', '#176477', '#ac4c29', '#673b6c'][variant]
  const edge = '#652e2a'
  if (turned) {
    path(
      'M-16 -2 Q-19 13 -15 41 L-9 42 L-5 12 L6 11 L9 42 L16 42 L17 -7Z',
      body,
      edge,
      2,
    )
    disc(0, -3, 23, 29, edge)
    disc(0, -3, 21, 27, body)
    path('M-19 -25L-27 4L-19 12L19 12L27 4L19 -25Z', saddle, gold, 2)
    path(
      'M-13 22Q-20 1 -11 -34L-15 -62L-5 -54Q0 -58 5 -54L13 -62L10 -34Q19 1 13 22Z',
      body,
      edge,
    )
    path('M-9 -45L-6 -17Q0 -9 6 -17L9 -45Z', cream, edge)
    for (const x of [-7, 7]) disc(x, -38, 2, 3, dark)
    box(-8, -25, 16, 3, saddle)
    return canvas
  }
  path(
    'M-29 -12Q-46 -28 -55 -8Q-62 14 -75 3Q-69 25 -49 12L-55 20Q-38 15 -38 -3Z',
    mane,
    edge,
    2,
  )
  path('M-67 13Q-54 15 -50 0T-36 -9', '', cream, 2)
  const leg = (d: string, far = false) =>
    path(d, far ? '#ca9164' : body, edge, 2)
  leg('M-20 3L-2 23L-13 32L-25 43L-32 40L-13 23L-29 12Z', true)
  leg('M15 5L29 20L47 28L46 36L24 27L6 10Z', true)
  leg('M-29 -4Q-43 15 -38 24L-62 33L-65 41L-35 33Q-28 31 -26 22L-16 7Z')
  leg('M13 -10Q30 -1 46 1Q54 3 48 10L37 27L30 26L39 10L14 12Z')
  for (const [x, y] of [
    [-64, 37],
    [-29, 40],
    [33, 25],
    [46, 32],
  ]) {
    path('M' + (x - 4) + ' ' + (y - 3) + ' l8 1 2 7 -10 -1Z', dark)
    box(x - 3, y - 3, 7, 2, gold)
  }
  path(
    'M-35 -14Q-24 -22 -12 -15Q4 -8 14 -21L23 -42L41 -47L34 -19Q35 9 23 14Q10 19 -11 11Q-29 25 -39 7Q-44 -4 -35 -14Z',
    body,
    edge,
    2.5,
  )
  path(
    'M6 -15Q17 -34 13 -41L19 -39Q19 -53 36 -55L33 -65L45 -54L52 -64L49 -48L22 -13L9 -8Z',
    mane,
    edge,
    2,
  )
  path(
    'M17 -13Q20 -43 34 -51L47 -53L58 -40L71 -29Q75 -20 65 -17L45 -24L33 -14Z',
    body,
    edge,
    2,
  )
  path(
    'M20 -23 Q23 -44 40 -52L53 -47L44 -49Q38 -40 34 -26L30 -33L26 -20Z',
    mane,
  )
  path('M42 -31Q37 -10 28 -4L22 -7L34 -44Z', mane)
  disc(49, -39, 3, 3, dark)
  disc(50, -40, 1, 1, cream)
  disc(68, -25, 2, 1.6, edge)
  path('M45 -50L55 -21M63 -35L56 -21Q39 -3 13 -23', '', saddle, 2.8)
  path('M18 -16Q17 5 31 6', '', saddle, 5)
  path('M-24 -16L11 -16L8 4L-9 13L-23 4Z', saddle, gold, 2.5)
  path('M-25 -22 Q-7 -13 11 -22L15 -13Q-3 -7 -25 -14Z', '#65312b', gold, 2)
  path('M-7 -11L-6 10L-1 12L-4 17L-11 17L-9 11L-6 10', '', '#744023', 2)
  for (const [x, y] of [
    [53, -29],
    [23, -2],
    [-17, -2],
    [3, -3],
  ]) {
    disc(x, y, 3.8, 3.8, '#ce8724')
    disc(x - 1, y - 1, 2.2, 2.2, cream)
  }
  return canvas
}
