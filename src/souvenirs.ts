import { commuter } from './commuter'
import { frame } from './hero'

export { cast } from './team'
import { specialEnding, type State } from './progress'
import { paintPlaza, capyLights } from './officeArt'
const titles = {
  office: 'Главный по празднику',
  team: 'Сердце Т-команды',
  capy: 'Лучший друг капибары',
  anton: 'Почётный разработчик',
  all: 'Новогодний волшебник',
}
type Awards = Partial<Record<keyof typeof titles, boolean>>
export const earnedTitles = (won: Awards) =>
  (Object.keys(titles) as (keyof Awards)[])
    .filter((k) => won[k])
    .map((k) => titles[k])

export { windowLights } from './windows'
function sheet(background: CanvasImageSource) {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 1024
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  g.drawImage(background, 0, 0, 1536, 1024)
  return g
}
function garland(g: CanvasRenderingContext2D, y: number) {
  for (let x = 0; x < g.canvas.width; x += 3) {
    const cy = Math.round(y + 44 * Math.abs(Math.sin((x * Math.PI) / 384)))
    g.fillStyle = '#19223a'
    g.fillRect(x, cy, 4, 5)
    if (x % 24) continue
    g.fillStyle = '#1b283f'
    g.fillRect(x, cy, 5, 11)
    g.save()
    g.shadowBlur = 15
    g.shadowColor = g.fillStyle = ['#ffd24a', '#ff867c', '#a0ecde', '#fff0b3'][
      (x / 24) % 4
    ]
    g.fillRect(x - 2, cy + 10, 9, 10)
    g.fillStyle = '#fff9da'
    g.fillRect(x, cy + 10, 4, 6)
    g.restore()
  }
}
export function photograph(front: CanvasImageSource) {
  const g = sheet(front)
  garland(g, 77)
  garland(g, 115)
  function person(id: number, x: number, y: number, scale: number) {
    const sprite = id === -1 ? frame('face', -1) : commuter(id, 'front')
    g.fillStyle = '#120e3466'
    g.beginPath()
    g.ellipse(x, y - 5, scale * 15, scale * 3, 0, 0, Math.PI * 2)
    g.fill()
    g.drawImage(
      sprite,
      x - (sprite.width * scale) / 2,
      y - sprite.height * scale,
      sprite.width * scale,
      sprite.height * scale,
    )
  }
  ;[3, 7, 17, 0, 6, 9, 13, 16, 19, 4].forEach((id, i) =>
    person(id, 104 + 107 * i, 709, 3),
  )
  ;[8, 12, 18, 11, 5, -1, 1, 15, 10, 14, 2].forEach((id, i) =>
    person(id, 126 + 127 * i, 908, id === -1 ? 4.25 : 3.75),
  )
  return g.canvas
}
function text(
  g: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  pixel = false,
  max = 670,
) {
  g.font = (pixel ? '' : '550 ') + size + 'px ' + (pixel ? 'Pixel' : 'Golos')
  while (g.measureText(str).width > max && size > 15)
    g.font =
      (pixel ? '' : '550 ') + --size + 'px ' + (pixel ? 'Pixel' : 'Golos')
  g.fillStyle = color
  g.fillText(str, x, y, max)
}
// Keep the full courtyard visible, including the carousel to the right of the lower tower.
function winterScene(night: CanvasImageSource, state: State) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const g = c.getContext('2d', { willReadFrequently: true })!
  const special = specialEnding(state)
  g.fillStyle = '#0e1331'
  g.fillRect(0, 0, c.width, c.height)
  g.save()
  g.translate(512, 0)
  paintPlaza(
    g,
    night,
    'night',
    state.done,
    special,
    false,
    state.campaign?.pattern,
  )
  const shade = g.createLinearGradient(0, 0, 85, 0)
  shade.addColorStop(0, '#0e1331')
  shade.addColorStop(1, '#0e133100')
  g.fillStyle = shade
  g.fillRect(0, 0, 85, 1024)
  g.restore()
  if (special) garland(g, 8)
  return g
}
const gold = '#ffdc54',
  cream = '#fff8e4'
