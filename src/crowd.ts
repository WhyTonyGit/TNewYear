import type { clock } from './progress'
type Clock = ReturnType<typeof clock>
export const crowdSize = (c: Clock) => (c.rush ? 7 : c.phase === 'Ночь' ? 1 : 3)
export const rinkSize = (c: Clock) =>
  c.hour < 6 || c.hour >= 23 ? 0 : c.hour >= 17 ? 12 : c.hour < 10 ? 9 : 4
export type Activity = 'phone' | 'work' | 'debug' | 'carry' | 'slip' | 'walk'
export type Pose =
  | 'front'
  | 'skate'
  | 'push'
  | 'toss'
  | 'walk'
  | 'raise'
  | 'phone'
  | 'tap'
  | 'lift'
  | 'open'
  | 'type'
  | 'type2'
  | 'skid'
  | 'fall'
  | 'sit'
  | 'rise'
const first: Activity[] = [
  'phone',
  'debug',
  'slip',
  'walk',
  'work',
  'walk',
  'walk',
]
const pool: Activity[] = [
  'walk',
  'phone',
  'carry',
  'work',
  'debug',
  'walk',
  'walk',
  'phone',
  'walk',
  'walk',
]
export function schedule(index: number, lap: number, roll: number) {
  const act =
    lap === 0
      ? first[index]
      : (index === 2 && roll < 0.73) || (index === 5 && roll < 0.18)
        ? 'slip'
        : pool[Math.floor(roll * pool.length)]
  const stop =
    lap === 0 ? [490, 505, 950, 740, 535, 760, 700][index] : 370 + roll * 770
  return {
    act,
    stop,
    laptop: act === 'debug' || act === 'work' || act === 'carry',
  }
}
export function routine(act: Activity, ms: number) {
  let pose: Pose = 'walk'
  if (ms >= 0) {
    if (act === 'walk' && ms < 1500) pose = 'front'
    if (act === 'phone' && ms < 3410)
      pose = ms < 240 || ms >= 3180 ? 'raise' : ms % 520 < 225 ? 'phone' : 'tap'
    if ((act === 'work' || act === 'debug') && ms < 5240)
      pose =
        ms < 250 || ms >= 5000
          ? 'lift'
          : ms < 630 || ms >= 4690
            ? 'open'
            : ms % 300 < 150
              ? 'type'
              : 'type2'
    if (act === 'slip' && ms < 2640)
      pose = ms < 270 ? 'skid' : ms < 520 ? 'fall' : ms < 2000 ? 'sit' : 'rise'
  }
  const angry = act === 'debug' && ms > 2210 && ms < 4210
  return {
    pose,
    still: pose !== 'walk',
    angry,
    swear: act === 'slip' && ms >= 480 && ms < 2350,
  }
}
export const slips = [
  'Бля-я-ять!',
  'Вот это поворот!',
  'Ёбушки-воробушки!',
  'Блинский блин!',
  'Ой, всё!',
]
export const bugs = [
  'Да ё-моё, опять 500!',
  'Локально работало!',
  'Кто запушил в пятницу?!',
  'Опять конфликт!',
]
