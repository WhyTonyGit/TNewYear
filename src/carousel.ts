import Phaser from 'phaser'
import { structure, steed } from './rideArt'

// Static pieces are rasterised once, shared by both scales of the ride.
export function carousel(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container,
  x: number,
  y: number,
  scale: number,
) {
  const group = scene.add.container(x, y).setScale(scale)
  parent.add(group)
  function plate(part: 'base' | 'column' | 'roof' | 'rail') {
    const key = 'ride-' + part
    if (!scene.textures.exists(key))
      scene.textures.addCanvas(key, structure(part))
    const img = scene.add.image(0, 0, key).setOrigin(0.5, 454 / 532)
    group.add(img)
    return img
  }
  const shade = scene.add.graphics()
  group.add(shade)
  for (let i = 0; i < 9; i++) {
    shade
      .fillStyle(0x291733, 0.085)
      .fillEllipse(0, 20, 625 - i * 16, 160 - i * 10)
    shade
      .fillStyle(0xffbf55, 0.05)
      .fillEllipse(0, 32, 590 - i * 12, 140 - i * 7)
  }
  plate('base')
  const shadows = scene.add.graphics()
  group.add(shadows)
  const drum = plate('column')
  const horses = Array.from({ length: 8 }, (_, i) => {
    const pole = scene.add.graphics()
    pole
      .fillStyle(0x592c27)
      .fillRect(-3, -8, 6, 261)
      .fillStyle(0xd79c33)
      .fillRect(-2, -8, 4, 261)
      .fillStyle(0xfff0a6)
      .fillRect(-1, -8, 1.6, 261)
    for (let j = 0; j < 20; j++)
      pole.lineStyle(2, 0x98501e).lineBetween(-2, j * 13, 2, j * 13 + 3)
    const key = 'horse-' + (i % 4)
    if (!scene.textures.exists(key)) {
      scene.textures.addCanvas(key, steed(i % 4, false))
      scene.textures.addCanvas(key + '-turn', steed(i % 4, true))
    }
    const pony = scene.add.image(0, 0, key).setOrigin(0.5, 78 / 144)
    const g = scene.add.container(0, 0, [pole, pony])
    group.add(g)
    return { g, pony, key }
  })
  const roof = plate('roof'),
    rail = plate('rail')
  return (t: number, p: number) => {
    group.visible = p > 0
    if (!p) return
    drum.visible = p >= 0.2
    roof.visible = p >= 0.48
    rail.visible = p >= 0.85
    shadows.clear()
    const sorted = horses
      .map(({ g, pony, key }, i) => {
        const a = (i * Math.PI) / 4 + (p === 1 ? t / 2080 : 0),
          z = Math.sin(a)
        g.visible = p >= 0.6 + i * 0.045
        g.setPosition(201 * Math.cos(a), -279 + z * 24).setScale(
          0.93 + z * 0.09,
          1 + z * 0.045,
        )
        pony.y = 158 + Math.sin(a * 3 + t / 410) * 13
        const turn = Math.abs(z) < 0.2
        pony.setTexture(turn ? key + '-turn' : key).setFlipX(z > 0)
        pony.scaleX = turn ? 1 : 0.52 + 0.48 * Math.abs(z)
        pony.setTint(z < 0 ? 0xe7be96 : 0xffffff)
        if (g.visible)
          shadows
            .fillStyle(0x57221c, 0.33)
            .fillEllipse(g.x, -28 + z * 35, 38 + 56 * Math.abs(z), 13)
        return { g, z }
      })
      .sort((a, b) => a.z - b.z)
    let n = 3
    for (const { g, z } of sorted) if (z < 0) group.moveTo(g, n++)
    group.moveTo(drum, n++)
    for (const { g, z } of sorted) if (z >= 0) group.moveTo(g, n++)
    group.bringToTop(roof)
    group.bringToTop(rail)
  }
}
