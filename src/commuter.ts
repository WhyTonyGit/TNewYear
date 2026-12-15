import type { Pose } from './crowd'

// Each set defines a cut, headwear, trousers, trim and accessories.
// The last four sets are reserved for the installation team and groundskeeper.
const styles = [
  ['cape', 'beret', 'ff9582 c43047 761636 fff0cd cb344b 522133 372337'],
  ['anorak', 'phones', '67efcf 117d79 134057 fb8360 1b263d 41243b 273250'],
  ['track', 'pom', 'a7bdff 435abb 222c71 fef9dc d43536 842d2c 263570'],
  ['shearling', 'aviator', 'ffc783 ae5936 652f29 ffefce 6e3832 673025 3b5683'],
  ['duffle', 'ushanka', '92b78f 336052 18363b ffce7a 985540 592634 563d48'],
  ['varsity', 'ponytail', 'ffc8de b72d6a 731c50 ffefd1 383460 793124 4a6499'],
  ['suit', 'fedora', '747a97 323854 17192e cc3645 34314b 482b35 353953'],
  ['ski', 'goggles', 'ffa068 e54d32 782944 60e3ea 36758d 462339 306081'],
  ['tartan', 'bun', 'ffd592 b96835 602d28 f8e1ae 642646 602139 742738'],
  ['biker', 'crop', '8186a8 303446 151628 c8483f 26273d 242337 34334b'],
  ['trench', 'cap', 'ffe3a3 cb945b 855036 593c48 806049 693c28 4b3644'],
  ['knit', 'pom', 'fff4de edede1 9dabc5 b12845 923345 a95435 33426d'],
  ['puffer', 'hood', 'c5b6fb 8666d6 442e79 fbd5fe 6e49ad 302444 362d65'],
  ['suit', 'part', '7fa5cd 355379 1b2c4c 28b6b8 2e485c 975336 294662'],
  ['hoodie', 'cap', 'b7e470 638d41 324139 f0fbc9 322f47 3d263d 464357'],
  ['fur', 'fur', 'fffaf1 ecdacb a97c81 865078 c49d99 4b2637 442539'],
  ['parka', 'pom', '76b7d5 1a618b 153250 ffbd61 198099 7d472f 534734'],
  ['sailor', 'beanie', '9ee5f0 32496c 212844 f5f1ee d93c37 853f2b 28416a'],
  ['wrap', 'earmuffs', 'ffccdb c6649a 8b3068 fff2dc d73161 612735 59294e'],
  ['denim', 'curls', 'a6e3fc 4280b6 2c467b ffc686 a24e37 38283a 66435c'],
  ['crew', 'helmet', 'ffb288 ed632c 7f392a fcffe9 f47835 573243 253450'],
  ['crew', 'helmet', '6da5ff 385ab2 173977 c0eafd f5f3d9 472438 243265'],
  ['crew', 'helmet', '67ccb3 1e8479 204550 f9ffcf e5772f 673527 2b4853'],
  ['crew', 'ushanka', 'fc9555 ec5524 b53920 e8ffbe 304770 662d29 224269'],
] as const
const palettes = styles.map(([, , colors]) =>
  colors.split(' ').map((v) => '#' + v),
)
export const styleCount = styles.length - 4
export const cleanerStyle = styles.length - 1
export const streetScale = (y: number) =>
  2.78 * Math.max(0.52, Math.min(1.08, (y + 40) / 810))
