// Each switch reverses a pair of rows. A steady path lights the whole garland.
export function toggleSegment(bits: number, i: number) {
  return bits ^ [3, 7, 6][i]
}
export function lightsPuzzle(
  show: (html: string) => void,
  complete: (color: boolean) => void,
  click: () => void,
) {
  let bits = 2
  show(`<span class="tag">ЛЕРА · У ЁЛОК</span><h2>Проверим гирлянду?</h2>
  <p>Зажги все три секции. Каждая кнопка переключает свою секцию и соседние.</p>
  <div id="lamps">${[1, 2, 3].map((n) => '<button aria-label="Секция ' + n + '"><span>✦</span>' + n + '</button>').join('')}</div>
  <p id="circuit" aria-live="polite"></p>
  <button class="primary">Вернуться к заказу</button><button class="secondary">Подсказка</button>`)
  const buttons = document.querySelectorAll<HTMLButtonElement>('#lamps button')
  const tip = document.querySelector<HTMLElement>('#circuit')!
  const hint = document.querySelector<HTMLButtonElement>('dialog .secondary')!
  const back = document.querySelector<HTMLButtonElement>('dialog .primary')!
  function refresh() {
    const solved = bits === 7
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(!!(bits & (1 << i))))
      b.disabled = solved
    })
    hint.hidden = solved
    tip.textContent = solved
      ? 'Лера · Горят все три! Ставим цветные.'
      : 'Горит секций — ' +
        [1, 2, 4].filter((flag) => bits & flag).length +
        ' из 3'
    back.textContent = solved ? 'Выбрать цветные огни' : 'Вернуться к заказу'
    if (solved) back.focus()
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        bits = toggleSegment(bits, i)
        refresh()
        click()
      }),
  )
  hint.onclick = () => {
    for (const mask of [1, 2, 4, 3, 5, 6, 7]) {
      const steps = [0, 1, 2].filter((i) => mask & (1 << i))
      if (steps.reduce(toggleSegment, bits) === 7) {
        tip.textContent = 'Лера · Попробуй кнопку ' + (steps[0] + 1) + '.'
        break
      }
    }
  }
  back.onclick = () => complete(bits === 7)
  refresh()
}
