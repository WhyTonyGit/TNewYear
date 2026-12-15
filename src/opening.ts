import { jobs } from './rules'
import { commuter } from './commuter'
import { frame } from './hero'
import type { WinterSound } from './audio'
import { paintPlaza } from './officeArt'
import {
  clock,
  unlocked,
  helpColleague,
  specialEnding,
  type State,
} from './progress'
import {
  guide,
  story,
  readiness,
  remember,
  refuse,
  chapter,
  dateOf,
} from './story'

const prefs = 'tspace.sound.2'
export function preferences(sound: WinterSound) {
  try {
    const saved = JSON.parse(localStorage.getItem(prefs) || '{}')
    for (const k of ['steps', 'music'] as const)
      if (Number.isFinite(saved[k]))
        sound[k] = Math.max(0, Math.min(1, saved[k]))
    sound.enabled = saved.enabled !== false
    sound.family = saved.family !== false
  } catch {}
}
export function storePreferences({
  steps,
  music,
  enabled,
  family,
}: WinterSound) {
  try {
    localStorage.setItem(
      prefs,
      JSON.stringify({ steps, music, enabled, family }),
    )
  } catch {}
}
export function settings(
  sound: WinterSound,
  show: (html: string) => void,
  back: () => void,
) {
  show(`<span class="tag">ЧУДО ПОД НОВЫЙ ГОД</span><h2>Настройки</h2>
 <label class="row">Звук<input type="checkbox" id="sound-on" ${sound.enabled ? 'checked' : ''}></label>
 <label class="volume">Шаги по снегу <output></output><input type="range" min="0" max="100" id="steps"></label>
 <label class="volume">Музыка <output></output><input type="range" min="0" max="100" id="music"></label>
 <label class="row">Без грубых слов<input type="checkbox" id="family" ${sound.family ? 'checked' : ''}></label>
 <button class="primary">Готово</button>`)
  const input = (key: string) =>
    document.querySelector<HTMLInputElement>('#' + key)!
  input('sound-on').onchange = () => {
    sound.toggle()
    storePreferences(sound)
  }
  input('family').onchange = () => {
    sound.family = input('family').checked
    storePreferences(sound)
  }
  for (const k of ['steps', 'music'] as const) {
    const range = input(k)
    range.value = String(Math.round(sound[k] * 100))
    const label = () =>
      (range.previousElementSibling!.textContent = range.value + '%')
    label()
    range.oninput = () => {
      sound[k] = Number(range.value) / 100
      label()
      storePreferences(sound)
    }
    range.onchange = () => {
      sound.unlock()
      if (k === 'steps') sound.step()
      else sound.preview()
    }
  }
  document.querySelector<HTMLButtonElement>('dialog .primary')!.onclick = back
}