export function postcard(night: CanvasImageSource, name: string, state: State) {
  const g = winterScene(night, state)
  text(g, '31 ДЕКАБРЯ  /  T-SPACE', 55, 202, 18, gold, true)
  text(g, 'С НОВЫМ', 52, 363, 60, cream, true)
  text(g, 'ГОДОМ' + (name ? ',' : '!'), 52, 453, 60, cream, true)
  if (name) text(g, name.toUpperCase() + '!', 52, 545, 57, gold, true, 485)
  text(g, 'В первый день мы искали тебя', 55, 658, 27, cream)
  text(g, 'по жёлтой куртке. Теперь узнаём', 55, 699, 27, cream)
  text(g, 'по шагам в снегу.', 55, 740, 27, cream)
  text(g, 'Твоя Т-команда', 55, 868, 24, gold, true)
  return g.canvas
}
export function letter(
  night: CanvasImageSource,
  name: string,
  state: State,
  extra: Pick<Awards, 'capy' | 'anton' | 'all'> = {},
) {
  const g = winterScene(night, state)
  const won = { ...extra, office: true, team: specialEnding(state) }
  g.save()
  g.scale(0.81, 1)
  const awards = earnedTitles(won)
  text(g, 'Т-КОМАНДА   /   31 ДЕКАБРЯ', 72, 147, 19, gold, true)
  text(g, name ? name + ',' : 'Спасибо тебе!', 70, 246, 52, cream, true, 625)
  if (name) text(g, 'спасибо тебе!', 70, 312, 43, gold, true, 625)
  const lines = [
    'Смотрю на эти окна и вспоминаю,',
    state.helped.includes(5)
      ? 'как мы вдвоём распутывали гирлянду.'
      : 'как зажглись первые огни у капибары.',
    'Теперь весь двор сияет. А на общем',
    'фото впервые нашлось место и для меня.',
    'Как же здорово быть в кадре вместе!',
  ]
  lines.forEach((s, i) => text(g, s, 72, 383 + 42 * i, 29, cream))
  text(g, 'Лера и вся Т-команда', 72, 612, 27, gold)
  awards.forEach((s, i) => {
    const y = 700 + i * 53
    g.fillStyle = gold
    for (const [j, row] of [
      '00100',
      '01110',
      '11111',
      '01110',
      '00100',
    ].entries())
      for (let k = 0; k < 5; k++)
        if (row[k] === '1') g.fillRect(74 + k * 4, y - 17 + j * 4, 4, 4)
    text(g, s, 114, y, 23, cream, true, 570)
  })
  if (awards.length < 4) {
    text(g, 'С Новым годом!', 72, 944, 30, gold, true)
  }
  g.restore()
  return g.canvas
}

// Lera's first picture uses the same lamp positions and palette as the yard.
export function firstPicture(front: CanvasImageSource, pattern = 0) {
  const g = sheet(front)
  for (const point of capyLights(pattern)) {
    g.save()
    g.fillStyle = '#' + point.color.toString(16).padStart(6, '0')
    g.shadowColor = g.fillStyle
    g.shadowBlur = 10
    g.fillRect(point.x - 2, point.y - 2, 5, 5)
    g.restore()
  }
  g.fillStyle = '#23163255'
  g.beginPath()
  g.ellipse(964, 673, 51, 9, 0, 0, 2 * Math.PI)
  g.fill()
  g.drawImage(frame('face', -1), 884, 470, 160, 208)
  const pic = document.createElement('canvas')
  pic.width = 640
  pic.height = 424
  const ctx = pic.getContext('2d')!
  ctx.drawImage(g.canvas, 820, 296, 640, 424, 0, 0, 640, 424)
  // A mitten slips into the bottom left of the frame.
  ctx.fillStyle = '#642040'
  ctx.fill(new Path2D('M0 315H35V328H54V351H66V366H90V376H101V403H82V424H0Z'))
  ctx.fillStyle = '#d64e80'
  ctx.fill(
    new Path2D('M0 324H29V337H45V358H57V387H71V374H84V382H92V397H73V424H0Z'),
  )
  ctx.fillStyle = '#ffb0ca'
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(i * 8, 340 + i * 8, 8, 8)
    ctx.fillRect(i * 8, 372 - i * 8, 8, 8)
  }
  return pic
}
