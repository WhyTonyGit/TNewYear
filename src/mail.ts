import { dateOf, story } from './story'
import type { State } from './progress'
import { favours, cast } from './team'

// Same order as the street portraits. These stories open after a favour.
const stories = [
  'В первый день я трижды прошла мимо своей двери. Теперь встречаю новичков у входа. Никто ещё не опоздал!',
  'В детстве папа всегда оставался за камерой. Я написал свой первый таймер, чтобы хоть раз мы все попали на фото. В этом году надо успеть поймать Леру.',
  'Мама узнала варежку на фото. Говорит, вторую я потерял ещё в феврале. А я-то думал, почему они разные!',
  'Сестра прислала детское фото. На синем коне мы вдвоём. А спорили об этом двадцать лет.',
  'В ушанке бабушкины записки. Только что нашёл в отвороте список покупок на Новый год. Мандарины дважды.',
  'У нас дома папа вешал первую игрушку на самую нижнюю ветку, чтобы я дотянулась. Теперь я так же начинаю каждую ёлку.',
  'С первой звездой мы с братом провозились до полуночи. Она до сих пор висит у родителей. Немножко кривая.',
  'Соня просит снять ещё один дубль. Хочет собрать целый хор из себя одной.',
  'Папа каждый год подписывал фотографии от руки. Я переписала его «С Новым годом!» на оборот нашей.',
  'На всех снимках Лера проверяет, все ли в кадре. Надо как-нибудь успеть снять её саму.',
  'В детстве мы с мамой считали ёлки из окна электрички. Сегодня она позвонила первой. Говорит, нашу видно от самого моста!',
  'Мы с Пашей в школе ходили на один каток. Только сегодня выяснили. Я всё это время думала, что он впервые на льду.',
  'Слушала запись в наушниках. Под самый конец слышно, как Семён тихонько напевает «В лесу родилась ёлочка».',
  'Внучка Семёна прислала рисунок в ответ. Дедушка с лопатой выше обеих башен!',
  'Я специально оставил варежку у Риты. Теперь есть повод позвать её на каток ещё раз.',
  'Рисовала капибару с натуры. Семён всё время стряхивал с неё снег. Кажется, она его любимая модель.',
  'Ребята добавили к стрелке маленькие следы. Теперь даже дети ведут родителей к катку.',
  'В детстве мы с соседями моргали друг другу фонариками через двор. Представь, если целый офис так сможет!',
  'Младший брат посмотрел на эскиз и спросил, можно ли покататься на снежинке. Рисую ему билет.',
  'Каждый декабрь я сохраняю одну секунду на видео. У меня уже целых двенадцать секунд Нового года.',
] as const
const updates: [number, string][] = [
  [5, 'Первый кадр! Розовое в углу — моя варежка.'],
  [0, 'Сегодня уже трое спросили, где вход. Теперь просто пишу «ищи венок».'],
  [10, 'Еду мимо офиса. В окне две ёлки! Вторая отражается в стекле.'],
  [
    5,
    'Под аркой теперь целая вереница флажков. Семён заходил посмотреть дважды.',
  ],
  [1, 'Проверил снежинки из переговорки. На снимке все на месте!'],
  [3, 'Карусель закружилась! Синий конь свободен, бежим?'],
  [
    17,
    'Обе башни сияют. А в окнах у нас ещё один сюрприз. Его готовят все двадцать коллег.',
  ],
]
export function peers(s: State) {
  return [
    ...new Set(
      story(s)
        .mail.map((m) => m.id)
        .reverse(),
    ),
  ]
}
export function readThread(s: State, id: number) {
  for (const m of story(s).mail) if (m.id === id) m.read = true
}
export function canAsk(s: State, id: number) {
  return (
    s.helped.includes(id) &&
    story(s).known.includes(id) &&
    !story(s).mail.some((m) => m.id === id && m.key === 'story')
  )
}
function send(s: State, id: number, key: string, text: string, mine = false) {
  const a = story(s)
  if (!a.known.includes(id) || !cast[id]) return
  a.mail.push({ id, key, text, day: dateOf(s), mine, read: mine })
}
export function ask(s: State, id: number) {
  if (!canAsk(s, id)) return
  send(s, id, 'ask', question(id), true)
  send(s, id, 'story', stories[id])
}
export const question = (id: number) =>
  id === 5
    ? 'А почему с нижней ветки?'
    : id === 1
      ? 'Откуда идея с таймером?'
      : 'Расскажешь ещё?'

