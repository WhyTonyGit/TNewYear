import { commuter } from './commuter'
import { cast, favours, roles } from './team'
import { type State } from './progress'
import { chapter, dateOf, guide, relation, story } from './story'
import { peers, question, canAsk } from './mail'

type Show = (html: string) => void
const el = (s: string) => document.querySelector<HTMLElement>('dialog ' + s)!
function avatar(id: number) {
  const node = document.createElement('span')
  node.className = 'avatar'
  node.append(commuter(id, 'front'))
  return node
}
export function inbox(s: State, show: Show, open: (id: number) => void) {
  const a = story(s)
  const ids = peers(s)
  show(`<div class="time-app">
    <span class="tag">ТАЙМ · ${dateOf(s)} ДЕКАБРЯ</span>
    <h2>Личные сообщения</h2>
    <div class="inbox"></div>
    ${!ids.length ? '<p>Здесь появятся твои переписки. Подойди к коллеге во дворе и нажми «Поговорить» или E.</p>' : ''}
    <div class="chat-actions"><div class="meet-count">Знакомства · ${ids.length} из ${cast.length} <span>♥ ${s.helped.length}</span></div>
    <div class="album"><button id="plan">План работ</button><button id="sleep">${dateOf(s) < 31 ? 'Завершить день' : 'К утру'}</button></div>
    <button class="secondary" id="back-yard">Во двор</button></div></div>`)
  for (const id of ids) {
    const messages = a.mail.filter((m) => m.id === id)
    const unread = messages.filter((m) => !m.read).length
    const btn = document.createElement('button')
    btn.dataset.contact = String(id)
    btn.innerHTML = `<span><b>${cast[id][0]}</b><small></small></span>${unread ? '<strong aria-label="Непрочитанных ' + unread + '">' + unread + '</strong>' : '<i>›</i>'}`
    btn.querySelector('small')!.textContent = messages.at(-1)!.text
    btn.prepend(avatar(id))
    btn.onclick = () => open(id)
    el('.inbox').append(btn)
  }
}
export function thread(
  s: State,
  id: number,
  next: number,
  show: Show,
  photo: () => HTMLCanvasElement,
) {
  const hurt = relation(s, id) === 1
  const helped = s.helped.includes(id)
  show(`<div class="time-app" data-peer="${id}">
    <button class="tag" id="leave-chat">← ВСЕ СООБЩЕНИЯ</button>
    <div class="peer-head"><div><h2>${cast[id][0]}</h2><small>${roles[id]}</small></div></div>
    <div class="thread" role="log" aria-label="Личная переписка"></div>
    <div class="chat-actions">
    ${id === 5 ? '<div class="tip"><b>План · ' + chapter(s) + '</b>' + guide(s, next) + '</div>' : ''}
    ${
      hurt
        ? '<button id="sorry" class="primary">Прости, я с ответом поторопился</button>'
        : helped
          ? canAsk(s, id)
            ? '<button id="ask" class="primary">' + question(id) + '</button>'
            : ''
          : '<button id="favour" class="primary">' +
            favours[id][1] +
            '</button><button id="decline">Не возьмусь</button>'
    }
    <button class="secondary" id="back-yard">Во двор</button></div></div>`)
  el('.peer-head').prepend(avatar(id))
  const log = el('.thread')
  let day = 0
  for (const m of story(s).mail) {
    if (m.id !== id) continue
    if (day !== m.day) {
      day = m.day
      const stamp = document.createElement('small')
      stamp.textContent = day + ' декабря'
      log.append(stamp)
    }
    const bubble = document.createElement('article')
    bubble.classList.toggle('mine', m.mine)
    bubble.textContent = m.text
    if (m.key === 'photo' && id === 5) {
      const shot = photo()
      shot.setAttribute('aria-label', 'Первая фотография у Т-капибары')
      const preview = document.createElement('button')
      preview.className = 'photo-preview'
      preview.setAttribute('aria-label', 'Развернуть снимок')
      preview.setAttribute('aria-expanded', 'false')
      preview.onclick = () => {
        const expanded = preview.getAttribute('aria-expanded') !== 'true'
        preview.setAttribute('aria-expanded', String(expanded))
        preview.setAttribute(
          'aria-label',
          expanded ? 'Свернуть снимок' : 'Развернуть снимок',
        )
        log.scrollTop = expanded
          ? preview.getBoundingClientRect().top -
            log.getBoundingClientRect().top +
            log.scrollTop
          : log.scrollHeight
      }
      preview.append(shot)
      bubble.prepend(preview)
    }
    log.append(bubble)
  }
  log.scrollTop = log.scrollHeight
}
