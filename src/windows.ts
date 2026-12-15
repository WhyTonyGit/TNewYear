// Mullion positions in the original 1536 × 1024 night plate. The terrace
// ends above the first band. No shadow or bloom may extend past the glass.
export function windowLights() {
  const columns = [
    841, 861, 881, 900, 921, 941, 961, 981, 1002, 1023, 1044, 1065, 1086, 1107,
    1127, 1148, 1168, 1190,
  ]
  const bands = [440, 497, 543, 589, 635, 681, 728, 775]
  const rows = [
    '00111110001111100',
    '01111111011111110',
    '11111111111111111',
    '00111111111111100',
    '00001111111110000',
    '00000011111000000',
    '00000000100000000',
  ]
  return rows.flatMap((bits, row) =>
    [...bits].flatMap((bit, i) => {
      const x = columns[i] + 4
      return bit === '0'
        ? []
        : [
            {
              row,
              x,
              y: bands[row] + 8 + Math.round(0.096 * (x - 1000)),
              width: columns[i + 1] - x - 4,
              height: bands[row + 1] - bands[row] - 16,
            },
          ]
    }),
  )
}

export function lightWindows(g: CanvasRenderingContext2D) {
  for (const { x, y, width, height } of windowLights()) {
    const hue = g.createLinearGradient(x, y, x, y + height)
    hue.addColorStop(0, '#ff9128')
    hue.addColorStop(0.4, '#ffe690')
    hue.addColorStop(1, '#ffb139')
    g.fillStyle = hue
    g.fillRect(x, y, width, height)
    g.fillStyle = '#ad541f88'
    g.fillRect(x + Math.floor(width / 2), y, 1, height)
    g.fillRect(x, y + 7, width, 2)
    g.fillStyle = '#fff5bc'
    g.fillRect(x + 1, y + 2, width - 2, 2)
  }
}