// The hero's bobble reaches higher than a bare head. Compensate for that
// difference without stretching a short haircut to the height of a tall hat.
export function relativeHeight(id: number) {
  const [, hat] = styles[id]
  return (
    (['pom', 'bun', 'ponytail', 'fur', 'hood'].includes(hat) ? 1 : 1.06) +
    [0, 0.02, -0.015, 0.01, -0.01][id % 5]
  )
}
export function commuter(
  id: number,
  pose: Pose,
  phase = 0,
  laptop = false,
  angry = false,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 72
  canvas.height = 60
  const g = canvas.getContext('2d')!
  const [cut, head] = styles[id]
  const [hi, coat, lo, scarf, hat, hair, pants] = palettes[id]
  const ink = '#1c1732',
    skin = ['#ffb986', '#cc825c', '#ffd0a1', '#f5a66f', '#ab6548'][id % 5],
    white = '#fffae4'
  function box(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function oval(x: number, y: number, w: number, h: number, c: string) {
    for (let i = -h; i <= h; i++) {
      const a = Math.round(w * Math.sqrt(1 - (i / (h + 0.16)) ** 2))
      box(x - a, y + i, 2 * a + 1, 1, c)
    }
  }
  function ball(x: number, y: number, w: number, h: number, c: string) {
    oval(x, y, w, h, ink)
    oval(x, y, w - 1, h - 1, c)
  }
  function line(
    x: number,
    y: number,
    a: number,
    b: number,
    w: number,
    c: string,
  ) {
    const n = Math.max(Math.abs(x - a), Math.abs(y - b), 1)
    for (let i = 0; i <= n; i++)
      box(
        x + ((a - x) * i) / n - w,
        y + ((b - y) * i) / n - w,
        2 * w + 1,
        2 * w + 1,
        c,
      )
  }
  const skating = pose === 'skate',
    walking = pose === 'walk' || pose === 'push' || skating,
    sitting = pose === 'sit' || pose === 'fall',
    skid = pose === 'skid',
    rise = pose === 'rise'
  const stride = walking ? Math.sin((phase * Math.PI) / 4) : 0
  const bounce =
    pose === 'toss'
      ? [1, 3, 4, 0, -1, -1, 0, 0][phase]
      : sitting
        ? 13
        : rise
          ? 7
          : skid
            ? 2
            : -Math.round(1.7 * Math.abs(stride))
  g.translate(36, 7)
  for (const sign of [-1, 1]) {
    const lift = walking
      ? Math.max(0, sign * Math.cos((phase * Math.PI) / 4)) * 4
      : 0
    const x = skating
      ? sign === 1
        ? -12 * stride - 4
        : 3 + 5 * stride
      : sitting
        ? sign === 1
          ? 20
          : 9
        : skid
          ? sign * 13 + 1
          : rise
            ? sign * 7
            : walking
              ? stride * 8 * sign
              : 3 * sign
    const y =
      48 -
      lift -
      (skating && sign === 1 ? Math.max(0, stride) * 6 : 0) -
      (skid && sign === 1 ? 9 : 0) -
      (pose === 'fall' && sign > 0 ? 6 : 0)
    const kx = sitting ? x / 2 + 1 : x * 0.6 + lift + 0.5,
      ky = sitting ? 38 + sign * 3 : 41 + bounce * 0.6 - lift
    for (const w of [3, 2]) {
      const c = w === 3 ? ink : sign < 0 ? '#28223c' : pants
      line(sign * 2, 35 + bounce, kx, ky, w, c)
      line(kx, ky, x, y - 2, w, c)
    }
    box(x - 3, y - 2, 8, 6, ink)
    const sport = ['track', 'ski', 'varsity', 'hoodie'].includes(cut)
    if (cut === 'track' || cut === 'crew') line(kx, ky, x, y - 3, 0, scarf)
    if (cut === 'crew') box(x - 2, y - 5, 5, 2, scarf)
    if (['wrap', 'cape', 'tartan', 'fur'].includes(cut))
      box(x - 3, y - 6, 6, 6, lo)
    box(x - 2, y - 2, 5, 3, sport ? scarf : hair)
    if (sport) {
      box(x - 2, y + 2, 7, 1, white)
      box(x + 1, y - 2, 2, 2, coat)
    }
    box(x - 2, y + 1, 7, 1, '#73718c')
    if (skating) box(x - 4, y + 3, 11, 1, '#d7efff')
  }
  if (skating) g.translate(3, -1)
  if (pose === 'push' || pose === 'toss') g.translate(3 + bounce * 0.5, 0)
  g.translate(pose === 'fall' ? -7 : skid ? -4 : rise ? 4 : 0, bounce)
  const mobile = pose === 'phone' || pose === 'tap' || pose === 'raise'
  const typing = pose === 'type' || pose === 'type2'
  const relaxed = walking && !skating && !laptop
  const swing = Math.round(stride * 2)
  const striped = cut === 'track' || cut === 'ski'
  const pack = cut === 'parka' || cut === 'anorak' || cut === 'hoodie'
  const cropped =
    cut === 'varsity' || cut === 'biker' || cut === 'denim' || cut === 'ski'
  const flared = ['wrap', 'cape', 'trench', 'tartan', 'fur'].includes(cut)
  const long = flared || cut === 'duffle' || cut === 'sailor' || cut === 'parka'
  const hem = sitting ? 37 : rise ? 39 : long ? 44 : cropped ? 36 : 39
  function stitch(x: number, y: number, x2: number, y2: number, color: string) {
    line(x, y, x2, y2, 0, color)
  }
  if (pack) {
    ball(-10, 30, 6, 9, pants)
    box(-16, 29, 8, 7, ink)
    box(-15, 30, 6, 5, lo)
    box(-15, 30, 6, 1, scarf)
    box(-14, 32, 1, 2, hi)
    box(-14, 24, 4, 1, hi)
  }
  // Vary the hem and shoulders independently of the moving legs.
  const width =
    cut === 'puffer' || cut === 'fur' || cut === 'cape'
      ? 12
      : cut === 'suit' || cut === 'track'
        ? 8
        : 10
  ball(0, 29, width, 8, lo)
  for (let y = 25; y <= hem; y++) {
    const extra = flared ? Math.floor(Math.max(0, y - 30) * 0.28) : 0
    const l = -width - extra + (extra ? swing : 0),
      r = width + Math.floor(extra / 2)
    box(l - 1, y, r - l + 3, 1, ink)
    if (y === hem) continue
    box(l, y, r - l + 1, 1, lo)
    box(l + 3, y, r - l - 4, 1, coat)
    box(r - 2, y, 1, 1, hi)
  }
  if (cut === 'suit' || cut === 'trench') {
    // Lapels, shirt collar and a four-in-hand knot.
    for (let i = 0; i < 10; i++)
      box(1 + Math.floor(i * 0.4), 22 + i, 8 - Math.floor(i * 0.77), 1, white)
    box(4, 23, 3, 3, scarf)
    box(5, 26, 2, 6, scarf)
    stitch(-3, 23, 4, 33, hi)
    stitch(-3, 24, 3, 33, hi)
    stitch(4, 33, 8, 25, ink)
    box(4, 33, 1, hem - 33, lo)
    box(0, 30, 3, 1, white)
    for (const y of [34, 37]) box(5, y, 1, 1, '#ffcb83')
    if (cut === 'trench') {
      box(-10, 33, 20, 3, lo)
      box(2, 33, 5, 3, '#ecb867')
      box(3, 34, 3, 1, ink)
      stitch(2, 36, -2, hem - 1, lo)
    }
  } else if (cut === 'cape' || cut === 'wrap') {
    for (let i = 0; i < 9; i++) {
      box(-10 - i * 0.55, 24 + i, 20 + i, 1, lo)
      box(-10 - i * 0.55, 23 + i, 20 + i, 1, coat)
    }
    stitch(-14, 32, 3, 36, lo)
    stitch(3, 36, 11, 31, lo)
    stitch(-13, 31, 3, 35, hi)
    stitch(3, 35, 10, 31, hi)
    box(4, 26, 3, 3, '#ffcc6a')
    box(4, 26, 2, 1, white)
    if (cut === 'wrap') {
      line(9, 24, -6, 37, 1, scarf)
      box(-9, 33, 20, 2, lo)
      box(0, 33, 5, 2, hi)
    }
  } else if (cut === 'tartan') {
    for (let y = 26; y < hem; y += 5) {
      box(-10, y, 21, 2, lo)
      box(-10, y + 2, 21, 1, hi)
    }
    for (let x = -8; x < 11; x += 6) {
      box(x, 25, 2, hem - 25, lo)
      box(x + 2, 25, 1, hem - 25, scarf)
    }
    box(-10, 34, 21, 2, ink)
    box(3, 33, 4, 3, hi)
  } else if (cut === 'shearling' || cut === 'denim' || cut === 'biker') {
    const trim = cut === 'biker' ? hi : scarf
    box(-9, hem - 3, 19, 3, trim)
    box(6, 24, 2, hem - 26, trim)
    line(-5, 23, 5, 29, 1, trim)
    stitch(6, 29, 10, 23, trim)
    box(0, 29, 4, 3, lo)
    box(0, 29, 4, 1, hi)
    if (cut === 'biker') {
      stitch(-5, 35, 7, 24, white)
      box(2, 32, 1, 1, white)
      box(1, 34, 4, 2, ink)
      box(-8, 24, 5, 1, hi)
    }
  } else if (cut === 'varsity' || cut === 'sailor') {
    for (const y of [hem - 1, hem - 3]) box(-9, y, 19, 1, scarf)
    if (cut === 'sailor') {
      for (const y of [27, 30, 33])
        for (const x of [2, 6]) box(x, y, 2, 2, '#ffd583')
      line(-6, 23, 4, 29, 1, scarf)
      box(4, 27, 3, 6, hat)
    } else {
      box(6, 25, 1, 11, scarf)
      box(0, 26, 2, 5, scarf)
      box(4, 26, 1, 5, scarf)
      box(1, 30, 3, 2, scarf)
    }
  } else if (cut === 'crew') {
    box(-10, 26, 21, 3, scarf)
    box(-10, 35, 21, 3, scarf)
    box(5, 24, 1, 15, lo)
    box(0, 30, 4, 3, pants)
    box(0, 30, 4, 1, hi)
    box(-8, 37, 17, 3, pants)
    box(3, 37, 4, 3, ink)
  } else if (cut === 'knit') {
    for (let x = -8; x < 8; x += 6) {
      for (const sign of [-1, 1]) {
        stitch(x, 29, x + 3, 29 + sign * 3, scarf)
        stitch(x + 3, 29 + sign * 3, x + 6, 29, scarf)
      }
      box(x + 3, 29, 1, 1, scarf)
    }
    for (const y of [25, 33, 36]) box(-9, y, 19, 1, scarf)
  } else if (striped) {
    for (let i = 0; i < 19; i++) {
      const y = 25 + Math.floor(i * 0.28)
      box(i - 9, y, 1, 4, scarf)
      box(i - 9, y + 4, 1, 3, lo)
    }
    box(-8, hem - 1, 17, 2, lo)
    box(5, 23, 1, hem - 24, hi)
  } else if (cut === 'puffer' || cut === 'fur') {
    for (const y of [26, 31, 36, ...(hem > 40 ? [41] : [])]) {
      oval(0, y, 12, 3, lo)
      oval(1, y - 1, 11, 2, coat)
      box(3, y - 2, 6, 1, hi)
    }
    box(6, 25, 1, hem - 25, lo)
    if (cut === 'fur')
      for (let x = -10; x <= 10; x += 4) oval(x, hem - 2, 3, 2, hi)
  } else if (cut === 'duffle' || cut === 'parka') {
    box(4, 24, 2, hem - 24, lo)
    for (const y of [28, 32, 36]) {
      box(0, y, 8, 2, lo)
      box(2, y, 4, 1, scarf)
    }
    box(-9, 34, 6, 6, lo)
    box(-9, 34, 6, 1, hi)
  } else {
    ball(-8, 24, 6, 5, lo)
    box(-8, 23, 8, 4, coat)
    box(-2, 33, 9, 4, lo)
    box(-1, 34, 7, 3, coat)
    for (const x of [2, 6]) box(x, 24, 1, 6, scarf)
    if (cut === 'anorak') box(-6, 25, 12, 3, scarf)
  }
  if (
    ['cape', 'duffle', 'parka', 'fur', 'knit', 'puffer', 'wrap'].includes(cut)
  ) {
    if (cut === 'cape' || cut === 'knit' || cut === 'wrap') {
      line(-5, 23, -18, 27 + swing, 2, ink)
      line(-5, 23, -18, 27 + swing, 1, scarf)
      box(-20, 25 + swing, 2, 6, scarf)
    }
    ball(0, 23, 11, 3, scarf)
    box(-5, 24, 11, 1, hi)
    if (cut === 'parka' || cut === 'knit') {
      box(6, 24, 4, 10, scarf)
      box(6, 31, 4, 1, hi)
    }
  }
  if (['cape', 'wrap', 'denim', 'tartan', 'fur'].includes(cut)) {
    ball(-7, 17, 5, 10, hair)
    box(-10, 14, 1, 10, lo)
  }
  // Camera-facing pose shares the walking wardrobe, foot anchor and palette.
  if (pose === 'front') {
    const sides = [-1, 1]
    for (const s of sides) {
      const sleeve = cut === 'varsity' ? scarf : coat
      const x = s * (width + 1)
      line(s * (width - 2), 26, x, 36, 3, ink)
      line(s * (width - 2), 26, x, 36, 2, sleeve)
      box(x - 2, 34, 5, 2, striped || cut === 'crew' ? scarf : hi)
      ball(x, 38, 3, 3, pants)
      if (['fur', 'cape', 'tartan', 'wrap', 'denim', 'varsity'].includes(cut))
        ball(s * 8, 17, 3, 8, hair)
    }
    if (head === 'hood') {
      ball(0, 14, 13, 12, coat)
      oval(0, 14, 12, 11, scarf)
    }
    if (head === 'ponytail') {
      ball(-10, 10, 5, 7, hair)
      line(-12, 10, -14, 19, 2, hair)
      box(-10, 6, 3, 6, hi)
    }
    if (head === 'bun') ball(0, 5, 6, 5, hair)
    ball(0, 14, 10, 10, hair)
    oval(0, 16, 8, 7, skin)
    for (const s of sides) {
      box(s * 8 - 1, 16, 3, 4, skin)
      box(s * 6 - 1, 19, 3, 1, '#da795c')
    }
    const glasses = ['anorak', 'suit', 'duffle', 'tartan', 'denim'].includes(
      cut,
    )
    if (glasses) box(-2, 16, 5, 1, ink)
    for (const s of sides) {
      const x = s * 4
      if (glasses) {
        box(x - 3, 14, 7, 6, ink)
        box(x - 2, 15, 5, 4, '#a5cfde')
        box(x - 2, 15, 2, 1, white)
      }
      box(x - 1, 16, 2, 3, ink)
      if (['anorak', 'sailor', 'biker', 'parka', 'crew'].includes(cut)) {
        box(s * 6 - 1, 20, 3, 2, hair)
        box(s * 4 - 1, 21, 3, 2, hair)
        box(-3, 22, 7, 2, hair)
      }
    }
    box(-2, 20, 5, 1, '#973f40')
    box(-1, 21, 3, 1, '#973f40')
    box(-1, 20, 3, 1, white)
    if (
      head === 'pom' ||
      head === 'beanie' ||
      head === 'goggles' ||
      head === 'helmet'
    ) {
      ball(0, 9, 10, 6, hat)
      if (head === 'pom') ball(0, 4, 4, 4, scarf)
      if (head === 'helmet') box(-1, 4, 3, 7, hi)
      box(-11, 10, 23, 4, ink)
      box(-10, 11, 21, 2, hat)
      box(-8, 11, 13, 1, hi)
      if (head === 'goggles') {
        box(-9, 8, 19, 6, ink)
        box(-8, 9, 17, 4, '#47cadf')
        for (const x of [-6, 3]) stitch(x, 12, x + 3, 9, white)
      }
    } else if (head === 'ushanka' || head === 'fur' || head === 'aviator') {
      const trim = head === 'ushanka' ? '#d3bfab' : scarf
      ball(0, 9, 11, 7, hat)
      for (const x of [-10, 10]) ball(x, 16, 2, 6, hat)
      ball(0, 10, 9, 4, trim)
      if (head === 'aviator')
        for (const x of [-5, 5]) {
          ball(x, 10, 4, 4, '#6695a8')
          box(x - 2, 8, 3, 1, white)
        }
      if (head === 'fur')
        for (let x = -8; x < 10; x += 4) oval(x, 7, 4, 3, coat)
    } else if (head === 'fedora' || head === 'cap' || head === 'beret') {
      ball(head === 'beret' ? -2 : 0, 9, 11, 5, hat)
      if (head === 'fedora') box(-8, 5, 17, 6, hat)
      if (head === 'beret') box(-4, 3, 3, 3, hat)
      box(-9, 10, 19, 2, head === 'fedora' ? scarf : hi)
      if (head !== 'beret') box(-12, 12, 25, 2, ink)
      else box(5, 9, 2, 3, '#ffcc6a')
    } else {
      for (let x = -7; x <= 7; x += 3)
        oval(x, 9 + (x < 0 ? 1 : 0), 3, head === 'curls' ? 4 : 3, hair)
      if (head === 'ponytail') box(-9, 11, 19, 2, scarf)
      if (head === 'part' || head === 'crop') stitch(-4, 11, 2, 6, lo)
      if (head === 'phones' || head === 'earmuffs') {
        box(-7, 4, 15, 2, hat)
        for (const x of [-10, 10]) {
          line(x, 16, x * 0.72, 6, 1, hat)
          ball(x, 16, 3, 5, hat)
          box(x - 1, 14, 3, 5, scarf)
        }
      }
    }
    return canvas
  }
  g.save()
  if (typing || mobile) g.translate(1, 1)
  if (angry) g.translate(phase % 2, 0)
  ball(1, 16, 9, 7, hair)
  oval(5, 17, 5, 5, skin)
  box(10, 18, 2, 2, skin)
  box(0, 14, 2, 5, hair)
  box(0, 18, 2, 2, skin)
  if (['anorak', 'sailor', 'biker', 'parka', 'crew'].includes(cut)) {
    box(1, 19, 4, 3, hair)
    box(3, 21, 6, 2, hair)
  }
  if (['anorak', 'suit', 'duffle', 'tartan', 'denim'].includes(cut)) {
    box(1, 16, 10, 2, ink)
    box(5, 15, 7, 5, ink)
    box(6, 16, 5, 3, '#b7d9de')
    box(6, 16, 2, 1, white)
  }
  box(8, typing || mobile ? 17 : 16, 1, typing || mobile ? 2 : 3, ink)
  if (angry) {
    box(5, 14, 2, 2, '#aa2934')
    box(7, 15, 3, 2, ink)
    box(7, 20, 3, 2, '#aa2934')
  } else if (sitting || skid) {
    box(6, 16, 3, 1, ink)
    box(7, 20, 2, 2, ink)
  } else box(8, 20, 2, 1, '#913c3a')
  if (head === 'fedora') {
    box(-7, 4, 16, 9, ink)
    box(-6, 5, 14, 7, hat)
    box(-4, 4, 10, 2, lo)
    box(-5, 6, 9, 1, hi)
    box(-6, 10, 14, 2, '#954538')
    box(-12, 12, 26, 3, ink)
    box(-10, 12, 22, 1, hi)
  } else if (head === 'cap' || head === 'beret') {
    ball(0, 10, 10, 5, hat)
    if (head === 'beret') {
      ball(-3, 9, 10, 4, hat)
      box(-5, 3, 3, 3, hat)
      box(-9, 7, 10, 1, hi)
      box(3, 10, 3, 2, '#ffd57b')
    } else {
      box(2, 12, 14, 3, ink)
      box(2, 12, 12, 1, hat)
      box(3, 7, 3, 4, scarf)
    }
  } else if (head === 'ushanka' || head === 'aviator' || head === 'fur') {
    const trim = head === 'ushanka' ? '#d3bfab' : scarf
    ball(0, 9, 10, 7, hat)
    box(-10, 10, 8, 11, ink)
    box(-9, 10, 6, 10, hat)
    box(-8, 12, 4, 7, trim)
    ball(3, 10, 9, 5, trim)
    box(-1, 7, 8, 1, white)
    if (head === 'aviator') {
      box(-10, 10, 21, 3, lo)
      for (const x of [2, 9]) {
        ball(x, 11, 4, 4, ink)
        oval(x, 11, 2, 2, '#6fa8b4')
        box(x, 10, 2, 1, white)
      }
    }
    if (head === 'fur') for (let x = -8; x < 10; x += 4) oval(x, 6, 4, 3, coat)
  } else if (head === 'helmet') {
    ball(0, 11, 10, 8, hat)
    box(-10, 10, 24, 4, ink)
    box(-10, 11, 23, 2, hat)
    box(-3, 3, 3, 8, hi)
    box(1, 5, 5, 1, white)
  } else if (head === 'hood') {
    ball(-4, 12, 10, 10, lo)
    oval(-3, 12, 9, 8, coat)
    oval(3, 10, 9, 5, scarf)
    box(-6, 11, 5, 9, scarf)
    box(-3, 14, 2, 5, hair)
    box(0, 8, 8, 1, hi)
  } else if (head === 'pom' || head === 'beanie' || head === 'goggles') {
    ball(0, 10, 9, 6, hat)
    box(-9, 11, 19, 5, ink)
    box(-8, 11, 17, 4, hat)
    box(-6, 11, 13, 1, scarf)
    if (head === 'pom') ball(-3, 4, 4, 4, scarf)
    if (head === 'goggles') {
      box(-9, 11, 20, 3, lo)
      box(0, 9, 12, 6, ink)
      box(1, 10, 10, 4, '#47cadf')
      stitch(2, 13, 5, 10, white)
      stitch(6, 13, 9, 10, white)
    }
  } else {
    oval(0, 11, 8, 5, hair)
    box(4, 10, 5, 3, hair)
    if (head === 'part' || head === 'crop') {
      box(-8, 8, 15, 7, hair)
      box(-4, 6, 15, 5, hair)
      box(0, 5, 8, 2, hair)
      box(-4, 9, 11, 1, lo)
      box(-6, 14, 5, 2, skin)
      if (head === 'part') stitch(-3, 12, 5, 7, '#cd8855')
    } else {
      for (let n = 0; n < 4; n++) oval(-6 + n * 4, 9, 4, 4, hair)
      if (head === 'curls') {
        for (let i = 0; i < 5; i++) {
          ball(-7 + i * 4, 8 + (i % 2) * 2, 4, 4, hair)
          box(-8 + i * 4, 6 + (i % 2) * 2, 2, 1, '#795045')
        }
      }
      if (head === 'bun') {
        ball(-6, 5, 6, 5, hair)
        box(-9, 7, 6, 2, hat)
      }
      if (head === 'ponytail') {
        ball(-11, 9, 5, 6, hair)
        line(-13, 10, -16 + swing, 20, 2, hair)
        box(-10, 6, 3, 6, hi)
        box(-5, 12, 14, 2, scarf)
      }
      if (head === 'phones' || head === 'earmuffs') {
        line(-3, 14, -1, 6, 1, ink)
        box(0, 4, 6, 2, ink)
        ball(-2, 16, 5, 5, hat)
        oval(-2, 16, 3, 3, scarf)
        box(-3, 14, 2, 1, white)
      }
    }
  }
  g.restore()
  function arm(ex: number, ey: number, x: number, y: number) {
    const sleeve = cut === 'varsity' ? scarf : coat
    for (const w of [3, 2]) {
      line(-4, 27, ex, ey, w, w === 3 ? ink : sleeve)
      line(ex, ey, x, y, w, w === 3 ? ink : sleeve)
    }
    line(-4, 26, ex, ey - 2, 0, hi)
    if (striped) line(-5, 27, ex - 1, ey, 0, scarf)
    if (cut === 'crew' || cut === 'knit' || cut === 'shearling')
      box(ex - 3, ey - 2, 6, 2, scarf)
    ball(x, y, 3, 3, pants)
    if (relaxed && cut === 'suit') {
      box(x - 4, y + 1, 9, 5, ink)
      box(x - 2, y + 2, 5, 3, '#b67342')
      box(x - 10, y + 4, 21, 11, ink)
      box(x - 9, y + 5, 19, 9, '#86412a')
      box(x - 8, y + 5, 17, 3, '#b16740')
      box(x, y + 8, 2, 2, '#ffcb71')
    }
  }
  function apple(x: number, y: number) {
    box(x - 2, y - 1, 5, 3, white)
    box(x - 1, y + 2, 3, 1, white)
    box(x + 1, y - 3, 2, 1, white)
    box(x + 2, y, 1, 1, '#98a8bf')
  }
  if (angry) {
    const y = phase % 2 ? 1 : 0
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const x = -12 + a * 2,
          v = y + 6 + b * 2
        box(x + (a < 0 ? -3 : 0), v, 5, 2, '#ff4534')
        box(x, v + (b < 0 ? -3 : 0), 2, 5, '#ff4534')
      }
  }
  if (pose === 'push' || pose === 'toss') {
    const lift = pose === 'toss' ? [0, 1, 6, 16, 24, 24, 14, 4][phase] : 0
    const base = 50 - bounce - lift
    // The lower edge of the scoop stays planted as the torso bobs.
    const grip = 28 - lift * 0.22
    line(-2, grip, 23, base - 4, 2, ink)
    line(-2, grip, 23, base - 4, 1, '#b87e44')
    line(-2, grip - 1, 23, base - 5, 0, '#ffdc98')
    box(16, base - 7, 16, 9, ink)
    box(17, base - 6, 14, 6, '#1a4d8c')
    box(18, base - 5, 13, 4, '#308bcd')
    for (let i = 18; i <= 30; i += 4) box(i, base - 6, 1, 6, '#79d7ff')
    box(17, base, 14, 1, '#e1faff')
    const hand = grip + (base - 4 - grip) * 0.6
    line(6, 27, 13, hand, 2, coat)
    ball(13, hand, 3, 3, pants)
    arm(-7, 33 - lift * 0.27, 0, grip + 1)
  } else if (skating) {
    arm(-11, 27, -16 - stride * 3, 26 + stride * 5)
    line(7, 26, 14, 30 - stride * 3, 2, hi)
    ball(15, 30 - stride * 3, 3, 3, pants)
  } else if (mobile) {
    const y = pose === 'raise' ? 28 : 19
    box(14, y, 8, 13, ink)
    box(15, y + 1, 6, 10, '#78ddff')
    box(16, y + 2, 4, 2, white)
    box(16, y + (pose === 'tap' ? 5 : 7), 3, 1, '#356cb7')
    box(13, y + 8, 3, 4, pants)
    arm(1, 34, pose === 'tap' ? 15 : 12, y + 7)
  } else if (laptop) {
    if (walking) {
      box(-6, 27, 21, 14, ink)
      box(-5, 28, 19, 12, '#acb8ca')
      box(-4, 28, 18, 1, white)
      apple(5, 34)
      arm(-5, 36, 9, 36)
    } else {
      const y = pose === 'lift' ? 36 : 32,
        h = typing ? 14 : pose === 'open' ? 7 : 2
      box(4, y, 26, 3, ink)
      box(6, y, 22, 1, '#edfaff')
      arm(0, 34, 12, pose === 'type2' ? 28 : 31)
      for (let i = 0; i < h; i++) {
        const x = 14 + Math.floor(i * 0.25)
        box(x, y - i, 17, 1, ink)
        if (i && i < h - 1) box(x + 1, y - i, 15, 1, '#acbdd0')
      }
      if (typing) {
        apple(24, y - 6)
        box(18, y - 12, 13, 1, white)
        box(14, 32, 16, 1, '#71849c')
      }
    }
  } else if (skid || pose === 'fall') {
    arm(-11, 23, -19, 18)
    line(7, 26, 16, 18, 2, hi)
    ball(17, 17, 3, 3, pants)
  } else if (sitting) arm(-8, 32, -13, 36)
  else if (rise) arm(0, 31, 9, 34)
  else if (['trench', 'shearling', 'knit'].includes(cut)) {
    box(10, 23, 8, 11, ink)
    box(11, 24, 6, 9, '#ffecce')
    box(9, 22, 10, 3, ink)
    box(11, 27, 6, 4, coat)
    arm(1, 34, 10, 31)
  } else arm(-4 - stride * 3, 31, -3 - stride * 6, 36)
  return canvas
}
