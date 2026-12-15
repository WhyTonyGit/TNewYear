import { story, type Campaign } from './story'
import { cast } from './team'
import { jobs, settle } from './rules'
export interface Work {
  id: number
  since: number
}
export interface State {
  campaign?: Campaign
  done: number[]
  active: Work[]
  helped: number[]
}
export const available = (s: State) =>
  settle(s.done).money - s.active.reduce((sum, t) => sum + jobs[t.id].cost, 0)
export const unlocked = (s: State, id: number) =>
  id === 0 || (s.done.includes(0) && (id !== 6 || s.done.length >= 3))
export function near(id: number, v: string, x: number, y: number) {
  const j = jobs[id]
  return j?.view === v && Math.hypot(j.at - x, (id === 3 ? 621 : 713) - y) < 167
}
export function start(s: State, id: number, now: number) {
  if (
    !jobs[id] ||
    s.done.includes(id) ||
    s.active.some((t) => t.id === id) ||
    !unlocked(s, id) ||
    available(s) < jobs[id].cost
  )
    return false
  s.active.push({ id, since: now })
  return true
}
export const deadline = (t: Work) => t.since + jobs[t.id].seconds * 1000
export const portion = (t: Work, now: number) =>
  Math.max(0, Math.min(1, (now - t.since) / (jobs[t.id].seconds * 1000)))
export function finish(s: State, now: number) {
  const ready = s.active
    .filter((t) => deadline(t) <= now)
    .sort((a, b) => deadline(a) - deadline(b))
    .map((t) => t.id)
  if (ready.length) {
    s.active = s.active.filter((t) => deadline(t) > now)
    s.done.push(...ready)
  }
  return ready
}
export function restore(raw: string): State {
  const s: State = { done: [], active: [], helped: [] }
  try {
    const obj = JSON.parse(raw)
    for (const i of Array.isArray(obj) ? obj : obj.done) {
      if (
        Number.isInteger(i) &&
        jobs[i] &&
        !s.done.includes(i) &&
        available(s) >= jobs[i].cost
      )
        s.done.push(i)
    }
    if (Array.isArray(obj.helped))
      for (const id of obj.helped) helpColleague(s, id)
    for (const t of obj.active || [])
      if (Number.isInteger(t.id) && Number.isFinite(t.since))
        start(s, t.id, t.since)
    story(s, obj.campaign)
  } catch {}
  return s
}
export function clock(elapsed: number) {
  const minutes = (8 * 60 + Math.floor((elapsed * 3) / 1000)) % 1440
  const hour = Math.floor(minutes / 60)
  const rush = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20)
  const phase =
    hour < 6 || hour >= 22
      ? 'Ночь'
      : hour < 11
        ? 'Утро'
        : hour < 17
          ? 'День'
          : 'Вечер'
  return {
    hour,
    minutes,
    rush,
    phase,
    time:
      String(hour).padStart(2, '0') +
      ':' +
      String(minutes % 60).padStart(2, '0'),
  }
}

export function helpColleague(s: State, id: number) {
  if (!Number.isInteger(id) || !cast[id] || s.helped.includes(id)) return false
  s.helped.push(id)
  return true
}
export function specialEnding(s: State) {
  return (
    jobs.every((_, i) => s.done.includes(i)) &&
    cast.every((_, i) => s.helped.includes(i))
  )
}