// Only deliver events to people already met when they happened.
export function syncMail(s: State, ready: number[] = [], newDay = false) {
  const a = story(s)
  const has = (id: number, key: string) =>
    a.mail.some((m) => m.id === id && m.key === key)
  function once(id: number, key: string, line: string) {
    if (!has(id, key) && !a.declined.includes(id)) send(s, id, key, line)
  }
  for (const id of a.known) {
    const previous = a.mail
      .filter(
        (m) =>
          m.id === id && ['request', 'hurt', 'sorry', 'thanks'].includes(m.key),
      )
      .at(-1)?.key
    if (a.declined.includes(id)) {
      if (previous !== 'hurt')
        send(s, id, 'hurt', 'Жаль. Попробую пока справиться без тебя.')
    } else if (s.helped.includes(id)) {
      once(id, 'thanks', favours[id][2])
    } else if (previous === 'hurt') {
      send(s, id, 'sorry', 'Да всё хорошо. Попробуем вместе? ' + favours[id][0])
    } else if (!previous) {
      send(s, id, 'request', favours[id][0])
    }
  }
  if (a.known.includes(5)) {
    if (!s.done.length && !s.active.length)
      once(
        5,
        'start',
        'Если потеряешься, ищи меня у ёлок. Жёлтая метка справа от арки покажет, где зажечь первые огни.',
      )
    if (s.done.includes(0))
      once(
        5,
        'photo',
        updates[0][1] +
          (s.done.length < 7 && !a.known.includes(1)
            ? ' У ёлок тебя ждёт Антон. Он отвечает за таймер.'
            : ''),
      )
    if (s.done.length === 7 && !a.photographed)
      once(
        5,
        'group',
        'Все готовы! Встречаемся у капибары между башнями. Захвати камеру!',
      )
    if (a.photographed)
      once(
        5,
        'end',
        'Впервые я тоже есть на общем снимке. Спасибо, что позвали! Забирай фотографию в «Итогах».',
      )
  }
  for (const job of ready) {
    if (job === 0) continue
    const [id, line] = updates[job]
    once(id, 'job' + job, line)
  }
  if (ready.length && s.done.length === 6)
    once(
      1,
      'timer',
      'А где на снимках Лера? Давай на последнем кадре я включу таймер.',
    )
  if (s.helped.includes(11) && s.helped.includes(14))
    once(
      11,
      'skates',
      'С Пашей доехали до середины катка. Теперь стоим за руки. Он говорит, это чтобы не упасть.',
    )
  if (newDay && !a.photographed) {
    const day = dateOf(s)
    const greetings = [
      '',
      'За ночь дорожки замело. Ориентируйся по жёлтым меткам, я обновила план работ.',
      'Сегодня проверю, как наши огни выглядят со стороны вокзала. Встретимся во дворе?',
      'Уже завтра Новый год! Как насчёт прогулки вокруг башен?',
      'С наступающим! Сегодня собираемся для общего снимка.',
    ]
    if (day > 27) once(5, 'morning' + day, greetings[day - 27])
    if (s.helped.includes(1))
      once(
        1,
        'test',
        'Доброе утро! Вчера проверил таймер ещё раз. Десять секунд хватает даже в пуховике.',
      )
  }
}
export function reply(
  s: State,
  id: number,
  key: 'sorry' | 'decline' | 'favour',
) {
  const line =
    key === 'sorry'
      ? 'Прости, я с ответом поторопился.'
      : key === 'decline'
        ? 'Не возьмусь.'
        : favours[id][1]
  send(s, id, 'reply', line, true)
}
