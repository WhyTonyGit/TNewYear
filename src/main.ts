import { syncMail, readThread, ask, reply } from './mail'
import { inbox, thread } from './inbox'
import { lightsPuzzle } from './lights'
import { opening, settings, preferences, storePreferences } from './opening'
import {
  story,
  dateOf,
  morning,
  chapter,
  refuse,
  apologize,
  remember,
  relation,
  readiness,
  guide,
  weights,
} from './story'
import { favours, roles } from './team'
import { cast, photograph, letter, postcard, firstPicture } from './souvenirs'
import { City, light } from './city'
import { Street, sprite } from './street'
import { commuter, styleCount, streetScale, relativeHeight } from './commuter'
import { WinterSound } from './audio'
import { carousel } from './carousel'
import {
  restore,
  helpColleague,
  specialEnding,
  available,
  start,
  finish,
  clock,
  near,
  portion,
  deadline,
  unlocked,
} from './progress'
import Phaser from 'phaser'
import {
  around,
  reverse,
  arch,
  canStand,
  flipped,
  titles,
  settle,
  jobs,
} from './rules'
import { frame } from './hero'
import { makeGlow, decorate, marker } from './decor'
declare const PLATES: Record<string, string>
const el = (s: string) => document.querySelector<HTMLElement>(s)!
const modal = document.querySelector('dialog')!
const key = 'tspace.walk.1'
const pressed = new Set<string>()
const sound = new WinterSound()
function load() {
  try {
    return restore(localStorage.getItem(key) || '[]')
  } catch {
    return restore('[]')
  }
}
const state = load()
const done = state.done
const campaign = story(state)
preferences(sound)
let lastWrite = ''
function save() {
  try {
    lastWrite = JSON.stringify(state)
    localStorage.setItem(key, lastWrite)
  } catch {
    say('Браузер не смог сохранить игру')
  }
}
const remaining = (id: number) => {
  const work = state.active.find((a) => a.id === id)
  return work ? Math.max(0, Math.ceil((deadline(work) - Date.now()) / 1000)) : 0
}
function show(html: string) {
  pressed.clear()
  el('#body').innerHTML = html
  if (!modal.open) modal.showModal()
  modal
    .querySelector<HTMLButtonElement>('.primary')
    ?.focus({ preventScroll: true })
  modal.scrollTop = 0
}
let hideTimer: number
function say(text: string) {
  const box = el('#say')
  box.innerText = text
  box.hidden = false
  clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => (box.hidden = true), 3200)
}
class Yard extends Phaser.Scene {
  view = 'front'
  zoomTarget = 0
  zoom = 0
  since = 0
  resetting = false
  city!: City
  street!: Street
  ambient!: Phaser.GameObjects.Rectangle
  draws: ((t: number, now: number) => void)[] = []
  hudUpdate = 0
  offerId = -1
  px = 768
  py = 775
  locked = false
  carry = false
  step = 0
  lastStep = 0
  world!: Phaser.GameObjects.Container
  player!: Phaser.GameObjects.Image
  shadow!: Phaser.GameObjects.Ellipse
  flakes!: Phaser.GameObjects.Graphics
  direction = 'side'
  left = false
  active = -1
  flipTime = 0
  route: { x: number; y: number }[] = []
  finish?: () => void
  snow = Array.from({ length: 252 }, () => [
    Math.random() * 1600,
    Math.random() * 1050,
    Math.random() * 2 + 1,
  ])
  preload() {
    this.load.on('progress', (value: number) => {
      el('#load').textContent =
        'Засыпаем двор снегом… ' + Math.round(100 * value) + '%'
    })
    for (const v of [...Object.keys(titles), 'day', 'night', 'sky'])
      this.load.image(v, PLATES[v])
  }
  create() {
    if (this.load.totalFailed) {
      this.scene.pause()
      el('#load').innerHTML =
        '<div>Не удалось загрузить двор.<button class="primary">Попробовать снова</button></div>'
      el('#load button').onclick = () => location.reload()
      return
    }
    for (const d of ['side', 'back', 'face'])
      for (let i = -1; i < 8; i++) this.textures.addCanvas(d + i, frame(d, i))
    this.since = Date.now() - campaign.elapsed
    const offline = finish(state, Date.now())
    if (offline.length) {
      save()
      say(
        'Пока вас не было, завершено работ: ' +
          offline.length +
          '. Награды начислены.',
      )
    }
    makeGlow(this)
    this.world = this.add.container()
    this.city = new City(this)
    this.street = new Street(this)
    this.ambient = this.add
      .rectangle(768, 512, 1536, 1024, 0x263080, 0)
      .setDepth(2)
    this.shadow = this.add.ellipse(0, 0, 85, 18, 0x151433, 0.4)
    this.player = this.add.image(0, 0, 'side-1').setOrigin(0.5, 1)
    this.flakes = this.add.graphics().setDepth(1050)
    this.cameras.main.setBounds(0, 0, 1536, 1024).setRoundPixels(true)
    this.scale.on('resize', () => this.camera(true))
    this.renderView()
    this.camera(true)
    this.bind()
    document.body.classList.remove('opening')
    el('#load').hidden = true
    this.soundIcon()
    this.notify(offline)
    window.addEventListener('pagehide', () => {
      if (this.resetting) return
      try {
        if (localStorage.getItem(key) !== lastWrite) return
      } catch {
        return
      }
      campaign.elapsed = Date.now() - this.since
      save()
    })
    if (!offline.length)
      say(
        (campaign.known.includes(5) ? 'Лера · ' : '') +
          guide(state, this.next()),
      )
  }
  camera(snap = false) {
    const c = this.cameras.main,
      w = c.width,
      h = c.height
    const minZoom = Math.max(w / 1536, h / 1024)
    const close = Math.max(minZoom, Math.min(w / 1230, h / 795))
    const zoom =
      this.zoom < 0
        ? close * (1 - this.zoom)
        : Phaser.Math.Linear(close, minZoom, Math.min(this.zoom / 0.32, 1))
    c.setZoom(zoom)
    const target = this.py - (h * 0.285) / zoom
    const left = Phaser.Math.Clamp(this.px, w / 2 / zoom, 1536 - w / 2 / zoom)
    const top = Phaser.Math.Clamp(target, h / 2 / zoom, 1024 - h / 2 / zoom)
    const amount = snap ? 1 : 1 - Math.exp(-this.game.loop.delta / 95)
    c.centerOn(
      Phaser.Math.Linear(c.midPoint.x, left, amount),
      Phaser.Math.Linear(c.midPoint.y, top, amount),
    )
  }
  renderView() {
    const clear = (object: Phaser.GameObjects.GameObject) => {
      this.tweens.killTweensOf(object)
      if (object instanceof Phaser.GameObjects.Container) object.each(clear)
    }
    this.world.each(clear)
    this.world.removeAll(true)
    const street = this.add.image(0, 0, this.view).setOrigin(0)
    // Keep the station on the horizon. Frame the east corner and the side plaza together.
    if (this.view === 'east')
      street.setOrigin(1, 0).setPosition(1536, -95).setScale(1.45, 1.18)
    this.world.add(street)
    this.draws = []
    if (this.view === jobs[5].view) {
      const spin = carousel(this, this.world, jobs[5].x, 639, 0.65)
      this.draws.push((t, now) => {
        const work = state.active.find((a) => a.id === 5)
        spin(t, work ? portion(work, now) : done.includes(5) ? 1 : 0)
      })
    }
    const office = !['brick', 'fence'].includes(this.view)
    jobs.forEach((j, i) => {
      if (j.view !== this.view && !(i === 6 && office)) return
      if (done.includes(i)) {
        decorate(this, this.world, i, this.view, campaign.pattern)
        return
      }
      const work = state.active.find((a) => a.id === i)
      if (!work) {
        if (j.view === this.view && unlocked(state, i))
          this.world.add(marker(this, i))
        return
      }
      const art = this.add.container()
      this.world.add(art)
      if (i !== 5) decorate(this, art, i, this.view, campaign.pattern)
      const bar = this.add.graphics()
      this.world.add(bar)
      const crew = Array.from({ length: i === 6 ? 3 : 1 }, (_, n) => {
        const worker = this.add
          .image(0, 0, sprite(this, styleCount + n, 'walk', 0, false, false))
          .setOrigin(0.5, 1)

        this.world.add(worker)
        return worker
      })
      this.draws.push((t, now) => {
        const p = portion(work, now),
          x = i === 6 ? 768 : j.at,
          y = i === 5 ? 691 : 615
        art.setAlpha(0.12 + 0.88 * p * p)
        if (i === 6) art.setScale(Math.max(0.02, p), 1)
        bar
          .clear()
          .fillStyle(0x171632)
          .fillRoundedRect(x - 79, y - 142, 158, 17, 5)
        bar.fillStyle(0xffcf27).fillRect(x - 75, y - 138, 150 * p, 9)
        crew.forEach((w, n) => {
          const xx =
            i === 6 ? 120 + n * 448 + p * 348 : x + Math.sin(t / 600) * 44
          w.setTexture(
            sprite(
              this,
              styleCount + n,
              'walk',
              Math.floor(t / 110) % 8,
              false,
              false,
            ),
          )
            .setScale(streetScale(y) * relativeHeight(styleCount + n))
            .setPosition(xx, y + Math.sin(t / 160) * 3)
            .setFlipX(i !== 6 && Math.cos(t / 600) < 0)
        })
      })
    })
    if (this.view === 'front' && this.takingPhoto())
      this.world.add(marker(this, 0))
    el('#location').innerText = titles[this.view]
    el('#money').innerText = String(available(state))
    el('#thanks').innerText = '♥ ' + state.helped.length + '/20'
    el('#ready').innerText = readiness(state) + '%'
    el('#date').innerText = dateOf(state) + ' дек'
    el('#count').innerText = done.length + '/' + jobs.length
    el('.quest em').style.width = readiness(state) + '%'
    el('#rotate').hidden = reverse(this.view) === this.view
    for (const d of [-1, 1])
      el(d < 0 ? '#left' : '#right').title = titles[around(this.view, d)]
    this.updateTask()
  }
  directionTo(target: string) {
    if (target === this.view) return 'Здесь'
    if (reverse(this.view) === target) return 'Повернитесь · R'
    if (arch(this.view) && arch(target)) return 'Через арку'
    for (let n = 1; n < 4; n++) {
      for (const d of [-1, 1]) {
        let v = this.view
        const step = flipped(v) ? -d : d
        for (let i = 0; i < n; i++) v = around(v, i === 0 ? d : step)
        if (v === target)
          return d < 0
            ? '←'.repeat(n) + ' ' + titles[target]
            : titles[target] + ' ' + '→'.repeat(n)
      }
    }
    return titles[target]
  }
  next() {
    const ids = jobs
      .map((_, i) => i)
      .filter(
        (i) =>
          unlocked(state, i) &&
          !done.includes(i) &&
          !state.active.some((w) => w.id === i),
      )
    const local = ids
      .filter((i) => jobs[i].view === this.view)
      .sort(
        (a, b) =>
          Math.abs(jobs[a].at - this.px) - Math.abs(jobs[b].at - this.px),
      )
    return local[0] ?? ids[0] ?? -1
  }
  updateTask() {
    const id = this.next(),
      j = jobs[id]
    this.active =
      j && near(id, this.view, this.px, this.py) && this.zoom < 0.4 ? id : -1
    const name = this.takingPhoto()
      ? 'Все в кадре'
      : j
        ? j.name
        : state.active.length
          ? 'Идёт монтаж'
          : 'Офис украшен!'
    if (el('#task').textContent !== name) el('#task').innerText = name
    const hint = this.takingPhoto()
      ? this.byPhoto()
        ? 'Снять фото · E'
        : this.view === 'front'
          ? this.px > 1185
            ? '← К Т-капибаре'
            : 'К Т-капибаре →'
          : this.directionTo('front')
      : !j
        ? ''
        : this.active >= 0
          ? 'Нажмите кнопку внизу или E'
          : this.zoom >= 0.4
            ? 'Приблизьте камеру'
            : j.view === this.view
              ? Math.abs(j.at - this.px) < 125
                ? this.py > (id === 3 ? 621 : 713)
                  ? '↑ Ближе к фасаду'
                  : '↓ Выйдите во двор'
                : j.at > this.px
                  ? id === 0
                    ? 'К жёлтой метке →'
                    : 'Правее →'
                  : '← Левее'
              : this.directionTo(j.view)
    if (el('#hint').textContent !== hint) el('#hint').innerText = hint
    const talk =
      this.active < 0 &&
      done.length < jobs.length &&
      this.street.nearest(this.px, this.py) >= 0
    const label =
      this.zoom >= 0.4
        ? 'Во двор'
        : this.active === 6
          ? 'Нанять'
          : this.active === 5
            ? 'Построить'
            : this.active >= 0
              ? 'Украсить'
              : done.length === jobs.length
                ? this.takingPhoto()
                  ? this.byPhoto()
                    ? 'Снять фото'
                    : 'К фото'
                  : 'Итоги'
                : talk
                  ? 'Поговорить'
                  : 'Действие'
    if (el('#action span').textContent !== label)
      el('#action span').innerText = label
    el('#action').classList.toggle(
      'distant',
      !talk &&
        this.active < 0 &&
        done.length !== jobs.length &&
        this.zoom < 0.4,
    )
  }
  stop() {
    this.route = []
    this.finish = undefined
  }
  travel(v: string, x: number, y: number, face = 'side', after?: () => void) {
    if (this.locked || modal.open) return
    this.stop()
    this.locked = true
    const cam = this.cameras.main
    cam.fadeOut(110, 14, 16, 43)
    this.time.delayedCall(115, () => {
      this.view = v
      this.px = x
      this.py = y
      this.direction = face
      this.left = false
      this.renderView()
      this.camera(true)
      cam.fadeIn(140, 14, 16, 43)
      this.time.delayedCall(145, () => {
        this.locked = false
        after?.()
      })
    })
  }
  edge(dir: number, after?: () => void) {
    const d = flipped(this.view) ? -dir : dir
    this.travel(around(this.view, dir), d > 0 ? 65 : 1471, 780, 'side', after)
    if (flipped(this.view) && pressed.size) this.flipTime = dir
  }
  through() {
    this.carry = pressed.has('KeyW') || pressed.has('ArrowUp')
    this.travel(this.view === 'front' ? 'rear' : 'front', 768, 502, 'face')
  }
  turn() {
    if (this.locked) return
    const v = reverse(this.view)
    if (v === this.view) {
      say('Повернуться можно в главном или заднем дворе')
      return
    }
    const x = 1536 - this.px,
      y = Phaser.Math.Clamp(1520 - this.py, 665, 860)
    this.travel(v, x, canStand(v, x, y) ? y : 780)
  }
  walk(x: number, y: number, finish?: () => void) {
    if (this.locked) return
    this.route = [
      { x: this.px, y: 780 },
      { x, y: 780 },
      { x, y },
    ]
    // Prefer the direct line. Go via the open lane only when a bench or wall blocks it.
    const steps = Math.ceil(Math.hypot(x - this.px, y - this.py) / 8)
    let clear = true
    for (let n = 1; n <= steps; n++) {
      if (
        !canStand(
          this.view,
          this.px + ((x - this.px) * n) / steps,
          this.py + ((y - this.py) * n) / steps,
        )
      ) {
        clear = false
        break
      }
    }
    if (clear) this.route = [{ x, y }]
    this.finish = finish
  }
  interact() {
    if (this.locked || modal.open) return
    if (this.zoom >= 0.4) {
      this.setZoom(0)
      return
    }
    if (this.takingPhoto()) {
      if (this.byPhoto()) this.shoot()
      else say(guide(state, -1))
      return
    }
    if (done.length === jobs.length) {
      this.results()
      return
    }
    const i = this.active
    if (i < 0) {
      const colleague = this.street.nearest(this.px, this.py)
      if (colleague >= 0) return this.greet(colleague)
      say(
        this.next() < 0
          ? 'Работы идут. Можно погулять!'
          : 'Подойдите к жёлтой метке. Нажмите E рядом с ней.',
      )
      return
    }
    this.stop()
    this.order(i)
  }
  private order(i: number) {
    const j = jobs[i],
      pay = (j.pay * (9 + settle(done).level)) / 10
    this.offerId = i
    const detail =
      i === 0
        ? 'Выбери огоньки. Бригада развесит их за шесть секунд. Потом у тебя будет 400 монет на следующие украшения.'
        : i === 5
          ? 'Соберём помост, барабан и крышу. Потом установим лошадок и включим карусель.'
          : i === 6
            ? 'Три монтажника протянут гирлянды по обеим башням. Отдалите камеру, чтобы увидеть всю работу.'
            : 'После установки награда придёт автоматически. Можно уйти к следующей точке.'
    show(
      '<span class="tag">' +
        titles[j.view] +
        '</span><h2>' +
        j.name +
        '</h2><p>' +
        detail +
        '</p>' +
        (i === 0
          ? '<div class="scheme"><button data-pattern="0">Тёплый свет</button><button data-pattern="1">Цветные огни</button></div><button id="test-lights">Проверить гирлянду</button>'
          : '') +
        '<div class="row">' +
        (i === 6 ? 'Бригада и материалы' : 'Материалы') +
        '<b>−' +
        j.cost +
        ' монет</b></div><div class="row">Монтаж <b>' +
        j.seconds +
        ' сек.</b></div><div class="row">После монтажа <b>+' +
        pay +
        ' монет</b></div><div class="row">Готовность праздника <b>+' +
        weights[i] +
        '%</b></div><button class="primary">' +
        (i === 6
          ? 'Нанять бригаду'
          : i === 5
            ? 'Начать стройку'
            : 'Начать монтаж') +
        '</button><button class="secondary">Отмена</button>',
    )
    const choices = modal.querySelectorAll<HTMLButtonElement>('[data-pattern]')
    const choose = (n: number) => {
      campaign.pattern = n
      choices.forEach((b, k) => b.setAttribute('aria-pressed', String(n === k)))
    }
    choices.forEach((b, k) => (b.onclick = () => choose(k)))
    choose(campaign.pattern)
    if (i === 0)
      el('#test-lights').onclick = () => {
        this.offerId = -1
        lightsPuzzle(
          show,
          (solved) => {
            if (solved) campaign.pattern = 1
            this.order(i)
          },
          () => sound.chime(523),
        )
      }
    el('.secondary').onclick = () => modal.close()
    el('.primary').onclick = () => {
      if (!near(i, this.view, this.px, this.py) || this.offerId !== i) return
      if (!start(state, i, Date.now())) {
        say('Пока не хватает монет. Выберите другой заказ.')
        modal.close()
        return
      }
      save()
      modal.close()
      this.renderView()
      sound.chime(392, 523)
    }
  }
  journalOpen = false
  journal() {
    if (this.locked) return
    this.stop()
    this.journalOpen = true
    this.offerId = -1
    const list = jobs
      .map((j, i) => {
        const label = done.includes(i)
          ? 'Готово'
          : remaining(i)
            ? remaining(i) + ' с'
            : !unlocked(state, i)
              ? i === 6
                ? 'После 3 работ'
                : 'После ёлок'
              : j.cost + ' мон.'
        return (
          '<div class="row"><span>' +
          j.name +
          '<small>' +
          (j.view === this.view ? titles[j.view] : this.directionTo(j.view)) +
          '</small></span><b id="job' +
          i +
          '">' +
          label +
          '</b></div>'
        )
      })
      .join('')
    show(
      '<span class="tag">Т-КОМАНДА</span><h2>План работ</h2><p>Лера · ' +
        guide(state, this.next()) +
        '</p>' +
        list +
        '<button class="primary">Вернуться во двор</button>',
    )
    el('.primary').onclick = () => modal.close()
  }
  tickJobs(now: number) {
    const before = available(state)
    const ready = finish(state, now)
    if (ready.length) {
      this.renderView()
      const i = ready[ready.length - 1],
        j = jobs[i]
      sound.chime(523, 659, 784, 1047)
      const title =
        ready.length === 1 ? j.name : 'Завершено работ ' + ready.length
      this.notify(ready)
      this.refreshPhone()
      const next = guide(state, this.next())
      const reward = available(state) - before
      say(
        this.takingPhoto()
          ? next
          : ready.includes(0)
            ? 'Получилось! +' +
              reward +
              ' монет. Слева у входа — заказ на венок.' +
              (campaign.known.includes(1) ? '' : ' У ёлок тебя ждёт Антон.')
            : title +
              ' · +' +
              reward +
              ' монет\n' +
              (done.length === 6 &&
              campaign.known.includes(1) &&
              !campaign.declined.includes(1)
                ? 'Антон · А кто всё это время снимает? Загляни в «Тайм».'
                : next),
      )
    }
    if (this.journalOpen && modal.open) {
      for (const { id } of state.active)
        el('#job' + id).textContent = remaining(id) + ' с'
      if (ready.length) this.journal()
    }
    const text = state.active
      .map((t) => jobs[t.id].name + ' · ' + remaining(t.id) + ' с')
      .join('\n')
    el('#timers').hidden = !text
    if (text && el('#timers').innerText !== text) el('#timers').innerText = text
    if (state.active.length) {
      const first = state.active[0]
      el('#work').style.width = portion(first, now) * 100 + '%'
      el('#work').hidden = false
    } else el('#work').hidden = true
  }
  setZoom(value: number) {
    this.zoomTarget = Phaser.Math.Clamp(value, -0.54, 1)
    if (this.zoomTarget >= 0.4) this.stop()
  }
  private takingPhoto() {
    return done.length === jobs.length && !campaign.photographed
  }
  private byPhoto() {
    return this.takingPhoto() && near(0, this.view, this.px, this.py)
  }
  private shoot() {
    this.stop()
    show(`<div class="conversation"><div class="portrait"></div><div><h2>Лера</h2><p>Все собрались! Встань рядом с капибарой. Я отойду, чтобы все поместились.</p></div></div>
    <button class="primary">Лера, без тебя не снимаем!</button><button class="secondary">Ещё погуляю</button>`)
    el('.portrait').append(commuter(5, 'front'))
    el('.secondary').onclick = () => modal.close()
    el('.primary').onclick = () => {
      show(
        `<span class="tag">31 ДЕКАБРЯ · Т-КОМАНДА</span><h2>Все в кадре</h2><p>${state.helped.includes(1) ? 'Антон выставляет таймер на десять секунд.' : 'Автоспуск включён.'} Лера едва успевает встать рядом. Щёлк!</p><div id="team-photo"></div><p>«Ого, я тут тоже есть!» — Лера улыбается. В кармане дворника звенит телефон. На экране — чат Деда Мороза.</p><button class="primary">Семён, это вы?</button>`,
      )
      el('#team-photo').append(
        photograph(
          this.textures.get('front').getSourceImage() as HTMLImageElement,
        ),
      )
      sound.chime(392, 523, 659)
      el('.primary').onclick = () => {
        campaign.photographed = true
        campaign.elapsed = Math.max(campaign.elapsed, 480000 * 4 + 240000)
        this.since = Date.now() - campaign.elapsed
        this.renderView()
        this.notify()
        show(
          '<span class="tag">СЕМЁН · ДВОРНИК</span><h2>«А борода до весны своя!»</h2><p>Ты пока от вокзала дошёл, я уже три круга с лопатой сделал. Тут за три круга со всеми познакомишься. Спасибо, что и про Леру не забыли!</p><button class="primary">Открыть подарки</button>',
        )
        el('.primary').onclick = () => this.results()
      }
    }
  }
  private notify(ready: number[] = [], newDay = false, reading?: number) {
    syncMail(state, ready, newDay)
    if (reading !== undefined) readThread(state, reading)
    el('#phone').classList.toggle(
      'unread',
      campaign.mail.some((m) => !m.read),
    )
    save()
  }
  private refreshPhone() {
    const app = modal.querySelector<HTMLElement>('.time-app')
    if (!modal.open || !app) return
    if (app.dataset.peer !== undefined) this.chat(Number(app.dataset.peer))
    else this.phone()
  }
  private chat(id: number) {
    if (!campaign.known.includes(id)) return
    this.notify([], false, id)
    thread(state, id, this.next(), show, () =>
      firstPicture(
        this.textures.get('front').getSourceImage() as HTMLImageElement,
        campaign.pattern,
      ),
    )
    el('#leave-chat').onclick = () => this.phone()
    el('#back-yard').onclick = () => modal.close()
    const actions = {
      decline: () => refuse(state, id),
      sorry: () => apologize(state, id),
      favour: () => {
        if (helpColleague(state, id)) {
          this.renderView()
          sound.chime(523, 659, 784)
        }
      },
      ask: () => ask(state, id),
    }
    for (const key of ['decline', 'sorry', 'favour', 'ask'] as const) {
      const btn = el('#' + key)
      if (btn)
        btn.onclick = () => {
          if (key !== 'ask') reply(state, id, key)
          actions[key]()
          this.chat(id)
        }
    }
  }
  private phone() {
    if (this.locked) return
    this.stop()
    this.journalOpen = false
    inbox(state, show, (id) => this.chat(id))
    el('#back-yard').onclick = () => modal.close()
    el('#plan').onclick = () => this.journal()
    el('#sleep').onclick = () => {
      show(
        `<span class="tag">${dateOf(state)} ДЕКАБРЯ · ИТОГИ</span><h2>До завтра?</h2><p>Праздник готов на ${readiness(state)}%. Благодарностей от коллег — ${state.helped.length}. Утром все украшения останутся на месте. Монтаж займёт столько же реальных секунд.</p><button class="primary">Встретить утро</button><button class="secondary">Ещё погулять</button>`,
      )
      el('.secondary').onclick = () => modal.close()
      el('.primary').onclick = () => {
        campaign.elapsed = morning(state)
        this.since = Date.now() - campaign.elapsed
        modal.close()
        this.notify([], true)
        el('#date').innerText = dateOf(state) + ' дек'
        say('Доброе утро! ' + guide(state, this.next()))
      }
    }
  }
  private soundIcon() {
    el('#waves').setAttribute(
      'd',
      sound.enabled ? 'M14 7q4 4 0 8M17 4q7 7 0 14' : 'M14 8l6 6m-6 0 6-6',
    )
    el('#sound').setAttribute(
      'aria-label',
      sound.enabled ? 'Выключить звук' : 'Включить звук',
    )
  }
  greet(id: number, fromAlbum = false) {
    this.stop()
    if (!fromAlbum) this.street.talkingTo = id
    const [name, words] = cast[id]
    const [request, answer, thanks] = favours[id]
    const status = relation(state, id)
    const helped = status === 5,
      hurt = status === 1
    const restoreChat = () => this.greet(id, fromAlbum)
    const leave = () => (fromAlbum ? this.results() : modal.close())
    remember(state, id)
    this.notify()
    const line = helped
      ? thanks
      : hurt
        ? 'Я уже пробую разобраться сам' +
          ([0, 5, 8, 9, 10, 11, 12, 13, 15, 16, 18, 19].includes(id)
            ? 'а'
            : '') +
          '. Ты по делу?'
        : status === 3
          ? 'Всё хорошо. Давай попробуем вместе? ' + request
          : status === 4
            ? 'Снова привет! ' + request
            : words + ' ' + request
    show(`<div class="conversation"><div class="portrait"></div><div><h2>${name}</h2><div class="role">${roles[id]}</div><small>${['', 'Неловко', 'Знакомство', 'Помирились', 'На связи', 'Спасибо!'][status]} · ${'♥'.repeat(status)}${'♡'.repeat(5 - status)}</small><p>${line}</p></div></div>
      ${hurt ? '<button id="sorry" class="primary">Прости, я с ответом поторопился</button>' : helped ? '' : '<button id="favour" class="primary">' + answer + '</button>'}
      <button id="leave-chat" class="${helped ? 'primary' : 'secondary'}">${helped ? (fromAlbum ? 'К итогам' : 'До встречи!') : 'Позже'}</button>
      ${!helped && !hurt ? '<button id="decline">Не возьмусь</button>' : ''}`)
    el('.portrait').append(commuter(id, 'front'))
    if (hurt)
      el('#sorry').onclick = () => {
        apologize(state, id)
        restoreChat()
      }
    else if (!helped) {
      el('#decline').onclick = () => {
        refuse(state, id)
        restoreChat()
      }
      el('#favour').onclick = () => {
        if (!helpColleague(state, id)) return
        this.renderView()
        sound.chime(523, 659, 784)
        restoreChat()
      }
    }
    el('#leave-chat').onclick = leave
  }
  albumName = campaign.name
  results() {
    this.stop()
    this.journalOpen = false
    const special = specialEnding(state)
    const plate = (key: string) =>
      this.textures.get(key).getSourceImage() as HTMLImageElement
    const pending = cast
      .map((_, i) => i)
      .filter((i) => !state.helped.includes(i))
    show(`
      <div class="ending">
        <div class="ending-art">
          <span class="tag">T-SPACE · 7/7</span>
          <h2>${special ? 'Сердце Т-команды' : 'Офис сияет!'}</h2>
          <div class="card-view"></div>
          <p>${special ? 'Спасибо от всех двадцати коллег. Посмотри на окна!' : 'Все семь украшений на месте. Помоги каждому коллеге, чтобы получить особую открытку.'}</p>
          <div class="row">Помощь коллегам <b>${state.helped.length} из ${cast.length}</b></div>
          ${pending.length ? '<button id="requests">Просьбы коллег</button>' : ''}
        </div>
        <div class="ending-actions">
          <label class="album-name">Имя для поздравления<input autocomplete="given-name" id="player-name" maxlength="32" placeholder="Можно оставить пустым"></label>
          <button id="save-card">Скачать открытку</button>
          <div class="album"><button id="save-photo">Скачать фото</button><button id="save-letter">Скачать письмо</button></div>
          <button class="primary">Вернуться во двор</button><button class="secondary">Начать заново</button>
        </div>
      </div>`)
    const name = el('#player-name') as HTMLInputElement
    name.value = this.albumName
    const preview = el('.card-view')
    const update = () => {
      this.albumName = name.value
      preview.replaceChildren(
        postcard(plate('night'), name.value.trim(), state),
      )
    }
    update()
    name.oninput = () => {
      campaign.name = name.value
      save()
      update()
    }
    if (pending.length)
      el('#requests').onclick = () => {
        show(
          '<h2>Просьбы коллег</h2><p>Все ещё здесь, у ёлок. К кому подойти и поговорить лично?</p><div class="requests">' +
            pending
              .map(
                (i) =>
                  '<button data-id="' + i + '">' + cast[i][0] + '</button>',
              )
              .join('') +
            '</div><button class="primary">К итогам</button>',
        )
        for (const btn of document.querySelectorAll<HTMLButtonElement>(
          '.requests button',
        ))
          btn.onclick = () => this.greet(Number(btn.dataset.id), true)
        el('.primary').onclick = () => this.results()
      }
    el('.primary').onclick = () => modal.close()
    el('.secondary').onclick = () => this.reset()
    const savePicture = (canvas: HTMLCanvasElement, name: string) => {
      const link = document.createElement('a')
      link.download = name + '.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    }
    el('#save-card').onclick = () =>
      savePicture(
        preview.querySelector('canvas')!,
        special
          ? 'С Новым годом — от всей Т-команды'
          : 'С Новым годом — T-Space',
      )
    el('#save-photo').onclick = () =>
      savePicture(photograph(plate('front')), 'Чудо под Новый год — общее фото')
    el('#save-letter').onclick = () =>
      savePicture(
        letter(plate('night'), name.value.trim(), state),
        'Письмо Т-команды',
      )
  }
  reset() {
    show(
      '<h2>Начать заново?</h2><p>Все украшения и награды этой игры сбросятся.</p><button class="primary">Начать заново</button><button class="secondary">Отмена</button>',
    )
    el('.primary').onclick = () => {
      try {
        this.resetting = true
        localStorage.removeItem(key)
      } catch {}
      location.reload()
    }
    el('.secondary').onclick = () => modal.close()
  }
  help() {
    this.stop()
    show(
      '<span class="tag">T-SPACE · МОСКВА</span><h2>Чудо под Новый год</h2><p>Подойдите к жёлтой метке и нажмите E. Рядом с прохожим нажмите E, чтобы поговорить. У метки приоритет у заказа. После знакомства откройте «Тайм» кнопкой Т. Там можно ответить знакомым и проверить план работ.</p><p>Пройдите в арку или идите за край двора. Вход в высокую башню слева от перехода. Карусель стоит справа от правой башни, за ёлкой у вокзала.</p><div class="row">Ходить <b>WASD · стрелки · клик</b></div><div class="row">Масштаб <b>Колесо · трекпад · + / −</b></div><div class="row">Сменить вид · карта <b>R · M</b></div><div class="row">Игровые сутки <b>8 мин</b></div><button class="primary">Продолжить</button><button class="secondary">Сбросить игру</button>',
    )
    el('.primary').onclick = () => modal.close()
    el('.secondary').onclick = () => this.reset()
    const tip = document.createElement('p')
    tip.textContent = 'Лера · ' + guide(state, this.next())
    el('#body h2').after(tip)
    const prefs = document.createElement('button')
    prefs.className = 'secondary'
    prefs.textContent = 'Настройки звука и реплик'
    prefs.onclick = () =>
      settings(sound, show, () => {
        this.soundIcon()
        this.help()
      })
    const menu = document.createElement('button')
    menu.className = 'secondary'
    menu.textContent = 'В главное меню'
    menu.onclick = () => location.reload()

    el('#body .primary').after(prefs, menu)
  }
  updateMap(c: ReturnType<typeof clock>) {
    const map = modal.querySelector<HTMLImageElement>('#office-map')
    if (map) this.city.refreshMap(this, map, c, state)
  }
  overview() {
    if (this.locked) return
    this.stop()
    show(
      '<span class="tag">T-SPACE · ГРУЗИНСКИЙ ВАЛ, 7</span><h2>Вид со стороны улицы</h2><img id="office-map" alt="Обе башни T-Space и каток на террасе"><button class="primary">Вернуться во двор</button>',
    )
    this.updateMap(clock(Date.now() - this.since))
    el('.primary').onclick = () => modal.close()
  }
  bind() {
    window.addEventListener('resize', () => {
      if (!modal.open) return
      const log = modal.querySelector<HTMLElement>('.thread')
      if (log && !log.querySelector('[aria-expanded="true"]'))
        log.scrollTop = log.scrollHeight
    })
    el('#overview').onclick = () => this.overview()
    el('#close').onclick = () => modal.close()
    el('#action').onclick = () => this.interact()
    el('#quest').onclick = () => this.journal()
    el('#phone').onclick = () => this.phone()
    modal.onclose = () => {
      this.soundIcon()
      this.street.talkingTo = -1
      this.offerId = -1
      this.journalOpen = false
    }
    el('#out').onclick = () => this.setZoom(this.zoomTarget + 0.5)
    el('#in').onclick = () => this.setZoom(this.zoomTarget - 0.5)
    window.addEventListener(
      'wheel',
      (e) => {
        if (modal.open) return
        e.preventDefault()
        this.setZoom(
          this.zoomTarget +
            e.deltaY * (e.ctrlKey ? 0.016 : e.deltaMode ? 0.04 : 0.00165),
        )
      },
      { passive: false },
    )
    let pinch = 0
    window.addEventListener('gesturestart', (e) => {
      if (!modal.open) {
        e.preventDefault()
        pinch = this.zoomTarget
      }
    })
    window.addEventListener('gesturechange', (e) => {
      if (!modal.open) {
        e.preventDefault()
        this.setZoom(pinch - Math.log2((e as Event & { scale: number }).scale))
      }
    })
    for (const event of ['pointerdown', 'keydown', 'touchend', 'click'])
      window.addEventListener(event, () => sound.unlock(), { capture: true })
    el('#help').onclick = el('#move').onclick = () => this.help()
    el('#rotate').onclick = () => this.turn()
    el('#sound').onclick = () => {
      sound.toggle()
      storePreferences(sound)
      this.soundIcon()
    }
    el('#left').onclick = () => this.walk(55, 780, () => this.edge(-1))
    el('#right').onclick = () => this.walk(1481, 780, () => this.edge(1))
    window.addEventListener('keydown', (e) => {
      if (modal.open) {
        if (e.code === 'KeyE' && !e.repeat && this.offerId >= 0)
          el('.primary').click()
        return
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (
        [
          'KeyW',
          'KeyS',
          'KeyA',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(e.code)
      ) {
        e.preventDefault()
        this.stop()
        pressed.add(e.code)
      } else if (!e.repeat) {
        if (e.code === 'KeyE' && this.zoom < 0.4) this.interact()
        if (e.code === 'Minus') this.setZoom(this.zoomTarget + 0.5)
        if (e.code === 'Equal') this.setZoom(this.zoomTarget - 0.5)
        if (e.code === 'KeyT') this.phone()
        if (e.code === 'KeyM') this.overview()
        if (e.code === 'KeyR') this.turn()
        if (e.code === 'Escape') this.help()
      }
    })
    window.addEventListener('keyup', (e) => {
      pressed.delete(e.code)
      if (!pressed.has('KeyW') && !pressed.has('ArrowUp')) this.carry = false
      if (
        !pressed.has('KeyA') &&
        !pressed.has('ArrowLeft') &&
        !pressed.has('KeyD') &&
        !pressed.has('ArrowRight')
      )
        this.flipTime = 0
    })
    window.addEventListener('blur', () => {
      pressed.clear()
      this.stop()
      this.carry = false
      this.flipTime = 0
    })
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.locked || modal.open) return
      if (this.zoom > 0.4) {
        this.setZoom(0)
        return
      }
      const { x, y } = this.cameras.main.getWorldPoint(p.x, p.y)
      if (
        this.takingPhoto() &&
        this.view === 'front' &&
        Math.abs(x - jobs[0].x) < 220 &&
        y < 635
      ) {
        if (this.byPhoto()) this.shoot()
        else this.walk(jobs[0].at, 738)
        return
      }
      const i = jobs.findIndex(
        (j, n) =>
          j.view === this.view &&
          unlocked(state, n) &&
          !done.includes(n) &&
          !remaining(n) &&
          Math.abs(j.x - x) < (n === 0 ? 226 : 135) &&
          y <= (n === 3 ? 340 : 626),
      )
      if (i >= 0) {
        if (this.active === i) this.interact()
        else this.walk(jobs[i].at, i === 3 ? 620 : 738)
        return
      }
      if (arch(this.view) && Math.abs(x - 768) < 184 && y < 560) {
        this.walk(768, 474, () => this.through())
        return
      }
      const ty = Phaser.Math.Clamp(y, 630, 903)
      this.walk(
        Phaser.Math.Clamp(x, 54, 1482),
        canStand(this.view, x, ty) ? ty : 765,
      )
      const spot = this.add
        .ellipse(x, ty, 44, 19, 0xffffff, 0.1)
        .setStrokeStyle(3, 0xffe682)
      this.tweens.add({
        targets: spot,
        scale: 1.55,
        alpha: 0,
        duration: 450,
        onComplete: () => spot.destroy(),
      })
    })
  }
  update(time: number, ms: number) {
    if (!this.world) return
    const dt = Math.min(ms, 40) / 1000
    let dx = 0,
      dy = 0
    const down = (a: string, b: string) =>
      Number(pressed.has(a) || pressed.has(b))
    if (!this.locked && !modal.open) {
      dx = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
      dy = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp')
      if (this.carry && dy === -1) dy = 1
      else this.carry = false
      if (this.flipTime && dx === this.flipTime) dx = -dx
      else this.flipTime = 0
      const target = this.route[0]
      const speed = dt * 354
      if (target) {
        const dist = Math.hypot(target.x - this.px, target.y - this.py)
        if (dist <= speed + 0.1) {
          this.px = target.x
          this.py = target.y
          this.route.shift()
          if (!this.route.length) {
            const f = this.finish
            this.finish = undefined
            f?.()
          }
        } else {
          dx = target.x - this.px
          dy = target.y - this.py
        }
      }
      if (dx || dy) {
        const norm = speed / Math.hypot(dx, dy)
        const x = this.px + dx * norm,
          y = this.py + dy * norm
        const ox = this.px,
          oy = this.py
        if (canStand(this.view, x, this.py)) this.px = x
        if (canStand(this.view, this.px, y)) this.py = y
        if (!target) {
          if (x <= 35 || x >= 1501) this.edge(Math.sign(dx))
          if (this.py < 465 && dy < 0 && arch(this.view)) this.through()
        }
        if (this.px === ox && this.py === oy) {
          if (target) this.stop()
          dx = dy = 0
        } else {
          this.step += Math.hypot(this.px - ox, this.py - oy)
          if (this.step - this.lastStep >= 82) {
            this.lastStep = this.step
            sound.step()
            this.street.snow.print(
              this.view,
              this.px,
              this.py,
              Math.atan2(dy, dx),
              Date.now() - this.since,
            )
          }
          this.direction =
            Math.abs(dx) >= Math.abs(dy) ? 'side' : dy < 0 ? 'back' : 'face'
          this.left = dx < 0
        }
      }
      this.updateTask()
    }
    const moving = dx || dy,
      scale = streetScale(this.py)
    this.player
      .setTexture(
        this.direction + (moving ? Math.floor(this.step / 17) % 8 : -1),
      )
      .setFlipX(this.left)
      .setScale(scale)
      .setPosition(
        this.px,
        this.py + (moving ? 0 : Math.round(Math.sin(time / 370) * 1.3)),
      )
    this.shadow.setPosition(this.px, this.py - 3).setScale(scale / 2.8)
    const now = Date.now(),
      elapsed = Math.max(0, now - this.since),
      c = clock(elapsed)
    this.zoom += (this.zoomTarget - this.zoom) * (1 - Math.exp(-dt * 9))
    this.camera()
    this.player.setDepth(this.py + 1)
    this.shadow.setDepth(this.py - 0.1)
    if (time >= this.hudUpdate) {
      this.hudUpdate = time + 110
      const day = dateOf(state)
      campaign.elapsed = elapsed
      if (day !== dateOf(state)) {
        this.notify([], true)
        this.refreshPhone()
      }
      if (day !== dateOf(state)) el('#date').innerText = dateOf(state) + ' дек'
      this.tickJobs(now)
      if (modal.open) this.updateMap(c)
      el('#hour').innerText = c.time
      el('#phase').innerText = c.phase
      document.body.classList.toggle('panorama', this.zoom >= 0.4)
      el('#game').dataset.view = this.view
      el('#game').dataset.zoom = this.zoom.toFixed(2)
      el('#game').dataset.position =
        Math.round(this.px) + ',' + Math.round(this.py)
    }
    for (const draw of this.draws) draw(time, now)
    this.street.update(
      this.view,
      time,
      c,
      elapsed,
      this.px,
      this.py,
      sound,
      this.zoom < 0.4 && !modal.open,
      !done.length && !state.active.length
        ? 5
        : done.includes(0) &&
            done.length < jobs.length &&
            !campaign.known.includes(1)
          ? 1
          : -1,
    )
    this.city.draw(
      this,
      this.zoom,
      this.view,
      this.px,
      this.py,
      this.player,
      c,
      state,
      time,
    )
    const lighting = light(c)
    this.ambient.setFillStyle(
      lighting.night ? 0x0b1957 : 0xd9eeff,
      lighting.night * 0.39 + lighting.day * 0.13,
    )
    sound.tick(time, this.view === jobs[5].view && done.includes(5))
    this.flakes.clear()
    for (const a of this.snow) {
      a[0] =
        (a[0] +
          dt * (a[2] * 6 + 11 * Math.sin(time / 1300 + a[1] / 100)) +
          1600) %
        1600
      a[1] = (a[1] + a[2] * dt * 24) % 1050
      if (a[1] < 550 && arch(this.view) && Math.abs(a[0] - 768) < 260) continue
      this.flakes
        .fillStyle(0xfffaff, 0.22 + a[2] * 0.15)
        .fillRect(a[0], a[1], a[2] * 1.3, a[2] * 1.3)
    }
  }
}
opening(
  state,
  PLATES,
  sound,
  show,
  save,
  () =>
    new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      backgroundColor: '#18152d',
      pixelArt: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      scene: Yard,
      loader: { imageLoadType: 'HTMLImageElement' },
      audio: { noAudio: true },
      banner: false,
    }),
)
