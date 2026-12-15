// Orthographic courtyard coordinates shared by the panorama and the card.
type G = CanvasRenderingContext2D
export type Phase = 'night' | 'sky' | 'day'
export function pool(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  g.save()
  g.translate(x, y)
  g.scale(w, h)
  const v = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  v.addColorStop(0, color)
  v.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = v
  g.fillRect(-1, -1, 2, 2)
  g.restore()
}
export function oval(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  g.fill()
}
export function randomSequence(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export const lobby = (x: number) =>
  x < 1320
    ? 815 + (x - 520) * 0.093
    : 889 - 36 * (1 - Math.sqrt(Math.max(0, 1 - ((x - 1320) / 100) ** 2)))
// Draw the court first. The tower is a foreground occluder. Each bay of
// the hidden lobby continues to the same line of foundations as its neighbours.
function colonnade(g: G, img: CanvasImageSource, phase: Phase) {
  const day = phase === 'day'
  g.save()
  // Follow the curved corner into the partly visible east side.
  for (let x = 520; x < 1420; x++) {
    const top = Math.round(
      734 -
        Math.max(0, 582 - x) * 0.2 +
        (x - 520) * 0.097 -
        Math.max(0, x - 1320) ** 2 * 0.0035,
    )
    const bottom = Math.round(lobby(x))
    const sx = x < 582 ? x + 76 : x
    const sourceTop = x < 582 ? 747 : top
    const sourceBottom = Math.round(790 + Math.min(sx - 520, 835) * 0.052)
    const visible = sx >= 1382 ? bottom - 4 : sourceBottom
    g.drawImage(
      img,
      sx,
      sourceTop,
      1,
      visible - sourceTop,
      x,
      top,
      1,
      bottom - top,
    )
    g.fillStyle = day ? '#4d5366' : '#231834'
    g.fillRect(x, bottom, 1, 3)
    g.fillStyle = day ? '#b8c2db' : '#836a61'
    g.fillRect(x, bottom + 3, 1, 1)
  }
  // Entry steps, revolving door sill, and column footings define the transition.
  const y = lobby(797)
  for (let i = 3; i >= 1; i--) {
    g.save()
    g.translate(797, y)
    g.transform(1, 0.092, 0, 1, 0, 0)
    g.fillStyle = day ? '#666d89' : '#402d39'
    g.fillRect(-21 - i * 4, i * 3, 42 + i * 8, 3)
    g.fillStyle = day ? '#e4e6f4' : '#c59167'
    g.fillRect(-21 - i * 4, i * 3, 42 + i * 8, 1.5)
    g.restore()
  }
  for (let x = 531; x < 1417; x += x < 1335 ? 20 : 14) {
    const t = lobby(x) + 4
    if (Math.abs(x - 797) < 25) continue
    if (!day) {
      pool(g, x, t + 2, 18, 26, '#ffb5555c')
      pool(g, x, t + 1, 4, 22, '#ffb34160')
      pool(g, x, t - 3, 6, 9, '#ffdc899c')
    }
  }
  g.restore()
}
function pavers(g: G, phase: Phase) {
  const day = phase === 'day',
    night = phase === 'night'
  const random = randomSequence(771)
  g.save()
  g.clip(
    new Path2D(
      'M0 801 L99 750 L410 778 L478 738 L508 737 L520 737 L1320 821 L1420 807 L1421 773 Q1482 780 1536 805 V1024 H472 L445 975 L0 912Z',
    ),
  )
  g.save()
  g.transform(1, 0.109, -0.81, 1, 0, 737)
  for (let i = -16; i < 27; i++) {
    for (let j = 0; j < 93; j++) {
      const k = Math.round(random() * 20),
        x = j * 20 + (i % 2) * 10,
        y = i * 10
      g.fillStyle = night
        ? `rgb(${26 + k},${32 + k},${68 + k})`
        : day
          ? `rgb(${154 + k * 2},${158 + k * 2},${183 + k * 2})`
          : `rgb(${145 + k * 2},${121 + k * 2},${154 + k * 2})`
      g.fillRect(x - 1, y - 1, 21, 11)
      g.fillStyle = '#fffbfe14'
      g.fillRect(x, y, 20, 0.75)
      g.fillStyle = '#100c2921'
      g.fillRect(x, y, 1, 10)
    }
  }
  g.restore()
  pool(g, 286, 809, 378, 54, night ? '#2630597a' : '#ffe6d53d')
  for (let x = 106; x <= 423; x += 18) {
    const y = 751 + (x - 106) * 0.095
    pool(g, x, y, 18, 32, day ? '#32447242' : '#ffb75a5c')
    if (!day) pool(g, x, y, 6, 18, '#ffba486e')
  }
  pool(g, 480, 738, 69, 67, '#12162c7d')
  pool(g, 1430, 790, 140, 110, day ? '#2632556d' : '#0a0c217c')
  for (let i = 0; i < 11500; i++) {
    g.fillStyle = random() > 0.5 ? '#0708210d' : '#dae5ff12'
    g.fillRect(random() * 1536, 751 + random() * 267, 1 + random() * 2, 1)
  }
  g.restore()
}
function snowEdge(g: G, phase: Phase) {
  const rng = randomSequence(108)
  const day = phase === 'day'
  for (let i = 0; i < 120; i++) {
    const x = 1421 + rng() * 124
    const y = 771 + (x - 1421) * 0.27 + rng() * 8
    oval(g, x, y, 3 + rng() * 7, 2 + rng() * 6, day ? '#dce4fa' : '#5b6497')
    oval(g, x, y - 3, 3 + rng() * 6, 2 + rng() * 4, day ? '#ffffff' : '#99abd3')
  }
  // A low railing along the railway-side courtyard.
  for (let i = 0; i < 120; i++) {
    const y = 784 + i * 0.24
    g.fillStyle = '#202138'
    g.fillRect(1420 + i, y - 12, 1, 2)
    if (i % 6 === 0) g.fillRect(1420 + i, y - 12, 1, 13)
    if (i % 24 === 0) {
      g.fillRect(1419 + i, y - 15, 3, 17)
      g.fillStyle = day ? '#fbfeff' : '#adb6dc'
      g.fillRect(1419 + i, y - 15, 4, 2)
    }
  }
}
export function plaza(g: G, plate: CanvasImageSource, phase: Phase) {
  const day = phase === 'day'
  g.drawImage(plate, 0, 0, 1536, 1024)
  g.save()
  pavers(g, phase)
  // The side wall shields the passage from the edge of the paving.
  // Keep the original entrance, warm reflections, snow and street furniture.
  g.drawImage(plate, 0, 0, 352, 1024, 0, 0, 352, 1024)
  for (let x = 352; x < 468; x++) {
    g.globalAlpha = 1 - (x - 352) / 116
    g.drawImage(plate, x, 735, 1, 289, x, 735, 1, 289)
  }
  g.globalAlpha = 1
  g.save()
  g.clip(new Path2D('M350 899L464 911L473 963L473 1024H350Z'))
  g.drawImage(plate, 0, 0)
  g.restore()
  g.drawImage(plate, 476, 707, 19, 32, 506, 707, 14, 32)
  const shade = g.createLinearGradient(0, 690, 0, 768)
  shade.addColorStop(0, phase === 'night' ? '#050821' : '#181c39')
  shade.addColorStop(1, '#14183200')
  g.fillStyle = shade
  g.fill(new Path2D('M461 685L519 689V767H461Z'))
  colonnade(g, plate, phase)
  snowEdge(g, phase)
  // The shops sit forward of the office. Leave a real walkway behind the roof.
  g.save()
  g.translate(0, 110)
  g.clip(
    new Path2D(
      'M468 914 L468 832 L472 820 L518 796 L1355 839 L1382 854 L1382 1024 L468 1024Z',
    ),
  )
  g.drawImage(plate, 0, 0, 1536, 1024)
  g.restore()
  // A level snowbank behind the eastern edge of the foreground building.
  const rng = randomSequence(3919)
  g.save()
  g.clip(new Path2D('M1382 1024V921H1536V1024Z'))
  const colors = day
    ? ['#c6cfea', '#e0e9fb', '#f8fbff']
    : phase === 'sky'
      ? ['#787aaa', '#a3acdb', '#ebe5ff']
      : ['#16224b', '#253e85', '#5171b3']
  for (let i = 0; i < 580; i++) {
    const x = 1381 + rng() * 168,
      y = 1014 - (x - 1382) * 0.37 + rng() * 49
    const w = 2 + rng() * 10,
      h = 2 + rng() * 6
    oval(g, x, y, w, h, colors[0])
    oval(g, x, y - 2, w, h * 0.8, colors[1])
    oval(g, x - 1, y - h * 0.85, w * 0.55, h * 0.29, colors[2])
  }
  g.restore()
  g.restore()
}
