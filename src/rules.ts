export const titles: Record<string, string> = {
  front: 'Между башнями',
  tower: 'Левый вход',
  east: 'У вокзала',
  rear: 'Задний двор',
  west: 'У высокой башни',
  brick: 'Галерея',
  fence: 'У платформы',
}
const loop = ['front', 'east', 'rear', 'west', 'tower']
const turns: Record<string, string> = {
  front: 'brick',
  brick: 'front',
  rear: 'fence',
  fence: 'rear',
}
export const reverse = (view: string) => turns[view] || view
export const flipped = (v: string) => v === 'brick' || v === 'fence'
export const arch = (v: string) => v === 'front' || v === 'rear'
export function around(view: string, dir: number) {
  const mirrored = flipped(view)
  return loop[
    (loop.indexOf(mirrored ? reverse(view) : view) +
      (mirrored ? -dir : dir) +
      loop.length) %
      loop.length
  ]
}
export const jobs = [
  {
    view: 'front',
    x: 1200,
    y: 353,
    at: 1185,
    name: 'Огоньки у капибары',
    cost: 100,
    seconds: 6,
    pay: 200,
    stars: 10,
    reply: 'Вот теперь можно звать всех на фото!',
  },
  {
    view: 'tower',
    x: 155,
    y: 255,
    at: 162,
    name: 'Венок у входа',
    cost: 150,
    seconds: 9,
    pay: 250,
    stars: 15,
    reply: 'Узнаю наш вход ещё с Грузинского Вала!',
  },
  {
    view: 'east',
    x: 1043,
    y: 193,
    at: 975,
    name: 'Ёлка у вокзала',
    cost: 300,
    seconds: 14,
    pay: 480,
    stars: 30,
    reply: 'Из электрички тоже видно!',
  },
  {
    view: 'rear',
    x: 790,
    y: 290,
    at: 880,
    name: 'Гирлянда над аркой',
    cost: 250,
    seconds: 12,
    pay: 400,
    stars: 25,
    reply: 'Пойду домой через арку. Тут так уютно!',
  },
  {
    view: 'west',
    x: 1130,
    y: 285,
    at: 1130,
    name: 'Снежинки на окнах',
    cost: 200,
    seconds: 10,
    pay: 330,
    stars: 20,
    reply: 'Из переговорной видно каждую снежинку!',
  },
  {
    view: 'east',
    x: 1329,
    y: 420,
    at: 1329,
    name: 'Новогодняя карусель',
    cost: 360,
    seconds: 30,
    pay: 610,
    stars: 45,
    reply: 'Лошадки закружились! Кто со мной?',
  },
  {
    view: 'front',
    x: 363,
    y: 330,
    at: 363,
    name: 'Огни двух башен',
    cost: 650,
    seconds: 45,
    pay: 1050,
    stars: 80,
    reply: 'С Белорусского вокзала видно весь наш офис!',
  },
]
export const totalFame = jobs.reduce((sum, j) => sum + j.stars, 0)
export function settle(ids: number[]) {
  let money = 300,
    fame = 0,
    level = 1
  for (const i of new Set(ids)) {
    const j = jobs[i]
    if (!j || money < j.cost) continue
    money += (j.pay * (9 + level)) / 10 - j.cost
    fame += j.stars
    level = 1 + Math.floor(fame / 25)
  }
  return { money, fame, level }
}
const barriers: Record<string, number[][]> = {
  east: [[jobs[5].x - 190, 550, jobs[5].x + 190, 688]],
  rear: [
    [248, 588, 590, 716],
    [916, 526, 1140, 608],
    [207, 580, 256, 645],
    [1342, 575, 1390, 645],
  ],
  fence: [
    [141, 608, 451, 733],
    [1082, 556, 1314, 640],
    [117, 553, 171, 640],
    [1366, 553, 1423, 640],
  ],
}
export function canStand(v: string, x: number, y: number) {
  if (y > 914 || x < 0 || x > 1536) return false
  if (v === 'front' && x >= 661 && x <= 955) return y >= 440
  if (v === 'rear' && Math.abs(x - 768) < Math.min(218, 92 + (y - 453) * 0.77))
    return y >= 440
  if (
    y <
    (v === 'front' && x > 965
      ? 659
      : v === 'brick'
        ? 662
        : v === 'fence'
          ? 574
          : 612)
  )
    return false
  return !barriers[v]?.some(([l, t, r, b]) => x > l && x < r && y > t && y < b)
}
