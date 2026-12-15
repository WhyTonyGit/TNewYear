import type { State } from './progress'
import { jobs } from './rules'
import { cast } from './team'

export interface Message {
  id: number
  day: number
  key: string
  text: string
  mine: boolean
  read: boolean
}

export interface Campaign {
  met: boolean
  name: string
  elapsed: number
  declined: number[]
  known: number[]
  reconciled: number[]
  tutorial: 'pending' | 'done' | 'skipped'
  mail: Message[]
  photographed: boolean
  pattern: number
}
export const weights = [10, 10, 15, 10, 10, 20, 25]
export const readiness = (s: State) =>
  s.done.reduce((n, id) => n + weights[id], 0)
export function story(s: State, raw?: Partial<Campaign>) {
  if (s.campaign) return s.campaign
  const ids = (list: unknown) =>
    Array.isArray(list)
      ? Array.from(
          new Set(list.filter((id) => Number.isInteger(id) && cast[id])),
        )
      : []
  const progress = !!(s.done.length || s.active.length || s.helped.length)
  const declined = ids(raw?.declined)
  const reconciled = ids(raw?.reconciled)
  const known = ids([
    ...ids(raw?.known),
    ...s.helped,
    ...declined,
    ...reconciled,
  ])
  const mail: Message[] = []
  if (Array.isArray(raw?.mail)) {
    for (const m of raw.mail) {
      if (
        !m ||
        !known.includes(m.id) ||
        !Number.isInteger(m.day) ||
        m.day < 27 ||
        m.day > 31 ||
        typeof m.key !== 'string' ||
        typeof m.text !== 'string'
      )
        continue
      mail.push({
        id: m.id,
        day: m.day,
        key: m.key,
        text: m.text,
        mine: m.mine === true,
        read: m.read === true,
      })
    }
  }
  return (s.campaign = {
    met: progress || raw?.met === true,
    name: typeof raw?.name === 'string' ? raw.name.slice(0, 32) : '',
    elapsed: Number.isFinite(raw?.elapsed)
      ? Math.max(0, Math.min(raw!.elapsed!, 480000 * 365))
      : 0,
    declined,
    known,
    reconciled,
    mail,
    tutorial:
      raw?.tutorial === 'done' || raw?.tutorial === 'skipped'
        ? raw.tutorial
        : 'pending',
    photographed:
      s.done.length === jobs.length && (!raw || raw.photographed === true),
    pattern: raw?.pattern === 1 ? 1 : 0,
  })
}
export function relation(s: State, id: number) {
  const a = story(s)
  return s.helped.includes(id)
    ? 5
    : a.declined.includes(id)
      ? 1
      : a.reconciled.includes(id)
        ? 3
        : a.known.includes(id)
          ? 4
          : 2
}
export function remember(s: State, id: number) {
  const known = story(s).known
  if (!known.includes(id)) known.push(id)
}
export function refuse(s: State, id: number) {
  const a = story(s)
  if (!a.declined.includes(id) && !s.helped.includes(id)) a.declined.push(id)
}
export function apologize(s: State, id: number) {
  const a = story(s)
  if (!a.declined.includes(id)) return
  a.declined = a.declined.filter((i) => i !== id)
  if (!a.reconciled.includes(id)) a.reconciled.push(id)
}
export const dateOf = (s: State) =>
  Math.min(31, 27 + Math.floor((story(s).elapsed + 160000) / 480000))
export const morning = (s: State) =>
  (Math.floor((story(s).elapsed + 160000) / 480000) + 1) * 480000
export const chapter = (s: State) =>
  s.done.length === 7
    ? 'Все в кадре'
    : s.done.length === 6
      ? 'Кто за камерой?'
      : s.done.includes(5)
        ? 'Первый круг'
        : s.done.length
          ? 'Видно с Белорусского'
          : 'Секундочку'
const tips = [
  'Найди Т-капибару в жёлтой шапке между башнями. Подойди к ёлкам и нажми «Украсить».',
  'Повесим венок над дверью высокой башни. От капибары иди влево, к Нине в красном берете.',
  'От арки иди направо, к вокзалу. Поезд проходит за ёлкой. Представляешь, сколько людей увидят её из окна?',
  'Пройди под аркой между башнями. С той стороны повесим цветные флажки, чтобы и в заднем дворе был праздник.',
  'За левым входом высокой башни есть ещё окна. Пройди дальше влево и повесь снежинки.',
  'Справа от правой башни, за ёлкой у вокзала, есть площадка. Закажи там карусель. Я уже заняла синего коня!',
  'Встань слева от арки между башнями и найми бригаду. Когда огни зажгутся, отдали камеру кнопкой «−».',
]
export function guide(s: State, id: number) {
  if (s.done.length === jobs.length)
    return story(s).photographed
      ? 'Заходи в «Итоги» за открыткой. После съёмки подойди к ребятам через «Просьбы коллег».'
      : 'Собираемся у Т-капибары между башнями. Подойди к ней и нажми «Снять фото».'
  if (id < 0)
    return 'Идёт монтаж. Пока бригада работает, можно поговорить с коллегами.'
  return tips[id]
}