export function opening(
  s: State,
  plates: Record<string, string>,
  sound: WinterSound,
  show: (html: string) => void,
  save: () => void,
  play: () => void,
) {
  const root = document.querySelector<HTMLElement>('#opening')!
  const modal = document.querySelector('dialog')!
  const a = story(s)
  const button = (id: string) =>
    document.querySelector<HTMLButtonElement>('#' + id)!
  const focus = () =>
    root
      .querySelector<HTMLButtonElement>('nav button, .replies button')
      ?.focus({ preventScroll: true })
  const snow = () =>
    Array.from(
      { length: 88 },
      (_, i) =>
        '<i style="left:' +
        ((i * 37) % 101) +
        '%;animation-duration:' +
        (7 + (i % 13)) +
        's;animation-delay:-' +
        i * 0.83 +
        's;opacity:' +
        (0.28 + (i % 6) * 0.1) +
        ';width:' +
        (2 + (i % 4)) +
        'px"></i>',
    ).join('')
  const flakes = '<div class="snowfall" aria-hidden="true">' + snow() + '</div>'
  const night = new Image()
  night.fetchPriority = 'high'
  night.src = plates.night
  const front = new Image()
  front.src = plates.front
  modal.querySelector<HTMLButtonElement>('#close')!.onclick = () =>
    modal.close()
  function begin() {
    if (a.tutorial === 'pending') intro()
    else launch()
  }
  function finishTutorial() {
    a.tutorial = 'done'
    launch()
  }
  function launch() {
    if (!root.isConnected) return
    a.met = true
    save()
    window.removeEventListener('keydown', keys)
    root.remove()
    document.querySelector<HTMLElement>('#yard-ui')!.hidden = false
    sound.unlock()
    play()
  }
  function title() {
    root.className = 'cover'
    root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="veil"></div>${flakes}
   <div class="title-copy"><div class="eyebrow"><span aria-hidden="true">✦</span> Т-КОМАНДА</div>
   <h1>ЧУДО ПОД<br><strong>НОВЫЙ ГОД</strong></h1>
   <div class="subtitle">${a.met ? chapter(s) + ' · ' + readiness(s) + '%' : 'Первый день в Т‑Банке. Пять дней до праздника.'}</div>
   <nav><button id="play" class="primary">${a.met ? 'Продолжить' : 'Играть'}<span aria-hidden="true">▶</span></button>
   ${a.met ? '<button id="new-game" class="frame">Новая игра</button>' : ''}
   <button id="options" class="frame">Настройки</button></nav>
   </div><div class="address">Москва &nbsp;·&nbsp; T-Space &nbsp;·&nbsp; Грузинский Вал, 7</div>`
    const canvas = root.querySelector('canvas')!
    canvas.width = 1536
    canvas.height = 1024
    night
      .decode()
      .then(() => {
        if (canvas.isConnected)
          paintPlaza(
            canvas.getContext('2d')!,
            night,
            'night',
            s.done,
            specialEnding(s),
            false,
            a.pattern,
          )
      })
      .catch(() => {
        if (canvas.isConnected) canvas.hidden = true
      })
    button('play').onclick = begin
    button('options').onclick = () => settings(sound, show, () => modal.close())
    if (a.met) {
      const recap = document.createElement('button')
      recap.id = 'how'
      recap.className = 'frame'
      recap.append(commuter(5, 'front'), 'Подсказка Леры')
      recap.onclick = () => {
        const next = jobs.findIndex(
          (_, i) =>
            !s.done.includes(i) &&
            !s.active.some((t) => t.id === i) &&
            unlocked(s, i),
        )
        show(
          '<div class="conversation"><div class="portrait"></div><div><h2>Лера</h2><p>С возвращением! Мы украшаем двор к Новому году. ' +
            guide(s, next) +
            '</p></div></div><p>Нажми на жёлтую метку, чтобы подойти к ней. Рядом нажми E или кнопку внизу. После знакомства мы сможем переписываться в «Тайме». Ищи кнопку с буквой Т.</p><button class="primary">Продолжить игру</button><button id="replay" class="secondary">Пройти обучение с Лерой</button><button class="secondary" id="cancel-how">В меню</button>',
        )
        modal.querySelector('.portrait')!.append(commuter(5, 'front'))
        modal.querySelector<HTMLButtonElement>('.primary')!.onclick = () => {
          modal.close()
          begin()
        }
        button('replay').onclick = () => {
          modal.close()
          intro()
        }
        button('cancel-how').onclick = () => modal.close()
      }
      root.append(recap)
    }
    if (a.met)
      button('new-game').onclick = () => {
        show(
          '<h2>Начать новую игру?</h2><p>Текущее прохождение и все украшения будут заменены.</p><button class="primary">Начать заново</button><button class="secondary">Отмена</button>',
        )
        modal.querySelector<HTMLButtonElement>('.primary')!.onclick = () => {
          s.done.length = 0
          s.active.length = 0
          s.helped.length = 0
          delete s.campaign
          Object.assign(a, story(s))
          s.campaign = a
          save()
          modal.close()
          intro()
        }
        modal.querySelector<HTMLButtonElement>('.secondary')!.onclick = () =>
          modal.close()
      }
    focus()
  }
  function intro() {
    root.className = 'scene'
    root.innerHTML = `<div class="stage"><div class="actors"></div>${flakes}</div>
   <div class="speech frame" aria-live="polite"></div><div class="stamp frame">${dateOf(s)} ДЕК &nbsp; ${clock(a.elapsed).time}</div>
   <button id="skip" class="frame">Пропустить</button>`
    root.querySelector('.stage')!.prepend(front)
    root
      .querySelector('.actors')!
      .append(frame('side', -1), commuter(5, 'front'))
    button('skip').onclick = () => {
      if (a.tutorial === 'pending') a.tutorial = 'skipped'
      launch()
    }
    const talk = (
      line: string,
      answers: [string, () => void][],
      identify = false,
    ) => {
      const panel = root.querySelector<HTMLElement>('.speech')!
      panel.innerHTML = `<div class="conversation"><div class="portrait"></div><div><h2>Лера <small>Т-команда</small></h2><p></p></div></div><div class="replies">${identify ? '<input id="nickname" aria-label="Как тебя зовут?" placeholder="Твоё имя (по желанию)" maxlength="24" autocomplete="given-name">' : ''}</div>`
      panel.querySelector('p')!.textContent = line
      panel.querySelector('.portrait')!.append(commuter(5, 'front'))
      answers.forEach(([text, action], i) => {
        const btn = document.createElement('button')
        btn.className = i ? 'secondary' : 'primary'
        btn.textContent = text
        btn.onclick = action
        panel.querySelector('.replies')!.append(btn)
      })
      focus()
    }
    function contacts() {
      talk(
        'Видишь коллегу? Подойди и нажми «Поговорить». После знакомства вы сможете писать друг другу в «Тайме». Нажми кнопку с буквой Т, там же найдёшь план работ.',
        [['Во двор →', finishTutorial]],
      )
    }
    if (
      a.known.includes(5) ||
      s.done.length ||
      s.active.length ||
      s.helped.length
    ) {
      const next = jobs.findIndex(
        (_, i) =>
          !s.done.includes(i) &&
          !s.active.some((t) => t.id === i) &&
          unlocked(s, i),
      )
      talk(
        (a.known.includes(5)
          ? 'С возвращением!'
          : 'Привет! Я Лера из Т-команды.') +
          ' Мы украшаем двор к Новому году. Готовность праздника — ' +
          readiness(s) +
          '%. ' +
          guide(s, next),
        [
          [
            'Как играть?',
            () => {
              remember(s, 5)
              talk(
                'Иди стрелками или нажми на дорожку. Нажми на жёлтую метку, чтобы подойти к ней. Вблизи нажми E или кнопку действия внизу. Бригада всё установит, а ты получишь монеты.',
                [['А как знакомиться?', contacts]],
              )
            },
          ],
        ],
      )
      return
    }
    function order(first: string) {
      talk(
        first +
          ' На украшения есть 300 монет. Начнём с ёлок у Т-капибары справа. Гирлянда стоит 100, за монтаж получишь 200.',
        [
          [
            'Как зажечь огоньки?',
            () =>
              talk(
                'Подойди к жёлтой метке справа. Можно нажать прямо на неё или идти стрелками. Когда окажешься рядом, нажми «Украсить» или E. Когда огни загорятся, я пришлю фото.',
                [['Как оставаться на связи?', contacts]],
              ),
          ],
        ],
      )
    }
    function offer(joke = false) {
      talk(
        joke
          ? 'До первого круга на карусели! Если повезёт. Так что, подержишь?'
          : (a.name ? a.name + ', в' : 'В') +
              'ыручишь? У нас есть бригада и семь задумок для двора. А свободных рук — ни одной. Подержишь гирлянду секундочку?',
        [
          [
            'Давай сюда. Какой конец?',
            () => {
              helpColleague(s, 5)
              order('Тот, который шевелится! Спасибо, теперь руки свободны.')
            },
          ],
          ...(!joke
            ? [
                ['А сколько длится секундочка?', () => offer(true)] as [
                  string,
                  () => void,
                ],
              ]
            : []),
          ['Сначала осмотрюсь', () => order('Хорошо, я пока закреплю провод.')],
          [
            'Нет, не возьмусь',
            () => {
              refuse(s, 5)
              order('А… Ладно. С петлёй сама справлюсь.')
            },
          ],
        ],
      )
    }
    talk(
      'Привет! Ты сегодня первый день в Т-Банке? Я Лера. Мы с ребятами хотим украсить весь офис к Новому году. Скажи, как тебя зовут?',
      [
        [
          'Познакомиться',
          () => {
            a.name = root
              .querySelector<HTMLInputElement>('#nickname')!
              .value.trim()
            remember(s, 5)
            offer()
          },
        ],
      ],
      true,
    )
    root.querySelector<HTMLInputElement>('#nickname')!.value = a.name
  }
  function keys(e: KeyboardEvent) {
    if (modal.open || e.repeat) return
    if (e.target instanceof HTMLInputElement) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        root.querySelector<HTMLButtonElement>('.replies button')?.click()
      }
      return
    }
    const list = Array.from(
      root.querySelectorAll<HTMLButtonElement>('nav button,.replies button'),
    )
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      list[
        (list.indexOf(document.activeElement as HTMLButtonElement) +
          (e.key === 'ArrowDown' ? 1 : -1) +
          list.length) %
          list.length
      ]?.focus()
    } else if (root.className === 'scene' && /^[1-4]$/.test(e.key))
      list[Number(e.key) - 1]?.click()
  }
  window.addEventListener('keydown', keys)
  title()
}
