// Small integer sprites. Frames share a foot anchor at (20, 51).
export function frame(direction: string, phase: number, guest = 0) {
  const c = document.createElement('canvas')
  c.width = 40
  c.height = 52
  const ctx = c.getContext('2d')!
  const ink = '#211934',
    navy = '#25305b',
    blue = '#47578a',
    dark = '#15162e'
  const [coat, mid, shade, light] = guest
    ? [
        ['#eb5455', '#b7364c', '#692641', '#ff9780'],
        ['#55c4c7', '#318e9a', '#245277', '#b3f2ef'],
        ['#c5a4ec', '#845cb0', '#473975', '#ffd6fa'],
        ['#527bb7', '#334b83', '#252c64', '#8fb6e3'],
        ['#fff0d6', '#cc926d', '#855651', '#ffffff'],
      ][guest - 1]
    : ['#ffc324', '#ef8b0a', '#a34516', '#ffec7a']
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function oval(x: number, y: number, w: number, h: number, col: string) {
    for (let i = -h; i <= h; i++) {
      const k = Math.round(w * Math.sqrt(1 - (i * i) / (h + 0.35) ** 2))
      rect(x - k, y + i, k * 2 + 1, 1, col)
    }
  }
  function ball(x: number, y: number, w: number, h: number, col: string) {
    oval(x, y, w, h, ink)
    oval(x, y, w - 1, h - 1, col)
  }
  const side = direction === 'side',
    back = direction === 'back'
  const t = phase < 0 ? 0 : Math.sin((phase * Math.PI) / 4),
    bob = phase < 0 ? 0 : Math.round(-1.5 * Math.abs(t))
  function leg(sign: number) {
    const stride = phase < 0 ? sign * 3 : t * sign * 8
    const x = side ? 20 + Math.round(stride) : 20 + 4 * sign
    const lift =
      phase < 0
        ? 0
        : Math.round(
            (1 - Math.abs(t)) *
              Math.max(0, sign * Math.cos((phase * Math.PI) / 4)) *
              4,
          )
    const y = 48 - lift
    for (let j = 0; j <= 12; j++) {
      const a =
        20 + sign * (side ? 2 : 4) + ((x - 20 - sign * (side ? 2 : 4)) * j) / 12
      const b = 35 + bob + ((y - 35 - bob) * j) / 12
      rect(a - 3, b, 7, 3, ink)
      rect(a - 2, b, 5, 2, sign === 1 ? navy : dark)
      if (sign > 0) rect(a + 1, b, 1, 1, blue)
    }
    const bx = x + (side ? 1 : 0)
    rect(bx - 4, y - 1, 8, 4, ink)
    rect(bx - 3, y - 2, 6, 4, dark)
    rect(bx - 3, y, 6, 1, '#4c4660')
    rect(bx - 3, y + 2, 7, 1, '#100f23')
  }
  leg(-1)
  leg(1)
  ctx.translate(0, bob)
  function pack(x: number) {
    ball(x, 30, 6, 8, navy)
    rect(x - 5, 28, 11, 8, ink)
    rect(x - 4, 27, 9, 8, navy)
    rect(x - 3, 26, 7, 1, blue)
    rect(x - 3, 30, 6, 1, blue)
    rect(x - 3, 32, 1, 2, mid)
  }
  if (side) pack(12)
  const cx = side ? 21 : 20
  ball(cx, 30, 9, 10, shade)
  for (let i = 0; i < 3; i++) {
    const y = 26 + i * 5
    ball(cx, y, 9, 4, shade)
    oval(cx + 1, y, 7, 3, mid)
    oval(cx + 2, y - 1, 6, 2, coat)
    rect(cx + 3, y - 2, 3, 1, light)
  }
  rect(cx + (side ? 5 : 0), 24, 1, 15, shade)
  function arm(s: number) {
    const x = side ? 17 : 20 + s * 9,
      dx = side ? -Math.round(t * 4) : 0
    ball(x + dx, 35, 3, 3, navy)
    for (let i = 2; i >= 0; i--) {
      const a = x + Math.round((dx * i) / 2)
      ball(a, 27 + i * 3, 3, 4, shade)
      oval(a, 26 + i * 3, 2, 3, mid)
      oval(a + 1, 26 + i * 3, 1, 2, coat)
    }
  }
  arm(-1)
  if (!side) arm(1)
  if (back) pack(20)
  ball(cx, 23, 9, 3, navy)
  rect(cx - 5, 22, 10, 1, blue)
  const hx = side ? 22 : 20
  ball(hx, 16, 8, 7, '#522b38')
  if (!back) {
    const x = hx + (side ? 3 : 0)
    oval(x, 17, side ? 5 : 6, 5, '#da7757')
    oval(x + 1, 17, side ? 4 : 5, 4, '#ffb67c')
    rect(x + 2, 16, 1, 3, ink)
    rect(x + 1, 19, 2, 1, '#fa7652')
    if (!side) rect(x - 3, 16, 1, 3, ink)
    else {
      rect(x - 5, 14, 2, 4, ink)
      rect(x + 5, 18, 1, 2, '#ee9361')
      rect(x - 5, 18, 2, 2, '#ffb67c')
    }
    rect(x + 1, 21, 2, 1, '#7c3e42')
  }
  ball(hx - 1, 10, 8, 6, shade)
  oval(hx, 9, 7, 4, mid)
  oval(hx + 1, 8, 5, 3, coat)
  ball(hx, 12, 9, 3, shade)
  rect(hx - 8, 11, 17, 3, mid)
  rect(hx - 5, 10, 12, 3, coat)
  for (let k = -6; k < 8; k += 3) rect(hx + k, 11, 1, 3, k < 0 ? shade : mid)
  rect(hx + 1, 10, 5, 1, light)
  ball(hx - 4, 4, 4, 4, mid)
  oval(hx - 4, 3, 3, 2, coat)
  rect(hx - 5, 2, 3, 1, light)
  return c
}
